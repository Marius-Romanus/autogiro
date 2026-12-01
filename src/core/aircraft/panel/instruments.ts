// Instrumentos de los paneles reales (uno por hueco del panel, `slots` de blender/realpanel.py).
//
// Cada instrumento se dibuja en su celda de un lienzo común (InstrumentBoard.ts) con dos capas: la fija
// (esfera, marcas, números, arcos: se pinta una vez) y la viva (agujas, cifras, horizonte). Lo que manda
// es que se LEAN en el simulador: una esfera de 80 mm a 65 cm del ojo son ~105 px en 1080p y una de
// 57 mm, ~75 px, así que las esferas llevan menos números que las reales, más gruesos, agujas anchas y
// arcos de color bien visibles; las pantallas (EFIS, EMS, radio) enseñan pocas cifras y grandes en vez de
// copiar la letra menuda de las de verdad.

import { t } from '../../i18n.ts'
import type { HudData } from '../../hud/Hud.ts'
import type { TachSpec } from '../../sim/engines.ts'
import type { AsiSpec } from '../../../families/gyro/sim/airframes.ts'

/** Hueco del panel: tipo, centro (u a la derecha del piloto, v hacia arriba; m) y tamaño (d, o w × h). */
export interface Slot {
  k: string
  u: number
  v: number
  d?: number
  w?: number
  h?: number
  [opt: string]: unknown
}

/** Lo que leen los instrumentos: los datos del HUD más lo que se deduce para el panel (con su inercia). */
export interface PanelData {
  h: HudData
  /** segundos (parpadeos) */
  time: number
  pitch: number
  roll: number
  // agujas suavizadas
  ias: number
  alt: number
  vs: number
  rotor: number
  engine: number
  /** rosa de la brújula (grados), con su oscilación */
  card: number
  ball: number
  // motor (deducido de vueltas, gas y tiempo)
  oilT: number
  oilP: number
  cht: number
  egt: number
  water: number
  fuelP: number
  volts: number
  amps: number
  map: number
  fuel: number
  hobbs: number
  /** presión del circuito neumático (bar) */
  pneu: number
  lightsOn: boolean
  /** radio de voz: 0 nada, 1 recibiendo, 2 transmitiendo */
  radio: number
}

export interface Instrument {
  /** tamaño de la celda (m) */
  w: number
  h: number
  round: boolean
  /** pantalla o piloto con luz propia */
  glow: boolean
  /** si cambia, hay que repintar la capa fija (escalas que dependen del aparato o del idioma) */
  scaleKey(d: PanelData): string
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void
  /** si no cambia, no se repinta la capa viva */
  key(d: PanelData): string
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void
}

const DEG = Math.PI / 180
const TAU = Math.PI * 2
const FONT = '"Barlow Condensed", Barlow, system-ui, sans-serif'
const MONO = '"JetBrains Mono", "DejaVu Sans Mono", Consolas, monospace'
const WHITE = '#f4f4f0'
const GREEN = '#2fc45f'
const YELLOW = '#f5c518'
const RED = '#ef3b2c'
const AMBER = '#ff9a1f'
const CYAN = '#58d0ff'
const DEFAULT_ASI: AsiSpec = { max: 200, step: 40, minor: 10, green: [45, 150], yellow: [150, 180], red: 180 }
const ROTAX_TACH: TachSpec = { max: 7000, step: 1000, minor: 500, green: [1400, 5500], yellow: [5500, 5800], red: 5800 }

/** grados horarios desde las 12 → ángulo de lienzo */
const clk = (deg: number): number => (deg - 90) * DEG
const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x))
const num = (v: unknown, def: number): number => (typeof v === 'number' && isFinite(v) ? v : def)
const str = (v: unknown, def: string): string => (typeof v === 'string' ? v : def)
const col = (c: string): string => ({ g: GREEN, y: YELLOW, r: RED, w: WHITE, a: AMBER, b: CYAN, k: '#111' })[c] ?? c

// ---------------------------------------------------------------------------
// piezas de una esfera
// ---------------------------------------------------------------------------
interface Scale {
  min: number
  max: number
  /** grados horarios desde las 12 del mínimo y del máximo */
  from: number
  to: number
  major: number
  minor: number
  fmt?: (v: number) => string
  /** numerar cada… (si falta, cada marca grande) */
  numEvery?: number
  arcs?: [number, number, string][]
  /** rayas radiales de límite */
  lines?: [number, string][]
}
interface FaceOpt {
  white?: boolean
  /** color de la esfera (si no, negra o blanca) */
  color?: string
  title?: string
  unit?: string
  /** tamaño de los números (fracción del radio) */
  font?: number
  brand?: string
  titleSize?: number
}

function angleOf(sc: Scale, v: number): number {
  return clk(sc.from + (clamp((v - sc.min) / (sc.max - sc.min), -0.02, 1.02)) * (sc.to - sc.from))
}

function dialFace(g: CanvasRenderingContext2D, R: number, o: FaceOpt): void {
  const grad = g.createRadialGradient(R, R * 0.7, R * 0.05, R, R, R)
  if (o.color) {
    g.fillStyle = o.color
    g.fillRect(0, 0, 2 * R, 2 * R)
    grad.addColorStop(0, 'rgba(255,255,255,0.10)')
    grad.addColorStop(1, 'rgba(0,0,0,0.28)')
  } else if (o.white) {
    grad.addColorStop(0, '#f1efe8')
    grad.addColorStop(1, '#d9d6cc')
  } else {
    grad.addColorStop(0, '#1d1f22')
    grad.addColorStop(1, '#08090a')
  }
  g.fillStyle = grad
  g.fillRect(0, 0, 2 * R, 2 * R)
}

function dialScale(g: CanvasRenderingContext2D, R: number, sc: Scale, o: FaceOpt): void {
  const ink = o.white ? '#141414' : WHITE
  // arcos de color por fuera de las marcas
  for (const [a, b, c] of sc.arcs ?? []) {
    if (b <= a) continue
    g.strokeStyle = col(c)
    g.lineWidth = R * 0.085
    g.beginPath()
    g.arc(R, R, R * 0.875, angleOf(sc, Math.max(sc.min, a)), angleOf(sc, Math.min(sc.max, b)))
    g.stroke()
  }
  g.strokeStyle = ink
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const fs = o.font ?? 0.21
  g.font = `700 ${Math.round(R * fs)}px ${FONT}`
  const n = Math.round((sc.max - sc.min) / sc.minor)
  const every = sc.numEvery ?? sc.major
  for (let i = 0; i <= n; i++) {
    const v = +(sc.min + i * sc.minor).toFixed(6)
    const a = angleOf(sc, v)
    const isMajor = Math.abs(v / sc.major - Math.round(v / sc.major)) < 1e-6
    g.lineWidth = R * (isMajor ? 0.045 : 0.022)
    const r0 = R * (isMajor ? 0.72 : 0.8)
    g.beginPath()
    g.moveTo(R + Math.cos(a) * r0, R + Math.sin(a) * r0)
    g.lineTo(R + Math.cos(a) * R * 0.92, R + Math.sin(a) * R * 0.92)
    g.stroke()
    if (!isMajor || Math.abs(v / every - Math.round(v / every)) > 1e-6) continue
    const txt = sc.fmt ? sc.fmt(v) : `${v}`
    if (txt) g.fillText(txt, R + Math.cos(a) * R * 0.57, R + Math.sin(a) * R * 0.57 + R * 0.01)
  }
  for (const [v, c] of sc.lines ?? []) {
    const a = angleOf(sc, v)
    g.strokeStyle = col(c)
    g.lineWidth = R * 0.05
    g.beginPath()
    g.moveTo(R + Math.cos(a) * R * 0.68, R + Math.sin(a) * R * 0.68)
    g.lineTo(R + Math.cos(a) * R * 0.95, R + Math.sin(a) * R * 0.95)
    g.stroke()
  }
}

function dialText(g: CanvasRenderingContext2D, R: number, o: FaceOpt, titleY = -0.22, unitY = 0.27): void {
  const ink = o.white ? 'rgba(20,20,20,0.85)' : 'rgba(244,244,240,0.8)'
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const fit = (txt: string, size: number, y: number, weight = 600) => {
    g.font = `${weight} ${Math.round(R * size)}px ${FONT}`
    const w = g.measureText(txt).width
    // lo que cabe a esa altura sin pisar los números
    const max = R * 2 * Math.sqrt(Math.max(0.04, 0.42 * 0.42 - y * y))
    if (w > max) g.font = `${weight} ${Math.round((R * size * max) / w)}px ${FONT}`
    g.fillText(txt, R, R + R * y)
  }
  if (o.title) fit(o.title, o.titleSize ?? 0.15, titleY, 700)
  if (o.unit) fit(o.unit, 0.13, unitY)
  if (o.brand) {
    g.fillStyle = o.white ? 'rgba(20,20,20,0.45)' : 'rgba(244,244,240,0.4)'
    fit(o.brand, 0.085, 0.62, 500)
  }
}

/** Rótulos de un reloj pequeño (barrido de 240°): el nombre en el hueco de abajo y la unidad bajo el eje. */
function smallText(g: CanvasRenderingContext2D, R: number, o: FaceOpt): void {
  g.fillStyle = o.white ? 'rgba(20,20,20,0.9)' : 'rgba(244,244,240,0.9)'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (o.title) fitText(g, o.title, R, R + R * 0.7, R * (o.titleSize ?? 0.21), R * 0.86, FONT)
  if (o.unit) fitText(g, o.unit, R, R + R * 0.34, R * 0.16, R * 0.6, FONT, 600)
}

function needle(c: CanvasRenderingContext2D, R: number, a: number, len = 0.84, wide = 0.055, color = WHITE): void {
  c.save()
  c.translate(R, R)
  c.rotate(a)
  c.shadowColor = 'rgba(0,0,0,0.75)'
  c.shadowBlur = R * 0.05
  c.shadowOffsetY = R * 0.015
  c.fillStyle = color
  c.beginPath()
  c.moveTo(-R * 0.2, -R * wide * 0.9)
  c.lineTo(R * len * 0.72, -R * wide)
  c.lineTo(R * len, 0)
  c.lineTo(R * len * 0.72, R * wide)
  c.lineTo(-R * 0.2, R * wide * 0.9)
  c.closePath()
  c.fill()
  c.restore()
}

function hubCap(c: CanvasRenderingContext2D, R: number, r = 0.1, color = '#17181a'): void {
  c.fillStyle = color
  c.beginPath()
  c.arc(R, R, R * r, 0, TAU)
  c.fill()
  c.fillStyle = '#6f7378'
  c.beginPath()
  c.arc(R, R, R * r * 0.35, 0, TAU)
  c.fill()
}

function glassShine(c: CanvasRenderingContext2D, W: number, H: number): void {
  const g = c.createLinearGradient(W * 0.1, 0, W * 0.75, H * 0.8)
  g.addColorStop(0, 'rgba(255,255,255,0.09)')
  g.addColorStop(0.5, 'rgba(255,255,255,0)')
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  r = Math.min(r, w / 2, h / 2)
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

/** Texto que se encoge para caber en `max` píxeles. */
function fitText(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, max: number, font: string, weight = 700): void {
  c.font = `${weight} ${Math.round(px)}px ${font}`
  const w = c.measureText(txt).width
  if (w > max && w > 0) c.font = `${weight} ${Math.max(4, Math.floor((px * max) / w))}px ${font}`
  c.fillText(txt, x, y)
}

// ---------------------------------------------------------------------------
// esferas redondas
// ---------------------------------------------------------------------------
abstract class Round implements Instrument {
  w: number
  h: number
  round = true
  glow = false
  protected s: Slot
  constructor(s: Slot) {
    this.s = s
    this.w = this.h = num(s.d, 0.08)
  }
  scaleKey(_d: PanelData): string {
    return ''
  }
  protected face(): FaceOpt {
    return { white: this.s.face === 'white', brand: str(this.s.brand, ''), color: typeof this.s.faceColor === 'string' ? this.s.faceColor : undefined }
  }
  /** color de la aguja: `needle` del hueco ('o' naranja, 'r', 'y', 'w'…); negra en una esfera blanca */
  protected pointer(): string {
    const n = str(this.s.needle, '')
    if (n === 'o') return '#ff8a1c'
    if (n) return col(n)
    return this.s.face === 'white' ? '#141414' : WHITE
  }
  abstract paintStatic(g: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void
  abstract key(d: PanelData): string
  abstract paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void
}

const KMH: Record<string, number> = { 'km/h': 1, kt: 1 / 1.852, mph: 1 / 1.609 }

class Asi extends Round {
  private sc!: Scale
  private k = 1
  scaleKey(d: PanelData): string {
    const a = d.h.asi ?? DEFAULT_ASI
    return `${a.max}|${a.step}|${a.red}`
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, _H: number, d: PanelData): void {
    const R = W / 2
    const unit = str(this.s.unit, 'km/h')
    const k = (this.k = KMH[unit] ?? 1)
    const a = d.h.asi ?? DEFAULT_ASI
    // la escala del hueco manda; si no la trae, la del aparato en sus unidades
    const nice = (x: number, st: number) => Math.round((x * k) / st) * st
    const max = num(this.s.max, k === 1 ? a.max : Math.ceil((a.max * k) / 20) * 20)
    const step = num(this.s.step, k === 1 ? a.step : max > 130 ? 40 : 20)
    const minor = num(this.s.minor, k === 1 ? a.minor : step / 4)
    const arcs = (this.s.arcs as [number, number, string][] | undefined) ?? [
      [nice(a.green[0], 1), nice(a.green[1], 1), 'g'],
      [nice(a.yellow[0], 1), nice(a.yellow[1], 1), 'y'],
    ]
    const red = num(this.s.red, nice(a.red, 1))
    this.sc = { min: 0, max, from: num(this.s.from, 0), to: num(this.s.to, 320), major: step, minor, arcs, lines: [[red, 'r']], fmt: (v) => (v === 0 ? '' : `${v}`) }
    const o = { ...this.face(), title: str(this.s.title, ''), unit: unit === 'km/h' ? 'km/h' : unit.toUpperCase() }
    dialFace(g, R, o)
    dialScale(g, R, this.sc, o)
    dialText(g, R, o)
  }
  key(d: PanelData): string {
    return `${Math.round(d.ias * 2)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.sc, Math.max(0, d.ias) * this.k), 0.84, 0.055, this.pointer())
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

class Alt extends Round {
  private metric = false
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    this.metric = this.s.unit === 'm'
    const o = this.face()
    dialFace(g, R, o)
    dialScale(g, R, { min: 0, max: 10, from: 0, to: 360, major: 1, minor: 0.2, fmt: (v) => (v === 10 ? '' : `${v}`) }, { ...o, font: 0.24 })
    g.fillStyle = o.white ? 'rgba(20,20,20,0.85)' : 'rgba(244,244,240,0.8)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `600 ${Math.round(R * 0.12)}px ${FONT}`
    g.fillText(this.metric ? '100 m' : '100 FT', R, R - R * 0.26)
    // ventanilla de Kollsman
    g.fillStyle = '#050505'
    roundRect(g, R + R * 0.14, R - R * 0.085, R * 0.36, R * 0.17, R * 0.025)
    g.fill()
    g.fillStyle = WHITE
    g.font = `700 ${Math.round(R * 0.13)}px ${MONO}`
    g.fillText('1013', R + R * 0.32, R + R * 0.005)
  }
  key(d: PanelData): string {
    return `${Math.round(d.alt / 4)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    const a = Math.max(0, this.metric ? d.alt * 0.3048 : d.alt)
    // aguja corta: miles; larga: centenas
    needle(c, R, clk((a / 10000) * 360), 0.5, 0.085)
    needle(c, R, clk(((a % 1000) / 1000) * 360), 0.86, 0.045)
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

class Vsi extends Round {
  private max = 20
  private ms = false
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    this.ms = this.s.unit === 'm/s'
    this.max = num(this.s.max, this.ms ? 10 : 20)
    const o = this.face()
    dialFace(g, R, o)
    const step = this.max > 12 ? 5 : this.max > 6 ? 2 : 1
    const minor = this.max > 12 ? 1 : this.max > 6 ? 1 : 0.5
    // 0 a las 9; sube en horario hasta casi las 3 y baja al revés (el fondo de escala, sin número)
    const fmt = (v: number) => (v >= this.max ? '' : `${v}`)
    dialScale(g, R, { min: 0, max: this.max, from: -90, to: 82, major: step, minor, fmt }, { ...o, font: 0.23 })
    dialScale(g, R, { min: 0, max: this.max, from: -90, to: -262, major: step, minor, fmt: (v) => (v === 0 ? '' : fmt(v)) }, { ...o, font: 0.23 })
    g.fillStyle = o.white ? 'rgba(20,20,20,0.85)' : 'rgba(244,244,240,0.85)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, this.ms ? 'm/s' : '×100 ft/min', R + R * 0.34, R, R * 0.14, R * 0.62, FONT, 600)
    g.font = `700 ${Math.round(R * 0.15)}px ${FONT}`
    g.fillText('▲', R - R * 0.3, R - R * 0.2)
    g.fillText('▼', R - R * 0.3, R + R * 0.2)
  }
  key(d: PanelData): string {
    return `${Math.round(d.vs / 15)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    const v = clamp((this.ms ? d.vs * 0.00508 : d.vs / 100) / this.max, -1, 1)
    needle(c, R, clk(-90 + v * 170))
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

function rotorScale(d: PanelData, s: Slot): Scale {
  const k = d.h.rpmScale ?? 1
  const max = num(s.max, Math.ceil((600 * k) / 100) * 100)
  const ra = d.h.rotorArcs
  const arcs: [number, number, string][] =
    (s.arcs as [number, number, string][] | undefined) ??
    (ra
      ? [
          [ra.green[0], ra.green[1], 'g'],
          [ra.green[1], ra.red, 'y'],
          [ra.red, max, 'r'],
        ]
      : [
          [180 * k, 300 * k, 'y'],
          [300 * k, 450 * k, 'g'],
          [450 * k, 520 * k, 'y'],
          [520 * k, max, 'r'],
        ])
  return { min: 0, max, from: num(s.from, -135), to: num(s.to, 135), major: 100, minor: k < 0.8 ? 20 : 50, arcs, fmt: (v) => `${v / 100}` }
}
function tachScale(d: PanelData, s: Slot): Scale {
  const tc = d.h.tach ?? ROTAX_TACH
  const div = tc.max <= 3000 ? 100 : 1000
  return {
    min: 0,
    max: tc.max,
    from: num(s.from, -135),
    to: num(s.to, 135),
    major: tc.step,
    minor: tc.minor,
    arcs: [
      [tc.green[0], tc.green[1], 'g'],
      [tc.yellow[0], tc.yellow[1], 'y'],
      [tc.red, tc.max, 'r'],
    ],
    fmt: (v) => `${v / div}`,
  }
}

class Rotor extends Round {
  private sc!: Scale
  scaleKey(d: PanelData): string {
    return `${d.h.rpmScale ?? 1}|${d.h.rotorArcs?.red ?? 0}`
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, _H: number, d: PanelData): void {
    const R = W / 2
    this.sc = rotorScale(d, this.s)
    const o = { ...this.face(), title: str(this.s.title, 'ROTOR'), unit: 'RPM ×100' }
    dialFace(g, R, o)
    dialScale(g, R, this.sc, o)
    dialText(g, R, o)
  }
  key(d: PanelData): string {
    return `${Math.round(d.rotor / 2)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.sc, d.rotor), 0.84, 0.06, this.pointer())
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

class Engine extends Round {
  private sc!: Scale
  scaleKey(d: PanelData): string {
    const tc = d.h.tach ?? ROTAX_TACH
    return `${tc.max}|${tc.red}`
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, _H: number, d: PanelData): void {
    const R = W / 2
    this.sc = tachScale(d, this.s)
    const div = this.sc.max <= 3000 ? 100 : 1000
    const o = { ...this.face(), title: str(this.s.title, 'ENGINE'), unit: `RPM ×${div}` }
    dialFace(g, R, o)
    dialScale(g, R, this.sc, o)
    dialText(g, R, o)
  }
  key(d: PanelData): string {
    return `${Math.round(d.engine / 15)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.sc, d.engine), 0.84, 0.06, this.pointer())
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

/** Cuentavueltas doble: motor por fuera (×1000) y rotor por dentro (×100), dos agujas con su letra. */
class DualTach extends Round {
  private eng!: Scale
  private rot!: Scale
  scaleKey(d: PanelData): string {
    const tc = d.h.tach ?? ROTAX_TACH
    return `${tc.max}|${tc.red}|${d.h.rpmScale ?? 1}`
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, _H: number, d: PanelData): void {
    const R = W / 2
    this.eng = tachScale(d, this.s)
    this.rot = rotorScale(d, this.s)
    const o = this.face()
    dialFace(g, R, o)
    dialScale(g, R, this.eng, { ...o, font: 0.17 })
    // escala del rotor, por dentro
    g.save()
    g.translate(R * 0.42, R * 0.42)
    g.scale(0.58, 0.58)
    dialScale(g, R, { ...this.rot, minor: 100 }, { ...o, font: 0.26 })
    g.restore()
    g.fillStyle = 'rgba(244,244,240,0.8)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 ${Math.round(R * 0.12)}px ${FONT}`
    g.fillText('E ×1000', R, R + R * 0.78)
    g.fillStyle = YELLOW
    g.fillText('R ×100', R, R + R * 0.42)
  }
  key(d: PanelData): string {
    return `${Math.round(d.engine / 15)}|${Math.round(d.rotor / 2)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.eng, d.engine), 0.88, 0.045)
    needle(c, R, angleOf(this.rot, d.rotor), 0.52, 0.07, YELLOW)
    hubCap(c, R)
    glassShine(c, W, H)
  }
}

/** Brújula de panel: rosa que gira vista por detrás (los números crecen hacia la izquierda). */
class Compass extends Round {
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    const grad = g.createRadialGradient(R, R * 0.8, R * 0.1, R, R, R)
    grad.addColorStop(0, '#1b1c1e')
    grad.addColorStop(1, '#070708')
    g.fillStyle = grad
    g.fillRect(0, 0, W, W)
  }
  key(d: PanelData): string {
    return `${Math.round(d.card * 2)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    // ventana: franja horizontal con la rosa
    const wy = R * 0.62
    const wh = R * 0.76
    c.save()
    roundRect(c, R * 0.12, wy, W - R * 0.24, wh, R * 0.12)
    c.clip()
    const lg = c.createLinearGradient(0, wy, 0, wy + wh)
    lg.addColorStop(0, '#0a0a0a')
    lg.addColorStop(0.5, '#26272a')
    lg.addColorStop(1, '#0a0a0a')
    c.fillStyle = lg
    c.fillRect(0, wy, W, wh)
    const ppd = (W * 0.86) / 75 // píxeles por grado: se ven ~75°
    c.strokeStyle = WHITE
    c.fillStyle = WHITE
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const h0 = Math.round(d.card / 5) * 5
    for (let k = -45; k <= 45; k += 5) {
      const hdg = (((h0 + k) % 360) + 360) % 360
      // por detrás: lo que queda a la derecha del rumbo sale a la izquierda
      const x = R - (h0 + k - d.card) * ppd
      const big = hdg % 30 === 0
      const mid = hdg % 10 === 0
      c.lineWidth = R * (big ? 0.045 : 0.025)
      c.beginPath()
      c.moveTo(x, wy + wh * (big ? 0.52 : mid ? 0.64 : 0.74))
      c.lineTo(x, wy + wh * 0.94)
      c.stroke()
      if (!big) continue
      const txt = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? t('hud.west') : `${hdg / 10}`
      c.font = `700 ${Math.round(R * (hdg % 90 === 0 ? 0.36 : 0.3))}px ${FONT}`
      c.fillText(txt, x, wy + wh * 0.28)
    }
    c.restore()
    // línea de fe
    c.strokeStyle = AMBER
    c.lineWidth = R * 0.035
    c.beginPath()
    c.moveTo(R, wy - R * 0.04)
    c.lineTo(R, wy + wh + R * 0.04)
    c.stroke()
    glassShine(c, W, H)
  }
}

/** Girodireccional: rosa que gira bajo el avioncito. */
class Dg extends Round {
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    dialFace(g, W / 2, this.face())
  }
  key(d: PanelData): string {
    return `${Math.round(d.h.heading * 2)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    c.save()
    c.translate(R, R)
    c.rotate(-d.h.heading * DEG)
    c.strokeStyle = WHITE
    c.fillStyle = WHITE
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let hdg = 0; hdg < 360; hdg += 5) {
      const a = clk(hdg)
      const big = hdg % 30 === 0
      c.lineWidth = R * (big ? 0.04 : 0.02)
      c.beginPath()
      c.moveTo(Math.cos(a) * R * (big ? 0.74 : hdg % 10 === 0 ? 0.8 : 0.85), Math.sin(a) * R * (big ? 0.74 : hdg % 10 === 0 ? 0.8 : 0.85))
      c.lineTo(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93)
      c.stroke()
      if (!big) continue
      const txt = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? t('hud.west') : `${hdg / 10}`
      c.save()
      c.rotate(hdg * DEG)
      c.font = `700 ${Math.round(R * (hdg % 90 === 0 ? 0.24 : 0.19))}px ${FONT}`
      c.fillText(txt, 0, -R * 0.57)
      c.restore()
    }
    c.restore()
    // avioncito e índice
    c.fillStyle = AMBER
    c.beginPath()
    c.moveTo(R, R - R * 0.3)
    c.lineTo(R + R * 0.06, R + R * 0.06)
    c.lineTo(R + R * 0.24, R + R * 0.12)
    c.lineTo(R + R * 0.06, R + R * 0.16)
    c.lineTo(R, R + R * 0.28)
    c.lineTo(R - R * 0.06, R + R * 0.16)
    c.lineTo(R - R * 0.24, R + R * 0.12)
    c.lineTo(R - R * 0.06, R + R * 0.06)
    c.closePath()
    c.fill()
    c.beginPath()
    c.moveTo(R, R * 0.1)
    c.lineTo(R - R * 0.07, R * 0.0)
    c.lineTo(R + R * 0.07, R * 0.0)
    c.fill()
    glassShine(c, W, H)
  }
}

/** Horizonte artificial redondo. */
class Att extends Round {
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    g.fillStyle = '#0a0a0a'
    g.fillRect(0, 0, W, W)
  }
  key(d: PanelData): string {
    return `${Math.round(d.pitch * 300)}|${Math.round(d.roll * 300)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    horizon(c, 0, 0, W, H, d, 0.5)
    glassShine(c, W, H)
  }
}

// --- relojes pequeños de motor: un tipo con datos de fábrica por nombre ---
type Src = keyof PanelData
interface GaugeDef {
  src: Src
  min: number
  max: number
  major: number
  minor: number
  unit: string
  title: string
  arcs?: [number, number, string][]
  lines?: [number, string][]
  div?: number
  dec?: number
}
const GAUGES: Record<string, GaugeDef> = {
  cht: { src: 'cht', min: 50, max: 150, major: 50, minor: 10, unit: '°C', title: 'CHT', arcs: [[50, 135, 'g']], lines: [[135, 'r']] },
  water: { src: 'water', min: 40, max: 130, major: 30, minor: 10, unit: '°C', title: 'WATER', arcs: [[60, 115, 'g']], lines: [[120, 'r']] },
  oilt: { src: 'oilT', min: 50, max: 150, major: 50, minor: 10, unit: '°C', title: 'OIL T', arcs: [[50, 90, 'y'], [90, 110, 'g'], [110, 130, 'y']], lines: [[130, 'r']] },
  oilp: { src: 'oilP', min: 0, max: 10, major: 5, minor: 1, unit: 'bar', title: 'OIL P', arcs: [[0.8, 2, 'y'], [2, 5, 'g'], [5, 7, 'y']], lines: [[0.8, 'r'], [7, 'r']] },
  fuelp: { src: 'fuelP', min: 0, max: 0.6, major: 0.2, minor: 0.05, unit: 'bar', title: 'FUEL P', arcs: [[0.15, 0.4, 'g']], lines: [[0.15, 'r'], [0.4, 'r']], dec: 1 },
  egt: { src: 'egt', min: 0, max: 1000, major: 500, minor: 100, unit: '°C ×100', title: 'EGT', arcs: [[300, 850, 'g'], [850, 880, 'y']], lines: [[880, 'r']], div: 100 },
  volt: { src: 'volts', min: 8, max: 16, major: 4, minor: 1, unit: 'V', title: 'VOLT', arcs: [[12, 14.5, 'g']], lines: [[11, 'r'], [15, 'r']] },
  amp: { src: 'amps', min: -20, max: 20, major: 10, minor: 5, unit: 'A', title: 'AMP' },
  map: { src: 'map', min: 10, max: 50, major: 10, minor: 2, unit: 'inHg', title: 'MAP', arcs: [[10, 35.4, 'g'], [35.4, 39.9, 'y']], lines: [[39.9, 'r']] },
  press: { src: 'pneu', min: 0, max: 10, major: 5, minor: 1, unit: 'bar', title: 'AIR', arcs: [[6, 9, 'g']] },
  trimg: { src: 'trimBar' as Src, min: 0, max: 10, major: 5, minor: 1, unit: 'bar', title: 'TRIM' },
  gmeter: { src: 'g' as Src, min: -2, max: 6, major: 2, minor: 1, unit: 'G', title: 'G' },
}

function srcValue(d: PanelData, src: string): number {
  switch (src) {
    case 'g':
      return d.h.g
    case 'trim':
      return d.h.trim
    case 'trimBar':
      // neumática de compensador y freno del rotor (AutoGyro, ELA): en vuelo, la presión del cilindro del
      // compensador (sube al compensar morro arriba); con el freno del rotor puesto, la del freno
      return d.h.rotorBrake ? 7.6 : Math.max(0.4, 3 + 2.5 * d.h.trim)
    case 'brg':
      // temperatura del rodamiento del rotor: poco más que la del aire
      return 19 + d.rotor * 0.028
    case 'carb':
      return 13 + 5 * clamp(d.engine / 5800, 0, 1)
    case 'oat':
      return 15
    case 'throttle':
      return d.h.throttle * 100
    case 'gs':
      return d.h.gsKmh
    case 'hdg':
      return d.h.heading
    case 'fuelL':
      return d.h.fuelL ?? 0
    case 'fuelPct':
      return d.fuel * 100
    case 'agl':
      return d.h.agl * 3.281
    default: {
      const v = (d as unknown as Record<string, unknown>)[src]
      return typeof v === 'number' ? v : 0
    }
  }
}

class Gauge extends Round {
  private sc!: Scale
  private def: GaugeDef
  constructor(s: Slot, def: GaugeDef) {
    super(s)
    this.def = { ...def }
    for (const k of ['min', 'max', 'major', 'minor', 'div', 'dec'] as const) if (typeof s[k] === 'number') this.def[k] = s[k] as number
    if (typeof s.unit === 'string') this.def.unit = s.unit
    if (typeof s.title === 'string') this.def.title = s.title
    if (typeof s.src === 'string') this.def.src = s.src as Src
    if (Array.isArray(s.arcs)) this.def.arcs = s.arcs as [number, number, string][]
    if (Array.isArray(s.lines)) this.def.lines = s.lines as [number, string][]
  }
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    const f = this.def
    const div = f.div ?? 1
    const dec = f.dec ?? 0
    this.sc = {
      min: f.min,
      max: f.max,
      from: num(this.s.from, -120),
      to: num(this.s.to, 120),
      major: f.major,
      minor: f.minor,
      arcs: f.arcs,
      lines: f.lines,
      fmt: (v) => (v / div).toFixed(dec),
    }
    const o = { ...this.face(), title: f.title, unit: f.unit, font: 0.27, titleSize: 0.21 }
    dialFace(g, R, o)
    dialScale(g, R, this.sc, o)
    smallText(g, R, o)
  }
  /** lectura: el dato por `mul` más `off` (otras unidades, o un motor que va a otra temperatura) */
  private value(d: PanelData): number {
    return srcValue(d, this.def.src) * num(this.s.mul, 1) + num(this.s.off, 0)
  }
  key(d: PanelData): string {
    const f = this.def
    return `${Math.round(((this.value(d) - f.min) / (f.max - f.min)) * 240)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.sc, this.value(d)), 0.82, 0.075, this.pointer())
    hubCap(c, R, 0.12)
    glassShine(c, W, H)
  }
}

/** Nivel de combustible: de 0 a lleno, con la reserva en rojo. */
class Fuel extends Round {
  private sc!: Scale
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    this.sc = { min: 0, max: 1, from: num(this.s.from, -120), to: num(this.s.to, 120), major: 0.5, minor: 0.25, arcs: [[0, 0.15, 'r']], fmt: (v) => (v === 0 ? '0' : v === 0.5 ? '½' : '1') }
    const o = { ...this.face(), title: str(this.s.title, 'FUEL'), unit: '', font: 0.3, titleSize: 0.21 }
    dialFace(g, R, o)
    dialScale(g, R, this.sc, o)
    smallText(g, R, o)
  }
  key(d: PanelData): string {
    return `${Math.round(d.fuel * 150)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const R = W / 2
    needle(c, R, angleOf(this.sc, d.fuel), 0.82, 0.075, this.pointer())
    hubCap(c, R, 0.12)
    glassShine(c, W, H)
  }
}

// ---------------------------------------------------------------------------
// instrumentos rectangulares
// ---------------------------------------------------------------------------
abstract class Rect implements Instrument {
  w: number
  h: number
  round = false
  glow = true
  protected s: Slot
  constructor(s: Slot, w = 0.1, h = 0.06) {
    this.s = s
    this.w = num(s.w, w)
    this.h = num(s.h, h)
  }
  scaleKey(_d: PanelData): string {
    return ''
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number, _d: PanelData): void {
    g.fillStyle = '#050607'
    g.fillRect(0, 0, W, H)
  }
  abstract key(d: PanelData): string
  abstract paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void
}

/** Bola de derrape en su tubo curvado. */
class Slip extends Rect {
  glow = false
  constructor(s: Slot) {
    super(s, 0.07, 0.018)
  }
  key(d: PanelData): string {
    return `${Math.round(d.ball * 120)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const half = W * 0.45
    const sag = H * 0.16
    const y0 = H * 0.42
    const yAt = (x: number) => y0 + sag * (1 - ((x - W / 2) / half) ** 2)
    c.lineCap = 'round'
    c.strokeStyle = '#d9dccf'
    c.lineWidth = H * 0.56
    c.beginPath()
    for (let k = 0; k <= 24; k++) {
      const x = W / 2 - half + (2 * half * k) / 24
      if (k) c.lineTo(x, yAt(x))
      else c.moveTo(x, yAt(x))
    }
    c.stroke()
    c.lineCap = 'butt'
    const br = H * 0.23
    c.strokeStyle = '#111'
    c.lineWidth = Math.max(1.5, H * 0.07)
    c.beginPath()
    for (const s of [-1, 1]) {
      const x = W / 2 + s * br * 1.3
      c.moveTo(x, yAt(x) - H * 0.3)
      c.lineTo(x, yAt(x) + H * 0.3)
    }
    c.stroke()
    const bx = W / 2 + d.ball * (half - br * 1.2)
    c.fillStyle = '#0c0c0c'
    c.beginPath()
    c.arc(bx, yAt(bx), br, 0, TAU)
    c.fill()
  }
}

/** Horizonte (cielo, tierra, escalas de cabeceo y alabeo, avión) en el rectángulo dado. */
function horizon(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: PanelData, cyK = 0.47): void {
  const cx = x + w / 2
  const cy = y + h * cyK
  const ppd = h / 46
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(cx, cy)
  c.rotate(-d.roll)
  c.translate(0, (d.pitch / DEG) * ppd)
  const big = (w + h) * 2
  const sky = c.createLinearGradient(0, -h, 0, 0)
  sky.addColorStop(0, '#0d47a1')
  sky.addColorStop(1, '#3d93ea')
  c.fillStyle = sky
  c.fillRect(-big, -big, big * 2, big)
  const gnd = c.createLinearGradient(0, 0, 0, h)
  gnd.addColorStop(0, '#93602c')
  gnd.addColorStop(1, '#4a2f12')
  c.fillStyle = gnd
  c.fillRect(-big, 0, big * 2, big)
  c.strokeStyle = '#fff'
  c.fillStyle = '#fff'
  c.lineWidth = Math.max(1.5, h * 0.012)
  c.beginPath()
  c.moveTo(-big, 0)
  c.lineTo(big, 0)
  c.stroke()
  c.font = `700 ${Math.round(h * 0.062)}px ${FONT}`
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  for (let p = -40; p <= 40; p += 5) {
    if (p === 0) continue
    const yy = -p * ppd
    const half = p % 10 === 0 ? w * 0.12 : w * 0.055
    c.beginPath()
    c.moveTo(-half, yy)
    c.lineTo(half, yy)
    c.stroke()
    if (p % 10 === 0) c.fillText(`${Math.abs(p)}`, half + w * 0.012, yy)
  }
  c.restore()
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(cx, cy)
  // escala de alabeo
  c.strokeStyle = '#fff'
  c.fillStyle = '#fff'
  c.lineWidth = Math.max(1.5, h * 0.011)
  const rr = Math.min(h * 0.4, w * 0.42)
  c.beginPath()
  c.arc(0, 0, rr, clk(-60), clk(60))
  c.stroke()
  for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
    const ang = clk(a)
    const l = Math.abs(a) % 30 === 0 ? h * 0.055 : h * 0.03
    c.beginPath()
    c.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr)
    c.lineTo(Math.cos(ang) * (rr + l), Math.sin(ang) * (rr + l))
    c.stroke()
  }
  c.beginPath()
  c.moveTo(0, -rr)
  c.lineTo(-h * 0.028, -rr - h * 0.05)
  c.lineTo(h * 0.028, -rr - h * 0.05)
  c.closePath()
  c.fill()
  c.save()
  c.rotate(-d.roll)
  c.fillStyle = YELLOW
  c.beginPath()
  c.moveTo(0, -rr + 1)
  c.lineTo(-h * 0.03, -rr + h * 0.055)
  c.lineTo(h * 0.03, -rr + h * 0.055)
  c.closePath()
  c.fill()
  c.restore()
  // avión fijo
  c.fillStyle = YELLOW
  c.strokeStyle = '#000'
  c.lineWidth = Math.max(1, h * 0.006)
  const bw = w * 0.15
  const bt = h * 0.028
  for (const sgn of [-1, 1]) {
    c.beginPath()
    c.rect(sgn > 0 ? w * 0.05 : -w * 0.05 - bw, -bt / 2, bw, bt)
    c.fill()
    c.stroke()
  }
  c.beginPath()
  c.arc(0, 0, bt * 0.8, 0, TAU)
  c.fill()
  c.stroke()
  c.restore()
}

function slipBall(c: CanvasRenderingContext2D, cx: number, y: number, w: number, h: number, ball: number): void {
  c.fillStyle = 'rgba(0,0,0,0.6)'
  roundRect(c, cx - w / 2, y, w, h, h / 2)
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.85)'
  c.lineWidth = Math.max(1, h * 0.1)
  c.beginPath()
  c.moveTo(cx - h * 0.62, y)
  c.lineTo(cx - h * 0.62, y + h)
  c.moveTo(cx + h * 0.62, y)
  c.lineTo(cx + h * 0.62, y + h)
  c.stroke()
  c.fillStyle = '#f2f2f2'
  c.beginPath()
  c.arc(cx + ball * (w / 2 - h / 2), y + h / 2, h * 0.42, 0, TAU)
  c.fill()
}

/** Cinta vertical con su cifra grande en el centro. */
function tape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
  span: number,
  step: number,
  right: boolean,
  color = '#fff',
): void {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = 'rgba(0,0,0,0.42)'
  c.fillRect(x, y, w, h)
  const ppu = h / span
  c.strokeStyle = '#fff'
  c.fillStyle = '#fff'
  c.lineWidth = Math.max(1, h * 0.006)
  c.textBaseline = 'middle'
  c.textAlign = right ? 'left' : 'right'
  c.font = `600 ${Math.round(Math.min(w * 0.3, h * 0.06))}px ${FONT}`
  const v0 = Math.floor((value - span / 2) / step) * step
  for (let v = v0; v <= value + span / 2 + step; v += step) {
    if (v < 0 && span < 1000) continue
    const yy = y + h / 2 - (v - value) * ppu
    const tx = right ? x : x + w
    c.beginPath()
    c.moveTo(tx, yy)
    c.lineTo(tx + (right ? w * 0.18 : -w * 0.18), yy)
    c.stroke()
    if (Math.round(v / step) % 2 === 0) c.fillText(`${Math.round(v)}`, tx + (right ? w * 0.24 : -w * 0.24), yy)
  }
  c.restore()
  // caja de la cifra
  const bh = Math.min(h * 0.16, w * 0.62)
  c.fillStyle = '#000'
  c.strokeStyle = '#fff'
  c.lineWidth = Math.max(1, h * 0.006)
  roundRect(c, x + w * 0.02, y + h / 2 - bh / 2, w * 0.96, bh, bh * 0.12)
  c.fill()
  c.stroke()
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  fitText(c, `${Math.round(value)}`, x + w / 2, y + h / 2 + bh * 0.04, bh * 0.82, w * 0.88, FONT)
}

function headingStrip(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hdg: number): void {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = 'rgba(0,0,0,0.5)'
  c.fillRect(x, y, w, h)
  const ppd = w / 90
  c.strokeStyle = '#fff'
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = Math.max(1, h * 0.05)
  const h0 = Math.round(hdg / 10) * 10
  for (let k = -60; k <= 60; k += 10) {
    const hh = (((h0 + k) % 360) + 360) % 360
    const xx = x + w / 2 + (h0 + k - hdg) * ppd
    c.beginPath()
    c.moveTo(xx, y + h)
    c.lineTo(xx, y + h * (hh % 30 === 0 ? 0.62 : 0.8))
    c.stroke()
    if (hh % 30 !== 0) continue
    const txt = hh === 0 ? 'N' : hh === 90 ? 'E' : hh === 180 ? 'S' : hh === 270 ? t('hud.west') : `${hh / 10}`
    c.font = `700 ${Math.round(h * 0.5)}px ${FONT}`
    c.fillText(txt, xx, y + h * 0.32)
  }
  c.restore()
  // cifra
  const bw = Math.max(h * 1.9, w * 0.14)
  c.fillStyle = '#000'
  c.strokeStyle = '#fff'
  c.lineWidth = Math.max(1, h * 0.05)
  roundRect(c, x + w / 2 - bw / 2, y, bw, h, h * 0.12)
  c.fill()
  c.stroke()
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  fitText(c, `${String(Math.round((hdg + 360) % 360) % 360).padStart(3, '0')}°`, x + w / 2, y + h * 0.54, h * 0.78, bw * 0.9, FONT)
}

/** Pantalla de vuelo: horizonte a todo el fondo, cintas de velocidad y altitud, rumbo y bola. */
function pfd(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: PanelData, tapes = true): void {
  horizon(c, x, y, w, h, d)
  if (tapes) {
    const tw = Math.min(w * 0.2, h * 0.34)
    tape(c, x, y + h * 0.13, tw, h * 0.74, Math.max(0, d.ias), 100, 10, false)
    tape(c, x + w - tw, y + h * 0.13, tw, h * 0.74, d.alt, 500, 50, true)
    // variómetro: cifra bajo la altitud
    c.fillStyle = 'rgba(0,0,0,0.55)'
    c.fillRect(x + w - tw, y + h * 0.87, tw, h * 0.13)
    c.fillStyle = d.vs < -700 ? AMBER : '#9effa8'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const vs = Math.round(d.vs / 50) * 50
    fitText(c, `${vs > 0 ? '+' : ''}${vs}`, x + w - tw / 2, y + h * 0.94, h * 0.085, tw * 0.9, FONT)
    c.fillStyle = 'rgba(0,0,0,0.55)'
    c.fillRect(x, y + h * 0.87, tw, h * 0.13)
    c.fillStyle = '#fff'
    fitText(c, 'km/h', x + tw / 2, y + h * 0.94, h * 0.07, tw * 0.9, FONT, 600)
  }
  headingStrip(c, x + w * 0.22, y, w * 0.56, h * 0.115, d.h.heading)
  slipBall(c, x + w / 2, y + h * 0.9, w * 0.3, h * 0.065, d.ball)
}

/** Barra horizontal de un dato de motor, con sus zonas de color y la cifra. */
function bar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  v: number,
  min: number,
  max: number,
  zones: [number, number, string][],
  txt: string,
): void {
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  c.fillStyle = '#cfd3d8'
  fitText(c, label, x, y + h * 0.3, h * 0.46, w * 0.5, FONT, 600)
  const k = clamp((v - min) / (max - min), 0, 1)
  let color = '#9effa8'
  for (const [a, b, cc] of zones) if (v >= a && v <= b) color = col(cc)
  c.textAlign = 'right'
  c.fillStyle = color
  fitText(c, txt, x + w, y + h * 0.3, h * 0.56, w * 0.48, FONT)
  const by = y + h * 0.66
  const bh = h * 0.26
  c.fillStyle = '#23262b'
  c.fillRect(x, by, w, bh)
  for (const [a, b, cc] of zones) {
    c.fillStyle = col(cc)
    c.globalAlpha = 0.55
    c.fillRect(x + w * clamp((a - min) / (max - min), 0, 1), by + bh * 0.72, w * clamp((b - a) / (max - min), 0, 1), bh * 0.28)
    c.globalAlpha = 1
  }
  c.fillStyle = color
  c.fillRect(x, by, w * k, bh * 0.7)
}

/** Arco con aguja y cifra grande (vueltas del motor o del rotor en una pantalla). */
function arcGauge(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, label: string, v: number, sc: Scale, digits: string): void {
  c.lineWidth = r * 0.16
  c.strokeStyle = '#2a2d33'
  c.beginPath()
  c.arc(cx, cy, r * 0.86, clk(sc.from), clk(sc.to))
  c.stroke()
  for (const [a, b, cc] of sc.arcs ?? []) {
    c.strokeStyle = col(cc)
    c.beginPath()
    c.arc(cx, cy, r * 0.86, clk(sc.from + ((clamp(a, sc.min, sc.max) - sc.min) / (sc.max - sc.min)) * (sc.to - sc.from)), clk(sc.from + ((clamp(b, sc.min, sc.max) - sc.min) / (sc.max - sc.min)) * (sc.to - sc.from)))
    c.stroke()
  }
  const a = clk(sc.from + clamp((v - sc.min) / (sc.max - sc.min), 0, 1) * (sc.to - sc.from))
  c.strokeStyle = '#fff'
  c.lineWidth = r * 0.07
  c.beginPath()
  c.moveTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45)
  c.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98)
  c.stroke()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#fff'
  fitText(c, digits, cx, cy + r * 0.08, r * 0.52, r * 1.2, FONT)
  c.fillStyle = '#cfd3d8'
  fitText(c, label, cx, cy + r * 0.62, r * 0.26, r * 1.3, FONT, 600)
}

/** Página de motor: arcos de motor y rotor y barras de aceite, culatas, combustible y batería. */
function ems(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: PanelData): void {
  c.fillStyle = '#07090b'
  c.fillRect(x, y, w, h)
  const pad = Math.min(w, h) * 0.04
  const wide = w > h * 1.25
  // arcos
  const ar = wide ? Math.min(h * 0.27, w * 0.15) : Math.min(w * 0.23, h * 0.16)
  const ay = y + pad + ar
  const off = d.h.engineOn ? `${Math.round(d.engine / 10) * 10}` : 'OFF'
  const es = tachScale(d, { k: '', u: 0, v: 0, from: -120, to: 120 })
  const rs = rotorScale(d, { k: '', u: 0, v: 0, from: -120, to: 120 })
  let bx: number
  let by: number
  let bw: number
  let bh: number
  if (wide) {
    arcGauge(c, x + pad + ar, ay, ar, 'ENGINE RPM', d.engine, es, off)
    arcGauge(c, x + pad + ar, ay + ar * 2 + pad * 0.6, ar * 0.92, 'ROTOR RPM', d.rotor, rs, `${Math.round(d.rotor)}`)
    bx = x + pad * 2 + ar * 2.1
    by = y + pad
    bw = x + w - pad - bx
    bh = h - pad * 2
  } else {
    arcGauge(c, x + w * 0.27, ay, ar, 'ENGINE RPM', d.engine, es, off)
    arcGauge(c, x + w * 0.73, ay, ar, 'ROTOR RPM', d.rotor, rs, `${Math.round(d.rotor)}`)
    bx = x + pad
    by = ay + ar * 1.1
    bw = w - pad * 2
    bh = y + h - pad - by
  }
  const rows: [string, number, number, number, [number, number, string][], string][] = [
    ['OIL °C', d.oilT, 40, 140, [[50, 90, 'y'], [90, 110, 'g'], [110, 130, 'y'], [130, 140, 'r']], `${Math.round(d.oilT)}`],
    ['OIL bar', d.oilP, 0, 8, [[0, 0.8, 'r'], [0.8, 2, 'y'], [2, 5, 'g'], [5, 7, 'y']], d.oilP.toFixed(1)],
    ['CHT °C', d.cht, 40, 150, [[50, 135, 'g'], [135, 150, 'r']], `${Math.round(d.cht)}`],
    ['EGT °C', d.egt, 0, 950, [[300, 850, 'g'], [850, 880, 'y'], [880, 950, 'r']], `${Math.round(d.egt / 5) * 5}`],
    ['FUEL l', d.fuel, 0, 1, [[0, 0.15, 'r'], [0.15, 1, 'g']], `${Math.round(d.h.fuelL ?? d.fuel * 100)}`],
    ['VOLT', d.volts, 10, 16, [[10, 12, 'y'], [12, 14.6, 'g'], [14.6, 16, 'r']], d.volts.toFixed(1)],
  ]
  const rh = bh / rows.length
  rows.forEach(([label, v, min, max, zones, txt], i) => bar(c, bx, by + i * rh + rh * 0.08, bw, rh * 0.84, label, v, min, max, zones, txt))
}

/** Página de navegación: arco de rumbo, avión, anillos y datos (sin cartografía). */
function navPage(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, d: PanelData): void {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  const bg = c.createLinearGradient(0, y, 0, y + h)
  bg.addColorStop(0, '#10261a')
  bg.addColorStop(1, '#0b1a12')
  c.fillStyle = bg
  c.fillRect(x, y, w, h)
  const cx = x + w / 2
  const cy = y + h * 0.68
  const r = Math.min(w * 0.46, h * 0.56)
  c.strokeStyle = 'rgba(255,255,255,0.28)'
  c.lineWidth = Math.max(1, h * 0.004)
  for (const k of [0.5, 1]) {
    c.beginPath()
    c.arc(cx, cy, r * k, 0, TAU)
    c.stroke()
  }
  // rosa girada: rumbo arriba
  c.save()
  c.translate(cx, cy)
  c.rotate(-d.h.heading * DEG)
  c.strokeStyle = '#fff'
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let hdg = 0; hdg < 360; hdg += 10) {
    const a = clk(hdg)
    const big = hdg % 30 === 0
    c.lineWidth = Math.max(1, h * (big ? 0.008 : 0.004))
    c.beginPath()
    c.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    c.lineTo(Math.cos(a) * r * (big ? 0.92 : 0.96), Math.sin(a) * r * (big ? 0.92 : 0.96))
    c.stroke()
    if (!big) continue
    c.save()
    c.rotate(hdg * DEG)
    c.font = `700 ${Math.round(h * 0.055)}px ${FONT}`
    c.fillText(hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? t('hud.west') : `${hdg / 10}`, 0, -r * 0.83)
    c.restore()
  }
  // de dónde viene el viento
  if (d.h.windKt > 0.5) {
    c.rotate(d.h.windFrom * DEG)
    c.fillStyle = CYAN
    c.beginPath()
    c.moveTo(0, -r * 0.62)
    c.lineTo(-r * 0.05, -r * 0.74)
    c.lineTo(r * 0.05, -r * 0.74)
    c.closePath()
    c.fill()
  }
  c.restore()
  // rumbo y avión
  c.strokeStyle = '#ff5bd1'
  c.lineWidth = Math.max(1.5, h * 0.008)
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx, cy - r)
  c.stroke()
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(cx, cy - h * 0.05)
  c.lineTo(cx + h * 0.035, cy + h * 0.035)
  c.lineTo(cx, cy + h * 0.018)
  c.lineTo(cx - h * 0.035, cy + h * 0.035)
  c.closePath()
  c.fill()
  c.restore()
  // datos: cuatro cajas arriba
  const fields: [string, string][] = [
    ['GS', `${Math.round(d.h.gsKmh)}`],
    ['TRK', `${String(Math.round((d.h.heading + 360) % 360) % 360).padStart(3, '0')}°`],
    ['ALT', `${Math.round(d.alt / 10) * 10}`],
    ['WIND', `${String(Math.round(d.h.windFrom)).padStart(3, '0')}/${Math.round(d.h.windKt)}`],
  ]
  const fw = w / fields.length
  const fh = h * 0.17
  c.fillStyle = 'rgba(0,0,0,0.72)'
  c.fillRect(x, y, w, fh)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  fields.forEach(([k, v], i) => {
    c.fillStyle = '#8fd6a6'
    fitText(c, k, x + fw * (i + 0.5), y + fh * 0.24, fh * 0.3, fw * 0.9, FONT, 600)
    c.fillStyle = '#fff'
    fitText(c, v, x + fw * (i + 0.5), y + fh * 0.66, fh * 0.52, fw * 0.92, FONT)
  })
}

/** Marco pintado de una pantalla: cuerpo negro con la pantalla hundida `m` (fracción del lado corto). */
function screenRect(W: number, H: number, s: Slot): [number, number, number, number] {
  const m = num(s.margin, 0.045) * Math.min(W, H)
  const bot = num(s.chin, 0) * H
  return [m, m, W - 2 * m, H - 2 * m - bot]
}
function screenBody(g: CanvasRenderingContext2D, W: number, H: number, s: Slot): void {
  g.fillStyle = '#0c0d0f'
  g.fillRect(0, 0, W, H)
  const [x, y, w, h] = screenRect(W, H, s)
  g.fillStyle = '#000'
  g.fillRect(x, y, w, h)
  // botones de la barbilla
  const chin = num(s.chin, 0) * H
  const nb = num(s.buttons, 0)
  if (chin > 0 && nb > 0) {
    const bw = (w / nb) * 0.62
    for (let i = 0; i < nb; i++) {
      g.fillStyle = '#26282c'
      roundRect(g, x + (w / nb) * (i + 0.5) - bw / 2, H - chin * 0.82, bw, chin * 0.6, chin * 0.12)
      g.fill()
    }
  }
  const brand = str(s.brand, '')
  if (brand && chin > 0) {
    g.fillStyle = 'rgba(255,255,255,0.5)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, brand, W / 2, H - chin * 0.5, chin * 0.42, w * 0.4, FONT, 600)
  }
}

class Efis extends Rect {
  constructor(s: Slot) {
    super(s, 0.15, 0.11)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    screenBody(g, W, H, this.s)
  }
  key(d: PanelData): string {
    return `${Math.round(d.pitch * 400)}|${Math.round(d.roll * 400)}|${Math.round(d.ias)}|${Math.round(d.alt / 5)}|${Math.round(d.h.heading)}|${Math.round(d.ball * 40)}|${Math.round(d.vs / 50)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const [x, y, w, h] = screenRect(W, H, this.s)
    pfd(c, x, y, w, h, d, this.s.tapes !== false)
  }
}

class Ems extends Rect {
  constructor(s: Slot) {
    super(s, 0.12, 0.09)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    screenBody(g, W, H, this.s)
  }
  key(d: PanelData): string {
    return `${Math.round(d.engine / 20)}|${Math.round(d.rotor / 3)}|${Math.round(d.oilT)}|${Math.round(d.oilP * 10)}|${Math.round(d.cht)}|${Math.round(d.egt / 5)}|${Math.round(d.fuel * 100)}|${Math.round(d.volts * 10)}|${d.h.engineOn}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const [x, y, w, h] = screenRect(W, H, this.s)
    ems(c, x, y, w, h, d)
  }
}

/** Pantalla partida: vuelo + motor (+ navegación si `nav`). */
class Mfd extends Rect {
  constructor(s: Slot) {
    super(s, 0.25, 0.17)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    screenBody(g, W, H, this.s)
  }
  key(d: PanelData): string {
    return `${Math.round(d.pitch * 400)}|${Math.round(d.roll * 400)}|${Math.round(d.ias)}|${Math.round(d.alt / 5)}|${Math.round(d.h.heading)}|${Math.round(d.ball * 40)}|${Math.round(d.engine / 20)}|${Math.round(d.rotor / 3)}|${Math.round(d.oilT)}|${Math.round(d.cht)}|${Math.round(d.fuel * 100)}|${Math.round(d.vs / 50)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const [x, y, w, h] = screenRect(W, H, this.s)
    const nav = this.s.nav === true
    if (w >= h) {
      const k = num(this.s.split, nav ? 0.42 : 0.6)
      pfd(c, x, y, w * k, h, d)
      if (nav) {
        const k2 = (1 - k) * 0.5
        navPage(c, x + w * k, y, w * k2, h, d)
        ems(c, x + w * (k + k2), y, w * k2, h, d)
      } else ems(c, x + w * k, y, w * (1 - k), h, d)
      c.fillStyle = '#000'
      c.fillRect(x + w * k - 1, y, 2, h)
    } else {
      const k = num(this.s.split, 0.55)
      pfd(c, x, y, w, h * k, d)
      if (nav) navPage(c, x, y + h * k, w, h * (1 - k), d)
      else ems(c, x, y + h * k, w, h * (1 - k), d)
      c.fillStyle = '#000'
      c.fillRect(x, y + h * k - 1, w, 2)
    }
  }
}

class Nav extends Rect {
  constructor(s: Slot) {
    super(s, 0.2, 0.13)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    screenBody(g, W, H, this.s)
  }
  key(d: PanelData): string {
    return `${Math.round(d.h.heading)}|${Math.round(d.h.gsKmh)}|${Math.round(d.alt / 10)}|${Math.round(d.h.windFrom / 5)}|${Math.round(d.h.windKt)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const [x, y, w, h] = screenRect(W, H, this.s)
    navPage(c, x, y, w, h, d)
  }
}

/** Cuerpo de un equipo (radio, transpondedor) con su pantalla LCD y mandos pintados. */
function deviceBody(g: CanvasRenderingContext2D, W: number, H: number, s: Slot, lcd: [number, number, number, number]): void {
  g.fillStyle = '#131416'
  g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(255,255,255,0.12)'
  g.lineWidth = Math.max(1, H * 0.015)
  g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, H - 2 * g.lineWidth)
  const [x, y, w, h] = lcd
  g.fillStyle = '#030504'
  roundRect(g, x, y, w, h, Math.min(w, h) * 0.06)
  g.fill()
  // mandos: uno o dos botones giratorios bajo o junto a la pantalla
  const knobs = num(s.knobs, 2)
  const below = H - (y + h) > H * 0.22
  for (let i = 0; i < knobs; i++) {
    const r = below ? Math.min((H - y - h) * 0.36, W * 0.11) : Math.min(H * 0.2, (W - x - w) * 0.36)
    const kx = below ? (knobs === 1 ? W * 0.78 : W * (0.2 + (0.6 * i) / Math.max(1, knobs - 1))) : x + w + (W - x - w) / 2
    const ky = below ? y + h + (H - y - h) / 2 : H * (knobs === 1 ? 0.5 : 0.28 + (0.44 * i) / Math.max(1, knobs - 1))
    const rg = g.createRadialGradient(kx - r * 0.3, ky - r * 0.3, r * 0.1, kx, ky, r)
    rg.addColorStop(0, '#4a4d52')
    rg.addColorStop(1, '#17181a')
    g.fillStyle = rg
    g.beginPath()
    g.arc(kx, ky, r, 0, TAU)
    g.fill()
    g.strokeStyle = '#e8e8e8'
    g.lineWidth = Math.max(1, r * 0.12)
    g.beginPath()
    g.moveTo(kx, ky - r * 0.3)
    g.lineTo(kx, ky - r * 0.9)
    g.stroke()
  }
  const brand = str(s.brand, '')
  if (brand) {
    g.fillStyle = 'rgba(255,255,255,0.45)'
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    fitText(g, brand, x, y * 0.5, Math.max(6, y * 0.6), w, FONT, 600)
  }
}
function lcdArea(W: number, H: number, s: Slot): [number, number, number, number] {
  // equipo cuadrado (hueco de 57 mm): pantalla arriba y mandos abajo; equipo ancho: mandos a la derecha
  if (W < H * 1.5) return [W * 0.08, H * (s.brand ? 0.14 : 0.08), W * 0.84, H * 0.5]
  return [W * 0.03, H * 0.12, W * 0.74, H * 0.76]
}

class Com extends Rect {
  constructor(s: Slot) {
    super(s, 0.061, 0.061)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    deviceBody(g, W, H, this.s, lcdArea(W, H, this.s))
  }
  key(d: PanelData): string {
    return `${d.h.engineOn}|${d.radio}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    if (!d.h.engineOn) return
    const [x, y, w, h] = lcdArea(W, H, this.s)
    c.fillStyle = '#0b2412'
    roundRect(c, x, y, w, h, Math.min(w, h) * 0.06)
    c.fill()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#9dffb2'
    fitText(c, str(this.s.freq, '122.505'), x + w / 2, y + h * 0.33, h * 0.5, w * 0.92, MONO)
    if (d.radio) {
      const label = d.radio === 2 ? 'TX' : 'RX'
      c.fillStyle = d.radio === 2 ? '#ff6b5a' : '#9dffb2'
      fitText(c, label, x + w / 2, y + h * 0.77, h * 0.34, w * 0.9, MONO)
    } else {
      c.fillStyle = 'rgba(157,255,178,0.7)'
      fitText(c, str(this.s.stby, '123.500'), x + w / 2, y + h * 0.77, h * 0.3, w * 0.8, MONO, 600)
    }
  }
}

class Xpdr extends Rect {
  constructor(s: Slot) {
    super(s, 0.061, 0.061)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    deviceBody(g, W, H, this.s, lcdArea(W, H, this.s))
  }
  key(d: PanelData): string {
    return `${d.h.engineOn}|${Math.round(d.alt / 100)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    if (!d.h.engineOn) return
    const [x, y, w, h] = lcdArea(W, H, this.s)
    c.fillStyle = '#0b2412'
    roundRect(c, x, y, w, h, Math.min(w, h) * 0.06)
    c.fill()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#9dffb2'
    fitText(c, str(this.s.code, '7000'), x + w / 2, y + h * 0.33, h * 0.5, w * 0.9, MONO)
    c.fillStyle = 'rgba(157,255,178,0.75)'
    fitText(c, `ALT FL${String(Math.max(0, Math.round(d.alt / 100))).padStart(3, '0')}`, x + w / 2, y + h * 0.77, h * 0.28, w * 0.9, MONO, 600)
  }
}

/** Pantalla LCD de datos: filas [rótulo, dato, unidad, decimales]. */
class Lcd extends Rect {
  private rows: [string, string, string, number][]
  constructor(s: Slot) {
    super(s, 0.07, 0.045)
    this.rows = (Array.isArray(s.rows) ? s.rows : [['RPM', 'engine', '', 0]]) as [string, string, string, number][]
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#101113'
    g.fillRect(0, 0, W, H)
    const title = str(this.s.title, '')
    if (title) {
      g.fillStyle = 'rgba(255,255,255,0.6)'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, title, W / 2, H * 0.09, H * 0.12, W * 0.9, FONT, 600)
    }
  }
  private vals(d: PanelData): string[] {
    return this.rows.map(([, src, , dec]) => (d.h.engineOn || src === 'hobbs' ? srcValue(d, src).toFixed(dec ?? 0) : '---'))
  }
  key(d: PanelData): string {
    return this.vals(d).join('|')
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const top = this.s.title ? H * 0.18 : H * 0.06
    const x = W * 0.05
    const w = W * 0.9
    const h = H * 0.94 - top
    c.fillStyle = str(this.s.bg, '#a9b79a')
    roundRect(c, x, top, w, h, Math.min(w, h) * 0.05)
    c.fill()
    const ink = str(this.s.ink, '#10160e')
    const vals = this.vals(d)
    const rh = h / this.rows.length
    c.textBaseline = 'middle'
    this.rows.forEach(([label, , unit], i) => {
      const cy = top + rh * (i + 0.5)
      c.fillStyle = ink
      c.textAlign = 'left'
      fitText(c, label, x + w * 0.04, cy, rh * 0.42, w * 0.34, FONT, 700)
      c.textAlign = 'right'
      const uw = unit ? w * 0.2 : 0
      fitText(c, vals[i], x + w * 0.96 - uw, cy + rh * 0.03, rh * 0.74, w * 0.56 - uw, MONO)
      if (unit) fitText(c, unit, x + w * 0.96, cy + rh * 0.1, rh * 0.36, uw * 0.9, FONT, 600)
    })
  }
}

/** Cuentahoras. */
class Hobbs extends Rect {
  glow = false
  constructor(s: Slot) {
    super(s, 0.05, 0.022)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#0c0c0d'
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,0.55)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, 'HOURS', W / 2, H * 0.16, H * 0.22, W * 0.8, FONT, 600)
  }
  key(d: PanelData): string {
    return d.hobbs.toFixed(1)
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const txt = d.hobbs.toFixed(1).padStart(6, '0')
    const cw = (W * 0.9) / txt.length
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i]
      if (ch === '.') continue
      const last = i === txt.length - 1
      c.fillStyle = last ? '#e8e8e8' : '#1c1c1e'
      c.fillRect(W * 0.05 + i * cw + cw * 0.06, H * 0.32, cw * 0.88, H * 0.58)
      c.fillStyle = last ? '#111' : '#f0f0f0'
      fitText(c, ch, W * 0.05 + (i + 0.5) * cw, H * 0.63, H * 0.5, cw * 0.8, MONO)
    }
  }
}

/** Si un piloto está encendido: true, false o 'blink'. */
export function lampState(id: string, d: PanelData): boolean | 'blink' {
  const h = d.h
  const running = h.engineOn && d.engine > 400
  switch (id) {
    case 'on':
    case 'power':
    case 'master':
      return true
    case 'gen':
    case 'charge':
    case 'lowvolt':
      return !running
    case 'oilp':
      return !running || h.oilLow === true
    case 'fuel':
    case 'fuellow':
      return h.fuelLow === true
    // pilotos de nivel de combustible (columna de LED de los ELA): encendido por encima de esa fracción
    case 'fuel75':
      return d.fuel > 0.75
    case 'fuel50':
      return d.fuel > 0.5
    case 'fuel25':
      return d.fuel > 0.25
    case 'prerot':
    case 'clutch':
      return h.prerot
    case 'rbrake':
    case 'brakemode':
      return h.rotorBrake
    case 'flight':
      return !h.rotorBrake
    case 'brake':
    case 'park':
      return h.parkBrake
    case 'lowrotor':
      return !h.onGround && d.rotor < 280 * (h.rpmWarn ?? h.rpmScale ?? 1) ? 'blink' : false
    case 'engine':
      return !h.engineOn
    case 'pump':
    case 'ign':
      return h.engineOn
    case 'lights':
    case 'strobe':
      return d.lightsOn
    case 'cht':
      return d.cht > 135
    case 'tx':
      return d.radio === 2
    case 'rx':
      return d.radio === 1
    case 'gearup':
      return h.gear === 'up'
    case 'geardown':
      return h.gear === 'down' || h.gear === undefined
    case 'gearmove':
      return h.gear === 'moving' ? 'blink' : false
    // compensador del todo adelante (condición del prerrotador en algunos aparatos)
    case 'trim0':
      return h.trim <= -0.9
    default:
      return false
  }
}

const LAMP: Record<string, [string, string]> = {
  g: ['#3ddc6a', '#12301b'],
  y: ['#ffd23a', '#33300f'],
  a: ['#ff9a1f', '#3a2410'],
  r: ['#ff3b30', '#3a1210'],
  b: ['#4fb6ff', '#10263a'],
  w: ['#f4f4f0', '#2e2e2c'],
}

function drawLamp(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, on: boolean, text: string, roundLamp: boolean): void {
  const [lit, dark] = LAMP[color] ?? LAMP.g
  c.fillStyle = on ? lit : dark
  if (roundLamp) {
    const r = Math.min(w, h) / 2
    c.beginPath()
    c.arc(x + w / 2, y + h / 2, r * 0.86, 0, TAU)
    c.fill()
    if (on) {
      c.fillStyle = 'rgba(255,255,255,0.55)'
      c.beginPath()
      c.arc(x + w / 2 - r * 0.25, y + h / 2 - r * 0.25, r * 0.25, 0, TAU)
      c.fill()
    }
    return
  }
  roundRect(c, x + w * 0.03, y + h * 0.06, w * 0.94, h * 0.88, Math.min(w, h) * 0.12)
  c.fill()
  if (!text) return
  c.fillStyle = on ? '#111' : 'rgba(230,230,230,0.42)'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const lines = text.split('\n')
  lines.forEach((ln, i) => fitText(c, ln, x + w / 2, y + h * ((i + 0.5) / lines.length) * 0.9 + h * 0.07, (h * 0.5) / lines.length + h * 0.08, w * 0.84, FONT))
}

/** Un piloto: redondo (LED) o rectangular con su texto. */
class Lamp implements Instrument {
  w: number
  h: number
  round: boolean
  glow = true
  private s: Slot
  constructor(s: Slot) {
    this.s = s
    this.round = typeof s.d === 'number'
    this.w = num(s.d, num(s.w, 0.02))
    this.h = num(s.d, num(s.h, 0.012))
  }
  scaleKey(): string {
    return ''
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#08090a'
    g.fillRect(0, 0, W, H)
  }
  key(d: PanelData): string {
    const st = lampState(str(this.s.id, ''), d)
    return `${st === 'blink' ? d.time % 0.6 < 0.35 : st}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const st = lampState(str(this.s.id, ''), d)
    drawLamp(c, 0, 0, W, H, str(this.s.color, 'r'), st === 'blink' ? d.time % 0.6 < 0.35 : st, str(this.s.text, ''), this.round)
  }
}

/** Fila o rejilla de avisos: lamps = [[texto, id, color], …]. */
class Ann extends Rect {
  private lamps: [string, string, string][]
  private cols: number
  constructor(s: Slot) {
    super(s, 0.12, 0.016)
    this.lamps = (Array.isArray(s.lamps) ? s.lamps : []) as [string, string, string][]
    this.cols = num(s.cols, this.lamps.length || 1)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#0a0b0c'
    g.fillRect(0, 0, W, H)
  }
  private states(d: PanelData): boolean[] {
    const on = d.time % 0.6 < 0.35
    return this.lamps.map(([, id]) => {
      const st = lampState(id, d)
      return st === 'blink' ? on : st
    })
  }
  key(d: PanelData): string {
    return this.states(d).join('')
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const rows = Math.ceil(this.lamps.length / this.cols)
    const cw = W / this.cols
    const ch = H / rows
    const st = this.states(d)
    this.lamps.forEach(([text, , color], i) => drawLamp(c, (i % this.cols) * cw, Math.floor(i / this.cols) * ch, cw, ch, color, st[i], text, false))
  }
}

/** Barra de pilotos de posición (compensador): el que toca, encendido. */
class LedBar extends Rect {
  constructor(s: Slot) {
    super(s, 0.012, 0.05)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#0a0b0c'
    g.fillRect(0, 0, W, H)
  }
  private idx(d: PanelData): number {
    const n = num(this.s.n, 9)
    return Math.round(((clamp(srcValue(d, str(this.s.src, 'trim')), -1, 1) + 1) / 2) * (n - 1))
  }
  key(d: PanelData): string {
    return `${this.idx(d)}`
  }
  paint(c: CanvasRenderingContext2D, W: number, H: number, d: PanelData): void {
    const n = num(this.s.n, 9)
    const vertical = H >= W
    const k = this.idx(d)
    const color = str(this.s.color, 'g')
    for (let i = 0; i < n; i++) {
      const on = i === k
      const mid = i === (n - 1) / 2
      const [lit, dark] = LAMP[mid && !on ? 'w' : color] ?? LAMP.g
      c.fillStyle = on ? lit : dark
      // morro arriba = arriba
      if (vertical) roundRect(c, W * 0.15, H - ((i + 1) * H) / n + H * 0.012, W * 0.7, H / n - H * 0.024, W * 0.12)
      else roundRect(c, (i * W) / n + W * 0.012, H * 0.15, W / n - W * 0.024, H * 0.7, H * 0.12)
      c.fill()
    }
  }
}

/** Equipo fijo sin datos (interfono, mando de baliza…): caja con título, botones y mandos pintados. */
class Device extends Rect {
  glow = false
  constructor(s: Slot) {
    super(s, 0.06, 0.03)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = str(this.s.bg, '#141517')
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(255,255,255,0.14)'
    g.lineWidth = Math.max(1, Math.min(W, H) * 0.02)
    g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, H - 2 * g.lineWidth)
    const title = str(this.s.title, '')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (title) {
      g.fillStyle = 'rgba(255,255,255,0.75)'
      const lines = title.split('\n')
      lines.forEach((ln, i) => fitText(g, ln, W / 2, H * (0.2 + i * 0.2), H * 0.2, W * 0.9, FONT, 700))
    }
    const knobs = num(this.s.knobs, 0)
    for (let i = 0; i < knobs; i++) {
      const r = Math.min(H * 0.22, (W / Math.max(1, knobs)) * 0.32)
      const kx = (W / knobs) * (i + 0.5)
      const ky = H * 0.66
      const rg = g.createRadialGradient(kx - r * 0.3, ky - r * 0.3, r * 0.1, kx, ky, r)
      rg.addColorStop(0, '#4a4d52')
      rg.addColorStop(1, '#17181a')
      g.fillStyle = rg
      g.beginPath()
      g.arc(kx, ky, r, 0, TAU)
      g.fill()
      g.strokeStyle = '#e8e8e8'
      g.lineWidth = Math.max(1, r * 0.12)
      g.beginPath()
      g.moveTo(kx, ky - r * 0.3)
      g.lineTo(kx, ky - r * 0.9)
      g.stroke()
    }
  }
  key(): string {
    return ''
  }
  paint(): void {}
}

/**
 * Instrumento redondo de pantalla (MGL Velocity/Blaze, Kanardia…): la cifra grande en el centro, su
 * nombre arriba, la unidad abajo y un arco con sus zonas de color y el índice. Opciones: src (dato), title,
 * unit, dec, min, max, arcs; src2 + title2 + dec2 para una segunda cifra menor (rotor y motor en uno);
 * mul (factor de unidades), bg / ink (pantalla monocroma: p. ej. bg '#a9b79a', ink '#10160e').
 */
class RoundLcd extends Round {
  glow = true
  private v(d: PanelData, src: string): number {
    return srcValue(d, src) * num(this.s.mul, 1)
  }
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    g.fillStyle = '#0b0c0d'
    g.fillRect(0, 0, W, W)
    g.fillStyle = str(this.s.bg, '#020303')
    g.beginPath()
    g.arc(R, R, R * 0.9, 0, TAU)
    g.fill()
  }
  key(d: PanelData): string {
    const dec = num(this.s.dec, 0)
    const a = this.v(d, str(this.s.src, 'engine')).toFixed(dec)
    const b = typeof this.s.src2 === 'string' ? this.v(d, this.s.src2).toFixed(num(this.s.dec2, 0)) : ''
    return `${a}|${b}|${d.h.engineOn}`
  }
  paint(c: CanvasRenderingContext2D, W: number, _H: number, d: PanelData): void {
    const R = W / 2
    const ink = str(this.s.ink, '#f2f2ee')
    const v = this.v(d, str(this.s.src, 'engine'))
    const min = num(this.s.min, 0)
    const max = num(this.s.max, 100)
    const sc: Scale = { min, max, from: -130, to: 130, major: max - min, minor: max - min, arcs: (this.s.arcs as [number, number, string][] | undefined) ?? [] }
    // arco: fondo, zonas y lo que marca
    c.lineWidth = R * 0.11
    c.strokeStyle = 'rgba(128,128,128,0.35)'
    c.beginPath()
    c.arc(R, R, R * 0.76, clk(sc.from), clk(sc.to))
    c.stroke()
    let color = ink
    for (const [a, b, cc] of sc.arcs ?? []) {
      c.strokeStyle = col(cc)
      c.globalAlpha = 0.5
      c.beginPath()
      c.arc(R, R, R * 0.76, angleOf(sc, Math.max(min, a)), angleOf(sc, Math.min(max, b)))
      c.stroke()
      c.globalAlpha = 1
      if (v >= a && v <= b) color = col(cc)
    }
    if (color === GREEN) color = ink
    c.strokeStyle = color
    c.lineWidth = R * 0.13
    c.beginPath()
    c.arc(R, R, R * 0.76, clk(sc.from), angleOf(sc, clamp(v, min, max)))
    c.stroke()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    const two = typeof this.s.src2 === 'string'
    fitText(c, str(this.s.title, ''), R, R - R * (two ? 0.5 : 0.42), R * 0.19, R * 0.9, FONT, 700)
    c.fillStyle = color
    fitText(c, v.toFixed(num(this.s.dec, 0)), R, R - R * (two ? 0.16 : 0.0), R * (two ? 0.4 : 0.52), R * 1.15, FONT)
    c.fillStyle = ink
    if (two) {
      fitText(c, str(this.s.title2, ''), R, R + R * 0.17, R * 0.16, R * 0.9, FONT, 700)
      fitText(c, this.v(d, this.s.src2 as string).toFixed(num(this.s.dec2, 0)), R, R + R * 0.44, R * 0.34, R * 0.95, FONT)
    } else fitText(c, str(this.s.unit, ''), R, R + R * 0.42, R * 0.18, R * 0.8, FONT, 600)
  }
}

/** Hueco vacío con su tapa (o un instrumento que no se simula): disco negro con un rótulo opcional. */
class Blank extends Round {
  paintStatic(g: CanvasRenderingContext2D, W: number): void {
    const R = W / 2
    g.fillStyle = str(this.s.bg, '#0b0b0c')
    g.fillRect(0, 0, W, W)
    const title = str(this.s.title, '')
    if (!title) return
    g.fillStyle = 'rgba(240,240,236,0.7)'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    title.split('\n').forEach((ln, i, all) => fitText(g, ln, R, R + (i - (all.length - 1) / 2) * R * 0.3, R * 0.24, R * 1.4, FONT))
  }
  key(): string {
    return ''
  }
  paint(): void {}
}

/** Instrumento de un hueco (null: tipo desconocido, el hueco se queda vacío y se avisa en la consola). */
export function makeInstrument(s: Slot): Instrument | null {
  switch (s.k) {
    case 'asi':
      return new Asi(s)
    case 'alt':
      return new Alt(s)
    case 'vsi':
      return new Vsi(s)
    case 'rotor':
      return new Rotor(s)
    case 'engine':
      return new Engine(s)
    case 'rpm2':
      return new DualTach(s)
    case 'compass':
      return new Compass(s)
    case 'dg':
      return new Dg(s)
    case 'att':
      return new Att(s)
    case 'fuel':
      return new Fuel(s)
    case 'slip':
      return new Slip(s)
    case 'efis':
      return new Efis(s)
    case 'ems':
      return new Ems(s)
    case 'mfd':
      return new Mfd(s)
    case 'nav':
      return new Nav(s)
    case 'com':
      return new Com(s)
    case 'xpdr':
      return new Xpdr(s)
    case 'lcd':
      return new Lcd(s)
    case 'hobbs':
      return new Hobbs(s)
    case 'lamp':
      return new Lamp(s)
    case 'ann':
      return new Ann(s)
    case 'ledbar':
      return new LedBar(s)
    case 'device':
      return new Device(s)
    case 'rlcd':
      return new RoundLcd(s)
    case 'blank':
      return new Blank(s)
    case 'gauge':
      return new Gauge(s, { src: 'cht', min: 0, max: 100, major: 20, minor: 10, unit: '', title: '' })
    default:
      return GAUGES[s.k] ? new Gauge(s, GAUGES[s.k]) : null
  }
}

// ---------------------------------------------------------------------------
// datos deducidos para el panel
// ---------------------------------------------------------------------------
/** Estado de los instrumentos con su inercia (agujas, aceite que se calienta despacio, rosa que oscila). */
export class PanelModel {
  readonly d: PanelData
  private last = 0
  private cardVel = 0
  private warm = false
  /** motor con turbo (escala de la presión de admisión): lo pone el panel (`layout.turbo`) */
  turbo = false

  constructor() {
    this.d = {
      h: null as unknown as HudData,
      time: 0,
      pitch: 0,
      roll: 0,
      ias: 0,
      alt: 0,
      vs: 0,
      rotor: 0,
      engine: 0,
      card: 0,
      ball: 0,
      oilT: 15,
      oilP: 0,
      cht: 15,
      egt: 15,
      water: 15,
      fuelP: 0,
      volts: 12.4,
      amps: 0,
      map: 29.9,
      fuel: 1,
      hobbs: 412.3,
      pneu: 8,
      lightsOn: false,
      radio: 0,
    }
  }

  /** `dt`: paso del fotograma; `pitch`/`roll` en radianes. */
  step(dt: number, h: HudData, pitch: number, roll: number, lightsOn: boolean, radio: number): void {
    const d = this.d
    const first = !d.h
    d.h = h
    d.pitch = pitch
    d.roll = roll
    d.lightsOn = lightsOn
    d.radio = radio
    // inercias con el tiempo real (si la cámara se alejó un rato, el motor siguió calentándose)
    const now = performance.now() / 1000
    const el = this.last ? Math.min(600, now - this.last) : 0
    this.last = now
    d.time = now
    const s = Math.min(0.1, dt)
    const k = (rate: number) => (first ? 1 : Math.min(1, s * rate))
    d.ias += (Math.max(0, h.iasKmh) - d.ias) * k(7)
    d.alt += (h.altFt - d.alt) * k(4)
    d.vs += (h.vsFpm - d.vs) * k(2.5)
    d.rotor += (h.rotorRpm - d.rotor) * k(9)
    d.engine += (h.engineRpm - d.engine) * k(7)
    d.ball += (clamp(h.slip, -1, 1) - d.ball) * k(5)
    // brújula: la rosa sigue al rumbo con un muelle poco amortiguado
    if (first) d.card = h.heading
    let err = (h.heading - d.card) % 360
    if (err > 180) err -= 360
    if (err < -180) err += 360
    const w0 = 2.6
    this.cardVel += (w0 * w0 * err - 2 * 0.4 * w0 * this.cardVel) * s
    d.card = (d.card + this.cardVel * s + 360) % 360
    // motor
    const tc = h.tach ?? ROTAX_TACH
    const rated = tc.red || tc.max
    const run = h.engineOn && h.engineRpm > 150
    const load = clamp(h.engineRpm / rated, 0, 1)
    const cool = clamp(h.iasKmh / 160, 0, 1)
    const tOil = run ? 62 + 46 * load - 6 * cool : 15
    const tCht = run ? 74 + 44 * load - 10 * cool : 15
    const tEgt = run ? 380 + 440 * load : 15
    if (!this.warm) {
      // se entra con el motor ya caliente si está en marcha
      this.warm = true
      d.oilT = tOil
      d.cht = tCht
      d.water = tCht - 6
      d.egt = tEgt
    }
    const lag = (tau: number) => 1 - Math.exp(-el / tau)
    d.oilT += (tOil - d.oilT) * lag(run ? 140 : 600)
    d.cht += (tCht - d.cht) * lag(run ? 70 : 400)
    d.water += (tCht - 6 - d.water) * lag(run ? 60 : 400)
    d.egt += (tEgt - d.egt) * lag(run ? 2.5 : 30)
    const pOil = !run ? 0 : h.oilLow ? 0.5 : 2.0 + 3.0 * Math.sqrt(load) + Math.max(0, 60 - d.oilT) * 0.03
    d.oilP += (pOil - d.oilP) * lag(0.6)
    d.fuelP += ((h.engineOn ? 0.29 : 0) - d.fuelP) * lag(0.8)
    d.volts += ((run ? 13.9 : 12.4) - d.volts) * lag(1.5)
    d.amps += ((run ? 6 : -4) - d.amps) * lag(1.5)
    // presión de admisión: ralentí ~12 inHg; a todo gas, la atmosférica menos pérdidas (o la del turbo)
    const full = this.turbo ? 39 : 28.5
    d.map += ((run ? 12 + (full - 12) * clamp(h.throttle, 0, 1) : 29.9) - d.map) * lag(0.4)
    d.fuel = clamp(h.fuel ?? 1, 0, 1)
    if (run) d.hobbs += el / 3600
    // neumática: el compresor la mantiene; baja un poco al prerrotar o con el freno del rotor
    d.pneu += ((h.prerot ? 6.8 : h.rotorBrake ? 7.4 : 8.2) - d.pneu) * lag(1.2)
  }
}
