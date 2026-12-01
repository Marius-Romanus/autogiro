//! Botones de los joysticks que pasan del 32 (Windows).
//!
//! La Gamepad API de Chromium (la de WebView2) solo da los 32 primeros botones de un mando, y hay
//! joysticks que declaran 128: en el WINWING URSA MINOR Fighter el gatillo es el botón 37 y el
//! segundo gatillo el 36, así que el juego no los veía (ni el panel «Dispositivos de juego» de
//! Windows, que también se queda en 32). Aquí se leen esos mandos directamente por HID (hid.dll:
//! `HidP_GetUsages` sobre cada informe de entrada) y la página los recibe por el WebSocket `/pads`
//! del servidor local (server.rs) y los añade a los del navegador (src/core/input/pads.ts, por
//! fabricante y producto).
//!
//! Solo se abren los mandos de juego (página 1, uso 4 joystick / 5 mando / 8 multieje) con más de
//! 32 botones; el resto ya lo ve el navegador entero. Se busca la primera vez que se conecta la
//! página y luego cada pocos segundos (por si se enchufa uno). Un hilo por mando, bloqueado en
//! `ReadFile` hasta el siguiente informe.
//!
//! Mensaje (texto JSON), entero cada vez que algo cambia:
//!   {"pads":[{"vid":16536,"pid":48170,"buttons":128,"down":[36,37]}]}
//! con los botones como usos HID (1 = el primero).

use std::sync::OnceLock;

use axum::extract::ws::{Message, WebSocket};
use tokio::sync::watch;

static CHANNEL: OnceLock<watch::Sender<String>> = OnceLock::new();

/// Estado de los mandos (y la primera vez, arranca la lectura).
fn subscribe() -> watch::Receiver<String> {
    CHANNEL
        .get_or_init(|| {
            let (tx, _) = watch::channel(String::from(r#"{"pads":[]}"#));
            imp::start(tx.clone());
            tx
        })
        .subscribe()
}

/// Un cliente de `/pads`: el estado nada más conectarse y luego cada cambio.
pub async fn serve(mut socket: WebSocket) {
    let mut rx = subscribe();
    let first = rx.borrow_and_update().clone();
    if socket.send(Message::Text(first.into())).await.is_err() {
        return;
    }
    loop {
        tokio::select! {
            r = rx.changed() => {
                if r.is_err() {
                    break;
                }
                let s = rx.borrow_and_update().clone();
                if socket.send(Message::Text(s.into())).await.is_err() {
                    break;
                }
            }
            m = socket.recv() => match m {
                Some(Ok(_)) => {}
                _ => break,
            },
        }
    }
}

#[cfg(not(windows))]
mod imp {
    /// (en Linux, WebKitGTK lee los mandos a su manera: aquí no se hace nada)
    pub fn start(_tx: tokio::sync::watch::Sender<String>) {}
}

#[cfg(windows)]
mod imp {
    use std::collections::{BTreeMap, HashSet};
    use std::mem::size_of;
    use std::sync::{Arc, Mutex};
    use std::time::Duration;

    use tokio::sync::watch;
    use windows::core::PCWSTR;
    use windows::Win32::Devices::DeviceAndDriverInstallation::{
        SetupDiDestroyDeviceInfoList, SetupDiEnumDeviceInterfaces, SetupDiGetClassDevsW, SetupDiGetDeviceInterfaceDetailW,
        DIGCF_DEVICEINTERFACE, DIGCF_PRESENT, SP_DEVICE_INTERFACE_DATA, SP_DEVICE_INTERFACE_DETAIL_DATA_W,
    };
    use windows::Win32::Devices::HumanInterfaceDevice::{
        HidD_FreePreparsedData, HidD_GetAttributes, HidD_GetHidGuid, HidD_GetPreparsedData, HidP_GetButtonCaps, HidP_GetCaps,
        HidP_GetUsages, HidP_Input, HIDD_ATTRIBUTES, HIDP_BUTTON_CAPS, HIDP_CAPS, HIDP_STATUS_SUCCESS, PHIDP_PREPARSED_DATA,
    };
    use windows::Win32::Foundation::{CloseHandle, GENERIC_READ, HANDLE};
    use windows::Win32::Storage::FileSystem::{CreateFileW, ReadFile, FILE_FLAGS_AND_ATTRIBUTES, FILE_SHARE_READ, FILE_SHARE_WRITE, OPEN_EXISTING};

    /// cada cuánto se buscan mandos nuevos
    const RESCAN: Duration = Duration::from_secs(3);

    struct Pad {
        vid: u16,
        pid: u16,
        buttons: u16,
        down: Vec<u16>,
    }

    #[derive(Default)]
    struct State {
        /// rutas con un hilo abierto (o abriéndose)
        busy: HashSet<String>,
        /// rutas que no son mandos de más de 32 botones (o no se dejan abrir)
        skip: HashSet<String>,
        pads: BTreeMap<String, Pad>,
    }

    type Shared = Arc<Mutex<State>>;

    pub fn start(tx: watch::Sender<String>) {
        let st: Shared = Arc::default();
        let _ = std::thread::Builder::new().name("hidpads".into()).spawn(move || loop {
            for path in hid_paths() {
                {
                    let mut s = st.lock().unwrap();
                    if s.busy.contains(&path) || s.skip.contains(&path) {
                        continue;
                    }
                    s.busy.insert(path.clone());
                }
                let (st2, tx2) = (st.clone(), tx.clone());
                let _ = std::thread::Builder::new().name("hidpad".into()).spawn(move || read_pad(path, st2, tx2));
            }
            std::thread::sleep(RESCAN);
        });
    }

    fn publish(st: &State, tx: &watch::Sender<String>) {
        let pads: Vec<serde_json::Value> = st
            .pads
            .values()
            .map(|p| serde_json::json!({ "vid": p.vid, "pid": p.pid, "buttons": p.buttons, "down": p.down }))
            .collect();
        tx.send_replace(serde_json::json!({ "pads": pads }).to_string());
    }

    /// Rutas de todas las interfaces HID presentes.
    fn hid_paths() -> Vec<String> {
        let mut out = Vec::new();
        unsafe {
            let guid = HidD_GetHidGuid();
            let Ok(set) = SetupDiGetClassDevsW(Some(&guid), PCWSTR::null(), None, DIGCF_PRESENT | DIGCF_DEVICEINTERFACE) else {
                return out;
            };
            for i in 0.. {
                let mut d = SP_DEVICE_INTERFACE_DATA { cbSize: size_of::<SP_DEVICE_INTERFACE_DATA>() as u32, ..Default::default() };
                if SetupDiEnumDeviceInterfaces(set, None, &guid, i, &mut d).is_err() {
                    break;
                }
                let mut need = 0u32;
                let _ = SetupDiGetDeviceInterfaceDetailW(set, &d, None, 0, Some(&mut need), None);
                if need < 8 {
                    continue;
                }
                // (alineado a 8: la estructura empieza por un u32 y sigue la ruta en UTF-16)
                let mut buf = vec![0u64; (need as usize).div_ceil(8)];
                let det = buf.as_mut_ptr() as *mut SP_DEVICE_INTERFACE_DETAIL_DATA_W;
                (*det).cbSize = size_of::<SP_DEVICE_INTERFACE_DETAIL_DATA_W>() as u32;
                if SetupDiGetDeviceInterfaceDetailW(set, &d, Some(det), need, None, None).is_err() {
                    continue;
                }
                let p = (*det).DevicePath.as_ptr();
                let mut n = 0;
                while *p.add(n) != 0 {
                    n += 1;
                }
                out.push(String::from_utf16_lossy(std::slice::from_raw_parts(p, n)));
            }
            let _ = SetupDiDestroyDeviceInfoList(set);
        }
        out
    }

    /// Abre un mando y lo lee hasta que se desenchufa; si no es de los que interesan, lo apunta y sale.
    fn read_pad(path: String, st: Shared, tx: watch::Sender<String>) {
        let skip = |st: &Shared| {
            let mut s = st.lock().unwrap();
            s.busy.remove(&path);
            s.skip.insert(path.clone());
        };
        unsafe {
            let wide: Vec<u16> = path.encode_utf16().chain(Some(0)).collect();
            let h = match CreateFileW(
                PCWSTR(wide.as_ptr()),
                GENERIC_READ.0,
                FILE_SHARE_READ | FILE_SHARE_WRITE,
                None,
                OPEN_EXISTING,
                FILE_FLAGS_AND_ATTRIBUTES(0),
                None,
            ) {
                Ok(h) => h,
                // (teclados y ratones no se dejan abrir para leer: no son mandos)
                Err(_) => return skip(&st),
            };
            let close = |h: HANDLE| {
                let _ = CloseHandle(h);
            };
            let mut pp = PHIDP_PREPARSED_DATA::default();
            if !HidD_GetPreparsedData(h, &mut pp) {
                close(h);
                return skip(&st);
            }
            let mut caps = HIDP_CAPS::default();
            let ok = HidP_GetCaps(pp, &mut caps) == HIDP_STATUS_SUCCESS && caps.UsagePage == 1 && matches!(caps.Usage, 4 | 5 | 8);
            // el botón más alto que declara
            let mut max_button = 0u16;
            if ok && caps.NumberInputButtonCaps > 0 {
                let mut n = caps.NumberInputButtonCaps;
                let mut bc = vec![HIDP_BUTTON_CAPS::default(); n as usize];
                if HidP_GetButtonCaps(HidP_Input, bc.as_mut_ptr(), &mut n, pp) == HIDP_STATUS_SUCCESS {
                    for c in &bc[..n as usize] {
                        if c.UsagePage != 9 {
                            continue;
                        }
                        let top = if c.IsRange { c.Anonymous.Range.UsageMax } else { c.Anonymous.NotRange.Usage };
                        max_button = max_button.max(top);
                    }
                }
            }
            let mut attr = HIDD_ATTRIBUTES { Size: size_of::<HIDD_ATTRIBUTES>() as u32, ..Default::default() };
            if !ok || max_button <= 32 || !HidD_GetAttributes(h, &mut attr) {
                let _ = HidD_FreePreparsedData(pp);
                close(h);
                return skip(&st);
            }
            {
                let mut s = st.lock().unwrap();
                s.pads.insert(path.clone(), Pad { vid: attr.VendorID, pid: attr.ProductID, buttons: max_button, down: Vec::new() });
                publish(&s, &tx);
            }
            let mut report = vec![0u8; caps.InputReportByteLength.max(1) as usize];
            let mut list = vec![0u16; max_button as usize];
            loop {
                let mut got = 0u32;
                if ReadFile(h, Some(&mut report), Some(&mut got), None).is_err() || got == 0 {
                    break; // desenchufado
                }
                let mut n = list.len() as u32;
                // (otro tipo de informe del mismo mando: no lleva botones)
                if HidP_GetUsages(HidP_Input, 9, None, list.as_mut_ptr(), &mut n, pp, &mut report) != HIDP_STATUS_SUCCESS {
                    continue;
                }
                let mut down = list[..n as usize].to_vec();
                down.sort_unstable();
                let mut s = st.lock().unwrap();
                if let Some(p) = s.pads.get_mut(&path) {
                    if p.down != down {
                        p.down = down;
                        publish(&s, &tx);
                    }
                }
            }
            let _ = HidD_FreePreparsedData(pp);
            close(h);
            let mut s = st.lock().unwrap();
            s.pads.remove(&path);
            s.busy.remove(&path);
            publish(&s, &tx);
        }
    }
}
