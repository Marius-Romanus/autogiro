// Catedral de San Antolín de Palencia, «la Bella Desconocida» (gótica, 1321–1516, sobre la cripta
// visigoda y románica): una iglesia muy larga de piedra caliza clara, casi blanca, con tres naves,
// capillas entre los contrafuertes, arbotantes sobre las naves bajas, el crucero, la cabecera con
// girola de capillas radiales y sus tejados de plomo, y al sur, entre las puertas del Obispo y de los
// Novios, la torre maciza y cuadrada (románico-gótica, muy sobria) rematada en pináculos y una
// espadaña. Al suroeste, el claustro con sus crujías de teja y el patio.
//
// En OpenStreetMap: la catedral es la relación 1259296 (building=cathedral, multipolígono: contorno
// vía 83951678, que abarca el claustro, y el patio del claustro, vía 1380114662). El juego dibujaba
// un bloque. Se quita solo eso (`zone`: lo que tiene el centro dentro del contorno).
//
// Planta: esas vías y la ortofoto PNOA, en metros desde (LAT, LON) con el modelo girado al eje de la
// iglesia: `a` hacia los pies (rumbo 240,2°, de ahí `yaw`) y `c` hacia el norte-noroeste (rumbo
// 330,2°). Del contorno: fachada de los pies en a ≈ 47–49; muro norte de las capillas en c = 27,8;
// muro sur en c = −28,6 (al este del claustro); la girola, un arco de radio ~21,5 m con centro en
// (−50, 0), hasta a = −70,9; la torre sale al sur entre a = −25,7 y −36 hasta c = −35,9; el cuerpo de
// la puerta de los Novios, de a = −36 a −44,3; el claustro, de a = −2,6 a 39,6 (con el ala de los pies
// hasta 51,7) y hasta c = −60, con el patio de 25,8 m de lado. De la ortofoto (corrigiendo lo que se
// desplaza lo alto, ~0,18 m por metro de altura hacia los pies): nave central de ~14 m entre los
// muros altos, naves bajas de ~10 m con arbotantes cada ~10 m, capillas de ~10 m al norte, el
// crucero entre a ≈ −20 y −4 sin salir de las capillas, el ábside con su tejado de teja hasta a ≈ −55.
//
// Medidas (es.wikipedia.org/wiki/Catedral_de_San_Antolín_de_Palencia): 130 m de largo, 50 m de ancho
// en el crucero; torre de 55 m, al sur, entre dos puertas; tres naves de nueve tramos con el del
// falso crucero; girola de cinco tramos con cuatro capillas hexagonales y la central ochavada.
// El resto, medido en las fotos de Wikimedia Commons «Palencia Cathedral 2023 - Tower», «Torre y dos
// puertas Palencia», «Exterior Catedral Palencia1» y «Exterior de la cabecera de la Catedral de
// Palencia» (con la torre de 55 m de escala): cuerpo de la torre hasta ~43 m con contrafuertes en las
// esquinas que se retranquean a ~25 y ~34 m, antepecho con ocho pináculos hasta ~48 y la espadaña de
// la campana con su remate hasta 55; frente del crucero (puerta del Obispo) hasta ~28 m; cuerpo de la
// puerta de los Novios hasta ~20 m con su alero de teja; capillas hasta ~14 m; naves bajas hasta ~20;
// muros altos hasta ~30 y la cumbrera de la nave hasta ~37; el claustro, hasta ~10 m.
// Colores pálidos de partida (el sol del juego satura los tonos cálidos).

import { Color, type Material } from 'three'
import { circle, meshOf, Painter, rgb, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 42.0113256
const LON = -4.5373261
const BEARING = 240.2 // rumbo de `a` (hacia los pies)

// --- colores ------------------------------------------------------------------------------------
const STONE = rgb(0xeee9dc) // caliza clara de Palencia, casi blanca
const STONE_SH = rgb(0xe2dccd)
const STONE_DK = rgb(0xd2cbba)
const ROOF = rgb(0xd9c3b6) // teja
const ROOF_DK = rgb(0xcfb8aa)
const LEAD = rgb(0xbcc0c2) // plomo de las naves bajas y la girola
const DARK = rgb(0x2d2a26)
const SLATE = rgb(0x6e7377) // pizarra de la capilla de los pies

// --- planta (modelo: a hacia los pies, c hacia el norte-noroeste) ---------------------------------

/** contorno de la vía 83951678 en el modelo */
const OUTLINE: P2[] = [[-47.6, -24.0], [-46.0, -24.1], [-43.9, -24.4], [-43.5, -24.3], [-43.8, -31.1], [-45.9, -30.9], [-46.3, -32.8], [-44.2, -33.2], [-44.3, -33.5], [-37.3, -34.5], [-36.0, -35.4], [-25.7, -35.9], [-24.5, -32.5], [-21.0, -30.7], [-15.3, -28.5], [-15.2, -28.6], [-6.1, -28.6], [-5.1, -29.7], [-2.4, -29.8], [-2.8, -60.1], [20.5, -60.3], [22.0, -60.2], [39.6, -59.7], [39.6, -51.7], [39.6, -45.7], [51.6, -45.4], [51.7, -43.6], [51.9, -25.4], [49.0, -25.3], [49.0, -16.1], [47.0, -16.1], [47.2, -7.9], [49.1, -8.3], [49.1, -6.0], [48.0, -5.9], [47.1, -4.8], [47.1, -4.5], [47.7, -4.5], [47.7, -3.4], [47.4, -3.3], [47.7, 2.0], [47.1, 2.0], [47.1, 2.4], [48.0, 3.3], [49.1, 3.4], [49.1, 4.2], [53.8, 4.6], [56.2, 7.4], [56.2, 11.5], [53.6, 14.3], [53.3, 14.3], [50.9, 19.4], [47.2, 27.0], [46.7, 27.7], [-3.5, 27.8], [-16.7, 27.8], [-18.0, 27.2], [-31.8, 27.1], [-34.8, 25.4], [-35.9, 24.4], [-36.5, 23.0], [-39.8, 23.3], [-40.3, 25.1], [-41.8, 25.4], [-45.8, 24.5], [-46.7, 24.5], [-54.9, 21.3], [-58.8, 18.7], [-63.5, 15.6], [-66.2, 12.2], [-70.7, 1.8], [-70.9, -1.3], [-68.8, -6.4], [-67.1, -10.8], [-66.8, -12.0], [-64.3, -15.4], [-58.1, -19.9], [-56.0, -21.5], [-53.8, -22.2], [-51.2, -23.1]]

const A_W = 47.5 // fachada de los pies
const A_APSE = -48 // centro del ábside y de la girola
const NAVE = 7 // medio ancho de la nave central (muros altos)
const AISLE = 17 // muros de fuera de las naves bajas (±c)
const C_N = 27.8 // muro norte de las capillas
const C_S = -28.6 // muro sur de las capillas (al este del claustro)
const C_SW = -21 // muro sur de la iglesia junto al claustro
const TR: P2 = [-20, -4] // crucero (a)
const BAYS_W = [A_W, 37.3, 27.1, 16.9, 6.7, TR[1]] // tramos de los pies
const BAYS_E = [TR[0], -29.3, -38.6, A_APSE] // tramos de la cabecera
const TOWER = { a0: -36.6, a1: -25.1, c0: -35.9, c1: -25.4 }

// alturas sobre el suelo
const H_CH = 14 // capillas
const H_AI = 20 // naves bajas
const H_N = 30 // muros altos
const H_RIDGE = 37 // cumbrera de la nave
const H_CL = 9.5 // claustro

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

/** arco apuntado (de dos centros en los arranques): de u0 a u1, de y0 a la clave y1 */
function pointed(u0: number, u1: number, y0: number, y1: number, n = 5): P2[] {
  const w = u1 - u0
  const ys = Math.max(y0 + 0.1, y1 - w * 0.87)
  const k = (y1 - ys) / Math.sin(Math.PI / 3)
  const out: P2[] = [[u0, y0], [u1, y0]]
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (Math.PI / 3)
    out.push([u0 + w * Math.cos(t), ys + k * Math.sin(t)])
  }
  for (let i = n - 1; i >= 0; i--) {
    const t = (i / n) * (Math.PI / 3)
    out.push([u1 - w * Math.cos(t), ys + k * Math.sin(t)])
  }
  return out
}

/** arco de medio punto */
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
  readonly y0: number

  constructor(ground: GroundFn) {
    this.ground = ground
    // el suelo de la plaza de la Inmaculada, al sur
    this.y0 = ground(-30, -50) ?? 0
  }

  Y(h: number): number {
    return this.y0 + h
  }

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
  holeA(a: number, s: number, outline: P2[], col = DARK, out = 0): void {
    const t0 = (s > 0 ? -0.14 : -0.05) - s * out
    const t1 = (s > 0 ? 0.05 : 0.14) - s * out
    this.p.slab(a, 0, Math.PI / 2, outline.map(([u, h]): P2 => [u, this.Y(h)]), [], t0, t1, col)
  }

  /** hueco en un muro de `c` constante que mira a +c (s = 1) o −c (s = −1); silueta [a, h] */
  holeC(c: number, s: number, outline: P2[], col = DARK, out = 0): void {
    const t0 = (s > 0 ? -0.05 : -0.14) + s * out
    const t1 = (s > 0 ? 0.14 : 0.05) + s * out
    this.p.slab(0, c, 0, outline.map(([u, h]): P2 => [u, this.Y(h)]), [], t0, t1, col)
  }

  /** tejado a dos aguas a lo largo de `a` (cumbrera en c = cr), con los hastiales cerrados */
  gableA(a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, col: Color, ends: Color | null = STONE): void {
    const p = this.p
    const cr = (c0 + c1) / 2
    const y0 = this.Y(h0)
    const y1 = this.Y(h1)
    const inside = p.P((a0 + a1) / 2, cr, y0)
    p.quad(p.P(a0, c0, y0), p.P(a1, c0, y0), p.P(a1, cr, y1), p.P(a0, cr, y1), col, inside)
    p.quad(p.P(a0, c1, y0), p.P(a1, c1, y0), p.P(a1, cr, y1), p.P(a0, cr, y1), col, inside)
    if (ends) {
      p.quad(p.P(a0, c0, y0), p.P(a0, c1, y0), p.P(a0, cr, y1), p.P(a0, cr, y1), ends, p.P(a0 + 1, cr, y0))
      p.quad(p.P(a1, c0, y0), p.P(a1, c1, y0), p.P(a1, cr, y1), p.P(a1, cr, y1), ends, p.P(a1 - 1, cr, y0))
    }
  }

  /** tejado de una vertiente a lo largo de `a`: de `hLow` en c = cLow a `hHigh` en c = cHigh */
  shedA(a0: number, a1: number, cLow: number, cHigh: number, hLow: number, hHigh: number, col: Color): void {
    const p = this.p
    const yl = this.Y(hLow)
    const yh = this.Y(hHigh)
    p.quad(p.P(a0, cLow, yl), p.P(a1, cLow, yl), p.P(a1, cHigh, yh), p.P(a0, cHigh, yh), col, p.P((a0 + a1) / 2, (cLow + cHigh) / 2, yl - 1))
    // costados triangulares
    for (const a of [a0, a1]) p.quad(p.P(a, cLow, yl), p.P(a, cHigh, yl), p.P(a, cHigh, yh), p.P(a, cHigh, yh), STONE_SH, p.P(a + (a === a0 ? 1 : -1), (cLow + cHigh) / 2, yl))
  }

  /** pináculo gótico: base cuadrada y aguja */
  pinnacle(a: number, c: number, h: number, s = 1): void {
    const p = this.p
    p.box(a - 0.4 * s, a + 0.4 * s, c - 0.4 * s, c + 0.4 * s, this.Y(h), this.Y(h + 1.4 * s), STONE_SH)
    p.spire(rectC(a, c, 0.45 * s), this.Y(h + 1.4 * s), this.Y(h + 3.6 * s), STONE)
  }

  /** arbotante: del pilar de fuera (a, cOut) al muro alto (a, cIn) */
  flyer(a: number, cOut: number, cIn: number, hOut: number, hIn: number): void {
    const p = this.p
    p.beam([a, cOut, this.Y(hOut)], [a, cIn, this.Y(hIn)], 0.7, 0.9, STONE_SH)
    this.pinnacle(a, cOut, hOut - 0.3, 1.1)
  }

  /** antepecho calado (balaustrada gótica) de (a0, c0) a (a1, c1) sobre `h` */
  parapet(a0: number, c0: number, a1: number, c1: number, h: number, tall = 1.1, col = STONE): void {
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 0.8) return
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const y0 = this.Y(h)
    const y1 = this.Y(h + tall)
    const holes: P2[][] = []
    const n = Math.max(1, Math.floor(len / 1.1))
    const step = len / n
    for (let i = 0; i < n; i++) holes.push(squareHole(i * step + 0.2, (i + 1) * step - 0.2, y0 + 0.3, y1 - 0.25))
    this.p.slab(a0, c0, dir, [[0, y0], [len, y0], [len, y1], [0, y1]], holes, -0.14, 0.14, col)
  }
}

function rectC(a: number, c: number, r: number): P2[] {
  return rect(a - r, a + r, c - r, c + r)
}

// --- nave central, ábside y crucero -------------------------------------------------------------

function nave(k: Catedral): void {
  const p = k.p
  // muros altos de la nave, de los pies al ábside
  k.walls(rect(A_APSE, A_W, -NAVE, NAVE), H_N, STONE, null)
  k.box(A_APSE, A_W + 0.3, -NAVE - 0.4, NAVE + 0.4, H_N - 0.8, H_N, STONE_SH, false)
  k.gableA(A_APSE, A_W, -NAVE - 0.5, NAVE + 0.5, H_N, H_RIDGE, ROOF)
  // ventanales de la nave alta, uno por tramo
  for (const bays of [BAYS_W, BAYS_E]) {
    for (let i = 0; i + 1 < bays.length; i++) {
      const am = (bays[i] + bays[i + 1]) / 2
      for (const [c, s] of [[NAVE, 1], [-NAVE, -1]] as const) k.holeC(c, s, pointed(am - 1.7, am + 1.7, 21.5, 28.3))
    }
  }
  // ábside: medio ochavo de radio NAVE con ventanales y tejado cónico
  const n = 5
  const ring: P2[] = []
  for (let i = 0; i <= n; i++) {
    const t = Math.PI / 2 + (i / n) * Math.PI
    ring.push([A_APSE + NAVE * Math.cos(t), NAVE * Math.sin(t)])
  }
  k.walls(ring, H_N, STONE, null, false)
  p.spire(ring.map(([a, c]): P2 => [A_APSE + (a - A_APSE) * 1.06, c * 1.06]), k.Y(H_N), k.Y(H_RIDGE), ROOF, A_APSE, 0)
  for (let i = 0; i < n; i++) {
    const [a0, c0] = ring[i]
    const [a1, c1] = ring[i + 1]
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const len = Math.hypot(a1 - a0, c1 - c0)
    // el grueso a la derecha de `dir`, que aquí es hacia fuera
    p.slab(a0, c0, dir, pointed(len / 2 - 1.1, len / 2 + 1.1, k.Y(20.5), k.Y(28)), [], -0.05, 0.14, DARK)
    k.box(a0 - 0.5, a0 + 0.5, c0 - 0.5, c0 + 0.5, H_N - 0.3, H_N + 0.6, STONE_SH)
  }
  k.solids.box(A_APSE - NAVE, A_W, -NAVE, NAVE, 0, H_RIDGE - 2)
  // espadaña sobre la cabecera
  const ea = A_APSE - NAVE + 0.6
  p.slab(ea, -1.6, Math.PI / 2, [[0, k.Y(H_N + 1)], [3.2, k.Y(H_N + 1)], [3.2, k.Y(H_N + 4.2)], [1.6, k.Y(H_N + 5.4)], [0, k.Y(H_N + 4.2)]], [arched(0.9, 2.3, k.Y(H_N + 1.8), k.Y(H_N + 3.8))], -0.4, 0.4, STONE)
  // hastial de los pies con su rosetón
  k.holeA(A_W, 1, pointed(-2.4, 2.4, 19, 27.5))
  k.holeA(A_W, 1, circlePts(0, 32.2, 1.6, 16)) // rosetón del hastial
  p.box(A_W - 0.1, A_W + 0.2, -0.12, 0.12, k.Y(H_RIDGE - 0.3), k.Y(H_RIDGE + 2.4), STONE) // cruz
  p.box(A_W - 0.1, A_W + 0.2, -0.8, 0.8, k.Y(H_RIDGE + 1.4), k.Y(H_RIDGE + 1.65), STONE)
  k.holeA(A_W, 1, arched(-1.4, 1.4, 0.2, 5.5), STONE_DK) // portada clasicista de San Antolín
  k.box(A_W, A_W + 0.6, -2.2, 2.2, 5.5, 6.3, STONE_SH)
  p.slab(A_W + 0.3, 0, Math.PI / 2, [[-2.4, k.Y(6.3)], [2.4, k.Y(6.3)], [0, k.Y(7.6)]], [], -0.3, 0.3, STONE_SH)

  // crucero: brazos con tejado a cuatro aguas que no salen de las capillas
  const [ta0, ta1] = TR
  k.walls(rect(ta0, ta1, C_S, C_N), H_N - 2, STONE, null)
  k.box(ta0 - 0.4, ta1 + 0.4, C_S - 0.4, C_N + 0.4, H_N - 2.8, H_N - 2, STONE_SH, false)
  p.hip(ta0 - 0.3, ta1 + 0.3, C_S - 0.3, C_N + 0.3, k.Y(H_N - 2), k.Y(H_RIDGE - 0.5), (C_N - C_S) / 2 - 7, ROOF_DK)
  const am = (ta0 + ta1) / 2
  // frente sur: la puerta del Obispo (gran portada apuntada) y el ventanal
  k.box(ta0 + 1, ta1 - 1, C_S - 1.2, C_S, 0, 15.5, STONE_SH)
  k.holeC(C_S - 1.2, -1, pointed(am - 3.6, am + 3.6, 0.2, 13.5), STONE_DK)
  k.holeC(C_S - 1.2, -1, pointed(am - 1.6, am + 1.6, 0.2, 6.2), DARK, 0.12)
  k.holeC(C_S, -1, pointed(am - 2.2, am + 2.2, 17.5, 25.5))
  k.parapet(ta0, C_S - 0.2, ta1, C_S - 0.2, H_N - 2)
  for (const a of [ta0, ta1]) {
    k.box(a - 0.9, a + 0.9, C_S - 1.4, C_S, 0, H_N - 2, STONE_SH)
    k.pinnacle(a, C_S - 0.7, H_N - 2, 1.4)
  }
  // frente norte: la puerta de los Reyes
  k.holeC(C_N, 1, pointed(am - 3, am + 3, 0.2, 11), STONE_DK)
  k.holeC(C_N, 1, pointed(am - 1.4, am + 1.4, 0.2, 5.8), DARK, 0.12)
  k.holeC(C_N, 1, pointed(am - 2.2, am + 2.2, 17.5, 25.5))
  k.parapet(ta0, C_N + 0.2, ta1, C_N + 0.2, H_N - 2)
  for (const a of [ta0, ta1]) k.pinnacle(a, C_N + 0.3, H_N - 2, 1.3)
}

// --- naves bajas, capillas y arbotantes ----------------------------------------------------------

function aisles(k: Catedral): void {
  const parts: Array<[number, number]> = [[TR[1], A_W], [A_APSE, TR[0]]]
  for (const [a0, a1] of parts) {
    for (const s of [-1, 1]) {
      const cIn = s * NAVE
      const cOut = s * AISLE
      // nave baja con tejado de plomo de una vertiente
      k.walls(rect(a0, a1, Math.min(cIn, cOut), Math.max(cIn, cOut)), H_AI, STONE, null)
      k.shedA(a0, a1, cOut + s * 0.3, cIn, H_AI, H_AI + 2.6, LEAD)
    }
  }
  // capillas del norte (teja), de los pies a la cabecera
  for (const [a0, a1] of parts) {
    k.walls(rect(a0, a1, AISLE, C_N), H_CH, STONE, null)
    k.shedA(a0, a1, C_N + 0.4, AISLE, H_CH, H_CH + 3, ROOF)
    k.parapet(a0, C_N + 0.25, a1, C_N + 0.25, H_CH - 0.4, 1.0)
  }
  // capillas del sur: junto al claustro (pies) y hasta la torre (cabecera)
  k.walls(rect(TR[1], A_W, C_SW, -AISLE), H_CH + 2, STONE, null)
  k.shedA(TR[1], A_W, C_SW - 0.4, -AISLE, H_CH + 2, H_CH + 4.5, ROOF)
  k.walls(rect(TOWER.a1, TR[0], C_S, -AISLE), H_CH, STONE, null)
  k.shedA(TOWER.a1, TR[0], C_S - 0.4, -AISLE, H_CH, H_CH + 3, ROOF)
  k.parapet(TOWER.a1, C_S - 0.25, TR[0], C_S - 0.25, H_CH - 0.4, 1.0)
  k.walls(rect(A_APSE, TOWER.a0, -AISLE - 4, -AISLE), H_CH, STONE, null)
  k.shedA(A_APSE, -44.3, -AISLE - 4.4, -AISLE, H_CH, H_CH + 2, ROOF)

  // contrafuertes con pináculos, arbotantes y ventanas, por tramos
  for (const bays of [BAYS_W, BAYS_E]) {
    for (let i = 0; i < bays.length; i++) {
      const a = bays[i]
      const inner = i > 0 && i < bays.length - 1
      if (inner) {
        for (const s of [-1, 1]) {
          k.flyer(a, s * (AISLE - 0.6), s * NAVE, H_AI + 3.6, H_N - 3)
          k.box(a - 0.7, a + 0.7, s > 0 ? AISLE - 1.2 : -AISLE, s > 0 ? AISLE : -AISLE + 1.2, H_AI, H_AI + 3.3, STONE_SH)
        }
        // contrafuertes de las capillas del norte
        k.box(a - 0.8, a + 0.8, C_N, C_N + 1.1, 0, H_CH - 0.6, STONE_SH)
        k.pinnacle(a, C_N + 0.55, H_CH - 0.6, 1.0)
      }
      if (i + 1 < bays.length) {
        const am = (a + bays[i + 1]) / 2
        k.holeC(C_N, 1, pointed(am - 1.6, am + 1.6, 4.5, 11.8))
        k.holeC(AISLE, 1, pointed(am - 1.3, am + 1.3, 15, 19))
        k.holeC(-AISLE, -1, pointed(am - 1.3, am + 1.3, 15, 19))
        if (bays === BAYS_W) k.holeC(C_SW, -1, pointed(am - 1.4, am + 1.4, 10.5, 15.2))
      }
    }
  }
  for (const s of [-1, 1]) k.solids.box(A_APSE, A_W, s > 0 ? NAVE : -AISLE, s > 0 ? C_N : -NAVE, 0, H_AI + 2)
}

// --- girola -------------------------------------------------------------------------------------

function girola(k: Catedral): void {
  const p = k.p
  // capillas radiales: lo del contorno de OSM al este de la cabecera, con su antepecho
  const ring: P2[] = [[-44, AISLE + 7.5], ...OUTLINE.filter(([a, c]) => a < -46 && Math.abs(c) < 25.5), [-44, -AISLE - 7]]
  k.walls(ring, 15, STONE, LEAD)
  for (let i = 1; i + 2 < ring.length; i++) {
    const [a0, c0] = ring[i]
    const [a1, c1] = ring[i + 1]
    if (Math.hypot(a1 - a0, c1 - c0) < 3) continue
    k.parapet(a0, c0, a1, c1, 15, 1.0)
    // ventanal de la capilla
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const len = Math.hypot(a1 - a0, c1 - c0)
    // el grueso a la derecha de `dir`; el contorno va en sentido horario visto desde arriba
    p.slab(a0, c0, dir, pointed(len / 2 - 1.2, len / 2 + 1.2, k.Y(4), k.Y(11.5)), [], -0.14, 0.05, DARK)
    k.pinnacle(a0, c0, 15, 1.1)
  }
  // deambulatorio: medio ochavo más alto con tejado de plomo
  const R = AISLE
  const amb: P2[] = []
  for (let i = 0; i <= 7; i++) {
    const t = Math.PI / 2 + (i / 7) * Math.PI
    amb.push([A_APSE + R * Math.cos(t), R * Math.sin(t)])
  }
  k.walls(amb, H_AI, STONE, null, false)
  p.frustum(amb, amb.map(([a, c]): P2 => [A_APSE + (a - A_APSE) * 0.45, c * 0.45]), k.Y(H_AI), k.Y(H_AI + 3), LEAD, false)
  // arbotantes de la girola
  for (let i = 1; i < 7; i++) {
    const t = Math.PI / 2 + (i / 7) * Math.PI
    const ca = Math.cos(t)
    const cc = Math.sin(t)
    const out: [number, number, number] = [A_APSE + (R + 2.5) * ca, (R + 2.5) * cc, k.Y(19)]
    const inn: [number, number, number] = [A_APSE + (NAVE + 0.3) * ca, (NAVE + 0.3) * cc, k.Y(H_N - 3)]
    p.beam(out, inn, 0.6, 0.8, STONE_SH)
    p.box(out[0] - 0.6, out[0] + 0.6, out[1] - 0.6, out[1] + 0.6, k.Y(15), out[2] + 0.3, STONE_SH)
    k.pinnacle(out[0], out[1], 19, 1.1)
  }
  k.solids.cyl(A_APSE, 0, R, 0, H_AI + 2)
  k.solids.cyl(A_APSE - 6, 0, 16, 0, 15)
}

// --- torre y puerta de los Novios ---------------------------------------------------------------

function tower(k: Catedral): void {
  const p = k.p
  const { a0, a1, c0, c1 } = TOWER
  const A = (a0 + a1) / 2
  const C = (c0 + c1) / 2
  const H = 43
  k.walls(rect(a0, a1, c0, c1), H, STONE, STONE_SH)
  // contrafuertes en las esquinas de fuera, con retranqueos
  for (const a of [a0, a1]) {
    const out = a === a0 ? -1 : 1
    for (const [h0, h1, d] of [[0, 25, 1.8], [25, 34, 1.2], [34, H - 0.5, 0.7]]) {
      k.box(a === a0 ? a0 : a1 - 2.5, a === a0 ? a0 + 2.5 : a1, c0 - d, c0, h0, h1, STONE_SH)
      k.box(Math.min(a, a + out * d), Math.max(a, a + out * d), c0 - d, c0 + 2.5, h0, h1, STONE_SH)
    }
  }
  // impostas
  for (const h of [25, 34]) k.box(a0 - 0.25, a1 + 0.25, c0 - 0.25, c1, h - 0.4, h, STONE_SH, true)
  k.box(a0 - 0.5, a1 + 0.5, c0 - 0.5, c1 + 0.5, H - 0.6, H + 0.3, STONE_SH, true)
  // huecos: ventanal de las campanas, reloj, balcón y ventanitas
  k.holeC(c0, -1, arched(A - 1.4, A + 1.4, 35.5, 40.5))
  k.holeA(a1, 1, arched(C - 1.0, C + 1.0, 36, 40))
  k.holeA(a0, -1, arched(C - 1.0, C + 1.0, 36, 40))
  p.slab(A, c0 - 0.05, 0, circlePts(0, 29.5, 1.25, 16).map(([u, h]): P2 => [u, k.Y(h)]), [], -0.12, 0.05, rgb(0xf4f2ec)) // reloj
  k.holeC(c0, -1, squareHole(A - 0.75, A + 0.75, 7.5, 10))
  k.holeC(c0, -1, arched(A - 0.45, A + 0.45, 3.5, 5.6))
  k.holeC(c0, -1, squareHole(A - 0.3, A + 0.3, 20, 20.8))
  // antepecho con ocho pináculos
  const B = 0.25
  k.parapet(a0 - B, c0 - B, a1 + B, c0 - B, H + 0.3, 1.2)
  k.parapet(a1 + B, c0 - B, a1 + B, c1 + B, H + 0.3, 1.2)
  k.parapet(a1 + B, c1 + B, a0 - B, c1 + B, H + 0.3, 1.2)
  k.parapet(a0 - B, c1 + B, a0 - B, c0 - B, H + 0.3, 1.2)
  for (const [sa, sc] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const a = A + sa * ((a1 - a0) / 2)
    const c = C + sc * ((c1 - c0) / 2)
    k.pinnacle(a, c, H + 0.3, sa && sc ? 1.6 : 1.25)
  }
  // espadaña de la campana grande, con su remate de otra campana y pináculos
  const ew = 4.4
  // (la espadaña: un cuerpo hueco de ~4,4 × 2,4 m con arcos en sus cuatro caras)
  p.slab(A + 1.2, C - ew / 2, Math.PI / 2, [[0, k.Y(H + 0.3)], [ew, k.Y(H + 0.3)], [ew, k.Y(H + 8.8)], [0, k.Y(H + 8.8)]], [arched(1.0, ew - 1.0, k.Y(H + 1.5), k.Y(H + 6.8))], 0, 0.6, STONE)
  p.slab(A - 0.6, C - ew / 2, Math.PI / 2, [[0, k.Y(H + 0.3)], [ew, k.Y(H + 0.3)], [ew, k.Y(H + 8.8)], [0, k.Y(H + 8.8)]], [arched(1.0, ew - 1.0, k.Y(H + 1.5), k.Y(H + 6.8))], 0, 0.6, STONE)
  for (const c of [C - ew / 2, C + ew / 2 - 0.6]) p.slab(A - 1.2, c, 0, [[0, k.Y(H + 0.3)], [2.4, k.Y(H + 0.3)], [2.4, k.Y(H + 8.8)], [0, k.Y(H + 8.8)]], [arched(0.6, 1.8, k.Y(H + 2), k.Y(H + 6))], 0, 0.6, STONE)
  k.box(A - 1.5, A + 1.5, C - ew / 2 - 0.3, C + ew / 2 + 0.3, H + 8.8, H + 9.4, STONE_SH)
  p.lathe(A, C, [[0.55, k.Y(H + 2.2)], [0.75, k.Y(H + 3.8)], [0.3, k.Y(H + 4.4)], [0, k.Y(H + 4.5)]], rgb(0x5a5043), 10) // campana
  // remate: espadañita con su campana
  p.slab(A, C - 1.1, 0, [[-0.4, k.Y(H + 9.4)], [0.4, k.Y(H + 9.4)], [0.4, k.Y(H + 11.6)], [0, k.Y(H + 12.2)], [-0.4, k.Y(H + 11.6)]], [], 0, 2.2, STONE)
  k.holeA(A + 0.4, 1, arched(C - 0.45, C + 0.45, H + 9.9, H + 11.2))
  k.holeA(A - 0.4, -1, arched(C - 0.45, C + 0.45, H + 9.9, H + 11.2))
  for (const [da, dc] of [[-1.2, -2.5], [1.2, -2.5], [-1.2, 2.5], [1.2, 2.5]]) k.pinnacle(A + da, C + dc, H + 9.4, 1.0)
  p.box(A - 0.05, A + 0.05, C - 0.05, C + 0.05, k.Y(H + 12.2), k.Y(H + 12.8), DARK)
  k.solids.box(a0, a1, c0, c1, 0, H + 1.5)
  k.solids.box(A - 1.5, A + 1.5, C - ew / 2, C + ew / 2, H, H + 9.4)

  // cuerpo de la puerta de los Novios, con su alero de teja
  const na0 = -44.3
  const na1 = a0
  const nc0 = -34.5
  k.walls(rect(na0, na1, nc0, -AISLE - 4), 19.5, STONE, null)
  k.box(na0 - 0.4, na1, nc0 - 0.5, -AISLE - 4, 18.8, 19.6, STONE_DK, false)
  p.hip(na0 - 0.6, na1, nc0 - 0.9, -AISLE - 3.5, k.Y(19.6), k.Y(22.2), 0, ROOF)
  const nm = (na0 + na1) / 2
  k.holeC(nc0, -1, pointed(nm - 2.6, nm + 2.6, 0.2, 11.5), STONE_DK)
  k.holeC(nc0, -1, pointed(nm - 1.5, nm + 1.5, 0.2, 6.2), DARK, 0.12)
  k.box(nm - 3.6, nm - 3.0, nc0 - 0.6, nc0, 0, 15.5, STONE_SH)
  k.box(nm + 3.0, nm + 3.6, nc0 - 0.6, nc0, 0, 15.5, STONE_SH)
}

function circlePts(u: number, h: number, r: number, n: number): P2[] {
  const out: P2[] = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    out.push([u + r * Math.cos(t), h + r * Math.sin(t)])
  }
  return out
}

// --- claustro y fachada de los pies -------------------------------------------------------------

function cloister(k: Catedral): void {
  const p = k.p
  // patio: a 5,4…31,3, c −51,6…−25,8; crujías alrededor hasta el contorno
  const pa0 = 5.4
  const pa1 = 31.3
  const pc0 = -51.6
  const pc1 = -25.8
  const wings: Array<[number, number, number, number]> = [
    [-2.6, pa0, -60.1, C_SW], // levante
    [pa1, 39.6, -59.8, C_SW], // poniente
    [pa0, pa1, -60.2, pc0], // mediodía
    [pa0, pa1, pc1, C_SW], // la que arrima a la iglesia
  ]
  for (const [a0, a1, c0, c1] of wings) k.walls(rect(a0, a1, c0, c1), H_CL, STONE, null)
  // tejados a dos aguas de las crujías
  k.gableA(-2.6, pa0 + 0.2, -60.4, C_SW, H_CL, H_CL + 0, ROOF, null)
  const hipW = (a0: number, a1: number, c0: number, c1: number) => p.hip(a0, a1, c0, c1, k.Y(H_CL), k.Y(H_CL + 3), (c1 - c0) / 2 - (a1 - a0) / 2, ROOF)
  hipW(-3, pa0 + 0.3, -60.5, C_SW)
  hipW(pa1 - 0.3, 39.9, -60.2, C_SW)
  p.quad(p.P(pa0, pc0 + 0.3, k.Y(H_CL)), p.P(pa1, pc0 + 0.3, k.Y(H_CL)), p.P(pa1, -56, k.Y(H_CL + 3)), p.P(pa0, -56, k.Y(H_CL + 3)), ROOF, p.P(18, -56, k.Y(H_CL)))
  p.quad(p.P(pa0, -60.5, k.Y(H_CL)), p.P(pa1, -60.5, k.Y(H_CL)), p.P(pa1, -56, k.Y(H_CL + 3)), p.P(pa0, -56, k.Y(H_CL + 3)), ROOF, p.P(18, -56, k.Y(H_CL)))
  k.shedA(pa0, pa1, pc1 - 0.3, C_SW, H_CL, H_CL + 3, ROOF)
  // arcos del patio, en dos pisos
  for (let a = pa0 + 2.6; a < pa1 - 1.5; a += 5.2) {
    k.holeC(pc1, -1, pointed(a - 1.5, a + 1.5, 0.3, 4.8))
    k.holeC(pc0, 1, pointed(a - 1.5, a + 1.5, 0.3, 4.8))
    k.holeC(pc1, -1, arched(a - 0.8, a + 0.8, 6, 7.8))
    k.holeC(pc0, 1, arched(a - 0.8, a + 0.8, 6, 7.8))
  }
  for (let c = pc0 + 2.6; c < pc1 - 1.5; c += 5.2) {
    k.holeA(pa0, 1, pointed(c - 1.5, c + 1.5, 0.3, 4.8))
    k.holeA(pa1, -1, pointed(c - 1.5, c + 1.5, 0.3, 4.8))
    k.holeA(pa0, 1, arched(c - 0.8, c + 0.8, 6, 7.8))
    k.holeA(pa1, -1, arched(c - 0.8, c + 0.8, 6, 7.8))
  }
  // ala de los pies (sala capitular y dependencias)
  k.walls(rect(39.6, 51.7, -45.4, C_SW), H_CL + 2, STONE, null)
  p.hip(39.3, 52, -45.7, C_SW, k.Y(H_CL + 2), k.Y(H_CL + 5), (C_SW + 45.7) / 2 - 6, ROOF_DK)
  // muro de fuera del claustro con contrafuertes, hacia la plaza
  for (let a = 2; a < 39; a += 6) k.box(a - 0.5, a + 0.5, -61, -60.1, 0, H_CL - 1, STONE_SH)
  for (let c = -56; c < -24; c += 6) k.box(-3.5, -2.6, c - 0.5, c + 0.5, 0, H_CL - 1, STONE_SH)
}

function westEnd(k: Catedral): void {
  const p = k.p
  // capilla ochavada de los pies, al norte, con su cúpula de pizarra y linterna (lo que sale del
  // contorno de OSM; foto «Catedral Palencia lado Oeste»)
  const OA = 51.6
  const OC = 11.5
  const oct = circle(OA, OC, 5.0 / Math.cos(Math.PI / 8), 8)
  k.walls(oct, 12, STONE, null)
  p.prism(circle(OA, OC, 5.4 / Math.cos(Math.PI / 8), 8), k.Y(11.6), k.Y(12.4), STONE_SH, true)
  const dome: P2[] = []
  for (let i = 0; i <= 6; i++) {
    const t = (i / 6) * (Math.PI / 2)
    dome.push([Math.max(1.1, 5.2 * Math.cos(t)), k.Y(12.4 + 4.2 * Math.sin(t))])
  }
  p.lathe(OA, OC, dome, SLATE, 8)
  p.lathe(OA, OC, [[1.1, k.Y(16.5)], [1.1, k.Y(17.8)], [1.3, k.Y(18.0)], [0.4, k.Y(18.9)], [0.08, k.Y(19.2)], [0, k.Y(19.8)]], SLATE, 8)
  k.holeA(OA + 5.0, 1, arched(OC - 0.8, OC + 0.8, 6, 8.6))
  k.solids.cyl(OA, OC, 5.2, 0, 16)
  // frentes de las naves bajas y capillas, hasta el contorno
  k.walls(rect(A_W - 0.5, 49.1, NAVE + 0.8, AISLE + 10.8), H_CH + 1, STONE, STONE_SH)
  k.walls(rect(A_W - 0.5, 49.0, C_SW, -NAVE - 0.8), H_CH + 1, STONE, STONE_SH)
  k.holeA(49.0, 1, circlePts(-12.5, 11.2, 1.3, 14))
  // contrafuertes de la fachada de los pies: los del hastial, altos y con racimos de pináculos
  for (const c of [-NAVE - 0.9, NAVE + 0.9]) {
    k.box(A_W, A_W + 2.2, c - 1.1, c + 1.1, 0, H_N + 1, STONE_SH)
    k.pinnacle(A_W + 1.1, c, H_N + 1, 2.0)
    for (const [da, dc] of [[-0.5, -0.7], [0.5, 0.7], [0.5, -0.7], [-0.5, 0.7]]) k.pinnacle(A_W + 1.1 + da, c + dc, H_N - 4 + 2 * da, 0.9)
  }
  for (const c of [-AISLE, AISLE]) {
    k.box(A_W, A_W + 1.4, c - 0.8, c + 0.8, 0, H_AI, STONE_SH)
    k.pinnacle(A_W + 0.7, c, H_AI, 1.2)
  }
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const k = new Catedral(ground)
  nave(k)
  aisles(k)
  girola(k)
  tower(k)
  cloister(k)
  westEnd(k)
  return { object: meshOf(k.p, material), inside: (x, y, z) => k.solids.inside(x, y, z) }
}

/** el contorno en metros (norte, este) desde (LAT, LON): lo que se quita de OSM */
const OUTLINE_NE: P2[] = OUTLINE.map(([a, c]) => {
  const t = (BEARING * Math.PI) / 180
  return [a * Math.cos(t) - c * Math.sin(t), a * Math.sin(t) + c * Math.cos(t)]
})

function inZone(lat: number, lon: number): boolean {
  if (Math.abs(lat - LAT) > 0.0009 || Math.abs(lon - LON) > 0.0011) return false
  return pip(toLocal(LAT, LON, lat, lon), OUTLINE_NE)
}

export const PALENCIA_CATHEDRAL: LandmarkDef = {
  id: 'catedral-palencia',
  lat: LAT,
  lon: LON,
  // el eje de la iglesia va a rumbo 240,2° (de la cabecera a los pies)
  yaw: -BEARING,
  replaces: 0,
  zone: inZone,
  extent: 80,
  build,
}
