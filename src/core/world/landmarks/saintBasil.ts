// Catedral de San Basilio (Покровский собор, «de la Intercesión, la que está sobre el foso»), en la
// Plaza Roja de Moscú (1555–1561, Barma y Póstnik Yákovlev). Nueve iglesias sobre un basamento
// común (podklet) con su galería cubierta: en el centro la de la Intercesión, con el chapitel
// (shatyor) octogonal y su cupulita dorada; alrededor, cuatro iglesias grandes en los ejes y cuatro
// pequeñas en las diagonales, cada una con su tambor y su cúpula de bulbo de colores; el campanario
// con chapitel al este, la capilla de San Basilio (1588) al noreste y las dos escaleras cubiertas
// con sus porches de chapitel en la fachada de poniente (la que da al Kremlin).
//
// En OpenStreetMap es la relación 3030568 (building=cathedral, height=67) y un modelo 3D de unos 420
// building:part (huellas leídas de las teselas de OpenFreeMap z14, la misma fuente que usa el juego).
// Las posiciones y plantas salen de ahí (coordenadas locales desde el punto de Nominatim
// 55.7524736, 37.6231624; el modelo se centra en el eje de la torre central, 1,35 m al norte y
// 6,25 m al oeste de ese punto):
// - torre central: octógono de 8,3 m de radio (vértice) de 12 a 25 m, octógono alto de 6,9 m hasta
//   29 m, gradas de kokóshniks hasta ~36 m, tambor de 16 lados (r 4,5) hasta 40 m, chapitel de
//   40 a 55 m, linterna y cupulita (r 1,8) hasta ~59 m, cruz encima;
// - iglesias grandes (oeste, norte, este, sur, a 13,3–14,7 m del eje): octógono de r ≈ 4,0–4,2 de
//   12 a 19,5 m, kokóshniks, tambor (r 3,0–3,3) y bulbo de r ≈ 4,6–4,8 entre ~27 y ~36 m (la del
//   oeste, más alta: bulbo de 29 a 39 m), cruces a 42–45 m;
// - pequeñas (diagonales, a 11,2 m): tres gradas de kokóshniks de 12 a 17 m, tambor (r 2,3) y bulbo
//   (r 3,1) de 21 a 26 m, cruces a ~31 m;
// - basamento y galería: la planta de 28 lados a 11–13 m; el campanario (cuadrado hasta 9 m,
//   octógono de r 3,2 hasta 32 m); la capilla de San Basilio (cúpula pequeña de 14 a 18 m); los
//   porches de las escaleras (pilares de 5 m, chapiteles de 6–14 y 8–15 m).
// Los ejes del conjunto no van a los puntos cardinales: la iglesia del este está a 62° (de ahí AX).
//
// Medidas (es/ru.wikipedia.org, «Храм Василия Блаженного»): altura total 65 m desde el suelo a lo
// alto de la cruz central (47,5 m la iglesia central por dentro); las iglesias grandes de 21–28 m
// por dentro y las pequeñas de ~15 m; muros del podklet de hasta 3 m, sala de 6,5 m de alto.
//
// Colores de las cúpulas (fotos de Wikimedia Commons: «Moscow July 2011-4a.jpg», desde la Plaza
// Roja; «Catedral de San Basilio, Moscú, Rusia, 2016-10-03, DD 05-06 HDR.jpg» y «Moscow - 2025 -
// Daytime view of St. Basil's Cathedral from Vasilyevsky Spusk.jpg», desde el sur):
// - oeste (Entrada en Jerusalén): rojo y verde en puntas de diamante (la más alta de las cuatro);
// - norte (Cipriano y Justina): franjas azules y blancas algo retorcidas;
// - este (Trinidad): franjas en espiral verdes y ocre claro;
// - sur (San Nicolás Velikoretski): zigzag rojo y blanco;
// - noroeste (Alejandro Svirski): retícula verde sobre oro, en puntas;
// - suroeste (Varlaam Jutynski): puntas amarillas y verdes;
// - sureste (Gregorio de Armenia): espiral verde y blanca;
// - noreste (Tres Patriarcas): espiral verde y amarilla;
// - central: cupulita dorada; campanario: cupulita verde; capilla de San Basilio: verde.
// Muros de ladrillo rojo con detalles blancos; galería de estuco claro con ventanas de arco;
// tejados verdes; chapiteles de los porches verdes con nervios blancos.

import { Color, ShapeUtils, Vector2, Vector3, type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type Pt = [number, number]
const DEG = Math.PI / 180
const TAU = Math.PI * 2

/** punto de Nominatim: origen de las coordenadas de OSM de abajo */
const NOM_LAT = 55.7524736
const NOM_LON = 37.6231624
const COS0 = Math.cos(NOM_LAT * DEG)
/** eje de la torre central respecto a ese punto (m norte, m este) */
const O: Pt = [1.35, -6.25]
const LAT = NOM_LAT + O[0] / 110574
const LON = NOM_LON + O[1] / (111320 * COS0)
/** rumbo del eje mayor (hacia la iglesia del este); las caras de los octógonos miran a AX + k·45° */
const AX = 62 * DEG

const at = (a: number, c: number): Pt => [a - O[0], c - O[1]]
const loc = (pts: Pt[]): Pt[] => pts.map(([a, c]) => at(a, c))

// ---- plantas de OSM (m desde el punto de Nominatim) ----

/** silueta de todo el conjunto (relación 3030568) */
const OUTLINE: Pt[] = [[-20.6, -7.7], [-20.3, -7.4], [-24.0, -5.7], [-24.0, -5.3], [-25.6, -4.3], [-28.6, -10.0], [-26.9, -10.7], [-26.6, -10.4], [-23.3, -12.7], [-23.0, -12.1], [-11.2, -18.4], [-9.9, -23.1], [-5.9, -25.1], [-1.9, -23.8], [10.8, -30.8], [10.4, -31.2], [16.4, -34.5], [19.7, -28.2], [18.1, -27.5], [17.7, -27.8], [13.4, -25.1], [13.4, -25.8], [10.1, -24.1], [12.8, -19.1], [13.1, -16.8], [16.7, -15.7], [18.4, -12.4], [17.4, -9.4], [19.7, -5.0], [24.1, -7.4], [27.8, -0.3], [23.8, 1.7], [25.8, 5.4], [25.1, 7.4], [23.2, 8.5], [21.5, 8.5], [20.4, 10.8], [19.4, 11.5], [17.7, 12.2], [15.1, 11.8], [13.8, 9.5], [11.8, 9.5], [11.4, 10.1], [8.1, 11.8], [6.5, 11.1], [6.5, 14.5], [4.1, 15.5], [2.7, 15.2], [1.0, 16.5], [3.5, 24.3], [-4.9, 26.3], [-7.3, 17.5], [-6.6, 17.5], [-7.3, 15.2], [-10.6, 6.8], [-10.6, 5.4], [-14.7, 4.4], [-16.3, 0.7], [-15.0, -3.0], [-18.6, -9.0]]

/** basamento y galería (planta de 28 lados, 11–13 m) */
const PLINTH: Pt[] = [[-10.6, 5.4], [-14.7, 4.4], [-16.3, 0.7], [-15.0, -3.0], [-11.2, -5.0], [-15.0, -12.1], [-9.2, -15.1], [-11.2, -18.8], [-9.9, -23.1], [-5.9, -25.1], [-1.9, -23.8], [0.0, -19.8], [5.8, -22.8], [9.8, -15.1], [13.1, -16.8], [16.7, -15.7], [18.4, -12.4], [17.1, -8.7], [13.8, -7.0], [17.4, 0.0], [11.1, 3.4], [12.8, 6.4], [11.4, 10.1], [8.1, 11.8], [4.8, 10.5], [3.0, 7.4], [-3.3, 10.8], [-6.9, 3.7]]

/** cuerpos bajos adosados: [planta, alto de la cornisa] */
const ANNEXES: Array<[Pt[], number]> = [
  // rellano alto de la escalera norte
  [[[13.1, -16.8], [13.1, -16.1], [9.4, -14.4], [5.5, -21.8], [10.1, -24.1], [12.8, -19.1]], 10],
  // rellano alto de la escalera sur y cuerpo entre la escalera y la iglesia del sur
  [[[-11.2, -18.4], [-10.6, -18.8], [-8.2, -14.7], [-13.9, -11.7], [-16.0, -16.1]], 10.4],
  [[[-15.0, -3.0], [-18.6, -9.0], [-13.9, -11.7], [-10.2, -4.7], [-14.2, -2.6]], 10],
  // al noreste: cuerpo entre la iglesia del norte y la capilla de San Basilio, y su porche
  [[[16.7, -10.0], [23.2, 2.1], [18.7, 4.1], [17.1, 0.7], [10.4, 3.7], [10.1, 3.1], [16.4, -0.3], [13.1, -7.4], [16.4, -9.4]], 10],
  [[[23.2, 2.1], [19.4, -5.0], [24.1, -7.4], [27.8, -0.3]], 7.6],
  [[[19.4, 3.7], [23.8, 1.7], [25.8, 5.4], [25.5, 6.4], [24.1, 8.1], [21.5, 8.5], [20.4, 10.8], [19.4, 11.5], [17.7, 12.2], [15.1, 11.8], [13.8, 9.5], [20.4, 5.8]], 5.6],
  // al este y al sureste (capilla de San Juan el Bienaventurado, paso al campanario)
  [[[-0.6, 10.1], [4.1, 7.8], [6.8, 11.5], [6.5, 14.5], [4.1, 15.5], [2.7, 15.2], [1.7, 14.5]], 5.8],
  [[[-6.3, 17.9], [-7.3, 15.2], [0.0, 13.2], [0.7, 15.9]], 6.6],
  [[[3.5, 6.4], [4.1, 7.8], [-4.6, 12.2], [-7.3, 7.1], [-9.6, 8.8], [-10.6, 6.8], [-10.6, 4.8], [-6.6, 2.7], [-2.9, 9.8]], 10],
  [[[-7.6, 13.8], [-9.6, 8.8], [-7.3, 7.1], [-4.6, 12.2]], 4],
]

/** capilla de San Basilio (1588): cuerpo, y el eje de su tambor */
const BASIL_CHAPEL: Pt[] = [[10.4, 3.7], [17.1, 0.7], [18.7, 4.1], [19.4, 3.7], [20.4, 5.8], [13.8, 9.5], [11.1, 9.5], [11.8, 6.4]]
const BASIL_DRUM: Pt = [15.4, 4.9]

/** escaleras de poniente: tramo, rellano con chapitel, porche de abajo (pilares, tejado, chapitel) */
interface Stair {
  flight: Pt[]
  flightTop: number
  landing: Pt[]
  landingTent: Pt
  posts: Pt[]
  porchRoof: Pt[]
  porchEave: Pt[]
  porchTent: Pt
}
const STAIRS: Stair[] = [
  {
    // norte
    flight: [[10.8, -30.8], [11.1, -30.8], [13.8, -25.8], [10.1, -24.1], [7.8, -29.2]],
    flightTop: 8,
    landing: [[5.5, -21.8], [3.0, -26.5], [7.8, -29.2], [10.1, -24.1]],
    landingTent: [6.6, -25.3],
    posts: [[11.7, -30.8], [13.8, -26.5], [16.0, -33.1], [18.2, -28.9]],
    porchRoof: [[16.7, -32.9], [18.7, -28.5], [13.8, -25.8], [11.1, -30.8], [16.1, -33.5]],
    porchEave: [[12.1, -31.8], [16.4, -34.2], [19.4, -28.5], [13.8, -25.5], [10.8, -31.2]],
    porchTent: [15.0, -29.7],
  },
  {
    // sur
    flight: [[-23.3, -12.1], [-21.0, -13.4], [-18.6, -9.0], [-21.3, -7.7]],
    flightTop: 6,
    landing: [[-13.9, -11.7], [-18.6, -9.0], [-21.0, -13.4], [-16.0, -16.1]],
    landingTent: [-17.6, -12.4],
    posts: [[-21.7, -7.8], [-23.7, -11.5], [-25.3, -5.8], [-27.2, -9.4]],
    porchRoof: [[-23.3, -12.1], [-21.3, -7.7], [-25.6, -5.3], [-27.9, -9.7]],
    porchEave: [[-26.6, -10.4], [-23.3, -12.4], [-20.6, -7.4], [-25.6, -5.0], [-28.3, -9.7]],
    porchTent: [-24.4, -8.5],
  },
]

/** campanario: base cuadrada (0–9 m) y eje del octógono */
const BELL_BASE: Pt[] = [[0.7, 15.9], [3.0, 23.9], [-4.9, 26.0], [-6.9, 17.9]]
const BELL_AXIS: Pt = [-2.1, 20.9]

// ---- colores (sRGB; el sol del juego satura los cálidos: de partida, algo apagados) ----
const BRICK = rgb(0xbb816b)
const BRICK_DK = rgb(0xa5705d)
const WHITE = rgb(0xe8e2d8)
const CREAM = rgb(0xe6d6c8) // estuco de la galería
const ROSE = rgb(0xc98f7f) // ornamento de la galería
const GREEN_ROOF = rgb(0x4d7a4a)
const TRIM = rgb(0x3f8c70) // verde turquesa de molduras y kokóshniks
const TENT_GREEN = rgb(0x5a9a63)
const DARK = rgb(0x2b2421)
const GOLD = rgb(0xe2c76e)
const STONE = rgb(0xbdb5a6)

const D_RED = rgb(0xb3322b)
const D_WHITE = rgb(0xeee8de)
const D_GREEN = rgb(0x2e7a42)
const D_GREEN2 = rgb(0x5d8f3e)
const D_BLUE = rgb(0x2b5ea8)
const D_YELLOW = rgb(0xe0b52f)
const D_PALE = rgb(0xe4dba0)
const D_OCHRE = rgb(0xcdbb84)
const D_GOLD = rgb(0xe3c25a)

// ---- útiles ----

/** polígono regular: caras con la normal a `rot` + k·360°/n, a `apo` m del centro */
function ngon(a: number, c: number, apo: number, n: number, rot = AX): Pt[] {
  const R = apo / Math.cos(Math.PI / n)
  const out: Pt[] = []
  for (let k = 0; k < n; k++) {
    const t = rot + ((k + 0.5) / n) * TAU
    out.push([a + R * Math.cos(t), c + R * Math.sin(t)])
  }
  return out
}

function signedArea(poly: Pt[]): number {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [a0, c0] = poly[i]
    const [a1, c1] = poly[(i + 1) % poly.length]
    s += c0 * a1 - c1 * a0
  }
  return s / 2
}

/** normal hacia fuera (a, c) del lado i del polígono */
function outward(poly: Pt[], i: number): Pt {
  const [a0, c0] = poly[i]
  const [a1, c1] = poly[(i + 1) % poly.length]
  const L = Math.hypot(a1 - a0, c1 - c0) || 1
  // (en el plano x = c, y = a, antihorario si el área es positiva: fuera es a la derecha)
  const s = signedArea(poly) > 0 ? 1 : -1
  return [(-(c1 - c0) / L) * s, ((a1 - a0) / L) * s]
}

/** polígono desplazado `d` m hacia dentro (negativo: hacia fuera), con inglete limitado */
function inset(poly: Pt[], d: number): Pt[] {
  const n = poly.length
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const nPrev = outward(poly, (i - 1 + n) % n)
    const nNext = outward(poly, i)
    let ba = nPrev[0] + nNext[0]
    let bc = nPrev[1] + nNext[1]
    const L = Math.hypot(ba, bc) || 1
    ba /= L
    bc /= L
    const cosHalf = Math.max(0.35, ba * nNext[0] + bc * nNext[1])
    out.push([poly[i][0] - (ba * d) / cosHalf, poly[i][1] - (bc * d) / cosHalf])
  }
  return out
}

function centroid(poly: Pt[]): Pt {
  return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length]
}

/** Un plano vertical: origen (a, c), normal hacia fuera de rumbo `n`; u a lo largo, d hacia fuera. */
class Wall {
  p: Painter
  a: number
  c: number
  na: number
  nc: number
  ta: number
  tc: number
  constructor(p: Painter, a: number, c: number, n: number) {
    this.p = p
    this.a = a
    this.c = c
    this.na = Math.cos(n)
    this.nc = Math.sin(n)
    this.ta = Math.cos(n + Math.PI / 2)
    this.tc = Math.sin(n + Math.PI / 2)
  }

  W(u: number, y: number, d: number): Vector3 {
    return this.p.P(this.a + u * this.ta + d * this.na, this.c + u * this.tc + d * this.nc, y)
  }

  /** placa de una cara (solo la de fuera) a `d` m del plano */
  panel(pts: Pt[], d: number, col: Color): void {
    const tris = ShapeUtils.triangulateShape(pts.map(([u, y]) => new Vector2(u, y)), [])
    const mu = pts.reduce((s, q) => s + q[0], 0) / pts.length
    const my = pts.reduce((s, q) => s + q[1], 0) / pts.length
    const ref = this.W(mu, my, d - 1)
    for (const [i, j, k] of tris) this.p.quad(this.W(...pts[i], d), this.W(...pts[j], d), this.W(...pts[k], d), this.W(...pts[k], d), col, ref)
  }

  /** pieza con grosor (silueta en u, y), de d0 a d1 */
  slab(pts: Pt[], d0: number, d1: number, col: Color): void {
    // (en Painter.slab el grosor va a la derecha de la dirección: con la tangente al revés, hacia fuera)
    const n = Math.atan2(this.nc, this.na)
    this.p.slab(this.a, this.c, n - Math.PI / 2, pts.map(([u, y]): Pt => [-u, y]), [], d0, d1, col)
  }

  /** barra de (u0, y0) a (u1, y1) sobre el plano, de ancho `w` y saliente `t` */
  line(u0: number, y0: number, u1: number, y1: number, w: number, t: number, col: Color): void {
    const A = this.W(u0, y0, t / 2 - 0.02)
    const B = this.W(u1, y1, t / 2 - 0.02)
    this.p.beam([-A.z, A.x, A.y], [-B.z, B.x, B.y], t, w, col)
  }
}

/** arco cerrado por abajo: de u0 a u1, de y0 al arranque ys; `pointed`: de quilla (kokóshnik) */
function arch(u0: number, u1: number, y0: number, ys: number, pointed = false, n = 8): Pt[] {
  const r = (u1 - u0) / 2
  const um = (u0 + u1) / 2
  const out: Pt[] = [[u0, y0], [u1, y0]]
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * Math.PI
    let y = ys + r * Math.sin(t)
    if (pointed) y = ys + r * (Math.sin(t) + 0.55 * Math.pow(Math.sin(t), 6))
    out.push([um + r * Math.cos(t), y])
  }
  return out
}

function disc(u: number, y: number, r: number, n = 10): Pt[] {
  const out: Pt[] = []
  for (let k = 0; k < n; k++) out.push([u + r * Math.cos((k / n) * TAU), y + r * Math.sin((k / n) * TAU)])
  return out
}

/** muros de un polígono cualquiera (cóncavo también), con las caras hacia fuera */
function walls(p: Painter, poly: Pt[], y0: number, y1: number, col: Color): void {
  for (let i = 0; i < poly.length; i++) {
    const [a0, c0] = poly[i]
    const [a1, c1] = poly[(i + 1) % poly.length]
    const [na, nc] = outward(poly, i)
    const ref = p.P((a0 + a1) / 2 - na, (c0 + c1) / 2 - nc, (y0 + y1) / 2)
    p.quad(p.P(a0, c0, y0), p.P(a1, c1, y0), p.P(a1, c1, y1), p.P(a0, c0, y1), col, ref)
  }
}

/** faldón de tejado de `lo` (a y0) a `hi` (a y1, el mismo polígono metido hacia dentro), y tapa */
function roofRing(p: Painter, lo: Pt[], hi: Pt[], y0: number, y1: number, col: Color, top = true): void {
  for (let i = 0; i < lo.length; i++) {
    const j = (i + 1) % lo.length
    const [na, nc] = outward(lo, i)
    const ma = (lo[i][0] + lo[j][0]) / 2
    const mc = (lo[i][1] + lo[j][1]) / 2
    const ref = p.P(ma - 2 * na, mc - 2 * nc, y0 - 1)
    p.quad(p.P(lo[i][0], lo[i][1], y0), p.P(lo[j][0], lo[j][1], y0), p.P(hi[j][0], hi[j][1], y1), p.P(hi[i][0], hi[i][1], y1), col, ref)
  }
  if (top) p.cap(hi, y1, col, true)
}

// ---- cúpulas de bulbo ----

/** perfil del bulbo: [altura relativa, radio relativo] */
const ONION: Pt[] = [[0, 0.66], [0.05, 0.8], [0.1, 0.89], [0.17, 0.96], [0.25, 1], [0.33, 1], [0.42, 0.95], [0.5, 0.85], [0.58, 0.71], [0.66, 0.55], [0.74, 0.39], [0.82, 0.25], [0.89, 0.14], [0.95, 0.065], [1, 0]]
/** cupulita de casco (capilla) */
const HELMET: Pt[] = [[0, 0.8], [0.1, 0.93], [0.25, 1], [0.4, 0.97], [0.55, 0.85], [0.7, 0.62], [0.82, 0.4], [0.92, 0.18], [1, 0]]

function profAt(table: Pt[], t: number): number {
  for (let i = 0; i + 1 < table.length; i++) {
    const [t0, r0] = table[i]
    const [t1, r1] = table[i + 1]
    if (t <= t1) return r0 + ((r1 - r0) * (t - t0)) / (t1 - t0)
  }
  return table[table.length - 1][1]
}

interface DomeStyle {
  n: number
  m: number
  /** color del cuadrilátero (i alrededor, k de abajo arriba) */
  col(i: number, k: number): Color
  /** relieve en el vértice (i, k), relativo al radio */
  bump?(i: number, k: number): number
  /** desplazamiento en altura del vértice (en fracción de la altura): las filas siguen el zigzag */
  lift?(i: number, k: number): number
  /** giro de las columnas de abajo arriba (vueltas): las franjas siguen la espiral sin dientes */
  twist?: number
}

const frac = (x: number) => x - Math.floor(x)
const mod = (x: number, n: number) => ((x % n) + n) % n

/** franjas de colores (N, en espiral si `twist` ≠ 0, en vueltas de abajo arriba), algo abombadas */
function stripes(n: number, m: number, N: number, twist: number, cols: Color[], rib = 0.035): DomeStyle {
  const per = n / N
  return {
    n,
    m,
    twist,
    col: (i) => cols[Math.floor(i / per) % cols.length],
    bump: (i) => rib * Math.sin((Math.PI * (i % per)) / per),
  }
}

/** zigzag: B bandas de dos filas que suben y bajan T dientes alrededor (n múltiplo de 2T) */
function zigzag(T: number, B: number, cols: Color[]): DomeStyle {
  const n = 4 * T
  const m = 2 * B
  return {
    n,
    m,
    col: (_i, k) => cols[Math.floor(k / 2) % cols.length],
    lift: (i, k) => {
      if (k === 0 || k >= m - 1) return 0
      const tri = Math.abs(frac(i / 4) - 0.5) * 2 // 0..1, un diente cada 4 columnas
      const fade = Math.min(1, k / 3, (m - k) / 5)
      return ((tri - 0.5) * 1.6 * fade) / B
    },
    bump: (_i, k) => 0.022 * Math.sin((Math.PI * (k % 2)) / 2),
  }
}

/** puntas de diamante: Nc alrededor, Nr filas al tresbolillo; color por (fila, celda, faceta 0–3) */
function bosses(Nc: number, Nr: number, amp: number, colFn: (row: number, cell: number, facet: number) => Color): DomeStyle {
  const n = 2 * Nc
  const m = 2 * Nr
  return {
    n,
    m,
    col: (i, k) => {
      const row = Math.floor(k / 2)
      const par = row % 2
      const cell = mod(Math.floor((i + par) / 2), Nc)
      const ic = 2 * Math.floor((i + par) / 2) + 1 - par // vértice del centro de la celda
      const facet = (k % 2) * 2 + (i < ic ? 0 : 1)
      return colFn(row, cell, facet)
    },
    bump: (i, k) => {
      if (k % 2 === 0 || k >= m - 1) return 0
      const row = (k - 1) / 2
      return mod(i + row, 2) === 1 ? amp : 0
    },
  }
}

function dome(p: Painter, a: number, c: number, y0: number, h: number, R: number, st: DomeStyle, table: Pt[] = ONION, rot = AX): void {
  const V: Vector3[][] = []
  for (let k = 0; k <= st.m; k++) {
    const row: Vector3[] = []
    for (let i = 0; i < st.n; i++) {
      const t = Math.max(0, Math.min(1, k / st.m + (st.lift ? st.lift(i, k) : 0)))
      const y = y0 + t * h
      const th = rot + (i / st.n + (st.twist ?? 0) * Math.pow(t, 1.3)) * TAU
      const r = R * profAt(table, t) * (1 + (st.bump ? st.bump(i, k) : 0))
      row.push(p.P(a + r * Math.cos(th), c + r * Math.sin(th), y))
    }
    V.push(row)
  }
  for (let k = 0; k < st.m; k++) {
    const ref = p.P(a, c, y0 + ((k + 0.5) / st.m) * h)
    for (let i = 0; i < st.n; i++) {
      const j = (i + 1) % st.n
      p.quad(V[k][i], V[k][j], V[k + 1][j], V[k + 1][i], st.col(i, k), ref)
    }
  }
}

/** remate dorado (vástago y bola) y cruz ortodoxa de 8 brazos, de alto `H` */
function cross(p: Painter, a: number, c: number, y: number, H: number): void {
  const s = H / 3.6
  p.lathe(a, c, [[0.22 * s, y], [0.1 * s, y + 0.25 * s], [0.1 * s, y + 0.45 * s], [0.3 * s, y + 0.6 * s], [0.34 * s, y + 0.78 * s], [0.28 * s, y + 0.95 * s], [0.08 * s, y + 1.05 * s]], GOLD, 8)
  const y0 = y + 1.0 * s
  const y1 = y + H
  const w = 0.13 * s
  const d = AX + Math.PI / 2 // los brazos, de lado según el eje
  const ua = Math.cos(d)
  const uc = Math.sin(d)
  const bar = (yy: number, half: number, tilt = 0) =>
    p.beam([a - half * ua, c - half * uc, yy - tilt], [a + half * ua, c + half * uc, yy + tilt], w, w, GOLD)
  p.beam([a, c, y0], [a, c, y1], w, w, GOLD)
  bar(y0 + 0.68 * (y1 - y0), 0.62 * s)
  bar(y0 + 0.86 * (y1 - y0), 0.32 * s)
  bar(y0 + 0.3 * (y1 - y0), 0.42 * s, 0.16 * s)
}

/** tambor redondo de ladrillo con ventanas estrechas, molduras blancas y cornisa */
function drum(p: Painter, a: number, c: number, r: number, y0: number, y1: number, windows: number, top: Color = WHITE): void {
  const n = 16
  p.cylinder(a, c, r, y0, y1, BRICK, n)
  p.lathe(a, c, [[r + 0.12, y0 + 0.2], [r + 0.12, y0 + 0.5]], WHITE, n)
  p.lathe(a, c, [[r + 0.08, y1 - 1.0], [r + 0.08, y1 - 0.75]], WHITE, n)
  p.lathe(a, c, [[r + 0.1, y1 - 0.55], [r + 0.3, y1 - 0.2], [r + 0.3, y1]], top, n)
  const h = y1 - y0
  for (let k = 0; k < windows; k++) {
    const th = AX + (k / windows) * TAU
    const f = new Wall(p, a, c, th)
    const wy0 = y0 + 0.28 * h
    const wh = 0.38 * h
    f.panel(arch(-0.22, 0.22, wy0, wy0 + wh), r + 0.02, DARK)
    f.panel(arch(-0.4, 0.4, wy0 - 0.15, wy0 + wh + 0.05), r + 0.01, WHITE)
  }
}

/** kokóshnik: arco de quilla con borde de `rim` y fondo de ladrillo (y un óculo) sobre una cara */
function kokoshnik(f: Wall, half: number, y0: number, ys: number, rim: Color, fill: Color, oculus = true): void {
  f.slab(arch(-half, half, y0, ys, true), -0.25, 0.12, rim)
  const k = 0.28
  f.panel(arch(-half + k, half - k, y0 + 0.05, ys, true), 0.13, fill)
  if (oculus) {
    const r = Math.min(0.5, half * 0.32)
    const yc = ys + half * 0.35
    f.panel(disc(0, yc, r + 0.12), 0.14, WHITE)
    f.panel(disc(0, yc, r), 0.15, DARK)
  }
}

/** chapitel octogonal con nervios y bandas blancas */
function tent(p: Painter, a: number, c: number, apo0: number, apo1: number, y0: number, y1: number, col: Color, bands: number, rib: Color = WHITE): void {
  const lo = ngon(a, c, apo0, 8)
  const hi = ngon(a, c, apo1, 8)
  p.frustum(lo, hi, y0, y1, col, apo1 > 0.05)
  for (let k = 0; k < 8; k++) {
    p.beam([lo[k][0], lo[k][1], y0], [hi[k][0], hi[k][1], y1], 0.07, 0.07, rib)
  }
  for (let b = 1; b <= bands; b++) {
    const t = b / (bands + 1)
    const apo = apo0 + (apo1 - apo0) * t
    const y = y0 + (y1 - y0) * t
    const dy = 0.1
    p.frustum(ngon(a, c, apo + 0.05, 8), ngon(a, c, apo + 0.05 - ((apo0 - apo1) * dy) / (y1 - y0), 8), y - dy / 2, y + dy / 2, rib, false)
  }
}

// ---- las nueve iglesias ----

interface Church {
  a: number
  c: number
}

/** iglesia grande de los ejes */
function bigChurch(p: Painter, ch: Church, apo: number, drumR: number, bulbY: number, bulbH: number, R: number, style: DomeStyle, crossH: number): void {
  const { a, c } = ch
  const y0 = 12.6
  const yB = 19.6
  // basamento octogonal ancho sobre la galería (con su cornisa)
  p.prism(ngon(a, c, 4.85, 8), 9.6, y0, BRICK)
  p.frustum(ngon(a, c, 4.95, 8), ngon(a, c, 4.95, 8), y0 - 0.45, y0 - 0.05, WHITE, false)
  // cuerpo octogonal: paños de ladrillo con los altos triángulos blancos y pilastras en las esquinas
  p.prism(ngon(a, c, apo, 8), y0, yB, BRICK)
  const half = apo * Math.tan(Math.PI / 8)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    const f = new Wall(p, a + apo * Math.cos(th), c + apo * Math.sin(th), th)
    f.line(-half + 0.35, y0 + 0.4, 0, yB - 0.5, 0.17, 0.12, WHITE)
    f.line(half - 0.35, y0 + 0.4, 0, yB - 0.5, 0.17, 0.12, WHITE)
    f.line(-half + 1.0, y0 + 0.4, -0.25, yB - 2.6, 0.12, 0.1, WHITE)
    f.line(half - 1.0, y0 + 0.4, 0.25, yB - 2.6, 0.12, 0.1, WHITE)
    f.panel(arch(-0.28, 0.28, y0 + 2.2, y0 + 3.8), 0.03, DARK)
    f.panel([[-half, y0], [half, y0], [half, y0 + 0.4], [-half, y0 + 0.4]], 0.04, WHITE)
    // pilastra blanca en la esquina
    const [va, vc] = ngon(a, c, apo, 8)[k]
    p.cylinder(va, vc, 0.2, y0, yB, WHITE, 4)
  }
  // cornisa y kokóshniks
  p.prism(ngon(a, c, apo + 0.3, 8), yB, yB + 0.45, WHITE)
  p.frustum(ngon(a, c, apo + 0.32, 8), ngon(a, c, apo + 0.32, 8), yB + 0.45, yB + 0.6, TRIM, true)
  const kTop = yB + 0.6 + half * 0.9 + 1.0
  p.frustum(ngon(a, c, apo - 0.3, 8), ngon(a, c, drumR + 0.1, 8), yB + 0.6, kTop + 0.4, GREEN_ROOF, false)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    const f = new Wall(p, a + (apo - 0.05) * Math.cos(th), c + (apo - 0.05) * Math.sin(th), th)
    kokoshnik(f, half - 0.12, yB + 0.6, yB + 1.6, WHITE, BRICK)
  }
  drum(p, a, c, drumR, kTop - 0.6, bulbY, 8, D_GOLD)
  dome(p, a, c, bulbY, bulbH, R, style)
  cross(p, a, c, bulbY + bulbH - 0.15, crossH)
}

/** iglesia pequeña de las diagonales */
function smallChurch(p: Painter, ch: Church, style: DomeStyle): void {
  const { a, c } = ch
  p.prism(ngon(a, c, 2.15, 8), 11, 17.6, BRICK)
  const tiers: Array<[number, number, number]> = [
    [3.3, 11.6, 12.8],
    [2.9, 13.4, 14.6],
    [2.5, 15.2, 16.3],
  ]
  for (const [apo, y0, ys] of tiers) {
    const half = apo * Math.tan(Math.PI / 8)
    p.prism(ngon(a, c, apo - 0.2, 8), y0 - 0.6, y0 + 0.4, BRICK)
    p.frustum(ngon(a, c, apo - 0.15, 8), ngon(a, c, Math.max(2.0, apo - 0.75), 8), y0 + 0.4, ys + half * 0.9, TRIM, false)
    for (let k = 0; k < 8; k++) {
      const th = AX + (k / 8) * TAU
      const f = new Wall(p, a + (apo - 0.1) * Math.cos(th), c + (apo - 0.1) * Math.sin(th), th)
      kokoshnik(f, half - 0.06, y0, ys, TRIM, BRICK, false)
    }
  }
  drum(p, a, c, 2.15, 17.2, 21.0, 8, D_GOLD)
  dome(p, a, c, 21.0, 5.7, 3.2, style)
  cross(p, a, c, 26.55, 3.6)
}

/** la iglesia central de la Intercesión, con el chapitel */
function centralTower(p: Painter): void {
  const a = 0
  const c = 0
  // octógono bajo
  const A1 = 7.67
  p.prism(ngon(a, c, A1, 8), 10, 25, BRICK)
  const h1 = A1 * Math.tan(Math.PI / 8)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    const f = new Wall(p, A1 * Math.cos(th), A1 * Math.sin(th), th)
    f.panel(arch(-1.5, 1.5, 17.0, 21.5), 0.03, WHITE)
    f.panel(arch(-0.8, 0.8, 17.4, 21.3), 0.05, BRICK_DK)
    f.panel(arch(-0.45, 0.45, 17.8, 21.0), 0.07, DARK)
    f.panel([[-h1, 23.2], [h1, 23.2], [h1, 23.6], [-h1, 23.6]], 0.04, WHITE)
    f.panel([[-h1, 14.2], [h1, 14.2], [h1, 14.5], [-h1, 14.5]], 0.04, WHITE)
    const [va, vc] = ngon(a, c, A1, 8)[k]
    p.cylinder(va, vc, 0.25, 12, 25, WHITE, 4)
  }
  // tejadillo y octógono alto
  p.frustum(ngon(a, c, A1 + 0.25, 8), ngon(a, c, 6.45, 8), 25, 25.7, TRIM, false)
  const A2 = 6.37
  p.prism(ngon(a, c, A2, 8), 25, 29.2, BRICK)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    const f = new Wall(p, A2 * Math.cos(th), A2 * Math.sin(th), th)
    for (const u of [-1.2, 1.2]) {
      f.panel(arch(u - 0.55, u + 0.55, 26.0, 27.7), 0.03, WHITE)
      f.panel(arch(u - 0.3, u + 0.3, 26.2, 27.6), 0.05, DARK)
    }
    const [va, vc] = ngon(a, c, A2, 8)[k]
    p.cylinder(va, vc, 0.2, 25.7, 29.2, WHITE, 4)
  }
  p.prism(ngon(a, c, A2 + 0.3, 8), 29.2, 29.8, WHITE)
  p.frustum(ngon(a, c, A2 + 0.32, 8), ngon(a, c, A2 + 0.32, 8), 29.8, 30.0, TRIM, true)
  // gradas de kokóshniks
  const tiers: Array<[number, number, number, number]> = [
    // apotema, arranque, imposta, hasta dónde sube el faldón de detrás
    [6.25, 30.0, 31.3, 4.9],
    [5.2, 33.0, 34.1, 4.15],
  ]
  for (const [apo, y0, ys, next] of tiers) {
    const half = apo * Math.tan(Math.PI / 8)
    p.frustum(ngon(a, c, apo - 0.2, 8), ngon(a, c, next, 8), y0, ys + half * 1.3, BRICK_DK, false)
    for (let k = 0; k < 8; k++) {
      const th = AX + (k / 8) * TAU
      const f = new Wall(p, (apo - 0.1) * Math.cos(th), (apo - 0.1) * Math.sin(th), th)
      kokoshnik(f, half - 0.1, y0, ys, WHITE, BRICK)
      // y otro más pequeño entre cada dos
      const th2 = th + Math.PI / 8
      const g = new Wall(p, (apo - 0.9) * Math.cos(th2), (apo - 0.9) * Math.sin(th2), th2)
      kokoshnik(g, half * 0.55, y0 + 1.2, ys + 1.0, TRIM, BRICK, false)
    }
  }
  // tambor de 16 lados con rosetas
  const A3 = 4.15
  p.prism(ngon(a, c, A3, 16), 30, 40.2, BRICK)
  for (let k = 0; k < 16; k++) {
    const th = AX + (k / 16) * TAU
    const f = new Wall(p, A3 * Math.cos(th), A3 * Math.sin(th), th)
    f.panel(disc(0, 38.3, 0.42, 8), 0.03, WHITE)
    f.panel(disc(0, 38.3, 0.22, 8), 0.05, k % 2 ? DARK : TRIM)
    if (k % 2 === 0) f.panel(arch(-0.22, 0.22, 36.0, 37.1), 0.03, DARK)
  }
  p.lathe(a, c, [[A3 + 0.1, 36.8], [A3 + 0.1, 37.1]], WHITE, 16)
  p.prism(ngon(a, c, 4.75, 8), 40.2, 40.8, WHITE)
  p.frustum(ngon(a, c, 4.8, 8), ngon(a, c, 4.8, 8), 40.8, 41.1, TRIM, true)
  // kokóshniks pequeños al pie del chapitel
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU + Math.PI / 8
    const f = new Wall(p, 4.1 * Math.cos(th), 4.1 * Math.sin(th), th)
    kokoshnik(f, 0.95, 41.1, 41.9, TRIM, BRICK, false)
  }
  // chapitel: ladrillo anaranjado con rombos blancos
  const T0 = 41.1
  const T1 = 53.0
  tent(p, a, c, 4.3, 0.95, T0, T1, rgb(0xc98a6a), 4)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    // rombos: líneas diagonales sobre cada cara (siguiendo el estrechamiento)
    const lines = 3
    for (let j = 0; j < lines; j++) {
      const t0 = j / lines
      const t1 = (j + 1) / lines
      const apo = (t: number) => 4.3 + (0.95 - 4.3) * t
      const hw = (t: number) => apo(t) * Math.tan(Math.PI / 8)
      const y = (t: number) => T0 + (T1 - T0) * t
      const P = (t: number, s: number) => {
        const r = apo(t) + 0.06
        return [r * Math.cos(th) + s * hw(t) * Math.cos(th + Math.PI / 2), r * Math.sin(th) + s * hw(t) * Math.sin(th + Math.PI / 2), y(t)] as [number, number, number]
      }
      p.beam(P(t0, -0.9), P(t1, 0.9), 0.06, 0.1, WHITE)
      p.beam(P(t0, 0.9), P(t1, -0.9), 0.06, 0.1, WHITE)
    }
  }
  // linterna, cupulita dorada y cruz
  p.prism(ngon(a, c, 1.15, 8), T1 - 0.2, 56.3, BRICK)
  for (let k = 0; k < 8; k++) {
    const th = AX + (k / 8) * TAU
    const f = new Wall(p, 1.15 * Math.cos(th), 1.15 * Math.sin(th), th)
    f.panel(arch(-0.16, 0.16, 54.0, 55.2), 0.02, DARK)
  }
  p.prism(ngon(a, c, 1.35, 8), 53.2, 53.6, WHITE)
  p.prism(ngon(a, c, 1.35, 8), 55.9, 56.5, WHITE)
  dome(p, a, c, 56.5, 3.8, 1.95, { n: 20, m: 12, col: () => GOLD })
  cross(p, a, c, 60.2, 4.6)
}

// ---- construcción ----

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (a: number, c: number) => ground(a, c) ?? 0
  const lowest = (poly: Pt[]) => Math.min(...poly.map(([a, c]) => g(a, c)), g(...centroid(poly))) - 1.2

  // basamento (podklet) y galería
  const plinth = loc(PLINTH)
  const yb = lowest(plinth)
  galleryBlock(p, plinth, yb, 10)
  roofRing(p, plinth, inset(plinth, 1.3), 10, 11.6, GREEN_ROOF)
  // tejado alrededor de la torre central
  p.frustum(ngon(0, 0, 10.6, 8), ngon(0, 0, 7.6, 8), 11.4, 13.2, GREEN_ROOF, false)

  for (const [poly0, top] of ANNEXES) {
    const poly = loc(poly0)
    galleryBlock(p, poly, lowest(poly), top)
    roofRing(p, poly, inset(poly, Math.min(1.0, top * 0.12)), top, top + 0.9, GREEN_ROOF)
  }

  // capilla de San Basilio: cuerpo, tambor y cupulita verde
  {
    const poly = loc(BASIL_CHAPEL)
    galleryBlock(p, poly, lowest(poly), 9)
    roofRing(p, poly, inset(poly, 1.0), 9, 10.2, GREEN_ROOF)
    const [a, c] = at(...BASIL_DRUM)
    drum(p, a, c, 1.95, 9.6, 14.4, 6, WHITE)
    dome(p, a, c, 14.4, 3.4, 2.45, stripes(24, 10, 12, 0, [D_GREEN, shade(D_GREEN, 0.6)], 0.02), HELMET)
    cross(p, a, c, 17.7, 2.6)
    solids.cyl(a, c, 2.6, 9, 18)
  }

  // escaleras de poniente con sus porches
  for (const s of STAIRS) {
    const flight = loc(s.flight)
    galleryBlock(p, flight, lowest(flight), s.flightTop)
    roofRing(p, flight, inset(flight, 0.8), s.flightTop, s.flightTop + 0.8, GREEN_ROOF)
    const landing = loc(s.landing)
    galleryBlock(p, landing, lowest(landing), 9.2)
    roofRing(p, landing, inset(landing, 0.5), 9.2, 9.6, GREEN_ROOF)
    const [la, lc] = at(...s.landingTent)
    p.prism(ngon(la, lc, 1.75, 8), 9.4, 10.0, WHITE)
    tent(p, la, lc, 1.8, 0.15, 10.0, 15.2, TENT_GREEN, 2)
    cross(p, la, lc, 15.1, 1.8)
    // porche de abajo: pilares, friso, alero y chapitel
    for (const [pa0, pc0] of s.posts) {
      const [pa, pc] = at(pa0, pc0)
      const gy = g(pa, pc)
      p.box(pa - 0.45, pa + 0.45, pc - 0.45, pc + 0.45, gy - 1, gy + 0.6, STONE)
      p.cylinder(pa, pc, 0.42, gy + 0.6, 4.4, WHITE, 8)
      p.lathe(pa, pc, [[0.42, 2.0], [0.55, 2.3], [0.42, 2.6]], ROSE, 8)
    }
    const roof = loc(s.porchRoof)
    walls(p, roof, 4.2, 6.2, CREAM)
    p.cap(roof, 4.2, BRICK, false)
    walls(p, inset(roof, -0.05), 5.0, 5.35, ROSE)
    const eave = loc(s.porchEave)
    roofRing(p, inset(eave, -0.2), inset(eave, 0.7), 6.2, 6.9, TENT_GREEN)
    const [ta, tc] = at(...s.porchTent)
    p.prism(ngon(ta, tc, 1.9, 8), 6.6, 7.3, WHITE)
    tent(p, ta, tc, 1.95, 0.15, 7.3, 14.2, TENT_GREEN, 2)
    cross(p, ta, tc, 14.1, 1.8)
    solids.cyl(la, lc, 2.2, 0, 14)
    solids.cyl(ta, tc, 2.4, 0, 13)
    const [fa, fc] = centroid(flight)
    solids.cyl(fa, fc, 2.6, -2, s.flightTop)
  }

  // campanario: base cuadrada, octógono con los vanos de las campanas, chapitel y cupulita
  {
    const base = loc(BELL_BASE)
    galleryBlock(p, base, lowest(base), 9)
    const [a, c] = at(...BELL_AXIS)
    p.prism(inset(base, -0.15), 9, 9.6, WHITE)
    p.prism(inset(base, 0.6), 9.6, 12.2, BRICK)
    roofRing(p, inset(base, 0.6), inset(base, 1.0), 12.2, 12.6, GREEN_ROOF)
    const ap = 2.95
    p.prism(ngon(a, c, ap, 8), 12.2, 15.2, BRICK)
    p.prism(ngon(a, c, ap + 0.15, 8), 15.0, 15.4, WHITE)
    // vanos: pilares en las esquinas y arcos; dentro, oscuro con las campanas
    p.prism(ngon(a, c, ap - 0.6, 8), 15.4, 21.5, DARK)
    const half = ap * Math.tan(Math.PI / 8)
    for (let k = 0; k < 8; k++) {
      const th = AX + (k / 8) * TAU
      const [va, vc] = ngon(a, c, ap, 8)[k]
      p.cylinder(va, vc, 0.38, 15.4, 21.5, WHITE, 6)
      const f = new Wall(p, a + ap * Math.cos(th), c + ap * Math.sin(th), th)
      // tímpano sobre el arco del vano
      f.slab([[-half, 21.5], [half, 21.5], ...arch(-half, half, 19.2, 19.2).slice(2)], -0.5, 0.05, BRICK)
      p.lathe(a + (ap - 1.0) * Math.cos(th), c + (ap - 1.0) * Math.sin(th), [[0.15, 19.4], [0.45, 18.2], [0.55, 17.6], [0, 17.5]], rgb(0x6b5a3a), 8)
    }
    p.prism(ngon(a, c, ap + 0.2, 8), 21.5, 22.2, WHITE)
    p.frustum(ngon(a, c, ap + 0.25, 8), ngon(a, c, ap + 0.25, 8), 22.2, 22.4, TRIM, true)
    tent(p, a, c, 2.85, 0.55, 22.4, 30.6, TENT_GREEN, 4)
    p.prism(ngon(a, c, 0.6, 8), 30.4, 31.6, BRICK)
    p.prism(ngon(a, c, 0.7, 8), 31.5, 31.8, WHITE)
    dome(p, a, c, 31.8, 1.8, 0.95, { n: 14, m: 8, col: () => D_GREEN })
    cross(p, a, c, 33.5, 2.4)
    solids.cyl(a, c, 3.2, 9, 31)
    const [ba, bc] = centroid(base)
    solids.cyl(ba, bc, 4.0, -2, 12)
  }

  // la central y las ocho de alrededor
  centralTower(p)
  solids.cyl(0, 0, 8.0, 10, 29)
  solids.cyl(0, 0, 6.2, 29, 41)
  solids.cyl(0, 0, 3.0, 41, 53)
  solids.cyl(0, 0, 1.6, 53, 61)

  const big = (a: number, c: number): Church => {
    const [x, y] = at(a, c)
    return { a: x, c: y }
  }
  const W = big(-5.6, -19.25)
  const N = big(13.35, -12.0)
  const E = big(7.75, 6.65)
  const S = big(-11.0, 0.35)

  // oeste (Entrada en Jerusalén): puntas rojas y verdes, la más alta
  bigChurch(p, W, 3.65, 3.0, 29.0, 10.4, 4.85,
    bosses(16, 11, 0.1, (row, cell, facet) => {
      const base = (row + cell) % 2 ? D_GREEN : D_RED
      return facet === 2 ? shade(base, 1.4) : facet === 3 ? shade(base, 0.5) : base
    }), 3.8)
  // norte (Cipriano y Justina): azul y blanco
  bigChurch(p, N, 3.85, 3.3, 27.2, 9.8, 4.95, stripes(48, 20, 16, 0.12, [D_BLUE, D_WHITE], 0.04), 3.6)
  // este (Trinidad): espiral verde y ocre
  bigChurch(p, E, 3.85, 3.3, 27.2, 9.8, 4.95, stripes(48, 20, 12, 0.35, [D_GREEN2, D_OCHRE, D_GREEN, D_OCHRE], 0.05), 3.6)
  // sur (San Nicolás): zigzag rojo y blanco
  bigChurch(p, S, 3.85, 3.3, 27.2, 9.8, 4.95, zigzag(12, 13, [D_RED, D_WHITE]), 3.6)
  for (const ch of [W, N, E, S]) {
    solids.cyl(ch.a, ch.c, 4.9, 8, 13)
    solids.cyl(ch.a, ch.c, 4.1, 13, 27)
    solids.cyl(ch.a, ch.c, 4.6, 27, 35)
  }

  const small = (a: number, c: number): Church => big(a, c)
  const NW = small(4.0, -17.1)
  const NE = small(11.75, -1.9)
  const SE = small(-1.4, 4.9)
  const SW = small(-9.15, -10.25)
  // noroeste (Alejandro Svirski): retícula verde sobre oro
  smallChurch(p, NW, bosses(14, 8, 0.07, (_row, _cell, facet) => (facet >= 2 ? D_GOLD : D_GREEN)))
  // noreste (Tres Patriarcas): espiral verde y amarilla
  smallChurch(p, NE, stripes(40, 14, 10, 0.35, [D_GREEN2, D_PALE], 0.05))
  // sureste (Gregorio de Armenia): espiral verde y blanca
  smallChurch(p, SE, stripes(40, 14, 10, 0.35, [D_GREEN, D_WHITE], 0.05))
  // suroeste (Varlaam Jutynski): puntas amarillas y verdes
  smallChurch(p, SW, bosses(14, 8, 0.08, (row, cell, facet) => {
    const base = (row + cell) % 2 ? D_GREEN : D_YELLOW
    return facet === 2 ? shade(base, 1.2) : base
  }))
  for (const ch of [NW, NE, SE, SW]) {
    solids.cyl(ch.a, ch.c, 3.0, 10, 21)
    solids.cyl(ch.a, ch.c, 3.0, 21, 25.5)
  }

  // basamento y galería: el núcleo entre las iglesias y los lóbulos de las grandes
  solids.obox(0, 0, AX, 11, 11, yb, 12)
  for (const ch of [W, N, E, S]) solids.cyl(ch.a, ch.c, 5.6, yb, 12)

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/**
 * Cuerpo del basamento con galería: podklet de ladrillo (con ventanitas) hasta 6 m, imposta blanca,
 * y la galería de estuco con sus ventanas de arco hasta `top`.
 */
function galleryBlock(p: Painter, poly: Pt[], yb: number, top: number): void {
  const yG = Math.min(6.0, top - 1.2)
  walls(p, poly, yb, yG, BRICK)
  walls(p, inset(poly, -0.08), yG, yG + 0.4, WHITE)
  walls(p, poly, yG + 0.4, top, CREAM)
  walls(p, inset(poly, -0.06), top - 0.45, top - 0.1, ROSE)
  // zócalo de piedra
  walls(p, inset(poly, -0.1), yb, Math.min(0.6, yG), STONE)
  for (let i = 0; i < poly.length; i++) {
    const [a0, c0] = poly[i]
    const [a1, c1] = poly[(i + 1) % poly.length]
    const L = Math.hypot(a1 - a0, c1 - c0)
    if (L < 1.8) continue
    const [na, nc] = outward(poly, i)
    const f = new Wall(p, a0, c0, Math.atan2(nc, na))
    // u crece de poly[i] a poly[i+1]? (la tangente de Wall va a la izquierda de la normal)
    const sgn = (a1 - a0) * f.ta + (c1 - c0) * f.tc > 0 ? 1 : -1
    const nG = Math.max(1, Math.floor((L - 0.4) / 2.2))
    const gh = top - 0.6 - (yG + 0.4)
    if (gh > 1.6) {
      for (let k = 0; k < nG; k++) {
        const u = sgn * ((L * (k + 0.5)) / nG)
        const w = Math.min(0.55, L / nG / 2 - 0.25)
        f.panel(arch(u - w - 0.2, u + w + 0.2, yG + 0.6, yG + 0.6 + gh * 0.62), 0.03, ROSE)
        f.panel(arch(u - w, u + w, yG + 0.8, yG + 0.8 + gh * 0.55), 0.05, DARK)
      }
    }
    // ventanitas del podklet
    const nP = Math.max(1, Math.floor(L / 4))
    if (yG - 0.6 > 2.6) {
      for (let k = 0; k < nP; k++) {
        const u = sgn * ((L * (k + 0.5)) / nP)
        f.panel([[u - 0.5, 2.3], [u + 0.5, 2.3], [u + 0.5, 3.7], [u - 0.5, 3.7]], 0.03, WHITE)
        f.panel([[u - 0.3, 2.5], [u + 0.3, 2.5], [u + 0.3, 3.5], [u - 0.3, 3.5]], 0.05, DARK)
      }
    }
  }
}

/** ¿(lat, lon) dentro de la silueta de OSM (o a menos de 1,5 m de ella)? */
function inOutline(lat: number, lon: number): boolean {
  const a = (lat - NOM_LAT) * 110574
  const c = (lon - NOM_LON) * 111320 * COS0
  if (Math.abs(a) > 45 || Math.abs(c) > 45) return false
  let inside = false
  const P = OUTLINE
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ai, ci] = P[i]
    const [aj, cj] = P[j]
    if (ai > a !== aj > a && c < ((cj - ci) * (a - ai)) / (aj - ai) + ci) inside = !inside
    const da = aj - ai
    const dc = cj - ci
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((a - ai) * da + (c - ci) * dc) / L2)) : 0
    if (Math.hypot(a - ai - t * da, c - ci - t * dc) < 1.5) return true
  }
  return inside
}

export const SAINT_BASIL: LandmarkDef = {
  id: 'san-basilio',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: inOutline,
  extent: 40,
  build,
}
