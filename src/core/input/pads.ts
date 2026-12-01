// Lectura de los mandos de juego conectados (Gamepad API) según sus asignaciones (bindings.ts).
//
// Un eje solo cuenta desde que se mueve: los que el aparato no tiene se quedan quietos (a veces en 1,
// como el deslizador de muchos joysticks en Chrome) y no deben mover nada, y una palanca de gas no se
// sabe dónde está hasta que llega su primer dato (antes de eso Chrome da 0 = medio gas). Lo mismo
// para la seta: hasta su primer dato sale 0, que leído como seta sería «abajo».

import { CTL, hatHas, isHatRest, padMap, type AxisId, type CtlId, type Src } from './bindings.ts'

interface Dev {
  /** valor de cada eje al conectarse */
  base: number[]
  /** el eje se ha movido alguna vez */
  seen: boolean[]
  /** mandos de pulsar que están abajo (para los flancos) */
  down: Set<CtlId>
}

const devs = new Map<string, Dev>()

if (typeof window !== 'undefined')
  window.addEventListener('gamepaddisconnected', (e) => devs.delete(`${e.gamepad.index}|${e.gamepad.id}`))

// ---------------------------------------------------------------------------
// Botones por encima del 32. La Gamepad API de Chromium (también la de WebView2) solo da los 32
// primeros, y hay joysticks con 128 (en el WINWING URSA MINOR el gatillo es el 37). La app de
// escritorio los lee por HID (src-tauri/src/hidpads.rs) y los manda por el WebSocket /pads; aquí se
// añaden al mando del navegador del mismo fabricante y producto. En el navegador no hay manera.
// ---------------------------------------------------------------------------

interface NativePad {
  buttons: number
  /** usos HID pulsados (1 = el primer botón) */
  down: Set<number>
}
/** por `vid:pid` (en decimal) */
const native = new Map<string, NativePad>()
let nativeVersion = 0
let nativeOn = false

function startNative(): void {
  nativeOn = true
  const open = () => {
    let ws: WebSocket
    try {
      ws = new WebSocket(`ws://${location.host}/pads`)
    } catch {
      return
    }
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(String(e.data)) as { pads?: { vid: number; pid: number; buttons: number; down: number[] }[] }
        native.clear()
        for (const p of msg.pads ?? []) native.set(`${p.vid}:${p.pid}`, { buttons: p.buttons, down: new Set(p.down) })
        nativeVersion++
      } catch {
        /* mensaje raro: se ignora */
      }
    }
    // (si se corta, otra vez dentro de un rato; una app antigua sin /pads, igual: no molesta)
    ws.onclose = () => {
      if (native.size) {
        native.clear()
        nativeVersion++
      }
      setTimeout(open, 4000)
    }
  }
  open()
}

/** Fabricante y producto del id de Chromium: «… (Vendor: 4098 Product: bc2a)» (hexadecimal). */
function vidPid(id: string): string | null {
  const m = /Vendor:\s*([0-9a-f]{1,4})\s+Product:\s*([0-9a-f]{1,4})/i.exec(id)
  return m ? `${parseInt(m[1], 16)}:${parseInt(m[2], 16)}` : null
}

const OFF: GamepadButton = { pressed: false, touched: false, value: 0 }
const ON: GamepadButton = { pressed: true, touched: true, value: 1 }
/** el mando del navegador con los botones que faltan, rehecho solo cuando cambia algo */
const merged = new Map<number, { id: string; ts: number; ver: number; out: Gamepad }>()

function withNative(gp: Gamepad): Gamepad {
  const key = vidPid(gp.id)
  const n = key ? native.get(key) : undefined
  if (!n || n.buttons <= gp.buttons.length) return gp
  // (Chromium da un objeto nuevo en cada llamada; con la misma marca de tiempo los datos son los mismos)
  const c = merged.get(gp.index)
  if (c && c.id === gp.id && c.ts === gp.timestamp && c.ver === nativeVersion) return c.out
  const buttons: GamepadButton[] = [...gp.buttons]
  for (let i = gp.buttons.length; i < n.buttons; i++) buttons.push(n.down.has(i + 1) ? ON : OFF)
  const out = {
    id: gp.id,
    index: gp.index,
    mapping: gp.mapping,
    connected: gp.connected,
    timestamp: gp.timestamp,
    axes: gp.axes,
    buttons,
    vibrationActuator: gp.vibrationActuator,
  } as unknown as Gamepad
  merged.set(gp.index, { id: gp.id, ts: gp.timestamp, ver: nativeVersion, out })
  return out
}

/** Mandos conectados (en la app de escritorio, con sus botones por encima del 32). */
export function connectedPads(): Gamepad[] {
  const out: Gamepad[] = []
  for (const gp of navigator.getGamepads?.() ?? []) {
    if (!gp || !gp.connected) continue
    // (la app de escritorio lo deja en window.__AUTOGIRO_APP__; solo si hay un joystick de los de 32)
    if (!nativeOn && gp.buttons.length >= 32 && (window as Window & { __AUTOGIRO_APP__?: unknown }).__AUTOGIRO_APP__) startNative()
    out.push(nativeOn ? withNative(gp) : gp)
  }
  return out
}

function dev(gp: Gamepad): Dev {
  const key = `${gp.index}|${gp.id}`
  let d = devs.get(key)
  if (!d) devs.set(key, (d = { base: [...gp.axes], seen: gp.axes.map(() => false), down: new Set() }))
  for (let i = 0; i < gp.axes.length; i++) {
    if (d.seen[i]) continue
    if (d.base[i] === undefined) d.base[i] = gp.axes[i]
    if (Math.abs(gp.axes[i] - d.base[i]) > 0.08) d.seen[i] = true
  }
  return d
}

/** El eje se ha movido desde que se conectó el mando. */
export function axisSeen(gp: Gamepad, i: number): boolean {
  return dev(gp).seen[i] ?? false
}

/** Valor del eje al conectarse el mando. */
export function axisBase(gp: Gamepad, i: number): number {
  return dev(gp).base[i] ?? 0
}

/**
 * Valor de un origen: −1…1 para un eje entero (con su inversión), 0…1 para el resto. NaN si es un eje
 * que aún no se ha movido.
 */
export function srcRaw(gp: Gamepad, s: Src, d: Dev = dev(gp)): number {
  if (s.k === 'btn') {
    const b = gp.buttons[s.i]
    return b ? Math.max(b.value, b.pressed ? 1 : 0) : 0
  }
  if (!d.seen[s.i]) return NaN
  const v = gp.axes[s.i] ?? 0
  if (s.k === 'hat') return hatHas(v, s.d) ? 1 : 0
  if (isHatRest(v)) return 0
  if (s.k === 'axis') return Math.max(-1, Math.min(1, s.inv ? -v : v))
  return Math.max(0, Math.min(1, v * s.s))
}

export interface PadFrame {
  /** ejes con valor: los de dos sentidos −1…1 (zona muerta ya quitada), los de uno 0…1 */
  axes: Partial<Record<AxisId, number>>
  /** el eje viene de un mando tipo Xbox (stick con muelle: lleva curva y se suma a la palanca retenida) */
  std: Partial<Record<AxisId, boolean>>
  /** valor 0…1 de cada mando de mantener o de pulsar que esté pulsado */
  hold: Partial<Record<CtlId, number>>
  /** mandos de pulsar que se acaban de pulsar */
  edges: CtlId[]
  /** mandos de juego conectados */
  count: number
}

/** zona muerta de cada eje en un joystick (en un mando tipo Xbox, 0,06 en todos) */
const DZ: Partial<Record<AxisId, number>> = { pitch: 0.03, roll: 0.03, yaw: 0.08, lookX: 0.12, lookY: 0.12 }

const dead = (v: number, dz: number) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz))

/** Lee todos los mandos conectados. Lleva la cuenta de los flancos: una sola llamada por fotograma. */
export function readPads(): PadFrame {
  const f: PadFrame = { axes: {}, std: {}, hold: {}, edges: [], count: 0 }
  for (const gp of connectedPads()) {
    f.count++
    const d = dev(gp)
    const map = padMap(gp)
    const std = gp.mapping === 'standard'
    for (const id of Object.keys(map) as CtlId[]) {
      const s = map[id]
      const def = CTL[id]
      if (!s || !def) continue
      const raw = srcRaw(gp, s, d)
      if (def.kind === 'axis2') {
        if (s.k !== 'axis' || Number.isNaN(raw)) continue
        const v = dead(raw, std ? 0.06 : (DZ[id as AxisId] ?? 0.05))
        const prev = f.axes[id as AxisId]
        if (prev === undefined || Math.abs(v) > Math.abs(prev)) {
          f.axes[id as AxisId] = v
          f.std[id as AxisId] = std
        }
      } else if (def.kind === 'axis1') {
        if (Number.isNaN(raw)) continue
        let v = s.k === 'axis' ? (raw + 1) / 2 : raw
        v = v < 0.02 ? 0 : v > 0.98 ? 1 : v
        f.axes[id as AxisId] = Math.max(f.axes[id as AxisId] ?? 0, v)
        f.std[id as AxisId] = std
      } else {
        const v = Number.isNaN(raw) ? 0 : raw
        // (con algo de holgura: un medio eje que tiembla en el umbral no pulsa y suelta sin parar)
        const was = d.down.has(id)
        const on = v > 0.5 || (was && v > 0.35)
        if (v > 0.05) f.hold[id] = Math.max(f.hold[id] ?? 0, s.k === 'btn' || s.k === 'hat' ? v : on ? 1 : 0)
        if (on && !was && def.kind === 'press' && !f.edges.includes(id)) f.edges.push(id)
        if (on) d.down.add(id)
        else d.down.delete(id)
      }
    }
  }
  return f
}

/** Valor 0…1 de un mando de mantener en los mandos de juego (sin tocar los flancos de readPads). */
export function padValue(id: CtlId): number {
  let best = 0
  for (const gp of connectedPads()) {
    const s = padMap(gp)[id]
    if (!s) continue
    const v = srcRaw(gp, s)
    if (v > best) best = v
  }
  return best
}
