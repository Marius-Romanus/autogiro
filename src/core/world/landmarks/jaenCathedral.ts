// Catedral de la Asunción de Jaén (Andrés de Vandelvira desde 1540; fachada de Eufrasio López de
// Rojas, 1667–1688; torres y cúpula acabadas en el XVIII): la gran mole renacentista de caliza dorada
// que domina la ciudad desde las faldas del cerro de Santa Catalina. Planta de salón casi cuadrada
// (tres naves de la misma altura con capillas entre los contrafuertes), con la fachada principal al
// oeste-suroeste entre dos torres gemelas, la cúpula del crucero (baja, sobre un tambor con
// ventanas, con su linterna alta) y, encima de cada tramo, un tejado a cuatro aguas de teja gris
// parda: desde el castillo se ve una cuadrícula de pirámides rodeada de balaustradas y pináculos.
//
// En OpenStreetMap: la catedral es la vía 298693393 (building=cathedral, sin altura); el juego la
// dibujaba como una casa grande. Se quita solo esa (`zone`: lo que tiene el centro dentro de su
// contorno). La iglesia del Sagrario (vía 298693566, pegada al norte por la cabecera) y las casas de
// alrededor quedan.
//
// Planta: la vía 298693393, en metros desde (LAT, LON) con el modelo girado al eje de la iglesia:
// `a` hacia la fachada (rumbo 247,7°, de ahí `yaw`) y `c` hacia el norte-noroeste (rumbo 337,7°).
// El contorno es casi un rectángulo de 94 × 58 m: fachada en a = 47,2 (57,9 m de ancho con las
// torres), cabecera en a = −46,9, muro norte en c = 27,4 y sur en c = −26,1; las torres salen un poco
// en las esquinas de la fachada (a 33,6…47,2) y al sureste va el cuerpo bajo de la sacristía y la sala
// capitular (a −46,9…−6,9, c −38,2…−26,1). De la ortofoto PNOA (corrigiendo lo que se desplaza lo
// alto): seis filas de tejados a cuatro aguas de tres en ancho (tramos de ~13,5–14,5 m), el crucero
// en la cuarta fila (a ≈ −12,5) con la cúpula en el centro y una franja de capillas más baja con
// azotea a cada lado.
//
// Medidas (es.wikipedia.org/wiki/Catedral_de_la_Asunción_de_Jaén):
// - planta rectangular de 100 × 70 m (con la lonja); fachada principal de 32 m de alto por 33 m de
//   ancho sin las torres; torres gemelas de cinco cuerpos, el último ochavado, rematadas en cúpula
//   semiesférica con bola y cruz (unos 62 m, folleto del Cabildo);
// - cúpula del crucero: tambor de 12,5 m de diámetro (de dentro), hasta 50 m con la linterna de 5 m.
// El resto, medido en las fotos de Wikimedia Commons «Catedral de Jaén. Fachada principal» (de frente,
// con los 57,9 m de ancho de escala), «Catedral de Jaén desde el Castillo», «Jaen Cathedral 2023 - view
// from castle» y «Catedral de Jaén K23» (desde el sureste): orden bajo de columnas corintias gigantes
// hasta ~20,4 m con su balaustrada y estatuas; cuerpo alto retranqueado hasta ~31 m con frontón y siete
// pináculos; torres: cuerpo cuadrado hasta 32 m, cuerpo de campanas cuadrado de ~11 m con tres arcos
// por cara hasta ~41,5, balaustrada con pináculos, cuerpo ochavado de ~7,6 m hasta ~51, cupulín gris;
// muros de las capillas hasta ~20 m, muros de las naves hasta ~27, tejados hasta ~31; cúpula: tambor
// de ~14 m de fuera de 30,5 a 36,5 m, casquete gris hasta ~42.
// Colores pálidos de partida (el sol del juego satura los tonos cálidos).

import { Color, type Material } from 'three'
import { meshOf, Painter, rgb, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 37.765137
const LON = -3.789849
const BEARING = 247.7 // rumbo de `a` (hacia la fachada)

// --- colores ------------------------------------------------------------------------------------
const STONE = rgb(0xede5d1) // caliza dorada de Jaén (pálida: el sol la dora)
const STONE_SH = rgb(0xe1d9c4)
const STONE_DK = rgb(0xcfc6ae)
const TERRACE = rgb(0xe4ddcb)
const ROOF = rgb(0xcfc8ba) // teja gris parda
const ROOF_DK = rgb(0xc2bbad)
const GREY = rgb(0xd3cfc5) // cupulines y casquete de la cúpula
const DARK = rgb(0x2d2a26)
const IRON = rgb(0x3a3936)

// --- planta (modelo: a hacia la fachada, c hacia el norte-noroeste) -------------------------------

/** contorno de la vía 298693393 en el modelo */
const OUTLINE: P2[] = [[47.2, 28.9], [47.1, -29.0], [33.6, -29.0], [33.7, -26.1], [-6.9, -26.0], [-6.9, -38.2], [-46.9, -37.5], [-46.8, -20.7], [-46.0, -20.7], [-45.9, 24.6], [-35.8, 24.8], [-35.5, 24.7], [-18.2, 24.8], [-18.1, 27.7], [-12.0, 27.6], [-12.0, 27.3], [33.7, 27.6], [33.7, 28.9]]

const A_FRONT = 47.2 // fachada
const A_BACK = 33.6 // espalda de las torres
const A_HEAD = -46.9 // cabecera
const C_S = -26.05 // muro sur de las capillas
const C_N = 27.35 // muro norte de las capillas
const C_NS = 24.75 // y donde se arrima el Sagrario (a < A_SAG)
const A_SAG = -15
const NAVE: P2 = [-21.5, 21.5] // muros altos de las naves (c)
const COLS = [-21.5, -7.2, 7.2, 21.5] // naves (c)
const ROWS = [A_BACK, 21, 7.5, -5.5, -19.5, -33, A_HEAD] // tramos (a), el crucero entre −5,5 y −19,5
const TOWER_C = 22.75 // centro de las torres (±c)
const TOWER_A = 40.4

// alturas sobre el suelo de la plaza
const H_CH = 20 // azotea de las capillas
const H_NAVE = 27 // muros de las naves
const H_ROOF = 4.8 // alto de los tejados a cuatro aguas

function pip(p: P2, ring: P2[]): boolean {
  let ins = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a1, c1] = ring[i]
    const [a2, c2] = ring[j]
    if (c1 > p[1] !== c2 > p[1] && p[0] < ((a2 - a1) * (p[1] - c1)) / (c2 - c1) + a1) ins = !ins
  }
  return ins
}

function rect(a0: number, a1: number, c0: number, c1: number): P2[] {
  return [[a0, c0], [a1, c0], [a1, c1], [a0, c1]]
}

/** hueco de medio punto: de u0 a u1, de y0 a la clave y1 */
function arched(u0: number, u1: number, y0: number, y1: number, n = 6): P2[] {
  const r = (u1 - u0) / 2
  const ys = Math.max(y0 + 0.1, y1 - r)
  const out: P2[] = [[u0, y0], [u1, y0]]
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI
    out.push([u0 + r + r * Math.cos(t), ys + (y1 - ys) * Math.sin(t)])
  }
  return out
}

function squareHole(u0: number, u1: number, y0: number, y1: number): P2[] {
  return [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]
}

class Catedral {
  readonly p = new Painter()
  readonly solids = new Solids()
  readonly ground: GroundFn
  /** suelo de la iglesia (el de la plaza de la fachada) respecto al del centro */
  readonly y0: number

  constructor(ground: GroundFn) {
    this.ground = ground
    this.y0 = ground(A_FRONT + 4, 0) ?? 0
  }

  Y(h: number): number {
    return this.y0 + h
  }

  /** pie de un muro: hasta el relieve (o el suelo de la iglesia), algo enterrado */
  foot(a: number, c: number): number {
    return Math.min(this.ground(a, c) ?? this.y0, this.y0) - 2
  }

  /** muros de un polígono que bajan hasta el relieve, con su tapa a `top` */
  walls(ring: P2[], top: number, col: Color, cap: Color | null = col, solid = true): void {
    const p = this.p
    const yt = this.Y(top)
    let area = 0
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      area += a0 * c1 - a1 * c0
    }
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      const len = Math.hypot(a1 - a0, c1 - c0)
      if (len < 1e-4) continue
      let na = (c1 - c0) / len
      let nc = -(a1 - a0) / len
      if (area < 0) {
        na = -na
        nc = -nc
      }
      const n = Math.max(1, Math.ceil(len / 8))
      for (let k = 0; k < n; k++) {
        const pa = a0 + ((a1 - a0) * k) / n
        const pc = c0 + ((c1 - c0) * k) / n
        const qa = a0 + ((a1 - a0) * (k + 1)) / n
        const qc = c0 + ((c1 - c0) * (k + 1)) / n
        const ref = p.P((pa + qa) / 2 - na * 0.3, (pc + qc) / 2 - nc * 0.3, yt - 0.2)
        p.quad(p.P(pa, pc, this.foot(pa, pc)), p.P(qa, qc, this.foot(qa, qc)), p.P(qa, qc, yt), p.P(pa, pc, yt), col, ref)
      }
    }
    if (cap) p.cap(ring, yt, cap, true)
    if (solid) {
      let a0 = Infinity
      let a1 = -Infinity
      let c0 = Infinity
      let c1 = -Infinity
      for (const [a, c] of ring) {
        a0 = Math.min(a0, a)
        a1 = Math.max(a1, a)
        c0 = Math.min(c0, c)
        c1 = Math.max(c1, c)
      }
      this.solids.box(a0, a1, c0, c1, this.foot((a0 + a1) / 2, (c0 + c1) / 2) - 3, yt)
    }
  }

  box(a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, col: Color, top = true): void {
    this.p.box(a0, a1, c0, c1, this.Y(h0), this.Y(h1), col, top)
  }

  /** hueco en un muro de `a` constante que mira a +a (s = 1) o −a (s = −1); silueta [c, h] */
  holeA(a: number, s: number, outline: P2[], col = DARK): void {
    // dir = π/2: u a lo largo de +c, el grueso hacia −a
    const t0 = s > 0 ? -0.14 : -0.05
    const t1 = s > 0 ? 0.05 : 0.14
    this.p.slab(a, 0, Math.PI / 2, outline.map(([u, h]): P2 => [u, this.Y(h)]), [], t0, t1, col)
  }

  /** hueco en un muro de `c` constante que mira a +c (s = 1) o −c (s = −1); silueta [a, h] */
  holeC(c: number, s: number, outline: P2[], col = DARK): void {
    // dir = 0: u a lo largo de +a, el grueso hacia +c
    const t0 = s > 0 ? -0.05 : -0.14
    const t1 = s > 0 ? 0.14 : 0.05
    this.p.slab(0, c, 0, outline.map(([u, h]): P2 => [u, this.Y(h)]), [], t0, t1, col)
  }

  /** balaustrada de (a0, c0) a (a1, c1) sobre `h` */
  balustrade(a0: number, c0: number, a1: number, c1: number, h: number, tall = 1.15, col = STONE): void {
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 0.8) return
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const y0 = this.Y(h)
    const y1 = this.Y(h + tall)
    const holes: P2[][] = []
    const n = Math.max(1, Math.floor(len / 0.75))
    const step = len / n
    for (let i = 0; i < n; i++) {
      const u = i * step
      if (i % 6 === 5) continue // pilarcillo
      holes.push(squareHole(u + 0.18, u + step - 0.18, y0 + 0.28, y1 - 0.2))
    }
    this.p.slab(a0, c0, dir, [[0, y0], [len, y0], [len, y1], [0, y1]], holes, -0.14, 0.14, col)
  }

  /** tejado a cuatro aguas con la cumbrera a lo largo de `a` (de media longitud `ridgeA`) */
  hipA(a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, ridgeA: number, col: Color): void {
    const p = this.p
    const y0 = this.Y(h0)
    const am = (a0 + a1) / 2
    const cm = (c0 + c1) / 2
    const r0 = p.P(am - ridgeA, cm, this.Y(h1))
    const r1 = p.P(am + ridgeA, cm, this.Y(h1))
    const inside = p.P(am, cm, y0)
    const A = p.P(a0, c0, y0)
    const B = p.P(a1, c0, y0)
    const C = p.P(a1, c1, y0)
    const D = p.P(a0, c1, y0)
    p.quad(A, B, r1, r0, col, inside)
    p.quad(B, C, r1, r1, col, inside)
    p.quad(C, D, r0, r1, col, inside)
    p.quad(D, A, r0, r0, col, inside)
  }

  /** pináculo (obelisco con bola) sobre `h` */
  pinnacle(a: number, c: number, h: number, s = 1): void {
    const p = this.p
    p.box(a - 0.45 * s, a + 0.45 * s, c - 0.45 * s, c + 0.45 * s, this.Y(h), this.Y(h + 0.9 * s), STONE_SH)
    p.lathe(a, c, [[0.36 * s, this.Y(h + 0.9 * s)], [0.22 * s, this.Y(h + 2.6 * s)], [0, this.Y(h + 2.8 * s)]], STONE, 4)
    p.lathe(a, c, [[0.01, this.Y(h + 2.7 * s)], [0.2 * s, this.Y(h + 2.9 * s)], [0.2 * s, this.Y(h + 3.1 * s)], [0, this.Y(h + 3.35 * s)]], STONE, 6)
  }

  /** estatua sencilla sobre su pedestal */
  statue(a: number, c: number, h: number): void {
    const p = this.p
    p.box(a - 0.5, a + 0.5, c - 0.5, c + 0.5, this.Y(h), this.Y(h + 0.7), STONE_SH)
    p.lathe(a, c, [[0.42, this.Y(h + 0.7)], [0.38, this.Y(h + 1.6)], [0.3, this.Y(h + 2.2)], [0.22, this.Y(h + 2.35)], [0.2, this.Y(h + 2.6)], [0.13, this.Y(h + 2.85)], [0, this.Y(h + 2.9)]], STONE, 6)
  }
}

// --- cuerpo: capillas, naves y tejados -----------------------------------------------------------

function body(k: Catedral): void {
  const p = k.p
  // capillas: el rectángulo de los muros de fuera, hasta la azotea
  const ring: P2[] = [[A_HEAD, C_S], [A_BACK, C_S], [A_BACK, C_N], [A_SAG, C_N], [A_SAG, C_NS], [A_HEAD, C_NS]]
  const grow = (r: P2[], d: number): P2[] => r.map(([a, c]): P2 => [a < 0 ? a - d : a, c < 0 ? c - d : c + d])
  k.walls(ring, H_CH, STONE, null)
  p.prism(grow(ring, 0.5), k.Y(H_CH - 1.2), k.Y(H_CH), STONE_SH, false)
  p.cap(grow(ring, 0.5), k.Y(H_CH), TERRACE, true)
  p.prism(grow(ring, 0.3), k.Y(1.5), k.Y(2.3), STONE_SH, false) // zócalo
  // balaustradas de la azotea con pináculos en cada contrafuerte
  k.balustrade(A_BACK, C_N + 0.2, A_SAG, C_N + 0.2, H_CH)
  k.balustrade(A_SAG, C_NS + 0.2, A_HEAD - 0.2, C_NS + 0.2, H_CH)
  k.balustrade(A_BACK, C_S - 0.2, -6.9, C_S - 0.2, H_CH)
  k.balustrade(A_HEAD - 0.2, C_NS + 0.2, A_HEAD - 0.2, C_S - 0.2, H_CH)
  // contrafuertes (pilastras gigantes) y ventanas de las capillas, por tramos
  for (let i = 0; i + 1 < ROWS.length; i++) {
    const a1 = ROWS[i]
    const a0 = ROWS[i + 1]
    const am = (a0 + a1) / 2
    for (const [c, s] of [[C_N, 1], [C_S, -1]] as const) {
      if (s < 0 && am < -6.9) continue // ahí está la sacristía
      if (s > 0 && am < A_SAG) continue // y aquí el Sagrario
      k.holeC(c, s, arched(am - 1.6, am + 1.6, 9.5, 15.5))
      k.holeC(c, s, squareHole(am - 1.0, am + 1.0, 4, 6.6))
    }
    // contrafuerte en cada línea de tramo
    for (const a of i === 0 ? [a1, a0] : [a0]) {
      for (const [c, s] of [[C_N, 1], [C_S, -1]] as const) {
        if (s < 0 && a < -6.5) continue
        if (s > 0 && a < A_SAG) continue
        const aa = Math.max(A_HEAD + 1.1, Math.min(A_BACK - 1.1, a))
        k.box(aa - 1.1, aa + 1.1, s > 0 ? c : c - 0.8, s > 0 ? c + 0.8 : c, 0, H_CH - 1.2, STONE_SH)
        k.pinnacle(aa, c + s * 0.3, H_CH, 1.0)
      }
    }
  }
  // cabecera: pilastras y ventanas
  for (const c of [-14.3, 0, 14.3]) {
    k.holeA(A_HEAD, -1, arched(c - 1.6, c + 1.6, 9.5, 15.5))
    k.box(A_HEAD - 0.8, A_HEAD, c + 6, c + 8.3, 0, H_CH - 1.2, STONE_SH)
  }

  // naves: muros altos con ventanas, cornisa, balaustrada y pináculos
  const [c0, c1] = NAVE
  k.walls(rect(A_HEAD, A_BACK, c0, c1), H_NAVE, STONE, null)
  k.box(A_HEAD - 0.5, A_BACK, c0 - 0.5, c1 + 0.5, H_NAVE - 1, H_NAVE, STONE_SH, false)
  k.box(A_HEAD - 0.5, A_BACK, c0 - 0.5, c1 + 0.5, H_NAVE - 0.05, H_NAVE, TERRACE, true)
  k.balustrade(A_BACK - 0.6, c1 + 0.3, A_HEAD - 0.3, c1 + 0.3, H_NAVE, 1.0)
  k.balustrade(A_BACK - 0.6, c0 - 0.3, A_HEAD - 0.3, c0 - 0.3, H_NAVE, 1.0)
  k.balustrade(A_HEAD - 0.3, c1 + 0.3, A_HEAD - 0.3, c0 - 0.3, H_NAVE, 1.0)
  for (let i = 0; i + 1 < ROWS.length; i++) {
    const am = (ROWS[i] + ROWS[i + 1]) / 2
    for (const [c, s] of [[c1, 1], [c0, -1]] as const) {
      k.holeC(c, s, arched(am - 1.5, am + 1.5, 21.6, 25.6))
      k.pinnacle(ROWS[i + 1] + 0.4, c + s * 0.3, H_NAVE, 0.85)
    }
  }
  for (const c of [-14.3, 0, 14.3]) k.holeA(A_HEAD, -1, arched(c - 1.5, c + 1.5, 21.6, 25.6))

  // tejados a cuatro aguas sobre cada tramo (en el crucero, en medio, la cúpula); la primera fila,
  // detrás de la fachada, un solo tejado con la cumbrera a lo ancho
  for (let i = 0; i + 1 < ROWS.length; i++) {
    const a1 = ROWS[i]
    const a0 = ROWS[i + 1]
    if (i === 0) {
      p.hip(a0, a1 - 0.4, c0 + 0.2, c1 - 0.2, k.Y(H_NAVE), k.Y(H_NAVE + H_ROOF - 0.5), (c1 - c0) / 2 - 6, ROOF)
      continue
    }
    for (let j = 0; j + 1 < COLS.length; j++) {
      if (i === 3 && j === 1) continue
      const tone = (i + j) % 2 ? ROOF : ROOF_DK
      p.hip(a0, a1, COLS[j] + 0.2, COLS[j + 1] - 0.2, k.Y(H_NAVE), k.Y(H_NAVE + H_ROOF), 0, tone)
    }
  }
  k.solids.box(A_HEAD, A_BACK, c0, c1, 0, H_NAVE + H_ROOF - 1)
}

// --- sacristía y sala capitular (cuerpo bajo del sureste) -----------------------------------------

function sacristy(k: Catedral): void {
  const p = k.p
  const a0 = A_HEAD
  const a1 = -6.9
  const c0 = -38.15
  const c1 = C_S
  k.walls(rect(a0, a1, c0, c1), 18, STONE, TERRACE)
  k.box(a0 - 0.5, a1 + 0.5, c0 - 0.5, c1, 17, 18.1, STONE_SH, false)
  k.hipA(a0 + 0.4, a1 - 0.4, c0 + 0.4, c1 - 0.4, 18, 22.5, (a1 - a0) / 2 - 6, ROOF)
  k.balustrade(a1 + 0.2, c0 - 0.2, a0 - 0.2, c0 - 0.2, 18.1)
  k.balustrade(a0 - 0.2, c0 - 0.2, a0 - 0.2, c1, 18.1)
  for (const a of [-12, -20, -28, -36, -42]) {
    k.holeC(c0, -1, arched(a - 1.2, a + 1.2, 9, 13.5))
    k.holeC(c0, -1, squareHole(a - 0.9, a + 0.9, 3.5, 6))
    k.pinnacle(a + 4, c0 - 0.2, 18.1, 0.9)
  }
  // frente de levante con pilastras y frontón
  for (const c of [-36.5, -32.1, -27.7]) k.box(a0 - 0.8, a0, c - 0.6, c + 0.6, 0, 17, STONE_SH)
  k.holeA(a0, -1, arched(-33.4, -30.8, 9, 13.5))
  k.p.slab(a0 - 0.8, 0, Math.PI / 2, [[c0 + 1, k.Y(18.1)], [c1 - 1, k.Y(18.1)], [(c0 + c1) / 2, k.Y(21)]], [], 0, 0.8, STONE_SH)
}

// --- torres ----------------------------------------------------------------------------------------

function towers(k: Catedral): void {
  const p = k.p
  for (const s of [-1, 1]) {
    const C = s * TOWER_C
    const A = TOWER_A
    const cIn = s * 16.5
    const cOut = s * 29
    const ring = rect(A_BACK, A_FRONT, Math.min(cIn, cOut), Math.max(cIn, cOut))
    // cuerpo cuadrado hasta lo alto de la fachada
    k.walls(ring, 32, STONE, TERRACE)
    for (const [h0, h1] of [[19.4, 20.6], [30.8, 32.2]]) k.box(A_BACK - 0.4, A_FRONT + 0.5, Math.min(cIn, cOut) - 0.5, Math.max(cIn, cOut) + 0.5, h0, h1, STONE_SH, true)
    k.box(A_BACK - 0.4, A_FRONT + 0.5, Math.min(cIn, cOut) - 0.5, Math.max(cIn, cOut) + 0.5, 0, 1.6, STONE_SH, true)
    // ventanas: dos al frente, dos al costado
    k.holeA(A_FRONT, 1, arched(C - 1, C + 1, 10.5, 14))
    k.holeA(A_FRONT, 1, squareHole(C - 1, C + 1, 25, 28))
    k.holeC(cOut, s, arched(A - 1, A + 1, 10.5, 14))
    k.holeC(cOut, s, squareHole(A - 1, A + 1, 25, 28))
    k.box(A_FRONT, A_FRONT + 0.6, C - 1.4, C + 1.4, 24.6, 24.9, IRON) // balcón
    // cuerpo de campanas cuadrado: columnas en las esquinas, tres arcos por cara
    const H2 = 5.0
    k.box(A - H2, A + H2, C - H2, C + H2, 32, 42, STONE, true)
    k.box(A - H2 - 0.5, A + H2 + 0.5, C - H2 - 0.5, C + H2 + 0.5, 32, 33, STONE_SH, true)
    k.box(A - H2 - 0.6, A + H2 + 0.6, C - H2 - 0.6, C + H2 + 0.6, 41.2, 42.2, STONE_SH, true)
    for (const [da, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      p.cylinder(A + da * (H2 + 0.15), C + dc * (H2 + 0.15), 0.42, k.Y(33), k.Y(41.2), STONE_SH, 8, false)
    }
    for (const u of [-3.1, 0, 3.1]) {
      k.holeA(A + H2, 1, arched(C + u - 0.85, C + u + 0.85, 34.2, 40))
      k.holeA(A - H2, -1, arched(C + u - 0.85, C + u + 0.85, 34.2, 40))
      k.holeC(C + H2, 1, arched(A + u - 0.85, A + u + 0.85, 34.2, 40))
      k.holeC(C - H2, -1, arched(A + u - 0.85, A + u + 0.85, 34.2, 40))
    }
    // balaustrada con pináculos en las esquinas
    const B = H2 + 0.3
    k.balustrade(A - B, C - B, A + B, C - B, 42.2, 1.1)
    k.balustrade(A + B, C - B, A + B, C + B, 42.2, 1.1)
    k.balustrade(A + B, C + B, A - B, C + B, 42.2, 1.1)
    k.balustrade(A - B, C + B, A - B, C - B, 42.2, 1.1)
    for (const [da, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      k.pinnacle(A + da * B, C + dc * B, 42.2, 1.15)
      k.pinnacle(A + da * B * 0.5, C + dc * B, 43.3, 0.6)
      k.pinnacle(A + da * B, C + dc * B * 0.5, 43.3, 0.6)
    }
    // pináculos en las esquinas del cuerpo bajo
    for (const [a, c] of [[A_FRONT, cOut], [A_FRONT, cIn], [A_BACK, cOut]]) k.pinnacle(a + (a === A_FRONT ? -0.5 : 0.5), c - s * 0.5, 32.2, 1.1)
    // cuerpo ochavado (cuadrado con las esquinas achaflanadas) con un arco por cara
    const R3 = 3.5
    const ch = 1.1
    const oct: P2[] = [[A - R3, C - R3 + ch], [A - R3 + ch, C - R3], [A + R3 - ch, C - R3], [A + R3, C - R3 + ch], [A + R3, C + R3 - ch], [A + R3 - ch, C + R3], [A - R3 + ch, C + R3], [A - R3, C + R3 - ch]]
    p.prism(oct, k.Y(42.2), k.Y(51.4), STONE, false)
    const oct2: P2[] = oct.map(([a, c]): P2 => [A + (a - A) * 1.1, C + (c - C) * 1.1])
    p.prism(oct2, k.Y(51.1), k.Y(52.1), STONE_SH, true)
    p.prism(oct2, k.Y(43.3), k.Y(44.0), STONE_SH, true)
    for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (da) k.holeA(A + da * R3, da, arched(C - 0.8, C + 0.8, 45, 50.2))
      else k.holeC(C + dc * R3, dc, arched(A - 0.8, A + 0.8, 45, 50.2))
    }
    for (const [a, c] of oct2) k.pinnacle(a, c, 52.1, 0.45)
    // cupulín gris con su linterna, bola y cruz
    p.lathe(A, C, [[3.45, k.Y(52.1)], [3.35, k.Y(53.2)], [3.05, k.Y(54.6)], [2.45, k.Y(55.8)], [1.5, k.Y(56.7)], [0.8, k.Y(57.0)]], GREY, 16)
    p.lathe(A, C, [[0.8, k.Y(57.0)], [0.8, k.Y(59.0)], [1.0, k.Y(59.2)], [0.55, k.Y(60.1)], [0.2, k.Y(60.4)], [0.2, k.Y(60.9)], [0.42, k.Y(61.1)], [0.42, k.Y(61.6)], [0.1, k.Y(61.8)], [0.06, k.Y(62.8)], [0, k.Y(63.2)]], STONE_SH, 8)
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2
      p.slab(A + Math.cos(t) * 0.72, C + Math.sin(t) * 0.72, t + Math.PI / 2, arched(-0.22, 0.22, k.Y(57.4), k.Y(58.6), 3), [], -0.05, 0.05, DARK)
    }
    p.box(A - 0.06, A + 0.06, C - 0.4, C + 0.4, k.Y(62.4), k.Y(62.55), IRON)
    k.solids.box(A - H2, A + H2, C - H2, C + H2, 32, 43.3)
    k.solids.cyl(A, C, R3 + 0.2, 43.3, 57)
  }
}

// --- fachada principal -----------------------------------------------------------------------------

function facade(k: Catedral): void {
  const p = k.p
  const c0 = -16.5
  const c1 = 16.5
  const A = A_FRONT
  // muro del orden bajo (hasta el entablamento)
  k.walls(rect(A_BACK, A, c0, c1), 20.4, STONE, TERRACE)
  k.box(A_BACK, A + 0.9, c0, c1, 19.2, 20.6, STONE_SH, true)
  k.box(A, A + 0.4, c0, c1, 0, 1.6, STONE_SH, true)
  // columnas corintias gigantes (pareadas en el centro) sobre pedestales
  const cols = [-12.2, -6.8, -4.9, 4.9, 6.8, 12.2]
  for (const c of cols) {
    k.box(A, A + 1.2, c - 0.75, c + 0.75, 0, 3.2, STONE_SH)
    p.cylinder(A + 0.6, c, 0.55, k.Y(3.2), k.Y(17.4), STONE, 10, false)
    k.box(A + 0.0, A + 1.3, c - 0.8, c + 0.8, 17.4, 19.2, STONE_SH)
    k.statue(A + 0.5, c, 21.7)
  }
  for (const c of [-15.6, 15.6]) k.box(A, A + 0.5, c - 0.7, c + 0.7, 0, 19.2, STONE_SH)
  // puertas: la del centro mayor, dos a los lados; hornacinas y relieves
  k.holeA(A, 1, arched(-2.1, 2.1, 0.4, 8.6))
  k.holeA(A, 1, arched(-10.9, -8.1, 0.4, 6.6))
  k.holeA(A, 1, arched(8.1, 10.9, 0.4, 6.6))
  for (const c of [-9.5, 9.5]) {
    k.holeA(A, 1, squareHole(c - 1.3, c + 1.3, 8.2, 10.8), STONE_DK) // relieves
    k.holeA(A, 1, arched(c - 0.8, c + 0.8, 12.6, 16.2))
  }
  for (const c of [-5.85, 5.85]) k.holeA(A, 1, arched(c - 0.55, c + 0.55, 8.6, 11.2), STONE_DK) // hornacinas
  k.holeA(A, 1, squareHole(-1.9, 1.9, 9.6, 11.6), STONE_DK)
  k.holeA(A, 1, arched(-0.9, 0.9, 12.6, 16.2))
  // balaustrada sobre el entablamento, con estatuas
  k.balustrade(A + 0.6, c0, A + 0.6, c1, 20.6, 1.1)
  // cuerpo alto, retranqueado, con ventanas y el frontón
  const A2 = A - 1.6
  k.box(A_BACK, A2, c0, c1, 20.4, 31, STONE, true)
  k.box(A_BACK, A2 + 0.5, c0, c1, 30.2, 31.2, STONE_SH, true)
  for (const c of [-11.6, -4.3, 4.3, 11.6]) k.box(A2, A2 + 0.4, c - 0.6, c + 0.6, 20.6, 30.2, STONE_SH)
  for (const c of [-8, 8]) {
    k.holeA(A2, 1, squareHole(c - 0.9, c + 0.9, 22.5, 25.4))
    p.slab(A2 + 0.3, 0, Math.PI / 2, [[c - 1.6, k.Y(26.2)], [c + 1.6, k.Y(26.2)], [c, k.Y(27.4)]], [], -0.3, 0.3, STONE_SH)
  }
  k.holeA(A2, 1, arched(-0.9, 0.9, 22.5, 26.4))
  for (const c of [-14.3, 14.3]) k.holeA(A2, 1, squareHole(c - 0.8, c + 0.8, 23.4, 27.4), STONE_DK)
  // frontón central y pináculos
  p.slab(A2 + 0.5, 0, Math.PI / 2, [[-6.5, k.Y(31.2)], [6.5, k.Y(31.2)], [0, k.Y(33.4)]], [], -0.6, 0, STONE)
  for (const c of [-13.6, -9.2, -4.6, 0, 4.6, 9.2, 13.6]) k.pinnacle(A2 + 0.1, c, c === 0 ? 33.2 : 31.2, c === 0 ? 0.9 : 1.15)
  k.box(A_BACK, A2, c0, c1, 31.15, 31.25, TERRACE, true)
  // verja de la lonja: pilares de piedra con remate y barrotes de hierro
  for (let c = -28.6; c <= 28.7; c += 3.3) {
    k.box(A + 5.4, A + 6.0, c - 0.3, c + 0.3, 0, 1.6, STONE_SH)
    p.lathe(A + 5.7, c, [[0.22, k.Y(1.6)], [0.25, k.Y(1.9)], [0, k.Y(2.2)]], STONE, 6)
  }
  k.box(A + 5.55, A + 5.85, -28.6, 28.6, 0, 0.9, STONE_SH)
  for (const h of [1.6, 3.0]) k.box(A + 5.66, A + 5.74, -28.6, 28.6, h, h + 0.1, IRON, true)
  k.solids.box(A_BACK, A + 1, c0, c1, 0, 31)
}

// --- cúpula del crucero ----------------------------------------------------------------------------

function dome(k: Catedral): void {
  const p = k.p
  const A = (ROWS[3] + ROWS[4]) / 2
  const C = 0
  // basamento cuadrado sobre los tejados
  k.box(A - 7.4, A + 7.4, C - 7.4, C + 7.4, H_NAVE - 0.5, 30.4, STONE_SH, true)
  for (const [da, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.pinnacle(A + da * 6.9, C + dc * 6.9, 30.4, 0.9)
  // tambor con ocho ventanas y pilastras pareadas
  const RD = 7
  p.lathe(A, C, [[RD, k.Y(30.3)], [RD, k.Y(37.4)]], STONE, 32)
  p.lathe(A, C, [[RD + 0.1, k.Y(37.2)], [RD + 0.6, k.Y(37.6)], [RD + 0.6, k.Y(38.3)], [RD - 0.2, k.Y(38.4)]], STONE_SH, 32)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    const dir = t + Math.PI / 2
    const ua = Math.cos(dir)
    const uc = Math.sin(dir)
    const a = A + Math.cos(t) * (RD - 0.05) - ua * 0.9
    const c = C + Math.sin(t) * (RD - 0.05) - uc * 0.9
    // el grueso hacia la derecha de `dir`, que aquí es hacia dentro
    p.slab(a, c, dir, arched(0, 1.8, k.Y(31.6), k.Y(36.4)), [], -0.14, 0.05, DARK)
    for (const dt of [-0.21, -0.15]) {
      const tt = (i / 8) * Math.PI * 2 + dt + 0.18
      p.cylinder(A + Math.cos(tt) * (RD + 0.18), C + Math.sin(tt) * (RD + 0.18), 0.26, k.Y(30.4), k.Y(37.2), STONE_SH, 6, false)
    }
  }
  // casquete gris rebajado con nervios
  const RC = 7.1
  const prof: P2[] = []
  for (let i = 0; i <= 9; i++) {
    const t = (i / 9) * (Math.PI / 2)
    prof.push([Math.max(1.8, RC * Math.cos(t)), k.Y(38.3 + 6 * Math.sin(t))])
  }
  p.lathe(A, C, prof, GREY, 32)
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2
    let prev: [number, number, number] | null = null
    for (let j = 0; j <= 5; j++) {
      const s = (j / 5) * (Math.PI / 2) * 0.82
      const r = RC * Math.cos(s) + 0.07
      const q: [number, number, number] = [A + Math.cos(t) * r, C + Math.sin(t) * r, k.Y(38.3 + 6 * Math.sin(s) + 0.05)]
      if (prev) p.beam(prev, q, 0.3, 0.18, STONE_SH)
      prev = q
    }
  }
  // linterna alta con ocho ventanas, cupulín, bola y cruz
  p.lathe(A, C, [[1.9, k.Y(43.9)], [1.9, k.Y(44.5)], [1.6, k.Y(44.7)], [1.6, k.Y(47.6)], [1.9, k.Y(47.8)], [1.9, k.Y(48.3)]], STONE, 8)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    const dir = t + Math.PI / 2
    const ap = 1.6 * Math.cos(Math.PI / 8)
    p.slab(A + Math.cos(t) * ap - Math.cos(dir) * 0.35, C + Math.sin(t) * ap - Math.sin(dir) * 0.35, dir, arched(0, 0.7, k.Y(45.0), k.Y(47.2), 4), [], -0.1, 0.05, DARK)
  }
  p.lathe(A, C, [[1.8, k.Y(48.3)], [1.5, k.Y(49.0)], [0.9, k.Y(49.6)], [0.3, k.Y(49.9)], [0.3, k.Y(50.3)], [0.45, k.Y(50.5)], [0.45, k.Y(50.9)], [0.06, k.Y(51.1)], [0.05, k.Y(51.9)], [0, k.Y(52.2)]], GREY, 12)
  p.box(A - 0.05, A + 0.05, C - 0.35, C + 0.35, k.Y(51.6), k.Y(51.72), IRON)
  k.solids.cyl(A, C, RD, 26, 44)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const k = new Catedral(ground)
  body(k)
  sacristy(k)
  towers(k)
  facade(k)
  dome(k)
  return { object: meshOf(k.p, material), inside: (x, y, z) => k.solids.inside(x, y, z) }
}

/** el contorno en metros (norte, este) desde (LAT, LON): lo que se quita de OSM */
const OUTLINE_NE: P2[] = OUTLINE.map(([a, c]) => {
  const t = (BEARING * Math.PI) / 180
  return [a * Math.cos(t) - c * Math.sin(t), a * Math.sin(t) + c * Math.cos(t)]
})

function inZone(lat: number, lon: number): boolean {
  if (Math.abs(lat - LAT) > 0.0007 || Math.abs(lon - LON) > 0.0009) return false
  return pip(toLocal(LAT, LON, lat, lon), OUTLINE_NE)
}

export const JAEN_CATHEDRAL: LandmarkDef = {
  id: 'catedral-jaen',
  lat: LAT,
  lon: LON,
  // el eje de la iglesia va a rumbo 247,7° (de la cabecera a la fachada)
  yaw: -BEARING,
  replaces: 0,
  zone: inZone,
  extent: 70,
  build,
}
