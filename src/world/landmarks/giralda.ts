// La Giralda (Sevilla): el campanario de la catedral. Abajo, el alminar almohade de ladrillo
// (1184–1198) con sus tres calles por cara —paños de sebka en relieve a los lados, ventanas
// geminadas con balcón en el centro— y la banda de arcos entrecruzados de lo alto; encima, el
// cuerpo de campanas renacentista de Hernán Ruiz el Joven (1558–1568) y los cuerpos escalonados
// (terraza de las azucenas, del reloj, de las estrellas o carambolas, la linterna y la cúpula) con
// el Giraldillo, la veleta de bronce.
//
// En OpenStreetMap es la vía 310065910 («La Giralda», man_made=tower, height=87) y cuatro
// building:part apilados (0–61, 60–66, 65–75, 74–81, 81–87 m) que el juego dibujaba como un prisma
// liso: se quitan (`replaces`, 8 m del centro: solo caen dentro los de la torre; la catedral sigue).
// Planta: el cuadrado de la vía 310065910, de 13,7–14,0 m de lado con los lados girados ~6° al
// oeste del norte (de ahí `yaw`).
//
// Medidas (es.wikipedia.org/wiki/Giralda, sección «Dimensiones», y fotos de Wikimedia Commons):
// - fuste almohade: 13,61 m de lado (13,5 m en otra medición), 50,85 m de alto;
// - cuerpo de campanas: misma planta, hasta 60,45 m; cuatro huecos rectos y un arco central por
//   cara, 16 óculos (cuatro por cara) encima; balaustrada con las jarras de azucenas en las esquinas;
// - terraza de las azucenas: hasta 65,30 m;
// - cuerpo del reloj: de 65,30 a 74,40 m, planta cuadrada de 6,8 m, un arco por cara;
// - cuerpo de las carambolas (o de las estrellas): hasta 81,00 m, planta de 4,5 m de diámetro;
// - penacho (linterna y cúpula): hasta 87,00 m; esfera («tinaja») de 1,45 m de diámetro;
// - Giraldillo: figura de 3,5 m, unos 7,5 m con su pedestal; 94,69 m con él.
// Colores (fotos): ladrillo ocre rosado en el fuste; piedra y estuco crema en el campanario, con
// ladrillo rojizo en los cuerpos del reloj y de las azucenas; el Giraldillo de bronce oscuro.

import { Color, ShapeUtils, Vector2, type Material } from 'three'
import { circle, meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** centro de la planta (vía 310065910 de OSM) */
const LAT = 37.3861894
const LON = -5.9925535

const H = 6.8 // semilado del fuste y del cuerpo de campanas
const SHAFT_TOP = 50.85
const BELL_TOP = 59.9 // cornisa del cuerpo de campanas (balaustrada encima, suelo a 60,45)
const AZU_TOP = 64.4 // cornisa de la terraza de las azucenas (balaustrada hasta 65,3)
const CLOCK0 = 65.3
const CLOCK_TOP = 74.4

// (el sol del juego satura mucho los tonos cálidos: colores de partida muy apagados)
const BRICK = rgb(0xd0c1b0) // ladrillo almohade, ocre rosado
const BRICK_BACK = rgb(0xb5a594) // fondo de los paños (en sombra)
const SEBKA = rgb(0xddd2c2) // red de rombos y marcos
const STONE = rgb(0xc8c0b4) // zócalo de piedra
const CREAM = rgb(0xe8e3da) // piedra y estuco del campanario
const CREAM_DARK = rgb(0xd2cabb)
const RED_BRICK = rgb(0xc8b6ac) // ladrillo de los cuerpos renacentistas
const DARK = rgb(0x2b2622) // huecos
const BRONZE = rgb(0x3e4a42) // campanas, esfera y Giraldillo
const WHITE = rgb(0xf0ede8) // balcones

type Pt = [number, number]

/** Una cara del cuadrado: normal hacia fuera `th` (radianes desde el norte hacia el este), a `h` m del eje. */
class Face {
  readonly p: Painter
  readonly th: number
  readonly h: number
  readonly dir: number
  constructor(p: Painter, th: number, h: number) {
    this.p = p
    this.th = th
    this.h = h
    this.dir = th + Math.PI / 2
  }

  /** punto (a, c) a `u` m a lo largo de la cara y `out` m hacia fuera de ella */
  at(u: number, out: number): Pt {
    return [(this.h + out) * Math.cos(this.th) + u * Math.cos(this.dir), (this.h + out) * Math.sin(this.th) + u * Math.sin(this.dir)]
  }

  /**
   * Pieza plana sobre la cara, de `d0` a `d1` m hacia fuera (d0 < 0: metida en el muro). Solo la
   * cara de fuera y los cantos (la de atrás queda contra el muro), salvo con `back`.
   */
  slab(outline: Pt[], holes: Pt[][], d0: number, d1: number, col: Color, back = false): void {
    const p = this.p
    const W = (u: number, y: number, d: number) => {
      const [a, c] = this.at(u, d)
      return p.P(a, c, y)
    }
    const tris = ShapeUtils.triangulateShape(
      outline.map(([u, y]) => new Vector2(u, y)),
      holes.map((h) => h.map(([u, y]) => new Vector2(u, y))),
    )
    const all = [...outline, ...holes.flat()]
    const mu = outline.reduce((s, q) => s + q[0], 0) / outline.length
    const my = outline.reduce((s, q) => s + q[1], 0) / outline.length
    for (const [d, ref] of back ? [[d1, d0], [d0, d1]] : [[d1, d0]]) {
      const inside = W(mu, my, ref)
      for (const [i, j, k] of tris) p.quad(W(...all[i], d), W(...all[j], d), W(...all[k], d), W(...all[k], d), col, inside)
    }
    // cantos: de la silueta hacia fuera, de los huecos hacia dentro del hueco
    const edges = (ring: Pt[], out: boolean) => {
      const ru = ring.reduce((s, q) => s + q[0], 0) / ring.length
      const ry = ring.reduce((s, q) => s + q[1], 0) / ring.length
      for (let i = 0; i < ring.length; i++) {
        const [u0, y0] = ring[i]
        const [u1, y1] = ring[(i + 1) % ring.length]
        const ref = out ? W(mu, my, (d0 + d1) / 2) : W(u0 + u1 - ru, y0 + y1 - ry, (d0 + d1) / 2)
        p.quad(W(u0, y0, d0), W(u1, y1, d0), W(u1, y1, d1), W(u0, y0, d1), col, ref)
      }
    }
    edges(outline, true)
    for (const h of holes) edges(h, false)
  }

  /** caja sobre la cara: centro en `u`, ancho `w`, de `d0` a `d1` m hacia fuera */
  box(u: number, w: number, d0: number, d1: number, y0: number, y1: number, col: Color, top = true): void {
    const [a, c] = this.at(u, (d0 + d1) / 2)
    this.p.obox(a, c, this.dir, w / 2, (d1 - d0) / 2, y0, y1, col, top)
  }
}

function rect(u0: number, u1: number, y0: number, y1: number): Pt[] {
  return [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]
}

/** arco (de medio punto o lobulado con `lobes` > 0) cerrado por abajo: hueco de ancho 2r de `y0` al arranque `spring` */
function archHole(uc: number, r: number, y0: number, spring: number, lobes = 0, n = 10): Pt[] {
  const out: Pt[] = [[uc + r, y0]]
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * Math.PI
    const rr = lobes > 0 ? r * (0.86 + 0.14 * Math.abs(Math.cos(t * lobes))) : r
    out.push([uc + rr * Math.cos(t), spring + rr * Math.sin(t)])
  }
  out.push([uc - r, y0])
  return out
}

/** polígono recortado a un rectángulo (Sutherland–Hodgman) */
function clipRect(poly: Pt[], u0: number, u1: number, y0: number, y1: number): Pt[] {
  const edges: Array<[(q: Pt) => number, number]> = [
    [(q) => q[0] - u0, 0],
    [(q) => u1 - q[0], 0],
    [(q) => q[1] - y0, 1],
    [(q) => y1 - q[1], 1],
  ]
  let out = poly
  for (const [f] of edges) {
    const inp = out
    out = []
    for (let i = 0; i < inp.length; i++) {
      const A = inp[i]
      const B = inp[(i + 1) % inp.length]
      const fa = f(A)
      const fb = f(B)
      if (fa >= 0) out.push(A)
      if (fa >= 0 !== fb >= 0) {
        const t = fa / (fa - fb)
        out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t])
      }
    }
    if (out.length < 3) return []
  }
  return out
}

function area(poly: Pt[]): number {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i]
    const [x1, y1] = poly[(i + 1) % poly.length]
    s += x0 * y1 - x1 * y0
  }
  return Math.abs(s) / 2
}

/**
 * Paño de sebka: red de rombos en relieve dentro de un marco, de (u0, y0) a (u1, y1), con `arches`
 * arquillos lobulados ciegos en la parte de abajo (sobre columnillas).
 */
function sebka(f: Face, u0: number, u1: number, y0: number, y1: number, arches: number): void {
  const w = 0.2 // marco
  // fondo en sombra
  f.slab(rect(u0, u1, y0, y1), [], -0.02, 0.04, BRICK_BACK)
  // marco
  f.slab(rect(u0, u1, y0, y1), [rect(u0 + w, u1 - w, y0 + w, y1 - w)], -0.02, 0.2, SEBKA)
  let netY0 = y0 + w
  if (arches > 0) {
    const ah = 2.6
    const span = (u1 - u0 - 2 * w) / arches
    const holes: Pt[][] = []
    for (let k = 0; k < arches; k++) {
      const uc = u0 + w + span * (k + 0.5)
      const r = span / 2 - 0.14
      holes.push(archHole(uc, r, y0 + w + 0.02, y0 + w + ah - r - 0.1, 3.5))
    }
    f.slab(rect(u0 + w - 0.01, u1 - w + 0.01, y0 + w - 0.01, y0 + w + ah), holes, 0.0, 0.16, SEBKA)
    netY0 = y0 + w + ah
  }
  // red de rombos
  const U0 = u0 + w - 0.01
  const U1 = u1 - w + 0.01
  const Y1 = y1 - w + 0.01
  const pu = (U1 - U0) / 3
  const pv = pu * 1.35
  const holes: Pt[][] = []
  const s = 0.74
  for (let j = 0; ; j++) {
    const cy = Y1 - j * (pv / 2)
    if (cy < netY0 - pv / 2) break
    for (let i = -1; i <= 3; i++) {
      const cu = U0 + pu * (i + (j % 2 ? 0 : 0.5))
      const d: Pt[] = [
        [cu, cy - (s * pv) / 2],
        [cu + (s * pu) / 2, cy],
        [cu, cy + (s * pv) / 2],
        [cu - (s * pu) / 2, cy],
      ]
      const q = clipRect(d, U0 + 0.1, U1 - 0.1, netY0 + 0.1, Y1 - 0.1)
      if (q.length >= 3 && area(q) > 0.03) holes.push(q)
    }
  }
  f.slab(rect(U0, U1, netY0, Y1), holes, 0.0, 0.14, SEBKA)
}

/** Ventana geminada (dos arquillos con parteluz) con su marco y, si se pide, balcón blanco. */
function window2(f: Face, uc: number, w: number, y0: number, h: number, balcony: boolean, lobed: boolean): void {
  const r = w / 4 - 0.12
  const spring = y0 + h - r - 0.25
  f.slab(rect(uc - w / 2, uc + w / 2, y0, y0 + h), [], -0.02, 0.05, DARK)
  const holes = [archHole(uc - w / 4 + 0.03, r, y0 + 0.02, spring, lobed ? 3.5 : 0), archHole(uc + w / 4 - 0.03, r, y0 + 0.02, spring, lobed ? 3.5 : 0)]
  f.slab(rect(uc - w / 2 - 0.18, uc + w / 2 + 0.18, y0 - 0.1, y0 + h + 0.2), holes, -0.02, 0.17, SEBKA)
  if (balcony) {
    // balcón: repisa, antepecho de balaustres (blanco con franjas de sombra) y vuelo
    f.box(uc, w + 0.3, 0, 0.75, y0 - 0.35, y0 - 0.1, WHITE)
    f.box(uc, w + 0.3, 0.55, 0.75, y0 - 0.1, y0 + 0.85, WHITE)
    f.box(uc, w + 0.1, 0.5, 0.77, y0 + 0.15, y0 + 0.6, shade(WHITE, -2.2), false)
    for (const s of [-1, 1]) f.box(uc + (s * (w + 0.3)) / 2 - s * 0.1, 0.2, 0, 0.75, y0 - 0.1, y0 + 0.85, WHITE)
    f.box(uc, w + 0.4, 0, 0.82, y0 + 0.85, y0 + 0.95, WHITE)
  }
}

/** urna o jarrón sencillo de remate */
function vase(p: Painter, a: number, c: number, y: number, s: number, col: Color): void {
  p.lathe(a, c, [[0.22 * s, y], [0.22 * s, y + 0.15 * s], [0.12 * s, y + 0.25 * s], [0.3 * s, y + 0.55 * s], [0.26 * s, y + 0.85 * s], [0.1 * s, y + 1.0 * s], [0.12 * s, y + 1.1 * s], [0, y + 1.3 * s]], col, 8)
}

function balustrade(p: Painter, h: number, y0: number, y1: number, t: number, col: Color, dark: Color, panels: number): void {
  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, h - t / 2)
    f.box(0, 2 * h - (k % 2 ? 2 * t : 0), -t / 2, t / 2, y0, y1, col)
    // recuadros oscuros del antepecho
    const pitch = (2 * h - 1.2) / panels
    for (let i = 0; i < panels; i++) {
      const u = -h + 0.6 + pitch * (i + 0.5)
      f.box(u, pitch * 0.45, t / 2, t / 2 + 0.03, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.7, dark, false)
    }
  }
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  // suelo más bajo bajo la planta (la torre arranca por debajo para no quedar en el aire)
  let gmin = 0
  for (const [a, c] of [[H, H], [H, -H], [-H, H], [-H, -H], [0, 0]] as Pt[]) gmin = Math.min(gmin, ground(a, c) ?? 0)
  const base = gmin - 2

  // ------------------------------------------------------------------ fuste almohade
  p.box(-H, H, -H, H, base, SHAFT_TOP, BRICK)
  p.box(-H - 0.06, H + 0.06, -H - 0.06, H + 0.06, base, 1.6, STONE)
  solids.box(-H, H, -H, H, base, BELL_TOP + 1)

  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, H)
    const pw = 3.1 // ancho de cada calle
    const uc = [-4.0, 0, 4.0]
    // dos órdenes de paños: a los lados sebka con arquillos abajo; en el centro dos ventanas
    // geminadas con balcón y sebka encima
    for (const [y0, y1] of [[24.6, 34.9], [35.4, 45.6]] as Pt[]) {
      for (const s of [-1, 1]) sebka(f, uc[1 + s] - pw / 2, uc[1 + s] + pw / 2, y0, y1, 2)
      sebka(f, -pw / 2, pw / 2, y1 - 2.6, y1, 0)
      window2(f, 0, 1.8, y1 - 5.9, 2.7, true, true)
      window2(f, 0, 1.8, y0 + 0.6, 2.7, true, true)
    }
    // ventanas de la rampa, más abajo, distintas en cada cara (la rampa sube dando vueltas)
    const off = [0, 1.6, 3.2, 4.8][k]
    window2(f, 0, 2.6, 4.0 + off * 0.5, 3.8, true, true)
    sebka(f, -1.5, 1.5, 14.95 + off * 0.4, 17.95 + off * 0.4, 0)
    window2(f, 0, 2.2, 11.0 + off * 0.4, 3.6, false, true)
    window2(f, 0, 1.2, 19.8 + off * 0.3, 2.2, true, false)
    // banda alta de arcos entrecruzados, entre dos impostas
    f.box(0, 2 * H + (k % 2 ? 0 : 0.3), 0, 0.15, 45.95, 46.35, SEBKA)
    f.slab(rect(-H + 0.4, H - 0.4, 46.35, 49.7), [], -0.02, 0.04, BRICK_BACK)
    const n = 11
    const span = (2 * H - 0.8) / n
    const holes: Pt[][] = []
    for (let i = 0; i < n; i++) holes.push(archHole(-H + 0.4 + span * (i + 0.5), span / 2 - 0.1, 46.4, 48.6, 3.5, 10))
    f.slab(rect(-H + 0.4, H - 0.4, 46.35, 49.7), holes, 0.0, 0.14, SEBKA)
    f.box(0, 2 * H + (k % 2 ? 0 : 0.3), 0, 0.15, 49.7, 50.1, SEBKA)
  }

  // ------------------------------------------------------------------ cuerpo de campanas
  const B0 = SHAFT_TOP
  // basa con las cabezas de león
  p.box(-H - 0.25, H + 0.25, -H - 0.25, H + 0.25, 50.1, B0 + 1.0, CREAM)
  const W = 1.1 // grueso de los muros
  const B1 = B0 + 1.0 // arranque de los huecos
  p.box(-H + W - 0.01, H - W + 0.01, -H + W - 0.01, H - W + 0.01, B1, 58.7, DARK)
  const bells: Array<[number, number, number]> = []
  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, H)
    const half = k % 2 ? H - W : H
    const holes: Pt[][] = []
    for (const u of [-4.7, -2.6, 2.6, 4.7]) {
      holes.push(rect(u - 0.58, u + 0.58, B1 + 0.04, B1 + 4.4))
      holes.push(circle(u, B1 + 5.75, 0.42, 10)) // óculo
    }
    holes.push(archHole(0, 1.0, B1 + 0.04, B1 + 5.4, 0, 12))
    f.slab(rect(-half, half, B1 - 0.01, 58.7), holes, -W, 0, CREAM, true)
    // pilastras con sus fajas oscuras y el antepecho bajo los huecos
    for (const u of [-5.75, -3.65, -1.5, 1.5, 3.65, 5.75]) {
      f.box(u, 0.7, 0, 0.14, B1, 57.0, CREAM_DARK)
      f.box(u, 0.18, 0.14, 0.17, B1 + 0.6, B1 + 3.8, DARK, false)
    }
    f.box(0, 2 * H, 0, 0.12, B1, B1 + 0.9, CREAM_DARK)
    // rombos entre los óculos
    for (const u of [-3.65, 3.65, -5.75, 5.75, -1.5, 1.5]) {
      f.slab([[u, B1 + 5.4], [u + 0.28, B1 + 5.75], [u, B1 + 6.1], [u - 0.28, B1 + 5.75]], [], 0, 0.04, DARK)
    }
    for (const u of [-4.7, -2.6, 0, 2.6, 4.7]) {
      const [a, c] = f.at(u, -W / 2)
      bells.push([a, c, u === 0 ? 1.0 : 0.6])
    }
  }
  for (const [a, c, s] of bells) {
    const y = B1 + 0.9
    p.lathe(a, c, [[0, y + 1.25 * s], [0.85 * s, y + 1.25 * s], [0.85 * s, y + 1.4 * s], [0.55 * s, y + 2.2 * s], [0.45 * s, y + 3.2 * s], [0.12, y + 3.6 * s]], BRONZE, 10)
  }
  // entablamento y cornisa
  p.box(-H - 0.12, H + 0.12, -H - 0.12, H + 0.12, 58.7, 59.5, CREAM)
  p.box(-H - 0.4, H + 0.4, -H - 0.4, H + 0.4, 59.5, BELL_TOP, CREAM_DARK)
  // balaustrada con frontoncillos curvos sobre los arcos centrales, jarrones y las jarras de azucenas
  balustrade(p, H + 0.2, BELL_TOP, BELL_TOP + 1.0, 0.35, CREAM, DARK, 8)
  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, H + 0.2)
    const arc: Pt[] = []
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI
      arc.push([1.7 * Math.cos(t), BELL_TOP + 1.0 + 0.7 * Math.sin(t)])
    }
    f.slab([[1.7, BELL_TOP], ...arc, [-1.7, BELL_TOP]], [], -0.05, 0.3, CREAM, true)
    for (const u of [-4.6, -2.7, 2.7, 4.6]) {
      const [a, c] = f.at(u, -0.15)
      vase(p, a, c, BELL_TOP + 1.0, 1.0, CREAM)
    }
    const [a, c] = f.at(0, -0.4)
    vase(p, a, c, BELL_TOP + 1.7, 0.9, CREAM)
  }
  for (const [sa, sc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = sa * (H - 0.35)
    const c = sc * (H - 0.35)
    p.box(a - 0.7, a + 0.7, c - 0.7, c + 0.7, BELL_TOP, BELL_TOP + 2.4, CREAM)
    p.box(a - 0.85, a + 0.85, c - 0.85, c + 0.85, BELL_TOP + 2.4, BELL_TOP + 2.65, CREAM_DARK)
    // linternilla de la esquina y la jarra de azucenas de hierro encima
    p.box(a - 0.5, a + 0.5, c - 0.5, c + 0.5, BELL_TOP + 2.65, BELL_TOP + 3.9, CREAM)
    p.spire(circle(a, c, 0.55, 8), BELL_TOP + 3.9, BELL_TOP + 4.6, CREAM_DARK)
    p.lathe(a, c, [[0.08, BELL_TOP + 4.5], [0.32, BELL_TOP + 4.8], [0.36, BELL_TOP + 5.15], [0.12, BELL_TOP + 5.5], [0.06, BELL_TOP + 5.6]], BRONZE, 8)
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2
      const lean = i === 0 ? 0 : 0.55
      p.beam([a, c, BELL_TOP + 5.4], [a + lean * Math.cos(t), c + lean * Math.sin(t), BELL_TOP + (i === 0 ? 7.2 : 6.6)], 0.09, 0.09, BRONZE)
      p.lathe(a + lean * Math.cos(t), c + lean * Math.sin(t), [[0.0, BELL_TOP + (i === 0 ? 7.1 : 6.5)], [0.16, BELL_TOP + (i === 0 ? 7.3 : 6.7)], [0, BELL_TOP + (i === 0 ? 7.5 : 6.9)]], BRONZE, 6)
    }
  }
  for (const [sa, sc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) solids.box(sa * (H - 1.05), sa * (H + 0.35), sc * (H - 1.05), sc * (H + 0.35), BELL_TOP, BELL_TOP + 5)

  // ------------------------------------------------------------------ terraza de las azucenas
  const A = 3.55
  p.box(-A, A, -A, A, BELL_TOP, AZU_TOP - 0.45, RED_BRICK)
  p.box(-A - 0.12, A + 0.12, -A - 0.12, A + 0.12, AZU_TOP - 0.45, AZU_TOP, CREAM)
  balustrade(p, A + 0.12, AZU_TOP, CLOCK0, 0.3, CREAM, DARK, 4)
  solids.box(-A, A, -A, A, BELL_TOP, CLOCK0)

  // ------------------------------------------------------------------ cuerpo del reloj
  const C = 3.1
  const CW = 0.8
  p.box(-C + CW - 0.01, C - CW + 0.01, -C + CW - 0.01, C - CW + 0.01, CLOCK0, 72.4, DARK)
  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, C)
    const half = k % 2 ? C - CW : C
    const arch = archHole(0, 0.95, CLOCK0 + 0.3, 70.2, 0, 12)
    f.slab(rect(-half, half, CLOCK0 - 0.01, 72.4), [arch], -CW, 0, RED_BRICK, true)
    // rosca del arco y columnas a los lados (piedra), pilastras de las esquinas
    const outer = archHole(0, 1.35, CLOCK0 + 0.3, 70.2, 0, 12).slice(1, -1)
    const inner = archHole(0, 0.95, CLOCK0 + 0.3, 70.2, 0, 12).slice(1, -1).reverse()
    f.slab([[1.35, CLOCK0 + 0.3], ...outer, [-1.35, CLOCK0 + 0.3], [-0.95, CLOCK0 + 0.3], ...inner, [0.95, CLOCK0 + 0.3]], [], -0.02, 0.12, CREAM)
    for (const s of [-1, 1]) {
      f.box(s * 1.75, 0.4, 0, 0.22, CLOCK0, 71.6, CREAM)
      f.box(s * (C - 0.3), 0.6, 0, 0.16, CLOCK0, 72.4, CREAM)
      f.box(s * (C - 0.3), 0.18, 0.16, 0.19, CLOCK0 + 0.6, 71.4, DARK, false)
    }
    const [a, c] = f.at(0, -CW / 2)
    p.lathe(a, c, [[0, 68.9], [0.7, 68.9], [0.7, 69.05], [0.45, 69.9], [0.36, 70.8], [0.1, 71.2]], BRONZE, 10)
    // friso con la inscripción (NOMEN DOMINI…, letras oscuras)
    f.box(0, 4.2, 0.14, 0.17, 72.95, 73.35, DARK, false)
  }
  p.box(-C - 0.12, C + 0.12, -C - 0.12, C + 0.12, 72.4, 73.9, CREAM)
  p.box(-C - 0.55, C + 0.55, -C - 0.55, C + 0.55, 73.9, CLOCK_TOP, CREAM_DARK)
  solids.box(-C, C, -C, C, CLOCK0, CLOCK_TOP)

  // ------------------------------------------------------------------ cuerpo de las estrellas
  const E = 2.85
  p.box(-E, E, -E, E, CLOCK_TOP, 76.3, CREAM)
  p.box(-E - 0.15, E + 0.15, -E - 0.15, E + 0.15, 76.3, 76.6, CREAM_DARK)
  for (let k = 0; k < 4; k++) {
    const f = new Face(p, (k * Math.PI) / 2, E)
    // rosetones de las esquinas y la voluta central
    for (const s of [-1, 1]) {
      f.slab(circle(s * 2.05, 75.35, 0.5, 12), [circle(s * 2.05, 75.35, 0.3, 10)], -0.02, 0.1, CREAM_DARK)
      f.slab(circle(s * 2.05, 75.35, 0.3, 10), [], -0.02, 0.04, DARK)
    }
    const arc: Pt[] = []
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI
      arc.push([1.2 * Math.cos(t), 75.0 + 0.9 * Math.sin(t)])
    }
    const inner = arc.map(([u, y]): Pt => [u * 0.7, 75.0 + (y - 75.0) * 0.6]).reverse()
    f.slab([...arc, ...inner], [], -0.02, 0.12, CREAM_DARK)
  }
  // obeliscos de las esquinas
  for (const [sa, sc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = sa * (E - 0.35)
    const c = sc * (E - 0.35)
    p.box(a - 0.35, a + 0.35, c - 0.35, c + 0.35, 76.6, 77.6, CREAM)
    p.spire(circle(a, c, 0.42, 4), 77.6, 79.6, CREAM)
    p.lathe(a, c, [[0, 79.5], [0.16, 79.7], [0, 79.95]], CREAM_DARK, 6)
  }
  // columnata de planta casi circular (4,5 m): núcleo oscuro, pilares y cornisa
  p.lathe(0, 0, [[2.35, 76.6], [2.35, 76.9], [1.75, 76.9], [1.75, 79.8], [0, 79.8]], DARK, 16)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    p.obox(2.0 * Math.cos(t), 2.0 * Math.sin(t), t, 0.28, 0.28, 76.9, 79.8, CREAM)
  }
  p.lathe(0, 0, [[2.25, 79.8], [2.55, 80.1], [2.55, 80.4], [1.8, 80.4]], CREAM_DARK, 16)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    vase(p, 2.2 * Math.cos(t), 2.2 * Math.sin(t), 80.4, 0.9, CREAM)
  }
  // linterna alta (penacho)
  p.lathe(0, 0, [[1.8, 80.4], [1.7, 81.2], [0, 81.2]], CREAM_DARK, 16)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    p.cylinder(1.3 * Math.cos(t), 1.3 * Math.sin(t), 0.16, 81.2, 84.3, CREAM, 6, false)
  }
  p.lathe(0, 0, [[1.0, 81.25], [1.0, 84.3]], DARK, 12)
  p.lathe(0, 0, [[1.25, 84.3], [1.6, 84.55], [1.6, 84.85], [1.45, 84.85], [1.4, 85.2], [1.2, 85.9], [0.85, 86.5], [0.4, 86.9], [0.2, 87.0], [0.2, 87.1], [0, 87.1]], CREAM, 16)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    vase(p, 1.45 * Math.cos(t), 1.45 * Math.sin(t), 84.85, 0.5, CREAM_DARK)
  }
  solids.cyl(0, 0, 2.5, CLOCK_TOP, 80.4)
  solids.cyl(0, 0, 1.6, 80.4, 87.2)

  // ------------------------------------------------------------------ esfera y Giraldillo
  const sph: Pt[] = []
  for (let i = 0; i <= 8; i++) {
    const t = -Math.PI / 2 + (i / 8) * Math.PI
    sph.push([Math.max(0.0, 0.72 * Math.cos(t)), 87.8 + 0.72 * Math.sin(t)])
  }
  p.lathe(0, 0, [[0.12, 86.95], ...sph.slice(1)], BRONZE, 12)
  p.lathe(0, 0, [[0.1, 88.5], [0.1, 89.1], [0.35, 89.3], [0.35, 89.5], [0.12, 89.6]], BRONZE, 8)
  // la Fe: túnica, torso, cabeza; en la mano izquierda el lábaro (el gran escudo que hace de
  // veleta) con su asta, en la derecha la palma
  p.lathe(0, 0, [[0.5, 89.6], [0.42, 90.4], [0.3, 91.3], [0.24, 91.8], [0.3, 92.2], [0.2, 92.5], [0.1, 92.6], [0.17, 92.75], [0.15, 92.95], [0, 93.05]], BRONZE, 10)
  p.beam([0, -0.25, 92.2], [0.1, -0.75, 92.5], 0.12, 0.12, BRONZE)
  p.beam([0.1, -0.75, 89.8], [0.1, -0.75, 94.69], 0.09, 0.09, BRONZE)
  p.beam([0.1, -0.75, 94.2], [0.1, -0.35, 94.2], 0.05, 0.05, BRONZE)
  p.slab(0.0, -0.8, -Math.PI / 2, circle(0.95, 92.5, 1.05, 16), [], -0.05, 0.05, BRONZE)
  p.beam([0, 0.2, 92.2], [0.1, 1.5, 91.9], 0.12, 0.08, BRONZE)
  p.beam([0.1, 1.2, 91.95], [0.1, 1.95, 92.6], 0.06, 0.25, BRONZE)
  solids.cyl(0, 0, 0.8, 87.2, 94.7)

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const GIRALDA: LandmarkDef = {
  id: 'giralda',
  lat: LAT,
  lon: LON,
  // los lados de la planta van ~6° al oeste del norte
  yaw: 6.1,
  replaces: 8,
  extent: 12,
  build,
}
