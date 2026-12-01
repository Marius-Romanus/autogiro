// Ahu Tongariki (Rapa Nui / Isla de Pascua): la mayor plataforma ceremonial de la isla, con sus 15
// moáis en fila de espaldas al mar, mirando tierra adentro. Hasta ahora el juego no dibujaba nada.
//
// OSM: vía 221696391 «Ahu Toŋariki» (historic=monument). Es una franja de ~218 m a lo largo de la
// costa (rumbo ~31°), de ~12 m de fondo, con un cuerpo central de ~99 m que sale ~6 m más hacia el
// mar: ese cuerpo es el ahu con los moáis; los extremos son las alas bajas. La ortofoto de Esri
// (z17, la única que hay allí) enseña las sombras de los 15 moáis en un tramo de ~63 m.
// Datos (es/en.wikipedia «Ahu Tongariki»): 15 moáis en fila, de espaldas al Pacífico; uno lleva
// pukao (el tocado de toba roja) y otro, el más pesado jamás erigido en la isla, pesa 86 t; el más
// alto ronda los 8,7 m. Restaurado en los años 90 (Cristino y Vargas, Universidad de Chile, con
// Tadano) tras el tsunami de 1960.
// Alturas, anchuras y separaciones de cada moái: medidas en la foto frontal de Commons
// «Ahu-Tongariki-2013.jpg» (tomada de frente desde lejos, casi sin perspectiva), escalada con el
// más alto (8,7 m). De suroeste a noreste: el 2.º es el del pukao (comprobado también en
// «Ahu-Tongariki-from-south-west-2013.jpg», donde es el segundo empezando por el suroeste) y el 5.º
// es el gigante, más alto y más esbelto. Forma (fotos «Chile-03174 - Farthest Right» de frente,
// «Moai con pukao del Ahu Tongariki» y «Ahu Tongariki.jpg» de perfil): cabeza ~34 % de la altura,
// alargada, honda (casi tan honda como ancha) y de nuca plana; frente con ceja saliente sobre las
// cuencas de los ojos, nariz larga y saliente, labios marcados, mentón que vuela sobre el cuello;
// orejas largas pegadas a los lados; torso hasta la cintura, más ancho que la cabeza, con la tripa
// saliente, los brazos pegados a los costados y las manos sobre el vientre. Toba volcánica de
// Rano Raraku: gris parda con líquenes claros; pukao de escoria roja.
// Plataforma: losas talladas en el frente (hacia tierra) sobre una rampa de cantos sueltos,
// grava por encima, muro trasero alto de piedra hacia el mar; cada moái sobre su pedestal de losas.

import { Color, type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** punto de la vía de OSM tomado como origen de la franja */
const OSM0: [number, number] = [-27.1257267, -109.2769235]
/** rumbo de la plataforma (de suroeste a noreste) */
const AXIS = 31
/** centro del modelo en la franja: (u a lo largo, v hacia el mar) desde OSM0, en el cuerpo central */
const U0 = 3.6
const V0 = 5.8
const CENTRE = ((): [number, number] => {
  const k = Math.PI / 180
  const n = U0 * Math.cos(AXIS * k) - V0 * Math.sin(AXIS * k)
  const e = U0 * Math.sin(AXIS * k) + V0 * Math.cos(AXIS * k)
  return [OSM0[0] + n / 110574, OSM0[1] + e / (111320 * Math.cos(OSM0[0] * k))]
})()

// En el modelo: a = a lo largo del ahu (hacia el noreste), c = hacia el mar (sureste); los moáis
// miran a −c. Medidas de la planta (desde la vía de OSM): cuerpo central de u −46 a 53 m y v −9 a
// 9 m; alas de u −117 a −46 y de 53 a 101 con v −9 a 2,7.
const CORE_A0 = -46 - U0
const CORE_A1 = 53 - U0
const WING_A0 = -117 - U0
const WING_A1 = 101 - U0
const BACK_C = 9 - V0 // muro trasero (mar)
const FRONT_C = -6.5 // frente de losas talladas
const RAMP_C = -9 - V0 // pie de la rampa de cantos
const WING_BACK_C = 2.7 - V0

// moáis de suroeste a noreste: posición en la foto frontal (px), altura (m) y anchura (ancho / alto)
const MOAI_PX = [1222, 1131, 1028, 946, 851, 764, 676, 597, 519, 448, 367, 292, 209, 129, 51]
const MOAI_H = [6.5, 6.7, 6.5, 6.0, 8.7, 6.0, 6.4, 6.6, 6.1, 6.3, 6.4, 6.4, 7.1, 6.3, 5.5]
const MOAI_W = [0.47, 0.51, 0.5, 0.51, 0.4, 0.5, 0.5, 0.48, 0.49, 0.51, 0.49, 0.48, 0.46, 0.48, 0.48]
const PUKAO = 1
/** de píxeles de la foto a metros a lo largo de la fila (66 m del primero al último) */
const ROW_LEN = 66
/** centro de la fila respecto al del cuerpo central (a) */
const ROW_A = 0

// toba de Rano Raraku y piedras del ahu (casi grises: la luz del juego satura mucho los pardos)
const TUFF = rgb(0xa09f9c)
const TUFF_HEAD = rgb(0xa9a8a5)
const PUKAO_RED = rgb(0xa87e76)
const BASALT = rgb(0x7c7b79)
const BASALT_DARK = rgb(0x696866)
const SLAB = rgb(0x9a9894)
const GRAVEL = rgb(0x92908c)
const PEDESTAL = rgb(0x7e7d7a)

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

// ---------------------------------------------------------------------------
// Generador de moái
// ---------------------------------------------------------------------------

/**
 * Sección horizontal del moái a la altura y (todo en fracciones de la altura H):
 * hw semiancho, fr frente de la cara/pecho, fc frente en la línea central (nariz, labios, mentón),
 * rw semiancho de esa cresta central, bk espalda, ro redondeo de las esquinas (0 caja, 1 redondo).
 */
interface MoaiLevel {
  y: number
  hw: number
  fr: number
  fc: number
  rw: number
  bk: number
  ro: number
  head?: boolean
}

// perfil de un moái de Tongariki (de abajo arriba)
const LEVELS: MoaiLevel[] = [
  { y: 0, hw: 0.245, fr: 0.17, fc: 0.17, rw: 0, bk: 0.17, ro: 0.6 },
  { y: 0.07, hw: 0.258, fr: 0.195, fc: 0.195, rw: 0, bk: 0.18, ro: 0.6 },
  { y: 0.2, hw: 0.268, fr: 0.2, fc: 0.2, rw: 0, bk: 0.185, ro: 0.6 },
  { y: 0.36, hw: 0.272, fr: 0.18, fc: 0.18, rw: 0, bk: 0.185, ro: 0.62 },
  { y: 0.5, hw: 0.268, fr: 0.155, fc: 0.155, rw: 0, bk: 0.18, ro: 0.65 },
  { y: 0.56, hw: 0.258, fr: 0.14, fc: 0.14, rw: 0, bk: 0.175, ro: 0.7 },
  { y: 0.59, hw: 0.235, fr: 0.125, fc: 0.125, rw: 0, bk: 0.165, ro: 0.8 },
  { y: 0.607, hw: 0.195, fr: 0.1, fc: 0.1, rw: 0, bk: 0.155, ro: 0.85 },
  { y: 0.622, hw: 0.155, fr: 0.07, fc: 0.07, rw: 0, bk: 0.14, ro: 0.7 },
  { y: 0.632, hw: 0.155, fr: 0.068, fc: 0.068, rw: 0, bk: 0.14, ro: 0.7 },
  // cabeza (~36 % de la altura, casi tan honda como alta): mentón que vuela sobre el cuello,
  // labios, nariz larga, cuencas bajo la ceja saliente, frente y coronilla
  { y: 0.638, hw: 0.165, fr: 0.125, fc: 0.135, rw: 0.06, bk: 0.165, ro: 0.35, head: true },
  { y: 0.665, hw: 0.17, fr: 0.13, fc: 0.145, rw: 0.068, bk: 0.172, ro: 0.35, head: true },
  { y: 0.69, hw: 0.172, fr: 0.125, fc: 0.137, rw: 0.064, bk: 0.175, ro: 0.35, head: true },
  { y: 0.712, hw: 0.172, fr: 0.128, fc: 0.155, rw: 0.06, bk: 0.175, ro: 0.35, head: true },
  { y: 0.735, hw: 0.172, fr: 0.123, fc: 0.185, rw: 0.056, bk: 0.175, ro: 0.35, head: true },
  { y: 0.76, hw: 0.172, fr: 0.12, fc: 0.19, rw: 0.05, bk: 0.175, ro: 0.35, head: true },
  { y: 0.815, hw: 0.172, fr: 0.115, fc: 0.178, rw: 0.04, bk: 0.175, ro: 0.35, head: true },
  { y: 0.86, hw: 0.172, fr: 0.108, fc: 0.15, rw: 0.033, bk: 0.175, ro: 0.35, head: true },
  { y: 0.885, hw: 0.172, fr: 0.142, fc: 0.15, rw: 0.03, bk: 0.175, ro: 0.35, head: true },
  { y: 0.912, hw: 0.17, fr: 0.14, fc: 0.145, rw: 0.03, bk: 0.173, ro: 0.38, head: true },
  { y: 0.935, hw: 0.167, fr: 0.125, fc: 0.125, rw: 0, bk: 0.17, ro: 0.42, head: true },
  { y: 0.972, hw: 0.16, fr: 0.112, fc: 0.112, rw: 0, bk: 0.163, ro: 0.5, head: true },
  { y: 1, hw: 0.14, fr: 0.095, fc: 0.095, rw: 0, bk: 0.145, ro: 0.6, head: true },
]

/** anillo de la sección (s a la derecha, f hacia delante), siempre con los mismos 24 puntos */
function ringOf(L: MoaiLevel, wf: number): Array<[number, number]> {
  const hw = L.hw * wf
  const rw = Math.min(L.rw, hw * 0.5)
  const fr = L.fr
  const bk = L.bk
  const fc = Math.max(L.fc, fr)
  const ro = L.ro
  // media vuelta por la derecha, de delante (s = 0) a detrás (s = 0)
  const half: Array<[number, number]> = [
    [rw * 0.55, fc - 0.22 * (fc - fr)],
    [rw, fr + 0.05 * (fc - fr)],
    [Math.max(rw * 1.1, hw * 0.5), fr],
    [hw * (1 - 0.2 * ro), fr * (1 - 0.05 * ro)],
    [hw * (1 - 0.06 * ro), fr * (1 - 0.3 * ro)],
    [hw, fr * (1 - 0.72 * ro)],
    [hw, 0],
    [hw, -bk * (1 - 0.72 * ro)],
    [hw * (1 - 0.06 * ro), -bk * (1 - 0.3 * ro)],
    [hw * (1 - 0.2 * ro), -bk * (1 - 0.05 * ro)],
    [hw * 0.45, -bk],
  ]
  const ring: Array<[number, number]> = [[0, fc]]
  for (const q of half) ring.push(q)
  ring.push([0, -bk])
  for (let i = half.length - 1; i >= 0; i--) ring.push([-half[i][0], half[i][1]])
  return ring
}

/** semiancho del torso o de la cabeza a una altura (fracción de H), interpolado */
function levelAt(y: number): MoaiLevel {
  for (let i = 0; i + 1 < LEVELS.length; i++) {
    const A = LEVELS[i]
    const B = LEVELS[i + 1]
    if (y <= B.y) {
      const t = (y - A.y) / (B.y - A.y)
      const m = (x: number, z: number) => x + (z - x) * t
      return { y, hw: m(A.hw, B.hw), fr: m(A.fr, B.fr), fc: m(A.fc, B.fc), rw: m(A.rw, B.rw), bk: m(A.bk, B.bk), ro: m(A.ro, B.ro), head: A.head }
    }
  }
  return LEVELS[LEVELS.length - 1]
}

export interface MoaiSpec {
  /** pie del moái en el modelo (a, c, y) */
  a: number
  c: number
  y: number
  /** hacia dónde mira (radianes desde +a hacia +c) */
  dir: number
  /** altura sin pedestal ni pukao (m) */
  H: number
  /** anchura del torso / altura (la media de Tongariki ronda 0,5) */
  W: number
  seed: number
  pukao?: boolean
}

/**
 * Moái: secciones horizontales con la silueta de frente y de perfil (nariz, labios, mentón y ceja
 * en la cresta central), orejas largas, brazos en relieve con las manos sobre el vientre y, si
 * lo lleva, el pukao.
 */
export function moai(p: Painter, solids: Solids, m: MoaiSpec, tuff: Color, head: Color): void {
  const H = m.H
  const wf = m.W / 0.556
  const hwf = Math.sqrt(wf) // la cabeza varía menos que el torso
  const Fa = Math.cos(m.dir)
  const Fc = Math.sin(m.dir)
  const Sa = -Fc
  const Sc = Fa
  // (s, f, y) del moái → punto del modelo
  const W = (s: number, f: number, y: number) => p.P(m.a + f * Fa + s * Sa, m.c + f * Fc + s * Sc, m.y + y)
  const rings = LEVELS.map((L) => ringOf(L, L.head ? hwf : wf).map(([s, f]) => [s * H, f * H] as [number, number]))
  const nose = 0.92 + 0.16 * hash(m.seed + 0.3)
  for (let k = 0; k + 1 < LEVELS.length; k++) {
    const y0 = LEVELS[k].y * H
    const y1 = LEVELS[k + 1].y * H
    const R0 = rings[k]
    const R1 = rings[k + 1]
    const band = LEVELS[k].head ? head : tuff
    const col = shade(band, (hash(m.seed * 7 + k) - 0.5) * 0.8)
    const ax0 = W(0, 0, y0)
    const ax1 = W(0, 0, y1)
    for (let i = 0; i < R0.length; i++) {
      const j = (i + 1) % R0.length
      // la nariz y los labios, algo distintos en cada moái
      const fz = (q: [number, number], L: MoaiLevel) => (Math.abs(q[0]) < 1e-6 && q[1] > 0 && L.head ? q[1] * (1 + (nose - 1) * (L.fc > L.fr + 0.02 ? 1 : 0)) : q[1])
      const A = W(R0[i][0], fz(R0[i], LEVELS[k]), y0)
      const B = W(R0[j][0], fz(R0[j], LEVELS[k]), y0)
      const C = W(R1[j][0], fz(R1[j], LEVELS[k + 1]), y1)
      const D = W(R1[i][0], fz(R1[i], LEVELS[k + 1]), y1)
      // escalones casi horizontales (bajo el mentón, hombros): la referencia encima o debajo
      const r0 = Math.hypot(R0[i][0], R0[i][1])
      const r1 = Math.hypot(R1[i][0], R1[i][1])
      let ref = ax0.clone().lerp(ax1, 0.5)
      if (Math.abs(r1 - r0) > 1.5 * (y1 - y0)) ref = W(0, 0, r1 > r0 ? y0 + 3 : y0 - 3)
      p.quad(A, B, C, D, col, ref)
    }
  }
  // coronilla
  const top = rings[rings.length - 1].map(([s, f]) => {
    const P = W(s, f, 0)
    return [-P.z, P.x] as [number, number]
  })
  p.cap(top, m.y + H, shade(head, 0.3), true)

  // orejas largas a los lados de la cabeza
  const hh = 0.17 * hwf * H
  for (const sd of [-1, 1]) {
    const s = sd * (hh + 0.012 * H)
    const ca = m.a + 0.005 * H * Fa + s * Sa
    const cc = m.c + 0.005 * H * Fc + s * Sc
    p.obox(ca, cc, m.dir, 0.045 * H, 0.022 * H, m.y + 0.7 * H, m.y + 0.925 * H, shade(head, -0.3))
  }

  // brazos pegados a los costados y manos sobre el vientre (relieve)
  const armT = 0.05 * H
  for (const sd of [-1, 1]) {
    const sh = levelAt(0.55)
    const hip = levelAt(0.13)
    const s0 = sd * (sh.hw * wf * H - 0.012 * H)
    const s1 = sd * (hip.hw * wf * H - 0.01 * H)
    const f0 = 0.0
    const f1 = 0.07 * H
    const P0 = W(s0, f0, 0.55 * H)
    const P1 = W(s1, f1, 0.14 * H)
    p.beam([-P0.z, P0.x, P0.y], [-P1.z, P1.x, P1.y], armT, armT * 0.8, shade(tuff, -0.3))
    // antebrazo y mano hacia el ombligo
    const fr = hip.fr * H
    const P2 = W(sd * hip.hw * wf * H * 0.62, fr * 0.9, 0.125 * H)
    const P3 = W(sd * 0.04 * H, fr * 0.95, 0.11 * H)
    // (relieve muy bajo y del color de la piedra: si no, salían como barras pegadas a la tripa)
    p.beam([-P1.z, P1.x, P1.y], [-P2.z, P2.x, P2.y], armT * 0.6, armT * 0.8, shade(tuff, -0.2))
    p.beam([-P2.z, P2.x, P2.y], [-P3.z, P3.x, P3.y], armT * 0.5, armT * 0.7, shade(tuff, -0.2))
  }

  // pukao: cilindro de escoria roja, algo abombado, sobre la coronilla
  if (m.pukao) {
    const r = 0.6 * 2 * hh
    const hp = 0.24 * H
    const ca = m.a + 0.01 * H * Fa
    const cc = m.c + 0.01 * H * Fc
    p.lathe(ca, cc, [
      [r * 0.86, m.y + H - 0.04],
      [r * 0.98, m.y + H + hp * 0.25],
      [r, m.y + H + hp * 0.6],
      [r * 0.93, m.y + H + hp * 0.92],
      [r * 0.7, m.y + H + hp],
    ], PUKAO_RED, 14)
    solids.cyl(ca, cc, r, m.y + H, m.y + H + hp)
  }

  solids.cyl(m.a, m.c, 0.25 * wf * H, m.y, m.y + 0.62 * H)
  solids.cyl(m.a + 0.01 * H * Fa, m.c + 0.01 * H * Fc, 0.17 * hwf * H, m.y + 0.62 * H, m.y + H)
}

// ---------------------------------------------------------------------------
// El ahu
// ---------------------------------------------------------------------------

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (a: number, c: number) => ground(a, c) ?? 0

  // cota de la plataforma: por encima del suelo de delante y del de detrás
  // (la media a lo largo: el relieve es de 5 m y no conviene que un pico lo levante entero)
  let gFront = 0
  let gBack = 0
  let nS = 0
  for (let a = CORE_A0; a <= CORE_A1; a += 5) {
    gFront += g(a, FRONT_C)
    gBack += g(a, BACK_C)
    nS++
  }
  const T = Math.max(gFront / nS + 1.2, gBack / nS + 0.6)

  // cuerpo central: tramos de 4,5 m con el muro trasero de piedra y el frente de losas
  const SEG = 4.5
  const nSeg = Math.ceil((CORE_A1 - CORE_A0) / SEG)
  for (let k = 0; k < nSeg; k++) {
    const a0 = CORE_A0 + k * SEG
    const a1 = Math.min(CORE_A1, a0 + SEG)
    const gMin = Math.min(g(a0, BACK_C), g(a1, BACK_C), g(a0, FRONT_C), g(a1, FRONT_C), g((a0 + a1) / 2, 0)) - 1
    const tone = (hash(k) - 0.5) * 1.2
    // muro trasero hacia el mar (dos hiladas de piedra)
    p.box(a0, a1, BACK_C - 1.2, BACK_C, gMin, (gMin + T) / 2, shade(BASALT_DARK, tone), false)
    p.box(a0, a1, BACK_C - 1.2, BACK_C, (gMin + T) / 2, T, shade(BASALT, -tone), false)
    // relleno con la grava encima
    p.box(a0, a1, FRONT_C + 0.6, BACK_C - 1.2, gMin, T - 0.02, shade(GRAVEL, tone * 0.4))
    // frente de losas talladas
    p.box(a0, a1, FRONT_C, FRONT_C + 0.6, T - 0.85, T + 0.05, shade(SLAB, (hash(k + 50) - 0.5) * 1.4))
    p.box(a0, a1, FRONT_C, FRONT_C + 0.6, gMin, T - 0.85, shade(BASALT_DARK, tone), false)
    // remate del muro trasero
    p.box(a0, a1, BACK_C - 1.2, BACK_C, T - 0.02, T + 0.05, shade(BASALT, tone * 0.5))
    // rampa de cantos sueltos hacia tierra
    ramp(p, g, a0, a1, FRONT_C, T - 0.85, RAMP_C, shade(BASALT_DARK, tone * 0.6))
    solids.box(a0, a1, FRONT_C, BACK_C, gMin, T)
  }
  // testeros del cuerpo central
  for (const [a0, a1] of [[CORE_A0 - 0.8, CORE_A0], [CORE_A1, CORE_A1 + 0.8]]) {
    const gMin = Math.min(g(a0, BACK_C), g(a0, FRONT_C)) - 1
    p.box(a0, a1, FRONT_C, BACK_C, gMin, T - 0.3, BASALT_DARK)
  }

  // alas bajas a los dos lados
  for (const [w0, w1] of [[WING_A0, CORE_A0 - 0.8], [CORE_A1 + 0.8, WING_A1]]) {
    const n = Math.ceil((w1 - w0) / 6)
    for (let k = 0; k < n; k++) {
      const a0 = w0 + ((w1 - w0) * k) / n
      const a1 = w0 + ((w1 - w0) * (k + 1)) / n
      const cs = [RAMP_C + 3, WING_BACK_C]
      const gs = [g(a0, cs[0]), g(a1, cs[0]), g(a0, cs[1]), g(a1, cs[1])]
      // más bajas hacia los extremos
      const far = Math.min(1, Math.abs((a0 + a1) / 2) / Math.max(Math.abs(w0), Math.abs(w1)))
      const top = Math.max(...gs) + 0.9 - 0.4 * far
      const tone = (hash(k + 200 + w0) - 0.5) * 1.2
      p.box(a0, a1, cs[0], cs[1], Math.min(...gs) - 1, top, shade(BASALT, tone))
      ramp(p, g, a0, a1, cs[0], top - 0.1, RAMP_C, shade(BASALT_DARK, tone * 0.5))
      solids.box(a0, a1, cs[0], cs[1], Math.min(...gs) - 1, top)
    }
  }

  // los 15 moáis sobre sus pedestales, mirando tierra adentro (−c)
  const px0 = (MOAI_PX[0] + MOAI_PX[MOAI_PX.length - 1]) / 2
  const kpx = ROW_LEN / (MOAI_PX[0] - MOAI_PX[MOAI_PX.length - 1])
  for (let i = 0; i < MOAI_PX.length; i++) {
    const a = ROW_A - (MOAI_PX[i] - px0) * kpx
    const H = MOAI_H[i]
    const W = MOAI_W[i]
    const c = 0
    // pedestal de losas
    const hw = 0.25 * (W / 0.556) * H + 0.3
    const pf = 0.2 * H + 0.35
    const pb = 0.17 * H + 0.3
    const ped = 0.35
    p.box(a - hw, a + hw, c - pf, c + pb, T - 0.05, T + ped * 0.55, shade(PEDESTAL, (hash(i + 90) - 0.5) * 1.5))
    p.box(a - hw + 0.15, a + hw - 0.15, c - pf + 0.15, c + pb - 0.15, T + ped * 0.55, T + ped, shade(PEDESTAL, (hash(i + 91) - 0.5) * 1.5))
    solids.box(a - hw, a + hw, c - pf, c + pb, T, T + ped)
    const tone = (hash(i + 7) - 0.5) * 1.2
    moai(p, solids, { a, c, y: T + ped, dir: -Math.PI / 2, H, W, seed: i + 1, pukao: i === PUKAO }, shade(TUFF, tone), shade(TUFF_HEAD, tone + (hash(i + 3) - 0.5)))
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/** rampa de cantos: de (c0, y0) baja hasta el suelo en c1, entre a0 y a1 */
function ramp(p: Painter, g: (a: number, c: number) => number, a0: number, a1: number, c0: number, y0: number, c1: number, col: Color): void {
  const gA = g(a0, c1) - 0.15
  const gB = g(a1, c1) - 0.15
  if (y0 <= Math.max(gA, gB) + 0.05) return
  const A = p.P(a0, c0, y0)
  const B = p.P(a1, c0, y0)
  const C = p.P(a1, c1, gB)
  const D = p.P(a0, c1, gA)
  const low = Math.min(gA, gB) - 1
  const inside = p.P((a0 + a1) / 2, (c0 + c1) / 2, low)
  p.quad(A, B, C, D, col, inside)
  // costados (triángulos) hasta debajo del suelo
  const A0 = p.P(a0, c0, low)
  const B0 = p.P(a1, c0, low)
  const C0 = p.P(a1, c1, low)
  const D0 = p.P(a0, c1, low)
  p.quad(A, D, D0, A0, col, p.P((a0 + a1) / 2 + 1, (c0 + c1) / 2, low + 0.5))
  p.quad(B, C, C0, B0, col, p.P((a0 + a1) / 2 - 1, (c0 + c1) / 2, low + 0.5))
}

export const RAPA_NUI_TONGARIKI: LandmarkDef = {
  id: 'ahu-tongariki',
  lat: CENTRE[0],
  lon: CENTRE[1],
  // a = a lo largo del ahu, rumbo 31°
  yaw: -AXIS,
  replaces: 40,
  // el ahu entero con las alas y la rampa (para lo que haya de OSM encima)
  zone: (lat, lon) => {
    const k = Math.PI / 180
    const n = (lat - CENTRE[0]) * 110574
    const e = (lon - CENTRE[1]) * 111320 * Math.cos(CENTRE[0] * k)
    const a = n * Math.cos(AXIS * k) + e * Math.sin(AXIS * k)
    const c = -n * Math.sin(AXIS * k) + e * Math.cos(AXIS * k)
    return a > WING_A0 - 4 && a < WING_A1 + 4 && c > RAMP_C - 5 && c < BACK_C + 4
  },
  extent: 125,
  build,
}
