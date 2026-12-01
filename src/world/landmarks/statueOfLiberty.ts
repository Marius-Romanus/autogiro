// Estatua de la Libertad («Liberty Enlightening the World», Bartholdi y Eiffel, 1886) en Liberty
// Island, Nueva York: la figura de cobre con pátina verde sobre el pedestal de granito de Richard
// Morris Hunt, que se alza sobre los cimientos de hormigón dentro del fuerte Wood (estrella de once
// puntas, 1811). En OpenStreetMap el fuerte es la vía 32965412 (la que lleva el nombre de la
// estatua, building=yes, height=10), el pedestal son las partes 229651143–229651147 (cuadrados
// escalonados hasta 46,9 m) y las escaleras de los cimientos las relaciones 3079001–3079016; el
// juego dibujaba todo eso sin la estatua. Aquí se rehace el conjunto y se quitan solo esas piezas
// (las que caen dentro de la estrella del fuerte), no las del resto de la isla.
//
// Centro del modelo: el centro del pedestal (media de las esquinas de las vías 229651145 y
// 229651147). Los lados del pedestal van a 57,3° y 147,3°; la estatua mira al sureste
// (en.wikipedia: «faces southeast», hacia los barcos que entran por los Narrows) → 147,3°, con la
// punta de un baluarte del fuerte justo delante, como en las fotos aéreas.
//
// Medidas (en.wikipedia, tabla «Measurements»): del suelo a la antorcha 93 m; de la base de la
// estatua a la antorcha 46,05 m; del talón a la coronilla 33,86 m; cabeza de la barbilla a la
// coronilla 5,26 m y 3,05 m de oreja a oreja; nariz 1,48 m; brazo derecho 12,8 m y 3,66 m de
// grueso; cintura 10,67 m; tablilla 7,19 × 4,14 × 0,61 m; pedestal 27,13 m sobre unos cimientos de
// 19,81 m (lo alto del pedestal a 46,94 m), tronco de pirámide de 19 m de lado abajo y 12 m arriba.
// Corona de siete rayos; antorcha con la llama de pan de oro. Resto de proporciones (anchos de la
// túnica, posición de la antorcha y de la tablilla, perfil del pedestal con su friso de discos, la
// logia de cuatro columnas por cara y el balcón almenado; los cimientos en dos escalones con las
// escaleras en «^» delante) medido en fotos de Commons: «Front view of Statue of Liberty with
// pedestal and base 2024.jpg», «Statue of Liberty 7.jpg», «Statue of Liberty, Profile
// (3954053547).jpg» y la aérea «Liberty Island photo Don Ramey Logan.jpg».
//
// Se puede posar el aparato en la plaza de armas del fuerte, en los escalones de los cimientos y
// en el balcón del pedestal (`deckAt`).

import { Color, Vector3, type Material } from 'three'
import { figure, type FigurePlace, type FigureSpec, type FV, type Ring } from './christStatues.ts'
import { circle, meshOf, orect, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

const LAT = 40.6892523
const LON = -74.0445323
/** hacia dónde mira la estatua (y el frente del pedestal), grados desde el norte */
const FACING = 147.3

/** fuerte Wood: la estrella de once puntas (vía 32965412), (a, c) desde el centro del pedestal */
const STAR: Array<[number, number]> = [
  [-3.4, -39.8], [10.3, -48.5], [18.7, -34.0], [29.5, -35.9], [31.3, -36.2], [32.3, -36.3], [32.9, -36.4], [30.5, -25.0],
  [32.3, -22.5], [33.8, -20.2], [45.2, -18.4], [44.7, -17.5], [37.8, -5.3], [46.6, 8.8], [42.6, 11.3], [36.0, 15.4],
  [32.9, 17.4], [35.2, 31.1], [19.8, 28.5], [17.1, 44.5], [3.6, 37.0], [-12.7, 48.0], [-17.8, 34.8], [-18.2, 33.6],
  [-18.5, 33.0], [-20.6, 32.6], [-43.8, 28.0], [-38.1, 2.2], [-49.5, -9.9], [-33.4, -20.5], [-35.2, -35.6], [-19.9, -31.9],
  [-16.0, -48.1],
]

// alturas sobre el suelo del centro (m)
const FORT_TOP = 10 // plaza de armas del fuerte (lo alto de sus muros)
const B1_TOP = 14 // primer escalón de los cimientos
const B2_TOP = 18 // segundo escalón
const PLINTH_TOP = 19.8 // arranque del pedestal (19,81 m de cimientos)
const PED_TOP = 46.94 // lo alto del pedestal
const STATUE_BASE = 48.3 // peana de cobre: los pies de la estatua
const BALCONY = 42.6 // suelo del balcón del pedestal

// semilados
const B1_H = 19.8
const B2_H = 12.6
const PLINTH_H = 10.2
const PED_BASE_H = 9.45
const SHAFT_H = 7.75
const ATTIC_H = 6.45
const PARAPET_H = 8.1
const COPPER_PLINTH_H = 5.9

const COPPER = rgb(0xb4d9cd)
const COPPER_SKIN = rgb(0xbadcd1)
const COPPER_HAIR = rgb(0xa6cdc0)
const COPPER_DARK = rgb(0x6f978c)
const CROWN_WINDOWS = rgb(0x6f988c)
const GOLD = rgb(0xf4cb5c)
const GRANITE = rgb(0xccc6bc)
const GRANITE_DARK = rgb(0xb5afa5)
const CONCRETE = rgb(0xdcd7cc)
const STAIRS = rgb(0xe1dcd1)
const FORT_STONE = rgb(0xaeaba3)
const COPING = rgb(0xc9c6be)
const PAVING = rgb(0xc8c3b8)
const DOOR = rgb(0x2b2825)

// ---------------------------------------------------------------------------
// La figura
// ---------------------------------------------------------------------------

/** túnica de abajo arriba (pies en y = 0; x a su derecha, z hacia delante) */
const BODY: Ring[] = [
  // túnica de debajo, con los pliegues hasta los pies
  { y: 0, w: 5.3, f: 3.3, b: 3.1 },
  { y: 0.4, w: 5.35, f: 3.35, b: 3.15 },
  { y: 3.0, w: 5.15, f: 3.2, b: 3.0 },
  { y: 7.5, w: 4.95, f: 3.05, b: 2.95 },
  { y: 12.0, w: 4.75, f: 3.0, b: 2.9 },
  { y: 16.0, w: 4.5, f: 2.95, b: 2.85 },
  { y: 19.0, w: 4.35, f: 2.9, b: 2.75 },
  // pecho
  { y: 21.5, w: 4.25, f: 3.0, b: 2.6 },
  { y: 23.5, w: 4.3, f: 2.9, b: 2.5 },
  { y: 25.3, w: 4.15, f: 2.5, b: 2.35 },
  // hombros y arranque del cuello
  { y: 26.6, w: 3.45, f: 2.0, b: 2.1 },
  { y: 27.3, w: 2.35, f: 1.45, b: 1.65 },
  { y: 27.8, w: 1.4, f: 1.1, b: 1.2 },
  { y: 28.0, w: 1.05, f: 0.95, b: 1.0 },
]
const BODY_SQ = 2.2

/** sección de la túnica a la altura y (interpolada) */
function bodyAt(y: number): { w: number; f: number; b: number } {
  let i = 0
  while (i + 2 < BODY.length && BODY[i + 1].y <= y) i++
  const r0 = BODY[i]
  const r1 = BODY[i + 1]
  const t = r1.y > r0.y ? Math.min(1, Math.max(0, (y - r0.y) / (r1.y - r0.y))) : 0
  return { w: r0.w + (r1.w - r0.w) * t, f: r0.f + (r1.f - r0.f) * t, b: r0.b + (r1.b - r0.b) * t }
}

/** z de la cara de delante de la túnica a x de su derecha y a la altura y (para pegar paños encima) */
function frontZ(x: number, y: number): number {
  const { w, f } = bodyAt(y)
  const q = Math.min(0.999, Math.abs(x) / w)
  return f * (1 - q ** BODY_SQ) ** (1 / BODY_SQ)
}

/** punto de la superficie de la túnica (x, z) en el ángulo t (desde el frente hacia su derecha), como los anillos de `figure` */
function bodyPoint(t: number, y: number, grow: number): [number, number] {
  const { w, f, b } = bodyAt(y)
  const e = 2 / BODY_SQ
  const sp = (v: number) => Math.sign(v) * Math.abs(v) ** e
  const ux = sp(Math.sin(t))
  const uz = sp(Math.cos(t))
  return [ux * (w + grow), uz * ((uz >= 0 ? f : b) + grow)]
}

/** altura del borde del manto según el ángulo (grados desde el frente hacia su derecha): baja por su derecha y por detrás */
const HEM: Array<[number, number]> = [
  [-180, 2.6], [-125, 8.5], [-80, 14.5], [-35, 13.2], [0, 11.0], [45, 8.4], [90, 7.2], [135, 4.6], [180, 2.6],
]
function hemAt(deg: number): number {
  for (let i = 0; i + 1 < HEM.length; i++) {
    const [d0, h0] = HEM[i]
    const [d1, h1] = HEM[i + 1]
    if (deg <= d1) return h0 + ((h1 - h0) * (deg - d0)) / (d1 - d0)
  }
  return HEM[HEM.length - 1][1]
}

/** el manto en diagonal del hombro izquierdo a la cadera derecha: puntos [x, y] y su grosor */
const SASH: Array<[number, number, number]> = [
  [-2.7, 26.9, 1.0],
  [-1.4, 25.2, 1.45],
  [0.3, 23.0, 1.6],
  [1.9, 21.0, 1.6],
  [3.2, 19.4, 1.4],
  [4.1, 18.2, 1.0],
]

export const LIBERTY_FIGURE: FigureSpec = {
  square: BODY_SQ,
  sides: 64,
  body: BODY,
  pleats: [
    { y0: 0, y1: 16, count: 34, depth: 0.35 },
    { y0: 16, y1: 21.5, count: 16, depth: 0.3, spread: 1.4 },
  ],
  neck: { y0: 27.6, y1: 28.9, w: 0.95, d: 1.0, z: 0.1 },
  head: { chin: 28.35, top: 33.6, w: 1.45, d: 1.85, z: 0.25, tilt: 0 },
  // pelo recogido detrás, que asoma a los lados de la cara bajo la corona y cae por la nuca
  hair: [
    { y: 26.9, w: 1.25, f: 0.2, b: 0.8, z: -0.9 },
    { y: 28.4, w: 1.45, f: 0.55, b: 1.25, z: -0.55 },
    { y: 30.5, w: 1.55, f: 0.8, b: 1.6, z: -0.4 },
    { y: 32.4, w: 1.55, f: 0.8, b: 1.75, z: -0.4 },
    { y: 33.5, w: 1.25, f: 0.5, b: 1.4, z: -0.4 },
    { y: 34.0, w: 0.6, f: 0.2, b: 0.7, z: -0.4 },
  ],
  drapes: [
    {
      // manga del brazo alzado, que cae por el costado derecho
      square: 2.6,
      rings: [
        { y: 21.6, x: 4.35, w: 0.45, f: 0.8, b: 0.9, z: 0.1 },
        { y: 23.5, x: 4.65, w: 1.15, f: 1.25, b: 1.35, z: 0.1 },
        { y: 26.0, x: 4.5, w: 1.4, f: 1.55, b: 1.55, z: 0.2 },
        { y: 28.0, x: 4.05, w: 1.4, f: 1.5, b: 1.5, z: 0.3 },
        { y: 29.6, x: 4.0, w: 1.05, f: 1.15, b: 1.15, z: 0.45 },
      ],
    },
    {
      // paño que cuelga del antebrazo izquierdo
      square: 2.6,
      rings: [
        { y: 15.2, x: -5.35, w: 0.45, f: 0.75, b: 0.7, z: 0.5 },
        { y: 17.4, x: -5.5, w: 0.8, f: 1.1, b: 0.9, z: 0.5 },
        { y: 19.5, x: -5.55, w: 0.9, f: 1.2, b: 1.0, z: 0.55 },
        { y: 20.8, x: -5.3, w: 0.6, f: 0.85, b: 0.8, z: 0.45 },
      ],
    },
  ],
  limbs: [
    {
      // brazo derecho alzado: manga recogida en el hombro, codo casi recto, puño con la antorcha
      ref: 'fwd',
      sides: 14,
      joints: [
        { p: [3.45, 25.8, 0.3], up: 1.9, down: 1.9, side: 1.6 },
        { p: [3.85, 28.4, 0.6], up: 1.8, down: 1.7, side: 1.8 },
        { p: [4.0, 30.2, 0.95], up: 1.3, down: 1.3, side: 1.25 },
        { p: [4.15, 31.5, 1.4], up: 0.95, down: 0.95, side: 0.92 },
        { p: [4.4, 35.4, 2.75], up: 0.72, down: 0.72, side: 0.7 },
      ],
    },
    {
      // puño alrededor del mango de la antorcha
      ref: 'fwd',
      part: 'skin',
      sides: 12,
      joints: [
        { p: [4.42, 35.3, 2.72], up: 0.7, down: 0.7, side: 0.72 },
        { p: [4.55, 36.4, 3.05], up: 0.95, down: 0.85, side: 0.95 },
        { p: [4.68, 38.5, 3.6], up: 0.95, down: 0.8, side: 0.95 },
        { p: [4.72, 39.35, 3.8], up: 0.62, down: 0.6, side: 0.72 },
      ],
    },
    {
      // brazo izquierdo, pegado al costado y doblado hacia delante bajo la tablilla
      ref: 'up',
      sides: 12,
      joints: [
        { p: [-3.3, 26.3, 0.1], up: 1.5, down: 1.5, side: 1.5 },
        { p: [-4.35, 23.6, -0.15], up: 1.3, down: 1.3, side: 1.3 },
        { p: [-4.95, 21.0, -0.05], up: 1.15, down: 1.15, side: 1.15 },
        { p: [-5.6, 19.6, 0.9], up: 0.9, down: 0.9, side: 0.9 },
        { p: [-6.05, 19.0, 1.5], up: 0.72, down: 0.72, side: 0.72 },
      ],
    },
    {
      // mano izquierda sujetando la tablilla por abajo
      ref: 'up',
      part: 'skin',
      sides: 10,
      joints: [
        { p: [-6.05, 19.0, 1.5], up: 0.7, down: 0.7, side: 0.7 },
        { p: [-6.7, 18.9, 1.75], up: 0.6, down: 0.55, side: 0.75 },
        { p: [-7.3, 19.3, 1.7], up: 0.45, down: 0.4, side: 0.6 },
      ],
    },
    {
      // manto en diagonal sobre el pecho
      ref: 'fwd',
      sides: 10,
      square: 2.8,
      joints: SASH.map(([x, y, w]) => ({ p: [x, y, frontZ(x, y) + 0.05] as FV, up: 0.3, down: 0.3, side: w })),
    },
    {
      // punta del pie izquierdo asomando bajo la túnica
      ref: 'up',
      part: 'skin',
      sides: 10,
      joints: [
        { p: [-2.0, 0.35, 2.6], up: 0.4, down: 0.35, side: 0.65 },
        { p: [-2.05, 0.3, 3.6], up: 0.32, down: 0.3, side: 0.55 },
        { p: [-2.1, 0.2, 4.0], up: 0.12, down: 0.2, side: 0.35 },
      ],
    },
  ],
  colors: { robe: COPPER, skin: COPPER_SKIN, hair: COPPER_HAIR },
}

/** de la figura al modelo */
class FigFrame {
  readonly p: Painter
  readonly at: FigurePlace
  readonly cf: number
  readonly sf: number
  constructor(p: Painter, at: FigurePlace) {
    this.p = p
    this.at = at
    this.cf = Math.cos(at.facing)
    this.sf = Math.sin(at.facing)
  }

  /** (a, c) del modelo de un punto (x, z) de la figura */
  ac(x: number, z: number): [number, number] {
    return [this.at.a + z * this.cf - x * this.sf, this.at.c + z * this.sf + x * this.cf]
  }

  pt(v: FV): Vector3 {
    const [a, c] = this.ac(v[0], v[2])
    return this.p.P(a, c, this.at.y + v[1])
  }

  dir(v: FV): Vector3 {
    return this.p.P(v[2] * this.cf - v[0] * this.sf, v[2] * this.sf + v[0] * this.cf, v[1])
  }
}

/** caja de ejes cualesquiera (vectores de Three unitarios) */
function orientedBox(p: Painter, c: Vector3, u: Vector3, v: Vector3, w: Vector3, hu: number, hv: number, hw: number, col: Color): void {
  const k = (su: number, sv: number, sw: number) => c.clone().addScaledVector(u, su * hu).addScaledVector(v, sv * hv).addScaledVector(w, sw * hw)
  const faces: Array<[FV, FV, FV, FV]> = [
    [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]],
    [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]],
    [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]],
    [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]],
  ]
  for (const [A, B, C, D] of faces) p.quad(k(...A), k(...B), k(...C), k(...D), col, c)
}

/** pirámide de base cuadrada de `base` a `tip` (rayos de la corona) */
function spike(p: Painter, base: Vector3, tip: Vector3, half: number, col: Color): void {
  const d = new Vector3().subVectors(tip, base).normalize()
  const s = new Vector3(0, 1, 0).cross(d)
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0)
  s.normalize()
  const t = new Vector3().crossVectors(d, s).normalize()
  const ring = [
    base.clone().addScaledVector(s, half).addScaledVector(t, half * 0.45),
    base.clone().addScaledVector(s, -half).addScaledVector(t, half * 0.45),
    base.clone().addScaledVector(s, -half).addScaledVector(t, -half * 0.45),
    base.clone().addScaledVector(s, half).addScaledVector(t, -half * 0.45),
  ]
  const inside = base.clone().addScaledVector(d, 0.05)
  for (let i = 0; i < 4; i++) p.quad(ring[i], ring[(i + 1) % 4], tip, tip, col, inside)
  p.quad(ring[0], ring[1], ring[2], ring[3], col, base.clone().addScaledVector(d, 1))
}

/** la estatua: figura, antorcha, corona y tablilla */
function buildStatue(p: Painter, solids: Solids, f: number): void {
  const at: FigurePlace = { a: 0, c: 0, y: STATUE_BASE, facing: f }
  figure(p, solids, at, LIBERTY_FIGURE)
  const F = new FigFrame(p, at)

  // manto: una capa sobre la túnica con el borde en diagonal (de la cadera izquierda a la rodilla
  // derecha) y los pliegues que caen desde la cintura
  {
    const N = 72
    const ROWS = 9
    const TOP = 20.5
    const cols: Array<{ t: number; h: number }> = []
    for (let i = 0; i <= N; i++) {
      const t = -Math.PI + (i / N) * Math.PI * 2
      cols.push({ t, h: hemAt((t * 180) / Math.PI) })
    }
    const fold = (t: number) => {
      const u = (t * 15) / (Math.PI * 2)
      return 1 - Math.abs(2 * (u - Math.floor(u)) - 1)
    }
    const grid: Vector3[][] = []
    for (let i = 0; i <= N; i++) {
      const { t, h } = cols[i]
      const col: Vector3[] = []
      for (let j = 0; j <= ROWS; j++) {
        const k = j / ROWS
        const y = h + (TOP - h) * k
        const g = (0.32 + 0.3 * fold(t)) * (1 - k) ** 0.7 + 0.02
        const [x, z] = bodyPoint(t, y, g)
        col.push(F.pt([x, y, z]))
      }
      grid.push(col)
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < ROWS; j++) {
        const y = cols[i].h + (TOP - cols[i].h) * ((j + 0.5) / ROWS)
        const axis = F.pt([0, y, 0])
        const colr = shade(COPPER, (hash(i * 17 + j) - 0.5) * 0.5)
        p.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1], colr, axis)
      }
      // canto del borde, mirando abajo
      const a = cols[i]
      const b = cols[i + 1]
      const [xa, za] = bodyPoint(a.t, a.h, -0.3)
      const [xb, zb] = bodyPoint(b.t, b.h, -0.3)
      const ia = F.pt([xa, a.h, za])
      const ib = F.pt([xb, b.h, zb])
      p.quad(grid[i][0], grid[i + 1][0], ib, ia, COPPER_DARK, F.pt([(xa + xb) / 2, (a.h + b.h) / 2 + 1, (za + zb) / 2]))
    }
  }

  // antorcha: mango bajo el puño, copa con el balcón y la llama dorada
  const [ta, tc] = F.ac(4.72, 3.8)
  const Y = (prof: Array<[number, number]>) => prof.map(([r, y]) => [r, STATUE_BASE + y] as [number, number])
  p.lathe(ta, tc, Y([[0, 35.0], [0.3, 35.3], [0.48, 35.9], [0.46, 38.0], [0.5, 39.5], [0.6, 39.95], [0.66, 40.3]]), COPPER, 14)
  p.lathe(ta, tc, Y([[0.66, 40.3], [0.85, 40.5], [1.45, 40.92], [1.72, 41.12]]), COPPER, 20)
  p.lathe(ta, tc, Y([[1.72, 41.12], [1.74, 41.82], [0.8, 41.82]]), COPPER_DARK, 20)
  p.lathe(ta, tc, Y([[0.72, 41.82], [0.9, 42.2], [0.86, 42.9], [0.56, 43.6], [0.22, 44.2], [0, 44.65]]), GOLD, 14)
  solids.cyl(ta, tc, 1.7, STATUE_BASE + 39.5, STATUE_BASE + 44.7)

  // corona: diadema con las ventanas y siete rayos hacia delante y a los lados
  const crownZ = 0.22
  const [ca, cc] = F.ac(0, crownZ)
  p.lathe(ca, cc, Y([[1.82, 31.35], [1.95, 31.6], [1.97, 31.95]]), COPPER_SKIN, 28)
  p.lathe(ca, cc, Y([[1.97, 31.95], [1.97, 32.6]]), CROWN_WINDOWS, 28)
  p.lathe(ca, cc, Y([[1.97, 32.6], [1.95, 32.95], [1.78, 33.2], [1.3, 33.65], [0.6, 34.0], [0, 34.1]]), COPPER_SKIN, 28)
  const rays: Array<[number, number]> = [
    [-84, 8], [-56, 20], [-28, 32], [0, 40], [28, 32], [56, 20], [84, 8],
  ]
  for (const [az, el] of rays) {
    const t = (az * Math.PI) / 180
    const e = (el * Math.PI) / 180
    const hx = Math.sin(t)
    const hz = Math.cos(t)
    const base: FV = [1.7 * hx, 33.0, crownZ + 1.7 * hz]
    const L = 4.3
    const tip: FV = [base[0] + L * Math.cos(e) * hx, base[1] + L * Math.sin(e), base[2] + L * Math.cos(e) * hz]
    spike(p, F.pt(base), F.pt(tip), 0.5, COPPER_SKIN)
  }

  // tablilla: inclinada hacia fuera por arriba, la cara hacia delante y a su izquierda
  const tilt = (16 * Math.PI) / 180
  const turn = (50 * Math.PI) / 180
  const Lf = new Vector3(-Math.sin(tilt), Math.cos(tilt), 0)
  const n0 = new Vector3(-Math.sin(turn), 0, Math.cos(turn))
  const Nf = n0.addScaledVector(Lf, -n0.dot(Lf)).normalize()
  const Wf = new Vector3().crossVectors(Lf, Nf).normalize()
  const toV = (v: Vector3) => F.dir([v.x, v.y, v.z]).normalize()
  const centre: FV = [-6.55, 19.9, 1.0]
  orientedBox(p, F.pt(centre), toV(Lf), toV(Wf), toV(Nf), 3.6, 2.07, 0.3, rgb(0x86c3ae))
  const [ba, bc] = F.ac(centre[0], centre[2])
  solids.cyl(ba, bc, 1.6, STATUE_BASE + 16.4, STATUE_BASE + 23.4)
}

// ---------------------------------------------------------------------------
// Pedestal, cimientos y fuerte
// ---------------------------------------------------------------------------

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

function inPoly(poly: Array<[number, number]>, a: number, c: number): boolean {
  let ins = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ai, ci] = poly[i]
    const [aj, cj] = poly[j]
    if (ci > c !== cj > c && a < ((aj - ai) * (c - ci)) / (cj - ci) + ai) ins = !ins
  }
  return ins
}

/** dónde corta la estrella un rayo desde el centro (rumbo `t`): (a, c) algo por fuera y el rumbo del lado */
function starEdge(t: number): [number, number, number] | null {
  const da = Math.cos(t)
  const dc = Math.sin(t)
  let best: [number, number, number] | null = null
  let bestR = Infinity
  for (let i = 0; i < STAR.length; i++) {
    const [a0, c0] = STAR[i]
    const [a1, c1] = STAR[(i + 1) % STAR.length]
    const ea = a1 - a0
    const ec = c1 - c0
    const den = da * ec - dc * ea
    if (Math.abs(den) < 1e-9) continue
    const r = (a0 * ec - c0 * ea) / den
    const s = (a0 * dc - c0 * da) / den
    if (r > 0 && s >= 0 && s <= 1 && r < bestR) {
      bestR = r
      best = [da * (r + 0.06), dc * (r + 0.06), Math.atan2(ec, ea)]
    }
  }
  return best
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = (a: number, c: number) => ground(a, c) ?? 0
  const f = (FACING * Math.PI) / 180
  const cf = Math.cos(f)
  const sf = Math.sin(f)
  /** (a, c) del punto u hacia delante y v a la derecha de la estatua */
  const pt = (u: number, v: number): [number, number] => [u * cf - v * sf, u * sf + v * cf]
  const sq = (h: number) => orect(0, 0, f, h, h)
  const block = (h: number, y0: number, y1: number, col: Color, top = true) => p.prism(sq(h), y0, y1, col, top)

  // --- fuerte Wood: la estrella maciza (la plaza de armas a lo alto de los muros) ---
  let gMin = Infinity
  for (const [a, c] of STAR) gMin = Math.min(gMin, G(a, c))
  for (const r of [20, 30]) for (const [a, c] of circle(0, 0, r, 12)) gMin = Math.min(gMin, G(a, c))
  const base = Math.min(gMin, 0) - 2
  const outer = STAR.map(([a, c]) => [a * 1.006, c * 1.006] as [number, number])
  p.prism(STAR, base, FORT_TOP - 0.45, FORT_STONE, false)
  // albardilla de los muros y la plaza de armas
  p.prism(outer, FORT_TOP - 0.45, FORT_TOP, COPING, false)
  p.cap(outer, FORT_TOP, PAVING, true)
  // hiladas: bandas algo más oscuras en la cara de los muros
  for (let y = base + 1.2; y < FORT_TOP - 1; y += 2.4) {
    const ring = STAR.map(([a, c]) => [a * 1.002, c * 1.002] as [number, number])
    p.prism(ring, y, y + 0.12, shade(FORT_STONE, -1.4), false)
  }
  // pretil a lo alto de los muros (algo hacia dentro)
  for (let i = 0; i < STAR.length; i++) {
    const [a0, c0] = STAR[i]
    const [a1, c1] = STAR[(i + 1) % STAR.length]
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 0.5) continue
    const dir = Math.atan2(c1 - c0, a1 - a0)
    let ma = (a0 + a1) / 2
    let mc = (c0 + c1) / 2
    // hacia dentro: la normal del lado que apunta al centro
    let na = -Math.sin(dir)
    let nc = Math.cos(dir)
    if (na * -ma + nc * -mc < 0) {
      na = -na
      nc = -nc
    }
    ma += na * 0.45
    mc += nc * 0.45
    p.obox(ma, mc, dir, len / 2, 0.3, FORT_TOP, FORT_TOP + 0.95, COPING)
  }
  // puertas del fuerte (poterna) a los lados del baluarte de delante
  for (const side of [-1, 1]) {
    const hit = starEdge(f + side * 0.3)
    if (!hit) continue
    const [da, dc, dir] = hit
    p.obox(da, dc, dir, 1.4, 0.08, base, Math.max(base + 1, G(da, dc) + 3.4), DOOR)
  }
  solids.cyl(0, 0, 37, base, FORT_TOP - 0.3)
  for (const [a, c] of STAR) {
    const r = Math.hypot(a, c)
    if (r < 44) continue
    const dir = Math.atan2(c, a)
    solids.obox((a * (r - 9)) / r, (c * (r - 9)) / r, dir, 8, 5, base, FORT_TOP - 0.3)
  }

  // --- cimientos: dos escalones con las escaleras en «^» delante ---
  block(B1_H, FORT_TOP - 0.5, B1_TOP, CONCRETE)
  block(B1_H + 0.15, B1_TOP - 0.35, B1_TOP, shade(CONCRETE, 0.6))
  block(B2_H, B1_TOP - 0.5, B2_TOP, CONCRETE)
  block(B2_H + 0.15, B2_TOP - 0.35, B2_TOP, shade(CONCRETE, 0.6))
  block(PLINTH_H, B2_TOP - 0.5, PLINTH_TOP, shade(CONCRETE, -0.5))
  solids.obox(0, 0, f, B1_H, B1_H, FORT_TOP - 0.5, B1_TOP - 0.3)
  solids.obox(0, 0, f, B2_H, B2_H, B1_TOP - 0.5, B2_TOP - 0.3)
  solids.obox(0, 0, f, PLINTH_H, PLINTH_H, B2_TOP - 0.5, PLINTH_TOP - 0.3)
  /** escaleras que suben desde los lados hacia el centro por la cara de delante */
  const stairs = (h: number, y0: number, y1: number, span: number, landing: number, depth: number) => {
    const n = Math.round((y1 - y0) / 0.32)
    const run = (span - landing) / n
    const rise = (y1 - y0) / n
    const left: Array<[number, number]> = [[-span, y0]]
    for (let i = 1; i <= n; i++) {
      left.push([-span + (i - 1) * run, y0 + i * rise])
      left.push([-span + i * run, y0 + i * rise])
    }
    const outline: Array<[number, number]> = [...left, ...left.slice(1).reverse().map(([u, y]) => [-u, y] as [number, number]), [span, y0]]
    const [oa, oc] = pt(h, 0)
    // a lo largo de la cara (hacia su izquierda): el grueso sale hacia delante
    p.slab(oa, oc, f - Math.PI / 2, outline, [], 0, depth, STAIRS)
    const [sa, sc] = pt(h + depth / 2, 0)
    solids.obox(sa, sc, f, depth / 2, span, y0, (y0 + y1) / 2)
    // muretes de las escaleras (las líneas claras en diagonal)
    for (const s of [-1, 1]) {
      const u0 = -span * s
      const u1 = -landing * s
      const steps = 6
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps
        const t1 = (k + 1) / steps
        const ua = u0 + (u1 - u0) * t0
        const ub = u0 + (u1 - u0) * t1
        const ya = y0 + (y1 - y0) * t1
        const [ma, mc] = pt(h + depth + 0.2, -(ua + ub) / 2)
        p.obox(ma, mc, f + Math.PI / 2, Math.abs(ub - ua) / 2 + 0.05, 0.22, y0, ya + 0.9, STAIRS)
      }
    }
  }
  stairs(B1_H, FORT_TOP, B1_TOP, 14, 3.5, 3.2)
  stairs(B2_H, B1_TOP, B2_TOP, 9.5, 2.5, 2.4)
  // ventanas oscuras de los cimientos (rejas) a los lados de las escaleras
  for (const v of [-17.2, -15.4, 15.4, 17.2]) {
    const [wa, wc] = pt(B1_H + 0.03, v)
    p.obox(wa, wc, f, 0.06, 0.6, FORT_TOP + 0.9, FORT_TOP + 2.6, DOOR)
  }

  // --- pedestal de granito (Hunt) ---
  // zócalo con una puerta y su frontón en cada cara
  block(PED_BASE_H + 0.15, PLINTH_TOP - 0.2, PLINTH_TOP + 0.6, GRANITE_DARK)
  block(PED_BASE_H, PLINTH_TOP + 0.6, 23.5, GRANITE)
  for (let k = 0; k < 4; k++) {
    const g = f + (k * Math.PI) / 2
    const ga = Math.cos(g)
    const gc = Math.sin(g)
    p.obox(ga * (PED_BASE_H + 0.25), gc * (PED_BASE_H + 0.25), g, 0.3, 1.9, PLINTH_TOP, 22.9, shade(GRANITE, 0.5))
    p.obox(ga * (PED_BASE_H + 0.57), gc * (PED_BASE_H + 0.57), g, 0.03, 0.85, PLINTH_TOP, 22.3, DOOR)
    // frontón
    p.slab(ga * (PED_BASE_H + 0.0), gc * (PED_BASE_H + 0.0), g - Math.PI / 2, [[-2.2, 22.9], [2.2, 22.9], [0, 23.9]], [], 0, 0.62, shade(GRANITE, 0.5))
  }
  // friso de discos
  block(PED_BASE_H - 0.2, 23.5, 25.3, GRANITE)
  block(PED_BASE_H - 0.05, 23.5, 23.75, shade(GRANITE, 0.5))
  for (let k = 0; k < 4; k++) {
    const g = f + (k * Math.PI) / 2
    const ga = Math.cos(g)
    const gc = Math.sin(g)
    for (let i = 0; i < 9; i++) {
      const v = -7.6 + i * 1.9
      const a = ga * (PED_BASE_H - 0.2) - gc * v
      const c = gc * (PED_BASE_H - 0.2) + ga * v
      p.slab(a, c, g - Math.PI / 2, circle(0, 24.4, 0.62, 10), [], 0, 0.18, shade(GRANITE, -0.3))
    }
  }
  // talud en dos escalones y banda de dentículos
  p.frustum(sq(PED_BASE_H - 0.2), sq(8.75), 25.3, 26.3, GRANITE)
  block(8.75, 26.3, 26.6, shade(GRANITE, 0.4))
  p.frustum(sq(8.6), sq(8.05), 26.6, 27.4, GRANITE)
  block(8.05, 27.4, 27.9, shade(GRANITE, 0.5))
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 22; i++) {
      const v = -7.35 + i * 0.7
      const [a, c] = [Math.cos(f + (k * Math.PI) / 2), Math.sin(f + (k * Math.PI) / 2)]
      p.obox(a * 8.1 - c * v, c * 8.1 + a * v, f + (k * Math.PI) / 2, 0.12, 0.2, 27.55, 27.85, shade(GRANITE, -0.6))
    }
  }
  // fuste: macizo con la logia de cuatro columnas en cada cara
  const LOG0 = 33.6
  const LOG1 = 39.5
  const LOG_W = 4.9
  block(SHAFT_H, 27.9, LOG0, GRANITE, false)
  block(SHAFT_H + 0.1, 30.9, 31.3, shade(GRANITE, 0.5))
  block(SHAFT_H - 0.9, LOG0, LOG1, shade(GRANITE, -0.7), false)
  block(SHAFT_H, LOG1, 41.7, GRANITE, false)
  // pilastras de las esquinas con sillares almohadillados
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      const m = (LOG_W + SHAFT_H) / 2
      const [a, c] = pt(su * m, sv * m)
      for (let y = 27.9, i = 0; y < 41.7; y += 0.95, i++) {
        const hh = (SHAFT_H - LOG_W) / 2 + (i % 2 ? 0.02 : 0.1)
        const y1 = Math.min(41.7, y + 0.95)
        p.obox(a, c, f, hh, hh, y, y1 - 0.08, shade(GRANITE, (hash(i * 3 + su * 7 + sv * 13) - 0.5) * 0.8))
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const g = f + (k * Math.PI) / 2
    const ga = Math.cos(g)
    const gc = Math.sin(g)
    const P2 = (u: number, v: number): [number, number] => [ga * u - gc * v, gc * u + ga * v]
    // antepecho y dintel de la logia
    const [sa, sc] = P2(SHAFT_H - 0.45, 0)
    p.obox(sa, sc, g, 0.45, LOG_W, LOG0, LOG0 + 0.7, GRANITE)
    p.obox(sa, sc, g, 0.45, LOG_W, LOG1 - 0.6, LOG1, GRANITE)
    // columnas
    for (const v of [-4.2, -1.45, 1.45, 4.2]) {
      const [qa, qc] = P2(SHAFT_H - 0.5, v)
      p.cylinder(qa, qc, 0.42, LOG0 + 0.7, LOG1 - 0.6, shade(GRANITE, 0.3), 10, false)
      p.obox(qa, qc, g, 0.5, 0.5, LOG1 - 0.95, LOG1 - 0.6, shade(GRANITE, 0.5))
    }
    // ventana en el vano del centro
    const [wa, wc] = P2(SHAFT_H - 0.88, 0)
    p.obox(wa, wc, g, 0.05, 0.6, LOG0 + 1.0, LOG0 + 2.6, DOOR)
  }
  // cornisa con canecillos, suelo del balcón y pretil almenado
  block(SHAFT_H + 0.2, 41.7, 42.15, shade(GRANITE, 0.3))
  block(8.35, 42.15, BALCONY, shade(GRANITE, 0.6))
  for (let k = 0; k < 4; k++) {
    const g = f + (k * Math.PI) / 2
    const ga = Math.cos(g)
    const gc = Math.sin(g)
    const [ma, mc] = [ga * PARAPET_H, gc * PARAPET_H]
    p.obox(ma, mc, g, 0.25, PARAPET_H + 0.25, BALCONY, 43.45, GRANITE)
    for (let i = 0; i < 12; i++) {
      const v = -PARAPET_H + 0.7 + i * ((2 * PARAPET_H - 1.4) / 11)
      p.obox(ma - gc * v, mc + ga * v, g, 0.28, 0.32, 43.45, 43.95, GRANITE)
    }
    solids.obox(ma, mc, g, 0.25, PARAPET_H + 0.25, BALCONY, 43.95)
  }
  // ático y peana de cobre de la estatua
  block(ATTIC_H, BALCONY - 0.5, 46.45, GRANITE)
  block(ATTIC_H + 0.25, 46.45, PED_TOP, shade(GRANITE, 0.5))
  for (let k = 0; k < 4; k++) {
    const g = f + (k * Math.PI) / 2
    p.obox(Math.cos(g) * (ATTIC_H + 0.02), Math.sin(g) * (ATTIC_H + 0.02), g, 0.04, 0.55, 43.2, 44.6, DOOR)
  }
  block(COPPER_PLINTH_H, PED_TOP, 47.9, shade(COPPER, -0.8))
  block(COPPER_PLINTH_H - 0.3, 47.9, STATUE_BASE, shade(COPPER, -0.4))
  solids.obox(0, 0, f, PED_BASE_H, PED_BASE_H, PLINTH_TOP - 0.3, 27.4)
  solids.obox(0, 0, f, SHAFT_H, SHAFT_H, 27.4, BALCONY - 0.3)
  solids.obox(0, 0, f, ATTIC_H, ATTIC_H, BALCONY - 0.3, PED_TOP - 0.3)
  solids.obox(0, 0, f, COPPER_PLINTH_H, COPPER_PLINTH_H, PED_TOP - 0.3, STATUE_BASE - 0.3)

  // --- la estatua ---
  buildStatue(p, solids, f)

  /** suelo para posarse: plaza de armas, escalones de los cimientos, balcón */
  const deckAt = (x: number, z: number): number | null => {
    const a = -z
    const c = x
    const u = Math.abs(a * cf + c * sf)
    const v = Math.abs(-a * sf + c * cf)
    const m = Math.max(u, v)
    if (m < ATTIC_H + 0.25) return null
    if (m < PARAPET_H - 0.25) return BALCONY
    if (m < PLINTH_H) return null
    if (m < B2_H) return B2_TOP
    if (m < B1_H) return B1_TOP
    if (inPoly(STAR, a, c)) return FORT_TOP
    return null
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z), deckAt }
}

/** lo que dibujaba OSM del fuerte, los cimientos y el pedestal: lo que cae dentro de la estrella */
const STAR_ZONE = STAR.map(([a, c]) => [a * 1.04, c * 1.04] as [number, number])
function inZone(lat: number, lon: number): boolean {
  const [a, c] = toLocal(LAT, LON, lat, lon)
  return inPoly(STAR_ZONE, a, c)
}

export const STATUE_OF_LIBERTY: LandmarkDef = {
  id: 'statue-of-liberty',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: inZone,
  extent: 55,
  build,
}
