// Asignaciones de los mandos: qué tecla y qué botón, eje o seta de cada mando de juego hace cada cosa.
//
// - Teclado: hasta tres teclas por mando, por código físico (`KeyboardEvent.code`: la W es la W en
//   cualquier distribución). Solo se guardan los mandos que el jugador cambia; el resto sigue a los
//   de por defecto de CONTROLS, así que si cambian en una versión nueva le llegan.
// - Mandos de juego (Gamepad API): un perfil por aparato (`Gamepad.id`). Mientras no se toca, sale de
//   defaultPadMap (mando tipo Xbox con mapping 'standard' o joystick genérico); al cambiar algo se
//   guarda entero.
// - Chrome en Windows da a los joysticks genéricos diez ejes en casillas fijas por uso HID (0 X, 1 Y,
//   2 Z, 3 Rx, 4 Ry, 5 Rz, 6 deslizador, 7 dial, 8 rueda, 9 seta); los que el aparato no tiene se
//   quedan quietos (a veces en 1). La seta (hat) llega como un eje: −1…1 en pasos de 2/7 según la
//   dirección (−1 arriba, luego en el sentido de las agujas del reloj) y más de 1 en reposo.
// La lectura de los mandos está en pads.ts; la pantalla para cambiarlos, en menu/controlsMenu.ts.

import { getLang, setKeyResolver } from '../i18n.ts'
import type { Settings } from '../config.ts'

/** ejes: dos sentidos (palanca, pedales, mirar) o uno (gas, freno) */
export type AxisId = 'pitch' | 'roll' | 'yaw' | 'throttle' | 'brake' | 'lookX' | 'lookY'
/** mientras se mantiene */
export type HoldId =
  | 'stickFwd'
  | 'stickBack'
  | 'stickLeft'
  | 'stickRight'
  | 'center'
  | 'fine'
  | 'yawLeft'
  | 'yawRight'
  | 'throttleUp'
  | 'throttleDown'
  | 'trimDown'
  | 'trimUp'
  | 'prerotator'
  | 'brakes'
  | 'lookUp'
  | 'lookDown'
  | 'lookLeft'
  | 'lookRight'
  | 'ptt'
/** al pulsar (una vez) */
export type PressId =
  | 'camera'
  | 'cameraBack'
  | 'reset'
  | 'pause'
  | 'help'
  | 'rotorBrake'
  | 'engine'
  | 'hud'
  | 'mouseStick'
  | 'parkBrake'
  | 'zoomIn'
  | 'zoomOut'
  | 'lights'
  | 'guide'
  | 'spray'
  | 'gear'
  | 'telemetry'
  | 'failure'
  | 'vrCenter'
  | 'tags'
  | 'replay'
export type CtlId = AxisId | HoldId | PressId

export type CtlKind = 'axis2' | 'axis1' | 'hold' | 'press'
export type CtlGroup = 'stick' | 'power' | 'brakes' | 'aircraft' | 'view' | 'game'

export interface CtlDef {
  id: CtlId
  kind: CtlKind
  group: CtlGroup
  /** teclas por defecto (códigos) */
  keys: string[]
  /** la tecla no se puede quitar (Esc abre el menú siempre) */
  fixed?: boolean
  /** la tecla la atiende otro módulo (radio, multijugador, repetición), no Input */
  ext?: boolean
}

/** Origen de un mando en un mando de juego. */
export type Src =
  /** eje entero (−1…1); `inv` le da la vuelta */
  | { k: 'axis'; i: number; inv?: boolean }
  /** medio eje usado como botón o como eje de un sentido: s = +1 la mitad positiva */
  | { k: 'half'; i: number; s: 1 | -1 }
  /** botón (valor 0…1: los gatillos de un mando tipo Xbox son analógicos) */
  | { k: 'btn'; i: number }
  /** una dirección de la seta (que Chrome da como eje): 0 arriba, 2 derecha, 4 abajo, 6 izquierda */
  | { k: 'hat'; i: number; d: 0 | 2 | 4 | 6 }

export type PadMap = Partial<Record<CtlId, Src>>

/** Lo justo de un Gamepad para sacar su perfil (en las pruebas se usan objetos sueltos). */
export interface PadLike {
  id: string
  mapping: string
  axes: readonly number[]
  buttons: ArrayLike<unknown>
}

const k = (id: CtlId, kind: CtlKind, group: CtlGroup, keys: string[], extra: Partial<CtlDef> = {}): CtlDef => ({ id, kind, group, keys, ...extra })

/**
 * Todos los mandos, en el orden de la pantalla de Mandos y de la ayuda (F1).
 * Teclas: los mandos de vuelo van por posición (WASD con la mano izquierda: palanca, Q/E pedales,
 * R/F gas, Y/H compensador, la columna de al lado); el resto, por su inicial (P prerrotador, L luces,
 * C cámara, M motor, I instrumentos, V vista atrás, B freno de rotor, T tren, G guía) y O el freno de
 * parking junto a la P (prerrotar y soltar el freno para despegar). Hasta el 30-11-2026 el
 * compensador iba en T/G, el tren en Y, la guía en J y la ayuda también en H.
 */
export const CONTROLS: CtlDef[] = [
  // palanca y pedales
  k('pitch', 'axis2', 'stick', []),
  k('stickFwd', 'hold', 'stick', ['KeyW', 'ArrowUp']),
  k('stickBack', 'hold', 'stick', ['KeyS', 'ArrowDown']),
  k('roll', 'axis2', 'stick', []),
  k('stickLeft', 'hold', 'stick', ['KeyA', 'ArrowLeft']),
  k('stickRight', 'hold', 'stick', ['KeyD', 'ArrowRight']),
  k('center', 'hold', 'stick', ['Home', 'Numpad5']),
  k('fine', 'hold', 'stick', ['ShiftRight', 'AltLeft']),
  k('yaw', 'axis2', 'stick', []),
  k('yawLeft', 'hold', 'stick', ['KeyQ', 'KeyZ']),
  k('yawRight', 'hold', 'stick', ['KeyE', 'KeyX']),
  k('trimDown', 'hold', 'stick', ['KeyY']),
  k('trimUp', 'hold', 'stick', ['KeyH']),
  // motor, gas y rotor
  k('throttle', 'axis1', 'power', []),
  k('throttleUp', 'hold', 'power', ['KeyR', 'PageUp']),
  k('throttleDown', 'hold', 'power', ['KeyF', 'PageDown']),
  k('engine', 'press', 'power', ['KeyM']),
  k('prerotator', 'hold', 'power', ['KeyP']),
  k('rotorBrake', 'press', 'power', ['KeyB']),
  k('failure', 'press', 'power', ['F2']),
  // frenos
  k('brake', 'axis1', 'brakes', []),
  k('brakes', 'hold', 'brakes', ['Space']),
  k('parkBrake', 'press', 'brakes', ['KeyO']),
  // aparato
  k('lights', 'press', 'aircraft', ['KeyL']),
  k('gear', 'press', 'aircraft', ['KeyT']),
  k('spray', 'press', 'aircraft', ['KeyU']),
  // cámara y vista
  k('camera', 'press', 'view', ['KeyC']),
  k('cameraBack', 'press', 'view', ['KeyV']),
  k('lookX', 'axis2', 'view', []),
  k('lookY', 'axis2', 'view', []),
  k('lookLeft', 'hold', 'view', []),
  k('lookRight', 'hold', 'view', []),
  k('lookUp', 'hold', 'view', []),
  k('lookDown', 'hold', 'view', []),
  k('zoomIn', 'press', 'view', ['Equal', 'NumpadAdd']),
  k('zoomOut', 'press', 'view', ['Minus', 'NumpadSubtract']),
  k('hud', 'press', 'view', ['KeyI']),
  k('mouseStick', 'press', 'view', ['KeyK']),
  // radio y juego
  k('ptt', 'hold', 'game', ['Backquote'], { ext: true }),
  k('tags', 'press', 'game', ['Tab'], { ext: true }),
  k('guide', 'press', 'game', ['KeyG']),
  k('help', 'press', 'game', ['F1']),
  k('replay', 'press', 'game', ['F4'], { ext: true }),
  k('telemetry', 'press', 'game', ['F3']),
  k('reset', 'press', 'game', ['Backspace']),
  k('vrCenter', 'press', 'game', ['F8']),
  k('pause', 'press', 'game', ['Escape'], { fixed: true }),
]

export const CTL: Record<CtlId, CtlDef> = Object.fromEntries(CONTROLS.map((c) => [c.id, c])) as Record<CtlId, CtlDef>
export const GROUPS: CtlGroup[] = ['stick', 'power', 'brakes', 'aircraft', 'view', 'game']
/** teclas que se pueden poner a cada mando */
export const MAX_KEYS = 3

export const isAxis = (id: CtlId): id is AxisId => CTL[id].kind === 'axis2' || CTL[id].kind === 'axis1'

// `{key:gear}` en un texto = la tecla que lleve ahora ese mando (desde que se carga este módulo)
setKeyResolver((id) => (id in CTL ? keyHint(id as CtlId) : id))

// ---------------------------------------------------------------------------
// Almacenamiento
// ---------------------------------------------------------------------------

const STORE = 'autogiro.controls.v1'

interface Stored {
  keys: Partial<Record<CtlId, string[]>>
  /** perfil de cada mando tocado por el jugador (null = quitado a propósito) */
  pads: Record<string, Partial<Record<CtlId, Src | null>>>
}

let stored: Stored = load()
let legacy: { pitch: number; roll: number; yaw: number; throttle: number; invThrottle: boolean } | null = null
/** botón de radio elegido en la versión anterior (Ajustes › Joystick), −1 = ninguno */
let legacyPtt = -1
const listeners = new Set<() => void>()
let version = 0

function load(): Stored {
  try {
    const raw = localStorage.getItem(STORE)
    if (raw) {
      const s = JSON.parse(raw) as Partial<Stored>
      return { keys: s.keys ?? {}, pads: s.pads ?? {} }
    }
  } catch {
    /* sin almacenamiento */
  }
  return { keys: {}, pads: {} }
}

function save(): void {
  version++
  keyIndex = null
  try {
    localStorage.setItem(STORE, JSON.stringify(stored))
  } catch {
    /* sin almacenamiento */
  }
  for (const fn of listeners) fn()
}

/** Cambia cada vez que cambia una asignación (para repintar solo cuando hace falta). */
export function bindingsVersion(): number {
  return version
}

export function onBindingsChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/**
 * Lee lo de la versión anterior: ejes del joystick elegidos a mano en Ajustes (si no eran los de
 * siempre) y el botón de radio del mando. Solo sirve para los mandos que aún no tienen perfil.
 */
export function initBindings(s: Settings): void {
  const old = s as Settings & { axisPitch?: number; axisRoll?: number; axisYaw?: number; axisThrottle?: number; invertThrottle?: boolean }
  const changed = old.axisPitch !== 1 || old.axisRoll !== 0 || old.axisYaw !== 2 || old.axisThrottle !== 3 || old.invertThrottle !== true
  if (changed && Number.isInteger(old.axisPitch) && Number.isInteger(old.axisRoll))
    legacy = { pitch: old.axisPitch!, roll: old.axisRoll!, yaw: old.axisYaw ?? -1, throttle: old.axisThrottle ?? -1, invThrottle: old.invertThrottle !== false }
  try {
    const r = JSON.parse(localStorage.getItem('autogiro.radio.v1') ?? 'null') as { padButton?: number } | null
    if (r && Number.isInteger(r.padButton) && r.padButton! >= 0) legacyPtt = r.padButton!
  } catch {
    /* nada */
  }
  detectLayout()
}

// ---------------------------------------------------------------------------
// Teclado
// ---------------------------------------------------------------------------

/** + y − según la distribución del teclado (en el español están en BracketRight y Slash) */
const layoutDefaults: Partial<Record<CtlId, string[]>> = {}
let layoutMap: Map<string, string> | null = null

function detectLayout(): void {
  const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<Map<string, string>> } }).keyboard
  kb?.getLayoutMap?.()
    .then((m) => {
      layoutMap = m
      const find = (ch: string) => [...m.entries()].find(([code, v]) => v === ch && !code.startsWith('Numpad'))?.[0]
      const plus = find('+')
      const minus = find('-')
      if (plus && plus !== 'Equal') layoutDefaults.zoomIn = [plus, 'NumpadAdd']
      if (minus && minus !== 'Minus') layoutDefaults.zoomOut = [minus, 'NumpadSubtract']
      keyIndex = null
      version++
      for (const fn of listeners) fn()
    })
    .catch(() => {})
}

export function defaultKeys(id: CtlId): string[] {
  return layoutDefaults[id] ?? CTL[id].keys
}

/** Teclas de un mando (las del jugador o las de por defecto). */
export function keysOf(id: CtlId): string[] {
  return stored.keys[id] ?? defaultKeys(id)
}

let keyIndex: Map<string, CtlId[]> | null = null

/** Mandos que lleva una tecla. */
export function keyCtls(code: string): CtlId[] {
  if (!keyIndex) {
    keyIndex = new Map()
    for (const c of CONTROLS)
      for (const kc of keysOf(c.id)) {
        const l = keyIndex.get(kc)
        if (l) l.push(c.id)
        else keyIndex.set(kc, [c.id])
      }
  }
  return keyIndex.get(code) ?? []
}

export function keyIs(id: CtlId, code: string): boolean {
  return keysOf(id).includes(code)
}

/**
 * Pone una tecla en el hueco `slot` de un mando (o la añade al final). Se quita de los demás mandos
 * que la tuvieran; devuelve cuáles eran.
 */
export function setKey(id: CtlId, slot: number, code: string): CtlId[] {
  const lost: CtlId[] = []
  for (const c of CONTROLS) {
    if (c.id === id || !keysOf(c.id).includes(code)) continue
    if (c.fixed) continue
    stored.keys[c.id] = keysOf(c.id).filter((x) => x !== code)
    lost.push(c.id)
  }
  const list = keysOf(id).filter((x) => x !== code)
  if (CTL[id].fixed && slot === 0) slot = list.length // la fija no se sustituye
  if (slot < list.length) list[slot] = code
  else list.push(code)
  stored.keys[id] = list.slice(0, MAX_KEYS)
  tidyKeys()
  save()
  return lost
}

/** Quita una tecla de un mando. */
export function removeKey(id: CtlId, code: string): void {
  if (CTL[id].fixed && defaultKeys(id).includes(code)) return
  stored.keys[id] = keysOf(id).filter((x) => x !== code)
  tidyKeys()
  save()
}

/** Las asignaciones que han vuelto a ser las de por defecto no se guardan. */
function tidyKeys(): void {
  for (const id of Object.keys(stored.keys) as CtlId[]) {
    const a = stored.keys[id]!
    const d = defaultKeys(id)
    if (a.length === d.length && a.every((x, i) => x === d[i])) delete stored.keys[id]
  }
}

export function resetKeys(): void {
  stored.keys = {}
  save()
}

export function keysCustomized(): boolean {
  return Object.keys(stored.keys).length > 0
}

const KEY_NAMES_ES: Record<string, string> = {
  Space: 'Espacio',
  Backspace: 'Retroceso',
  Escape: 'Esc',
  Enter: 'Intro',
  NumpadEnter: 'Intro (num.)',
  Tab: 'Tab',
  Home: 'Inicio',
  End: 'Fin',
  PageUp: 'Re Pág',
  PageDown: 'Av Pág',
  Insert: 'Insert',
  Delete: 'Supr',
  ShiftLeft: 'Mayús izq.',
  ShiftRight: 'Mayús dcha.',
  ControlLeft: 'Ctrl izq.',
  ControlRight: 'Ctrl dcha.',
  AltLeft: 'Alt',
  AltRight: 'Alt Gr',
  MetaLeft: 'Win',
  MetaRight: 'Win dcha.',
  CapsLock: 'Bloq Mayús',
  ContextMenu: 'Menú',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  NumpadAdd: '+ (num.)',
  NumpadSubtract: '− (num.)',
  NumpadMultiply: '× (num.)',
  NumpadDivide: '/ (num.)',
  NumpadDecimal: ', (num.)',
}
const KEY_NAMES_EN: Record<string, string> = {
  Space: 'Space',
  Backspace: 'Backspace',
  Escape: 'Esc',
  Enter: 'Enter',
  NumpadEnter: 'Num Enter',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  Delete: 'Del',
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Left Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Alt',
  AltRight: 'AltGr',
  MetaLeft: 'Win',
  MetaRight: 'Right Win',
  CapsLock: 'Caps Lock',
  ContextMenu: 'Menu',
  NumpadAdd: 'Num +',
  NumpadSubtract: 'Num −',
  NumpadMultiply: 'Num ×',
  NumpadDivide: 'Num /',
  NumpadDecimal: 'Num .',
}
/** rótulo en un teclado de EE. UU. de las teclas de signos (sin mapa de teclado) */
const US_SIGNS: Record<string, string> = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  IntlBackslash: '<',
}

/** Nombre de una tecla como la rotula el teclado del jugador. */
export function keyLabel(code: string): string {
  const es = getLang() === 'es'
  const named = (es ? KEY_NAMES_ES : KEY_NAMES_EN)[code] ?? KEY_NAMES_ES[code]
  if (named && !/^Arrow/.test(code)) return named
  if (/^Arrow/.test(code)) return KEY_NAMES_ES[code]
  const m = layoutMap?.get(code)
  if (m && m.trim()) return m.length === 1 ? m.toUpperCase() : m
  if (/^Key[A-Z]$/.test(code)) return code.slice(3)
  if (/^Digit\d$/.test(code)) return code.slice(5)
  if (/^Numpad\d$/.test(code)) return es ? `${code.slice(6)} (num.)` : `Num ${code.slice(6)}`
  if (/^F\d+$/.test(code)) return code
  if (code === 'Backquote' && es && !layoutMap) return 'º'
  return US_SIGNS[code] ?? code
}

/** Primera tecla de un mando, rotulada (para textos como «mantén º para hablar»). */
export function keyHint(id: CtlId): string {
  const c = keysOf(id)[0]
  return c ? keyLabel(c) : '—'
}

// ---------------------------------------------------------------------------
// Mandos de juego
// ---------------------------------------------------------------------------

/** El eje está en reposo como seta (Chrome la da como eje: >1 sin pulsar). */
export const isHatRest = (v: number): boolean => v > 1.05 || v < -1.05

/** Dirección de una seta (0 arriba … 7 arriba-izquierda) o −1 sin pulsar. */
export function hatDir(v: number): number {
  if (isHatRest(v)) return -1
  return ((Math.round(((v + 1) * 7) / 2) % 8) + 8) % 8
}

/** ¿La seta apunta hacia `d` (0, 2, 4, 6)? Las diagonales cuentan para los dos lados. */
export function hatHas(v: number, d: number): boolean {
  const h = hatDir(v)
  if (h < 0) return false
  const diff = (h - d + 8) % 8
  return diff === 0 || diff === 1 || diff === 7
}

/** Perfil por defecto de un mando que el jugador aún no ha tocado. */
export function defaultPadMap(gp: PadLike): PadMap {
  const nb = gp.buttons.length
  const na = gp.axes.length
  const btn = (i: number): Src | undefined => (i < nb ? { k: 'btn', i } : undefined)
  const ax = (i: number, inv = false): Src | undefined => (i >= 0 && i < na ? { k: 'axis', i, inv } : undefined)
  const ptt = legacyPtt >= 0 && legacyPtt < nb ? legacyPtt : 2
  if (gp.mapping === 'standard') {
    // mando tipo Xbox: stick izquierdo = palanca, stick derecho = pedales, gatillos = gas
    return clean({
      roll: ax(0),
      pitch: ax(1),
      yaw: ax(2),
      prerotator: btn(0), // A
      brakes: btn(1), // B
      ptt: btn(ptt), // X
      parkBrake: btn(3), // Y
      trimDown: btn(4), // LB
      trimUp: btn(5), // RB
      throttleDown: btn(6), // LT
      throttleUp: btn(7), // RT
      camera: btn(8), // View
      pause: btn(9), // Menu
      cameraBack: btn(10), // L3
      lights: btn(11), // R3
      lookUp: btn(12),
      lookDown: btn(13),
      lookLeft: btn(14),
      lookRight: btn(15),
    })
  }
  // joystick genérico: X/Y la palanca, el giro del puño (Rz) los pedales y el deslizador el gas
  const L = legacy
  const map: PadMap = {
    roll: ax(L ? L.roll : 0),
    pitch: ax(L ? L.pitch : 1),
    yaw: ax(L ? L.yaw : na >= 6 ? 5 : 2),
    throttle: ax(L ? L.throttle : na >= 7 ? 6 : 3, L ? L.invThrottle : true),
    brakes: btn(0), // el gatillo
    prerotator: btn(1),
    ptt: btn(ptt),
  }
  // la primera seta, para mirar alrededor
  const hat = gp.axes.findIndex((v) => isHatRest(v))
  if (hat >= 0) {
    map.lookUp = { k: 'hat', i: hat, d: 0 }
    map.lookRight = { k: 'hat', i: hat, d: 2 }
    map.lookDown = { k: 'hat', i: hat, d: 4 }
    map.lookLeft = { k: 'hat', i: hat, d: 6 }
    for (const id of ['roll', 'pitch', 'yaw', 'throttle'] as const) if (map[id]?.k === 'axis' && map[id]!.i === hat) delete map[id]
  }
  return clean(map)
}

function clean(m: PadMap): PadMap {
  for (const id of Object.keys(m) as CtlId[]) if (!m[id]) delete m[id]
  return m
}

const defaults = new Map<string, PadMap>()

/** Perfil de un mando: el guardado o el de por defecto. */
export function padMap(gp: PadLike): PadMap {
  const s = stored.pads[gp.id]
  if (s) return s as PadMap
  let d = defaults.get(gp.id)
  if (!d) defaults.set(gp.id, (d = defaultPadMap(gp)))
  return d
}

/** El jugador ha cambiado algo de este mando. */
export function padCustomized(id: string): boolean {
  return id in stored.pads
}

export const srcEquals = (a: Src | null | undefined, b: Src | null | undefined): boolean =>
  !!a && !!b && a.k === b.k && a.i === b.i && (a.k !== 'half' || a.s === (b as typeof a).s) && (a.k !== 'hat' || a.d === (b as typeof a).d)

/** Dos orígenes chocan si comparten botón o eje (un eje entero choca con sus mitades). */
function srcClash(a: Src, b: Src): boolean {
  if (a.k === 'btn' || b.k === 'btn') return a.k === b.k && a.i === b.i
  if (a.k === 'hat' || b.k === 'hat') return srcEquals(a, b)
  if (a.k === 'axis' || b.k === 'axis') return a.i === b.i
  return srcEquals(a, b)
}

/**
 * Asigna (o quita, con null) el origen de un mando en un mando de juego. Lo que usara ese mismo
 * botón o eje se queda sin él; devuelve qué mandos eran.
 */
export function setPadSrc(gp: PadLike, id: CtlId, src: Src | null): CtlId[] {
  const map: Partial<Record<CtlId, Src | null>> = { ...padMap(gp) }
  const lost: CtlId[] = []
  if (src)
    for (const c of Object.keys(map) as CtlId[]) {
      const o = map[c]
      if (c !== id && o && srcClash(o, src)) {
        delete map[c]
        lost.push(c)
      }
    }
  if (src) map[id] = src
  else delete map[id]
  stored.pads[gp.id] = map
  save()
  return lost
}

/** Vuelve un mando a sus asignaciones de por defecto. */
export function resetPad(id: string): void {
  delete stored.pads[id]
  save()
}

/** Nombre del mando sin la coletilla de fabricante y producto que añade Chrome. */
export function padName(gp: { id: string }): string {
  const n = gp.id
    .replace(/\s*\((?:STANDARD GAMEPAD\s*)?Vendor:[^)]*\)\s*/i, ' ')
    .replace(/\s*\(STANDARD GAMEPAD\)\s*/i, ' ')
    .replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '')
    .trim()
  return n || gp.id
}

const STD_BTN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→', 'Xbox']
const STD_AXIS_ES = ['Stick izq. ↔', 'Stick izq. ↕', 'Stick dcho. ↔', 'Stick dcho. ↕']
const STD_AXIS_EN = ['Left stick ↔', 'Left stick ↕', 'Right stick ↔', 'Right stick ↕']
const HAT_ARROW = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']

/** Nombre de un botón del mando (1, 2… como en el panel de Windows; A, B, LB… en uno tipo Xbox). */
export function buttonName(gp: { mapping: string }, i: number): string {
  const es = getLang() === 'es'
  if (gp.mapping === 'standard' && i < STD_BTN.length) {
    const n = STD_BTN[i]
    return i >= 12 && i <= 15 ? `${es ? 'Cruceta' : 'D-pad'} ${n}` : n
  }
  return `${es ? 'Botón' : 'Button'} ${i + 1}`
}

export function axisName(gp: { mapping: string }, i: number): string {
  const es = getLang() === 'es'
  if (gp.mapping === 'standard' && i < 4) return (es ? STD_AXIS_ES : STD_AXIS_EN)[i]
  return `${es ? 'Eje' : 'Axis'} ${i + 1}`
}

export function hatName(i: number, hats: number): string {
  const es = getLang() === 'es'
  const n = es ? 'Seta' : 'Hat'
  return hats > 1 ? `${n} ${i + 1}` : n
}

export const hatArrow = (d: number): string => HAT_ARROW[((d % 8) + 8) % 8]

/** Rótulo corto de un origen («Botón 3», «Eje 2», «Seta ↑», «Eje 3 +»). */
export function srcLabel(gp: { mapping: string; axes: readonly number[] }, s: Src): string {
  switch (s.k) {
    case 'btn':
      return buttonName(gp, s.i)
    case 'axis':
      return axisName(gp, s.i)
    case 'half':
      return `${axisName(gp, s.i)} ${s.s > 0 ? '+' : '−'}`
    case 'hat': {
      const hats = gp.axes.map((v, i) => (isHatRest(v) || i === s.i ? i : -1)).filter((i) => i >= 0)
      return `${hatName(Math.max(0, hats.indexOf(s.i)), hats.length)} ${hatArrow(s.d)}`
    }
  }
}
