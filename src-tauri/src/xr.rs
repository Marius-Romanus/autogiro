//! Realidad virtual en la app de Windows: con qué programa del visor (runtime de OpenXR) se abre.
//!
//! WebXR en WebView2, igual que en Chrome y Edge, llega al visor por el runtime de OpenXR *activo*
//! del sistema (`HKLM\SOFTWARE\Khronos\OpenXR\1` → `ActiveRuntime`). Con unas Quest por Link o
//! Air Link el que sirve es el de Meta, pero SteamVR se pone como activo al instalarlo, y entonces
//! el juego decía que no había visor (pasaba en el equipo de desarrollo: Quest 2 por Air Link con
//! SteamVR activo; con el de Meta, la sesión abre a la primera).
//!
//! El cargador de OpenXR de Chromium respeta la variable `XR_RUNTIME_JSON` y el proceso de
//! realidad virtual de WebView2 la hereda de la app, así que aquí se elige sin tocar nada del
//! sistema:
//!
//! - «auto» (lo de fábrica): si el activo es SteamVR y está el de Meta, el de Meta (unas Quest con
//!   Meta Horizon Link instalado). En cualquier otro caso (Virtual Desktop, Pimax, Varjo…), el activo.
//! - En Ajustes › Gráficos › Realidad virtual se puede elegir otro (solo sale si hay más de uno).
//!   Se guarda en `xr-runtime.txt` en la carpeta de configuración de la app y la app se reinicia:
//!   la variable solo cuenta al arrancar WebView2.
//!
//! Si el jugador ya trae `XR_RUNTIME_JSON` puesta, se respeta.

use std::path::PathBuf;

use serde_json::{json, Value};
use tauri::{AppHandle, Manager, Runtime as TauriRuntime};

const PREF_FILE: &str = "xr-runtime.txt";
const ENV: &str = "XR_RUNTIME_JSON";
/// Marca que `XR_RUNTIME_JSON` la puso la app y no el jugador: al reiniciarse (cambio de runtime,
/// actualización) el proceso nuevo hereda el entorno del viejo y tiene que volver a elegir.
const OURS: &str = "AUTOGIRO_XR_RUNTIME_SET";

/// Un runtime de OpenXR instalado.
struct XrRuntime {
    /// `meta`, `steamvr`, `vd`, `wmr` o el nombre del manifiesto
    id: String,
    name: String,
    manifest: PathBuf,
}

/// Nombre que entiende el jugador, a partir del manifiesto.
fn describe(manifest: PathBuf) -> XrRuntime {
    let path = manifest.to_string_lossy().to_lowercase();
    let file = manifest.file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
    let (id, name) = if path.contains("oculus") {
        ("meta".to_string(), "Meta Horizon Link".to_string())
    } else if path.contains("steamxr") || path.contains("steamvr") {
        ("steamvr".to_string(), "SteamVR".to_string())
    } else if path.contains("virtualdesktop") {
        ("vd".to_string(), "Virtual Desktop".to_string())
    } else if path.contains("mixedreality") {
        ("wmr".to_string(), "Windows Mixed Reality".to_string())
    } else {
        // el nombre que da el propio manifiesto: {"runtime": {"name": "…"}}
        let name = std::fs::read_to_string(&manifest)
            .ok()
            .and_then(|s| serde_json::from_str::<Value>(&s).ok())
            .and_then(|v| v["runtime"]["name"].as_str().map(str::to_string))
            .filter(|n| !n.trim().is_empty())
            .unwrap_or_else(|| file.clone());
        (file.to_lowercase(), name)
    };
    XrRuntime { id, name, manifest }
}

/// Runtime activo y los instalados (con su manifiesto en el disco), sin repetir.
fn installed() -> (Option<String>, Vec<XrRuntime>) {
    let (active, available) = registry();
    let active = active.filter(|p| p.is_file()).map(describe);
    let active_id = active.as_ref().map(|r| r.id.clone());
    let mut list: Vec<XrRuntime> = active.into_iter().collect();
    for path in available {
        if path.is_file() {
            let rt = describe(path);
            if !list.iter().any(|r| r.id == rt.id) {
                list.push(rt);
            }
        }
    }
    (active_id, list)
}

#[cfg(windows)]
fn registry() -> (Option<PathBuf>, Vec<PathBuf>) {
    let Ok(key) = windows_registry::LOCAL_MACHINE.open(r"SOFTWARE\Khronos\OpenXR\1") else {
        return (None, Vec::new());
    };
    let active = key.get_string("ActiveRuntime").ok().filter(|s| !s.is_empty()).map(PathBuf::from);
    let mut available = Vec::new();
    if let Ok(sub) = key.open("AvailableRuntimes") {
        if let Ok(values) = sub.values() {
            // nombre = ruta del manifiesto; valor 0 = habilitado
            for (path, value) in values {
                if u32::try_from(value).map(|v| v == 0).unwrap_or(true) {
                    available.push(PathBuf::from(path));
                }
            }
        }
    }
    (active, available)
}

#[cfg(not(windows))]
fn registry() -> (Option<PathBuf>, Vec<PathBuf>) {
    (None, Vec::new())
}

fn pref_path<R: TauriRuntime>(app: &AppHandle<R>) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join(PREF_FILE))
}

/// Antes de crear la ventana: elige el runtime (pone `XR_RUNTIME_JSON` si no es el activo) y
/// devuelve lo que enseña la página en Ajustes (`window.__AUTOGIRO_APP__.xr`).
pub fn setup<R: TauriRuntime>(app: &AppHandle<R>) -> Value {
    let (active, list) = installed();
    let choice = pref_path(app)
        .and_then(|p| std::fs::read_to_string(p).ok())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "auto".to_string());
    let has = |id: &str| list.iter().any(|r| r.id == id);
    // (aún no hay ventana ni WebView2, y el entorno de Windows admite cambios desde cualquier hilo)
    if std::env::var_os(OURS).is_some() {
        std::env::remove_var(ENV);
        std::env::remove_var(OURS);
    }
    let external = std::env::var_os(ENV).is_some();
    let using = if external {
        std::env::var_os(ENV).map(|p| describe(PathBuf::from(p)).id)
    } else if choice != "auto" && has(&choice) {
        Some(choice.clone())
    } else if active.as_deref() == Some("steamvr") && has("meta") {
        Some("meta".to_string())
    } else {
        active.clone()
    };
    if !external && using.is_some() && using != active {
        if let Some(rt) = list.iter().find(|r| Some(&r.id) == using.as_ref()) {
            // el proceso del navegador de WebView2 nacerá con la ventana y la heredará
            std::env::set_var(ENV, &rt.manifest);
            std::env::set_var(OURS, "1");
        }
    }
    json!({
        "runtimes": list.iter().map(|r| json!({ "id": r.id, "name": r.name })).collect::<Vec<_>>(),
        "active": active,
        "using": using,
        "choice": choice,
        "fixed": external,
    })
}

/// Desde Ajustes: guarda el runtime elegido y reinicia la app para que WebView2 lo use.
#[tauri::command]
pub fn xr_runtime<R: TauriRuntime>(app: AppHandle<R>, id: String) -> Result<(), String> {
    let (_, list) = installed();
    if id != "auto" && !list.iter().any(|r| r.id == id) {
        return Err(format!("runtime desconocido: {id}"));
    }
    let path = pref_path(&app).ok_or("sin carpeta de configuración")?;
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(&path, &id).map_err(|e| e.to_string())?;
    app.restart()
}
