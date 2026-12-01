// Catedral Primada de Toledo (Santa María): la gran iglesia gótica de cinco naves escalonadas con
// crucero y doble girola (1226–1493), la torre campanario a los pies, al noroeste (Alvar Martínez,
// 1425; cuerpo octogonal y chapitel de Hanequin de Bruselas), la cúpula de la capilla mozárabe al
// suroeste (Jorge Manuel Theotocópuli, s. XVII) sobre el arranque de la segunda torre que no se hizo,
// la fachada del Perdón entre las dos, el claustro al norte y, sobre la cabecera, la capilla del
// Sagrario, el Ochavo con su cúpula, la sacristía y la linterna del Transparente.
//
// En OpenStreetMap es la relación 1605452 (building=cathedral, height=43; contorno exterior vía
// 105064536 y, de hueco, el jardín del claustro, vía 115553142) con sus partes: la torre (vía 660075807,
// height=90), las naves central, crucero y capilla mayor (1552164151, height=37), la girola
// (1552164148, height=18), las capillas ochavadas de San Ildefonso (1552164146) y de Santiago
// (1552164147, height=23), la capilla mozárabe (1552164154, height=39), el Sagrario (1552164142,
// height=37), el Ochavo (1552164144, height=42) y otras dependencias (1552164131–1552164152), que el
// juego dibujaba como bloques lisos. Se quitan todas: las que tienen el centro dentro del contorno de
// la relación (`zone`); el Palacio Arzobispal y el Ayuntamiento, en la plaza, quedan fuera.
//
// Planta: esas vías, en metros desde el punto de la relación (39.857363, −4.0236384), simplificada a
// ejes norte-sur/este-oeste (la nave de OSM gira ~2° y los muros de fuera no: se toma el término medio).
// Medidas (es.wikipedia.org/wiki/Catedral_de_Toledo; en.wikipedia.org/wiki/Toledo_Cathedral):
// - 120 m de largo por 59 m de ancho; cinco naves «en escalón» (las dos de fuera,
//   algo más anchas), crucero y doble girola; siete tramos de los pies al crucero (fotos);
// - torre: 92 m (Heim y Yuste, 1998); base cuadrada con estribos en las esquinas y un friso de mármol
//   negro con escudos blancos entre el primer cuerpo y el segundo; encima, el cuerpo octogonal con
//   pináculos y arbotantes y la flecha (chapitel) con tres coronas a modo de tiara. Alturas de cada
//   cuerpo medidas en la foto desde el Parador (escala: los siete tramos de la nave, ~54 m visibles
//   entre la capilla mozárabe y el crucero): cuerpo cuadrado de ~14 m de ancho con los estribos
//   hasta ~51 m, octógono hasta ~71 m, chapitel hasta ~87 m y la cruz hasta 92;
// - nave central: cumbrera a ~35,5 m (37 en OSM; el tejado es de poca pendiente), alero a ~31,5,
//   claristorio de 21 a 27 m, naves interiores a ~19 m y las de fuera a ~10–12 m (misma foto, con la
//   torre de 92 m de escala). Los 44,5 m de la Wikipedia inglesa no cuadran con las fotos;
// - capilla mozárabe: planta cuadrada bajo una cúpula octogonal achatada con linterna (39 m en OSM;
//   en la foto, cuerpo bajo hasta ~22 m, tambor hasta ~28, cúpula hasta ~34, linterna hasta ~37);
// - el claustro está 1,5 m por encima del suelo de la catedral, con dos pisos (Cisneros).
// Proporciones y colores de las fotos de Wikimedia Commons «FP Toledo Cathedral 2025 View from
// Parador» (desde el sur, al otro lado del Tajo), «FP Toledo Cathedral 2025 - View» y «… Views from
// Jesuit Church» (desde el noroeste) y «Catedral Toledo Fachada Principal», y de la ortofoto PNOA:
// caliza gris dorada, tejados de las naves gris pardo, cúpulas de plomo gris y el chapitel de pizarra.
//
// El casco está en cuesta: el suelo de la iglesia se toma en la plaza del Ayuntamiento, delante de la
// puerta del Perdón, y cada muro baja hasta el relieve que tenga debajo (ground(a, c)).

import { Color, ShapeUtils, Vector2, type Material } from 'three'
import { circle, meshOf, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 39.857363
const LON = -4.0236384

// --- colores (el sol del juego satura los tonos cálidos: de partida, apagados) ---------------------
const STONE = rgb(0xcbc3b3) // caliza de Olihuelas, gris dorada
const STONE_LIGHT = rgb(0xd9d2c4)
const STONE_DARK = rgb(0xafa797)
const ROOF = rgb(0xb4b1ac) // tejados de las naves, gris pardo
const ROOF_LOW = rgb(0xb2aba2) // teja de las capillas y dependencias
const TILE = rgb(0xb09f8d) // teja árabe del claustro
const LEAD = rgb(0xbcb8b0) // cúpulas y chapiteles de plomo
const SLATE = rgb(0x99968f) // flecha de la torre
const DARK = rgb(0x2b2926) // huecos y vidrieras vistas desde fuera
const MARBLE = rgb(0x2e2d2c) // friso de mármol negro de la torre
const GARDEN = rgb(0x6f7d52)
const HEDGE = rgb(0x46562f)
const PATH = rgb(0xcdbfa4)

// --- planta (metros desde el centro: a = norte, c = este) -----------------------------------------

/** contorno exterior de la relación 1605452 (vía 105064536): lo que se quita de OSM */
const OUTLINE: P2[] = [[27, -0.1], [43.6, -0.3], [43.6, -1.1], [47.7, -3], [49.1, -3], [52.1, -3.3], [52.4, -3.4], [52, -4.3], [55.3, -4.6], [57.9, -4.5], [57.7, -7.2], [57.3, -11.5], [59.8, -11.8], [59.8, -10.3], [62.9, -11.3], [62.8, -12.1], [64.4, -13.4], [63.9, -19.9], [63.5, -25.5], [61.7, -25.7], [58.6, -33], [55.6, -37], [53.5, -42.9], [52.4, -44.8], [52.5, -50.6], [51.9, -67.7], [51.9, -69.3], [49.4, -70.9], [0.4, -68.7], [-5.6, -68.4], [-5.7, -70], [-7.5, -70], [-7.4, -69], [-15, -68.5], [-15.1, -69.4], [-16.7, -69.4], [-16.6, -67.8], [-18.1, -67.7], [-18, -65.9], [-17.1, -65.9], [-16.8, -60.6], [-25.7, -60.2], [-25.7, -62.5], [-27.9, -62.5], [-27.9, -60.7], [-39.3, -60.6], [-39.3, -62.2], [-41.4, -62.1], [-41.4, -60.2], [-48.7, -60], [-49, -66.5], [-47.5, -66.6], [-47.5, -67.9], [-49.3, -67.8], [-49.4, -69.6], [-51, -69.6], [-51, -68.2], [-60, -68], [-60, -69.5], [-61.5, -69.5], [-61.5, -68.1], [-63.2, -68], [-63.2, -66.5], [-62.9, -49.3], [-62.6, -32.5], [-64.5, -32.5], [-64.5, -23.6], [-62.7, -23.6], [-62.3, -16.8], [-64, -16.7], [-63.8, -0.2], [-63.4, 8.6], [-62.9, 16.5], [-63, 18.2], [-57.6, 17.9], [-57.4, 23], [-59, 23.1], [-58.9, 24.8], [-62.7, 25.1], [-62.9, 35.1], [-64, 35.2], [-57.5, 40.5], [-56.4, 41.7], [-55.8, 42.6], [-56.1, 43.6], [-51.6, 51.6], [-51.5, 52.4], [-50.2, 74.3], [-49.3, 76.5], [-39.9, 73.5], [-36.7, 72.6], [-32, 71.1], [-19.9, 70.4], [-8.1, 69.4], [1.3, 68.6], [4.3, 68.2], [6.9, 65.7], [8.7, 66.3], [12.3, 66.4], [23.6, 66.9], [32.8, 67.5], [34.2, 40.2], [34.9, 23.4], [35.5, 11.2], [35.6, 9.5], [18.2, 9.2], [17.7, 0.3]]

/** jardín del claustro (vía 115553142) */
const GARTH: P2[] = [[5.3, -58.6], [40.6, -58.6], [41.8, -22.6], [6.4, -21.1]]
/** fondo de las galerías del claustro */
const GAL = 4
/** jardín y galerías: a0, a1, c0, c1 */
const GX = [5.3 - GAL, 41.8 + GAL, -58.6 - GAL, -21.3 + GAL] as const

// Iglesia: eje de la nave central y anchos de las cinco naves
const AX = -32.3 // eje (a) de la nave central
const C_HALF = 7.7 // media nave central
const I_HALF = 17.1 // hasta el muro de fuera de las naves interiores
const A_S = -62.8 // muro sur
const A_N = -3.5 // muro norte (contra el claustro)
const C_W = -60.5 // pies (fachada del Perdón)
const TR0 = -1.5 // crucero, de este a oeste
const TR1 = 13.4
const TR_S = -58.5 // fachada de los Leones (sur del crucero)
const APSE_C = 24.7 // centro del ábside de la capilla mayor
const GIR_R = 29.5 // radio de la girola con sus capillas
const BAY = (TR0 - C_W) / 7 // siete tramos de los pies al crucero

// Alturas sobre el suelo de la iglesia (plaza del Ayuntamiento)
const H_EAVE = 31.5 // alero de la nave central
const H_RIDGE = 35.5 // cumbrera (tejado de poca pendiente)
const H_IN_HI = 20.5 // tejado de las naves interiores, junto a la central
const H_IN_LO = 18.5 // … y en su muro de fuera
const H_OUT_HI = 12 // tejado de las naves de fuera, junto a las interiores
const H_OUT_LO = 9.5 // … y en el muro de fuera

// Torre (vía 660075807): centro y medio lado del cuerpo cuadrado
const T_A = -8.8
const T_C = -63.5
const T_H = 6.0
const T_SQ = 50 // cornisa del cuerpo cuadrado
const T_OCT0 = 51.6 // suelo del octógono (sobre la balaustrada)
const T_OCT1 = 70.4 // cornisa del octógono
const T_SPIRE0 = 72.4
const T_SPIRE1 = 87
const T_TOP = 92
const T_OCT_AP = 4.8 // apotema del octógono
const T_SP_AP = 2.5 // apotema del chapitel en su arranque

// Capilla mozárabe (vía 1552164154): centro del octógono
const M_A = -55.6
const M_C = -61.9

function pip(p: P2, ring: P2[]): boolean {
  let ins = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a1, c1] = ring[i]
    const [a2, c2] = ring[j]
    if (c1 > p[1] !== c2 > p[1] && p[0] < ((a2 - a1) * (p[1] - c1)) / (c2 - c1) + a1) ins = !ins
  }
  return ins
}

function rectRing(a0: number, a1: number, c0: number, c1: number): P2[] {
  return [[a0, c0], [a1, c0], [a1, c1], [a0, c1]]
}

/** arco apuntado cerrado por abajo: hueco de `u0` a `u1`, de `y0` a la clave `y1` (puntos [u, y]) */
function pointed(u0: number, u1: number, y0: number, y1: number, n = 5): P2[] {
  const w = u1 - u0
  const ys = Math.max(y0 + 0.1, y1 - w * 0.86)
  const r = w * 0.95 // radio de cada arco (más que la mitad de la luz: apuntado)
  const out: P2[] = [[u0, y0], [u1, y0], [u1, ys]]
  // arco derecho: centro en (u1 − r, ys), de 0 hasta la clave
  const tTop = Math.acos(1 - w / (2 * r))
  const hR = r * Math.sin(tTop)
  const k = (y1 - ys) / hR
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * tTop
    out.push([u1 - r + r * Math.cos(t), ys + r * Math.sin(t) * k])
  }
  for (let i = n - 1; i >= 1; i--) {
    const t = (i / n) * tTop
    out.push([u0 + r - r * Math.cos(t), ys + r * Math.sin(t) * k])
  }
  out.push([u0, ys])
  return out
}

class Cathedral {
  readonly p = new Painter()
  readonly solids = new Solids()
  readonly ground: GroundFn
  /** suelo de la iglesia (plaza del Ayuntamiento) respecto al del centro */
  readonly y0: number

  constructor(ground: GroundFn) {
    this.ground = ground
    this.y0 = ground(AX, C_W - 6) ?? 0
  }

  /** altura del modelo para `h` m sobre el suelo de la iglesia */
  Y(h: number): number {
    return this.y0 + h
  }

  /** base de los muros en (a, c): un poco por debajo del relieve */
  foot(a: number, c: number): number {
    return Math.min(this.ground(a, c) ?? this.y0, this.y0) - 2
  }

  /**
   * Prisma de planta cualquiera: cada vértice baja hasta el relieve que tiene debajo (los lados
   * largos se parten para seguir la cuesta). `top` en m sobre el suelo de la iglesia.
   */
  walls(ring: P2[], top: number, col: Color, cap = true, solid = true): void {
    const p = this.p
    const yt = this.Y(top)
    let area = 0
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      area += a0 * c1 - a1 * c0
    }
    // (a, c) con a hacia arriba y c a la derecha: área > 0 → horario visto desde arriba
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      const len = Math.hypot(a1 - a0, c1 - c0)
      if (len < 1e-4) continue
      // normal hacia fuera
      let na = (c1 - c0) / len
      let nc = -(a1 - a0) / len
      if (area < 0) {
        na = -na
        nc = -nc
      }
      const n = Math.max(1, Math.ceil(len / 8))
      for (let k = 0; k < n; k++) {
        const t0 = k / n
        const t1 = (k + 1) / n
        const pa = a0 + (a1 - a0) * t0
        const pc = c0 + (c1 - c0) * t0
        const qa = a0 + (a1 - a0) * t1
        const qc = c0 + (c1 - c0) * t1
        const ref = p.P((pa + qa) / 2 - na * 0.3, (pc + qc) / 2 - nc * 0.3, yt - 0.5)
        p.quad(p.P(pa, pc, this.foot(pa, pc)), p.P(qa, qc, this.foot(qa, qc)), p.P(qa, qc, yt), p.P(pa, pc, yt), col, ref)
      }
    }
    if (cap) p.cap(ring, yt, col, true)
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

  /** caja de muros: de `a0` a `a1`, de `c0` a `c1`, hasta `top` */
  block(a0: number, a1: number, c0: number, c1: number, top: number, col: Color, cap = true): void {
    this.walls(rectRing(a0, a1, c0, c1), top, col, cap)
  }

  /** prisma colgado (de `h0` a `h1` sobre el suelo de la iglesia), sin bajar al relieve */
  piece(ring: P2[], h0: number, h1: number, col: Color, top = true, bottom = false): void {
    this.p.prism(ring, this.Y(h0), this.Y(h1), col, top, bottom)
  }

  /**
   * Tejado a dos aguas sobre un rectángulo, cumbrera a lo largo de c (`alongC`) o de a, con los
   * hastiales (triángulos de piedra) en los extremos si `gables`.
   */
  gable(a0: number, a1: number, c0: number, c1: number, hEave: number, hRidge: number, alongC: boolean, col: Color, gables = true, gcol = STONE): void {
    const p = this.p
    const ye = this.Y(hEave)
    const yr = this.Y(hRidge)
    const in0 = p.P((a0 + a1) / 2, (c0 + c1) / 2, ye - 1)
    if (alongC) {
      const am = (a0 + a1) / 2
      p.quad(p.P(a0, c0, ye), p.P(a0, c1, ye), p.P(am, c1, yr), p.P(am, c0, yr), col, in0)
      p.quad(p.P(a1, c0, ye), p.P(a1, c1, ye), p.P(am, c1, yr), p.P(am, c0, yr), col, in0)
      if (gables) {
        p.quad(p.P(a0, c0, ye), p.P(a1, c0, ye), p.P(am, c0, yr), p.P(am, c0, yr), gcol, p.P(am, c0 + 1, ye))
        p.quad(p.P(a0, c1, ye), p.P(a1, c1, ye), p.P(am, c1, yr), p.P(am, c1, yr), gcol, p.P(am, c1 - 1, ye))
      }
    } else {
      const cm = (c0 + c1) / 2
      p.quad(p.P(a0, c0, ye), p.P(a1, c0, ye), p.P(a1, cm, yr), p.P(a0, cm, yr), col, in0)
      p.quad(p.P(a0, c1, ye), p.P(a1, c1, ye), p.P(a1, cm, yr), p.P(a0, cm, yr), col, in0)
      if (gables) {
        p.quad(p.P(a0, c0, ye), p.P(a0, c1, ye), p.P(a0, cm, yr), p.P(a0, cm, yr), gcol, p.P(a0 + 1, cm, ye))
        p.quad(p.P(a1, c0, ye), p.P(a1, c1, ye), p.P(a1, cm, yr), p.P(a1, cm, yr), gcol, p.P(a1 - 1, cm, ye))
      }
    }
  }

  /** tejado a cuatro aguas (o pirámide) sobre un rectángulo */
  hipRoof(a0: number, a1: number, c0: number, c1: number, hEave: number, hRidge: number, col: Color): void {
    const p = this.p
    const ye = this.Y(hEave)
    const yr = this.Y(hRidge)
    const da = a1 - a0
    const dc = c1 - c0
    const am = (a0 + a1) / 2
    const cm = (c0 + c1) / 2
    // cumbrera a lo largo del lado largo
    const r0: P2 = dc >= da ? [am, c0 + da / 2] : [a0 + dc / 2, cm]
    const r1: P2 = dc >= da ? [am, c1 - da / 2] : [a1 - dc / 2, cm]
    const R0 = p.P(r0[0], r0[1], yr)
    const R1 = p.P(r1[0], r1[1], yr)
    const inside = p.P(am, cm, ye - 1)
    const A = p.P(a0, c0, ye)
    const B = p.P(a1, c0, ye)
    const C = p.P(a1, c1, ye)
    const D = p.P(a0, c1, ye)
    if (dc >= da) {
      p.quad(A, B, R0, R0, col, inside)
      p.quad(C, D, R1, R1, col, inside)
      p.quad(B, C, R1, R0, col, inside)
      p.quad(D, A, R0, R1, col, inside)
    } else {
      p.quad(A, D, R0, R0, col, inside)
      p.quad(B, C, R1, R1, col, inside)
      p.quad(D, C, R1, R0, col, inside)
      p.quad(A, B, R1, R0, col, inside)
    }
  }

  /** faldón (tejado a un agua) entre dos líneas horizontales: de (p0, p1) a `hLo` y de (q0, q1) a `hHi` */
  shed(p0: P2, p1: P2, hLo: number, q0: P2, q1: P2, hHi: number, col: Color): void {
    const p = this.p
    const A = p.P(p0[0], p0[1], this.Y(hLo))
    const B = p.P(p1[0], p1[1], this.Y(hLo))
    const C = p.P(q1[0], q1[1], this.Y(hHi))
    const D = p.P(q0[0], q0[1], this.Y(hHi))
    // por debajo, en la vertical del lado bajo hacia el alto
    const ma = (p0[0] + p1[0] + q0[0] + q1[0]) / 4
    const mc = (p0[1] + p1[1] + q0[1] + q1[1]) / 4
    p.quad(A, B, C, D, col, p.P(ma, mc, this.Y(Math.min(hLo, hHi)) - 3))
  }

  /**
   * Pieza plana sobre un muro: centrada en (a, c) del paramento, con la normal hacia fuera `th`
   * (radianes desde el norte hacia el este), de `d0` a `d1` m hacia fuera; silueta [u, h] con u a lo
   * largo del muro (hacia la derecha mirando el muro desde fuera) y h sobre el suelo de la iglesia.
   */
  onWall(a: number, c: number, th: number, outline: P2[], holes: P2[][], d0: number, d1: number, col: Color): void {
    const y = this.y0
    const sh = (r: P2[]) => r.map(([u, h]) => [u, h + y] as P2)
    this.p.slab(a, c, th - Math.PI / 2, sh(outline), holes.map(sh), d0, d1, col)
  }

  /** ventana apuntada oscura de ancho `w`, de `h0` a `h1`, sobre el muro */
  window(a: number, c: number, th: number, w: number, h0: number, h1: number, d = 0.12): void {
    this.onWall(a, c, th, pointed(-w / 2, w / 2, h0, h1), [], 0.02, d, DARK)
    // parteluz y tracería de los ventanales grandes
    if (w >= 2.4 && h1 - h0 > 4) {
      const ys = h1 - w * 0.86
      this.onWall(a, c, th, [[-0.13, h0], [0.13, h0], [0.13, ys], [-0.13, ys]], [], 0.02, d + 0.06, STONE_LIGHT)
      const r = w * 0.2
      const ring: P2[] = []
      for (let i = 0; i < 10; i++) ring.push([r * Math.cos((i / 10) * Math.PI * 2), ys + r * 1.1 + r * Math.sin((i / 10) * Math.PI * 2)])
      const rin = ring.map(([u, y]) => [u * 0.6, ys + r * 1.1 + (y - ys - r * 1.1) * 0.6] as P2).reverse()
      this.onWall(a, c, th, ring, [rin], 0.02, d + 0.06, STONE_LIGHT)
    }
  }

  /** rosetón: círculo oscuro con un anillo de piedra */
  rose(a: number, c: number, th: number, r: number, h: number): void {
    const n = 20
    const ring = (rr: number): P2[] => {
      const out: P2[] = []
      for (let k = 0; k < n; k++) {
        const t = (k / n) * Math.PI * 2
        out.push([rr * Math.cos(t), h + rr * Math.sin(t)])
      }
      return out
    }
    this.onWall(a, c, th, ring(r), [], 0.02, 0.1, DARK)
    this.onWall(a, c, th, ring(r + 0.7), [ring(r).reverse()], 0.02, 0.35, STONE_LIGHT)
    // tracería: radios
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * Math.PI
      const u = Math.cos(t) * r
      const v = Math.sin(t) * r
      const w = 0.12
      const nu = -Math.sin(t) * w
      const nv = Math.cos(t) * w
      this.onWall(a, c, th, [[-u - nu, h - v - nv], [u - nu, h + v - nv], [u + nu, h + v + nv], [-u + nu, h - v + nv]], [], 0.02, 0.22, STONE_LIGHT)
    }
  }

  /** pináculo: fuste cuadrado y aguja, de `h0` a `h1` */
  pinnacle(a: number, c: number, s: number, h0: number, h1: number, col = STONE_LIGHT): void {
    const hs = h0 + (h1 - h0) * 0.45
    this.p.box(a - s / 2, a + s / 2, c - s / 2, c + s / 2, this.Y(h0), this.Y(hs), col)
    const r = s * 0.62
    this.p.spire(circle(a, c, r, 4).map(([x, z]) => [x, z] as P2), this.Y(hs), this.Y(h1), col)
    // cogollo
    this.p.box(a - s * 0.3, a + s * 0.3, c - s * 0.3, c + s * 0.3, this.Y(hs), this.Y(hs + 0.3), col)
  }

  /** contrafuerte que sale del muro: de `h0` (o el suelo) a `h1`, con pináculo hasta `hp` */
  buttress(a: number, c: number, th: number, w: number, depth: number, h1: number, hp: number, grounded = true, h0 = 0): void {
    const ua = Math.cos(th)
    const uc = Math.sin(th)
    const ca = a + ua * depth / 2
    const cc = c + uc * depth / 2
    const ring: P2[] = [
      [ca - ua * depth / 2 - uc * w / 2, cc - uc * depth / 2 + ua * w / 2],
      [ca + ua * depth / 2 - uc * w / 2, cc + uc * depth / 2 + ua * w / 2],
      [ca + ua * depth / 2 + uc * w / 2, cc + uc * depth / 2 - ua * w / 2],
      [ca - ua * depth / 2 + uc * w / 2, cc - uc * depth / 2 - ua * w / 2],
    ]
    if (grounded) this.walls(ring, h1, STONE, true, false)
    else this.piece(ring, h0, h1, STONE)
    // retallo a media altura
    this.pinnacle(ca + ua * depth * 0.1, cc + uc * depth * 0.1, Math.min(w, depth) * 0.75, h1, hp)
  }

  /** arbotante: barra de piedra de (a, c, h) a (a, c, h) */
  flyer(p0: [number, number, number], p1: [number, number, number], w = 0.7, t = 1.1): void {
    this.p.beam([p0[0], p0[1], this.Y(p0[2])], [p1[0], p1[1], this.Y(p1[2])], w, t, STONE)
  }
}

// ---------------------------------------------------------------------------------------------------

function build(material: Material, ground: GroundFn): LandmarkModel {
  const k = new Cathedral(ground)
  const p = k.p

  north(k)
  church(k)
  girola(k)
  facade(k)
  tower(k)
  mozarabic(k)
  cloister(k)
  chevet(k)

  return { object: meshOf(p, material), inside: (x, y, z) => k.solids.inside(x, y, z) }
}

/** naves, crucero y capilla mayor */
function church(k: Cathedral): void {
  const p = k.p
  const cS = AX - C_HALF
  const cN = AX + C_HALF
  const iS = AX - I_HALF
  const iN = AX + I_HALF

  // naves de fuera (muros hasta el alero bajo) y naves interiores, de los pies al crucero y del
  // crucero al arranque de la girola
  for (const [c0, c1] of [[C_W, TR0], [TR1, APSE_C]] as const) {
    k.block(A_S, iS, c0, c1, H_OUT_LO, STONE, false)
    k.block(iN, A_N, c0, c1, H_OUT_LO, STONE, false)
    k.shed([A_S, c0], [A_S, c1], H_OUT_LO, [iS, c0], [iS, c1], H_OUT_HI, ROOF_LOW)
    k.shed([A_N, c0], [A_N, c1], H_OUT_LO, [iN, c0], [iN, c1], H_OUT_HI, ROOF_LOW)
    // naves interiores
    k.block(iS, cS, c0, c1, H_IN_LO, STONE, false)
    k.block(cN, iN, c0, c1, H_IN_LO, STONE, false)
    k.shed([iS, c0], [iS, c1], H_IN_LO, [cS, c0], [cS, c1], H_IN_HI, ROOF)
    k.shed([iN, c0], [iN, c1], H_IN_LO, [cN, c0], [cN, c1], H_IN_HI, ROOF)
    // nave central
    k.block(cS, cN, c0, c1, H_EAVE, STONE, false)
    k.gable(cS, cN, c0, c1, H_EAVE, H_RIDGE, true, ROOF, c0 === C_W, STONE)
  }
  // cantos de los faldones en los pies (piedra)
  for (const [lo, hi, hLo, hHi] of [[A_S, iS, H_OUT_LO, H_OUT_HI], [iN, A_N, H_OUT_HI, H_OUT_LO], [iS, cS, H_IN_LO, H_IN_HI], [cN, iN, H_IN_HI, H_IN_LO]] as const) {
    p.quad(p.P(lo, C_W, k.Y(Math.min(hLo, hHi) - 0.01)), p.P(hi, C_W, k.Y(Math.min(hLo, hHi) - 0.01)), p.P(hi, C_W, k.Y(hHi)), p.P(lo, C_W, k.Y(hLo)), STONE, p.P((lo + hi) / 2, C_W + 1, k.Y(Math.min(hLo, hHi))))
  }

  // crucero: a la altura de la nave central, de la fachada de los Leones al muro norte
  k.block(TR_S, A_N, TR0, TR1, H_EAVE, STONE, false)
  k.gable(TR_S, A_N, TR0, TR1, H_EAVE, H_RIDGE, false, ROOF, true, STONE)
  // remate de los hastiales del crucero: albardilla y pináculo en la punta
  for (const a of [TR_S, A_N]) k.pinnacle(a, (TR0 + TR1) / 2, 1.0, H_RIDGE - 0.6, H_RIDGE + 3.2)
  // torrecillas de escalera a los lados de la fachada de los Leones (vías 1552164143 y 1552164145)
  for (const c of [TR0 + 0.6, TR1 - 0.6]) {
    const ring = circle(TR_S + 0.2, c, 1.9, 8)
    k.walls(ring, 34, STONE_LIGHT, true, false)
    p.spire(ring, k.Y(34), k.Y(39.5), STONE_LIGHT)
  }
  // compás de la puerta de los Leones: muro bajo con verja
  k.block(-63.6, TR_S, TR0 + 1.2, TR0 + 2.2, 4, STONE_LIGHT)
  k.block(-63.6, TR_S, TR1 - 2.2, TR1 - 1.2, 4, STONE_LIGHT)
  k.block(-63.6, -62.9, TR0 + 2.2, TR1 - 2.2, 1.2, STONE_LIGHT)
  for (let c = TR0 + 3; c < TR1 - 2.4; c += 1.6) k.p.box(-63.4, -63.1, c - 0.15, c + 0.15, k.Y(1.2), k.Y(3.4), DARK)
  // portada de los Leones (hueco apuntado) y rosetón
  k.onWall(TR_S, (TR0 + TR1) / 2, Math.PI, pointed(-3.4, 3.4, 0, 13.5), [], 0.02, 0.15, DARK)
  k.onWall(TR_S, (TR0 + TR1) / 2, Math.PI, [[-5.6, 0], [5.6, 0], [5.6, 15], [0, 18.5], [-5.6, 15]], [pointed(-3.4, 3.4, 0.01, 13.5)], 0.02, 1.2, STONE_LIGHT)
  k.rose(TR_S, (TR0 + TR1) / 2, Math.PI, 3.9, 25)
  // puerta del Reloj (norte): rosetón sobre los tejados de las dependencias
  k.rose(A_N, (TR0 + TR1) / 2, 0, 3.6, 25.5)

  // capilla mayor: ábside de medio decágono con su tejado cónico
  const apse: P2[] = []
  const n = 8
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI / 2 + (i / n) * Math.PI
    apse.push([AX + C_HALF * Math.sin(t), APSE_C + C_HALF * Math.cos(t)])
  }
  k.walls([[cN, APSE_C - 0.01], ...apse.slice().reverse(), [cS, APSE_C - 0.01]], H_EAVE, STONE, false, true)
  const R = p.P(AX, APSE_C, k.Y(H_RIDGE))
  for (let i = 0; i < n; i++) {
    const [a0, c0] = apse[i]
    const [a1, c1] = apse[i + 1]
    p.quad(p.P(a0, c0, k.Y(H_EAVE)), p.P(a1, c1, k.Y(H_EAVE)), R, R, ROOF, p.P(AX, APSE_C, k.Y(H_EAVE) - 1))
  }

  // ventanales del claristorio y de las naves, contrafuertes y arbotantes, tramo a tramo
  for (let b = 0; b < 7; b++) {
    const cm = C_W + BAY * (b + 0.5)
    for (const side of [-1, 1]) {
      const th = side < 0 ? Math.PI : 0
      k.window(AX + side * C_HALF, cm, th, 4.6, H_IN_HI + 0.6, H_EAVE - 4.2)
      k.window(AX + side * I_HALF, cm, th, 3.8, H_OUT_HI + 0.6, H_IN_LO - 1.4)
    }
    // ventanas de las capillas del muro sur (el norte da al claustro)
    if (b > 0) k.window(A_S, cm, Math.PI, 3.0, 3.5, 8.6)
  }
  for (let b = 1; b < 7; b++) {
    const c = C_W + BAY * b
    flyingSet(k, c, -1, b)
    flyingSet(k, c, 1, b)
  }
  // ventanales de la capilla mayor (en el tramo recto)
  for (const side of [-1, 1]) {
    const th = side < 0 ? Math.PI : 0
    k.window(AX + side * C_HALF, (TR1 + APSE_C) / 2, th, 4.6, H_IN_HI + 0.6, H_EAVE - 4.2)
    k.window(AX + side * I_HALF, (TR1 + APSE_C) / 2, th, 3.8, H_OUT_HI + 0.6, H_IN_LO - 1.4)
  }
  // ventanales del crucero en sus muros este y oeste (sobre las naves interiores)
  for (const [c, th] of [[TR0, -Math.PI / 2], [TR1, Math.PI / 2]] as const) {
    for (const a of [AX - 12.4, AX + 12.4]) k.window(a, c, th, 4, H_IN_HI + 0.6, H_EAVE - 3)
  }
}

/** contrafuerte de fuera, pilar intermedio y arbotantes de un tramo (side −1 sur, +1 norte) */
function flyingSet(k: Cathedral, c: number, side: number, b: number): void {
  const th = side < 0 ? Math.PI : 0
  const wallA = side < 0 ? A_S : A_N
  const pierA = AX + side * I_HALF
  const tall = 23
  // contrafuerte de fuera
  k.buttress(wallA - side * 0.2, c, th, 2.2, 2.6, tall, tall + 4.5)
  // pilar sobre el muro de las naves interiores
  k.buttress(pierA - side * 0.8, c, th, 1.6, 1.6, 24.5, 28.5, false, H_OUT_HI - 1)
  // estribo del claristorio, con su pináculo sobre el alero
  k.buttress(AX + side * C_HALF - side * 0.3, c, th, 1.3, 1.0, H_EAVE - 0.6, H_EAVE + 3.2, false, H_IN_HI - 1.5)
  // arbotantes: de fuera al pilar y del pilar a la nave central
  const outA = wallA + side * 2.2
  k.flyer([outA - side * 0.7, c, tall - 2], [pierA + side * 0.1, c, 21.5])
  k.flyer([pierA - side * 0.6, c, 23.5], [AX + side * (C_HALF + 0.75), c, 27.5])
  void b
}

/** doble girola: anillos alrededor del ábside con las capillas, contrafuertes y arbotantes */
function girola(k: Cathedral): void {
  const p = k.p
  const n = 12
  const ang = (i: number) => -Math.PI / 2 + (i / n) * Math.PI
  const at = (r: number, t: number): P2 => [AX + r * Math.sin(t), APSE_C + r * Math.cos(t)]
  // radio de fuera: llega al muro sur y al norte de las naves
  const rOut = (t: number) => (A_N - A_S) / 2 + ((AX - A_S - (A_N - AX)) / 2) * -Math.sin(t)
  // anillo de fuera (girola exterior y capillas): muro hasta el alero bajo
  const outer: P2[] = []
  for (let i = 0; i <= n; i++) outer.push(at(rOut(ang(i)), ang(i)))
  k.walls([[A_N, APSE_C - 0.01], ...outer.slice().reverse(), [A_S, APSE_C - 0.01]], H_OUT_LO, STONE, false, true)
  // muro del anillo interior (girola interior), hasta su alero
  const inner: P2[] = []
  for (let i = 0; i <= n; i++) inner.push(at(I_HALF, ang(i)))
  const inn = inner.slice().reverse()
  for (let i = 0; i + 1 < inn.length; i++) {
    const [a0, c0] = inn[i]
    const [a1, c1] = inn[i + 1]
    p.quad(p.P(a0, c0, k.Y(H_OUT_HI - 0.5)), p.P(a1, c1, k.Y(H_OUT_HI - 0.5)), p.P(a1, c1, k.Y(H_IN_LO)), p.P(a0, c0, k.Y(H_IN_LO)), STONE, p.P(AX, APSE_C, k.Y(H_IN_LO)))
  }
  // faldones en abanico
  for (let i = 0; i < n; i++) {
    const t0 = ang(i)
    const t1 = ang(i + 1)
    k.shed(at(rOut(t0), t0), at(rOut(t1), t1), H_OUT_LO, at(I_HALF, t0), at(I_HALF, t1), H_OUT_HI, ROOF_LOW)
    k.shed(at(I_HALF, t0), at(I_HALF, t1), H_IN_LO, at(C_HALF, t0), at(C_HALF, t1), H_IN_HI, ROOF)
  }
  // claristorio del ábside y de la girola interior
  for (let i = 0; i < n; i++) {
    const t = (ang(i) + ang(i + 1)) / 2
    const th = Math.PI / 2 - t
    if (i % 2 === 0) {
      const [a, c] = at(C_HALF * Math.cos(Math.PI / 16), t)
      k.window(a, c, th, 2.2, H_IN_HI + 0.6, H_EAVE - 3)
    }
    const [a2, c2] = at(I_HALF * Math.cos(Math.PI / (2 * n)), t)
    k.window(a2, c2, th, 2.6, H_OUT_HI + 0.6, H_IN_LO - 1.4)
    const [a3, c3] = at(rOut(t) * Math.cos(Math.PI / (2 * n)), t)
    k.window(a3, c3, th, 2.4, 3.5, 8.4)
  }
  // contrafuertes radiales con sus arbotantes
  for (let i = 1; i < n; i++) {
    const t = ang(i)
    const th = Math.PI / 2 - t
    const [oa, oc] = at(rOut(t) - 0.2, t)
    k.buttress(oa, oc, th, 1.9, 2.4, 21.5, 26)
    const [ia, ic] = at(I_HALF - 0.8, t)
    k.buttress(ia, ic, th, 1.4, 1.4, 24, 28, false, H_OUT_HI - 1)
    const [fa, fc] = at(rOut(t) + 1.2, t)
    const [pa, pc] = at(I_HALF + 0.2, t)
    const [qa, qc] = at(I_HALF - 0.6, t)
    const [ca, cc] = at(C_HALF + 0.1, t)
    k.flyer([fa, fc, 19.5], [pa, pc, 21])
    k.flyer([qa, qc, 23], [ca, cc, 27.5])
  }
}

/** fachada principal (del Perdón) entre la torre y la capilla mozárabe */
function facade(k: Cathedral): void {
  const p = k.p
  const th = -Math.PI / 2 // mira al oeste
  const cF = C_W // paramento
  const cS = AX - C_HALF - 0.6
  const cN = AX + C_HALF + 0.6
  // (u a lo largo del muro mirando desde fuera, hacia la derecha = sur: u = −(a − AX))
  // cuerpo central (nave mayor): de la puerta al hastial
  const half = C_HALF + 0.6
  const centre: P2[] = [[-half, 0], [half, 0], [half, 32], [3.4, 32], [0, 37], [-3.4, 32], [-half, 32]]
  const portal = pointed(-3.9, 3.9, 0.01, 15.5)
  const gallery = [pointed(-6.2, -0.8, 22, 29), pointed(0.8, 6.2, 22, 29)]
  k.onWall(AX, cF, th, centre, [portal, ...gallery], 0, 1.8, STONE_LIGHT)
  // fondo oscuro de los huecos
  k.onWall(AX, cF, th, pointed(-4.1, 4.1, 0, 15.7), [], -0.4, 0.05, DARK)
  for (const g of [[-6.4, -0.6], [0.6, 6.4]]) k.onWall(AX, cF, th, pointed(g[0], g[1], 21.8, 29.2), [], -0.4, 0.05, DARK)
  // tímpano y friso de la Cena (bandas claras)
  k.onWall(AX, cF, th, [[-half, 18], [half, 18], [half, 21], [-half, 21]], [], 1.8, 2.3, STONE_LIGHT)
  k.onWall(AX, cF, th, [[-3.9, 10], [3.9, 10], [3.9, 10.6], [-3.9, 10.6]], [], 0.3, 1.0, STONE_LIGHT)
  // calles laterales (naves interiores): puertas del Infierno (norte) y del Juicio (sur)
  for (const s of [-1, 1]) {
    const u0 = s < 0 ? -(I_HALF - 0.2) : half
    const u1 = s < 0 ? -half : I_HALF - 0.2
    const lo = Math.min(u0, u1)
    const hi = Math.max(u0, u1)
    const mid = (lo + hi) / 2
    const side: P2[] = [[lo, 0], [hi, 0], [hi, 25], [lo, 25]]
    const door = pointed(mid - 2.4, mid + 2.4, 0.01, 10.5)
    k.onWall(AX, cF, th, side, [door], 0, 1.2, STONE_LIGHT)
    k.onWall(AX, cF, th, pointed(mid - 2.6, mid + 2.6, 0, 10.7), [], -0.4, 0.05, DARK)
    // galería de arcos y hornacinas
    for (let j = 0; j < 4; j++) {
      const w = (hi - lo - 1.2) / 4
      const u = lo + 0.6 + w * j
      k.window(AX - u, cF, th, w * 0.7, 17, 21.5, 1.3)
    }
  }
  // contrafuertes de la fachada, con pináculos
  for (const a of [cS, cN]) {
    k.walls(rectRing(a - 1.5, a + 1.5, cF - 2.6, cF), 34, STONE, true, false)
    k.pinnacle(a, cF - 1.3, 1.9, 34, 41)
  }
  for (const a of [AX - I_HALF + 0.9, AX + I_HALF - 0.9]) {
    k.walls(rectRing(a - 1.1, a + 1.1, cF - 1.8, cF), 25.5, STONE, true, false)
    k.pinnacle(a, cF - 0.9, 1.4, 25.5, 30.5)
  }
  // verja delante de la fachada (zócalo con pilares)
  const ca = cF - 6.5
  k.block(AX - I_HALF + 1, AX + I_HALF - 1, ca - 0.4, ca + 0.4, 0.9, STONE_LIGHT)
  for (let a = AX - I_HALF + 1; a <= AX + I_HALF - 1 + 0.01; a += (2 * I_HALF - 2) / 10) {
    p.box(a - 0.35, a + 0.35, ca - 0.35, ca + 0.35, k.Y(0.9), k.Y(2.6), STONE_LIGHT)
    p.spire(circle(a, ca, 0.35, 4), k.Y(2.6), k.Y(3.2), STONE_LIGHT)
  }
  for (let a = AX - I_HALF + 1.4; a < AX + I_HALF - 1.2; a += 0.5) p.box(a - 0.04, a + 0.04, ca - 0.04, ca + 0.04, k.Y(0.9), k.Y(2.4), DARK)
}

/** torre campanario */
function tower(k: Cathedral): void {
  const p = k.p
  const a0 = T_A - T_H
  const a1 = T_A + T_H
  const c0 = T_C - T_H
  const c1 = T_C + T_H
  k.walls(rectRing(a0, a1, c0, c1), T_SQ, STONE, true, true)
  // estribos de las esquinas, en tres retallos
  for (const [sa, sc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const ca = T_A + sa * T_H
    const cc = T_C + sc * T_H
    k.walls(rectRing(ca - 1.35, ca + 1.35, cc - 1.35, cc + 1.35), 13, STONE, true, false)
    k.piece(rectRing(ca - 1.15, ca + 1.15, cc - 1.15, cc + 1.15), 13, 32, STONE)
    k.piece(rectRing(ca - 0.95, ca + 0.95, cc - 0.95, cc + 0.95), 32, T_SQ, STONE)
  }
  // impostas y friso de mármol negro
  for (const [h, t, col] of [[13, 1.3, MARBLE], [24, 0.6, STONE_LIGHT], [38.5, 0.6, STONE_LIGHT], [T_SQ - 0.8, 0.8, STONE_LIGHT]] as const) {
    k.piece(rectRing(a0 - 0.25, a1 + 0.25, c0 - 0.25, c1 + 0.25), h, h + t, col)
  }
  // escudos blancos en el friso
  for (const th of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const u of [-3, 0, 3]) {
      const [fa, fc] = [T_A + Math.cos(th) * (T_H + 0.25), T_C + Math.sin(th) * (T_H + 0.25)]
      const ua = Math.cos(th - Math.PI / 2)
      const uc = Math.sin(th - Math.PI / 2)
      k.onWall(fa + ua * u, fc + uc * u, th, [[-0.45, 13.15], [0.45, 13.15], [0.45, 14.15], [0, 14.4], [-0.45, 14.15]], [], 0.02, 0.1, STONE_LIGHT)
    }
  }
  // huecos: ventanitas en los cuerpos bajos y dos ventanales de campanas por cara arriba
  for (const th of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const fa = T_A + Math.cos(th) * T_H
    const fc = T_C + Math.sin(th) * T_H
    const ua = Math.cos(th - Math.PI / 2)
    const uc = Math.sin(th - Math.PI / 2)
    for (const u of [-1.9, 1.9]) {
      k.window(fa + ua * u, fc + uc * u, th, 2.1, 41.5, 48.2, 0.15)
      k.window(fa + ua * u, fc + uc * u, th, 1.1, 30.5, 35.5, 0.12)
    }
    k.window(fa, fc, th, 1.0, 17, 21.5, 0.12)
    // balaustrada
    k.onWall(fa, fc, th, [[-T_H, T_SQ], [T_H, T_SQ], [T_H, T_SQ + 1.6], [-T_H, T_SQ + 1.6]], [], -0.3, 0.2, STONE_LIGHT)
  }
  // cuerpo octogonal
  const OCT_R = T_OCT_AP / Math.cos(Math.PI / 8) // al vértice
  const oct = circle(T_A, T_C, OCT_R, 8)
  k.piece(oct, T_SQ - 0.5, T_OCT1, STONE)
  k.piece(circle(T_A, T_C, OCT_R + 0.35, 8), T_OCT1, T_OCT1 + 0.7, STONE_LIGHT)
  k.piece(circle(T_A, T_C, OCT_R + 0.35, 8), T_OCT0 - 0.6, T_OCT0, STONE_LIGHT)
  for (let i = 0; i < 8; i++) {
    const th = (i / 8) * Math.PI * 2
    const ap = T_OCT_AP
    const fa = T_A + Math.cos(th) * ap
    const fc = T_C + Math.sin(th) * ap
    k.window(fa, fc, th, 1.5, T_OCT0 + 2.5, T_OCT1 - 2.6, 0.15)
    // gablete sobre el ventanal y pináculo en cada esquina del octógono
    k.onWall(fa, fc, th, [[-1.5, T_OCT1 - 2], [1.5, T_OCT1 - 2], [0, T_OCT1 + 1.6]], [], 0.02, 0.3, STONE_LIGHT)
    const [va, vc] = oct[i]
    k.pinnacle(va, vc, 0.7, T_OCT1 + 0.7, T_OCT1 + 4.5)
  }
  // pináculos altos sobre los estribos y sus arbotantes al octógono
  for (const [sa, sc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const ca = T_A + sa * (T_H + 0.1)
    const cc = T_C + sc * (T_H + 0.1)
    p.cylinder(ca, cc, 0.8, k.Y(T_SQ), k.Y(62), STONE, 8)
    p.spire(circle(ca, cc, 0.95, 8), k.Y(62), k.Y(67.5), STONE_LIGHT)
    const d = Math.SQRT1_2
    const ap = T_OCT_AP - 0.1
    k.flyer([ca - sa * 0.5, cc - sc * 0.5, 61], [T_A + sa * ap * d, T_C + sc * ap * d, 64], 0.45, 0.8)
    k.flyer([ca - sa * 0.5, cc - sc * 0.5, 55.5], [T_A + sa * ap * d, T_C + sc * ap * d, 58], 0.45, 0.8)
  }
  // chapitel: tambor, flecha octogonal y las tres coronas
  const spR = T_SP_AP / Math.cos(Math.PI / 8)
  k.piece(circle(T_A, T_C, spR, 8), T_OCT1 + 0.7, T_SPIRE0, STONE)
  const tipR = 0.25
  const rAt = (h: number) => spR + ((tipR - spR) * (h - T_SPIRE0)) / (T_SPIRE1 - T_SPIRE0)
  p.frustum(circle(T_A, T_C, spR, 8), circle(T_A, T_C, tipR, 8), k.Y(T_SPIRE0), k.Y(T_SPIRE1), SLATE, false)
  p.spire(circle(T_A, T_C, tipR, 8), k.Y(T_SPIRE1), k.Y(T_SPIRE1 + 0.8), SLATE)
  k.piece(circle(T_A, T_C, spR + 0.5, 8), T_SPIRE0 - 0.4, T_SPIRE0 + 0.2, STONE_LIGHT)
  for (const h of [74.6, 78.6, 82.2]) {
    const r = rAt(h) + 0.75
    p.prism(circle(T_A, T_C, r, 16), k.Y(h), k.Y(h + 0.55), SLATE, true, true)
    // rayos de la corona
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) / 8) * Math.PI * 2
      const ra = T_A + (r - 0.25) * Math.cos(t)
      const rc = T_C + (r - 0.25) * Math.sin(t)
      p.spire(circle(ra, rc, 0.2, 4), k.Y(h + 0.55), k.Y(h + 1.7), SLATE)
    }
  }
  // bola, cruz y veleta
  p.lathe(T_A, T_C, [[0, T_SPIRE1 + 0.6 + k.y0], [0.35, T_SPIRE1 + 0.95 + k.y0], [0, T_SPIRE1 + 1.3 + k.y0]], SLATE, 8)
  k.flyer([T_A, T_C, T_SPIRE1 + 1.2], [T_A, T_C, T_TOP], 0.14, 0.14)
  k.flyer([T_A, T_C - 0.8, T_TOP - 1.1], [T_A, T_C + 0.8, T_TOP - 1.1], 0.12, 0.12)
  k.solids.cyl(T_A, T_C, T_OCT_AP, k.Y(T_SQ), k.Y(T_OCT1))
  k.solids.cyl(T_A, T_C, 1.8, k.Y(T_OCT1), k.Y(80))
}

/** capilla mozárabe: cuerpo cuadrado, tambor octogonal, cúpula achatada y linterna */
function mozarabic(k: Cathedral): void {
  const p = k.p
  const a0 = -63.0
  const a1 = -48.4
  const c0 = -68.4
  const c1 = -55.4
  const H = 22
  k.block(a0, a1, c0, c1, H, STONE, true)
  k.piece(rectRing(a0 - 0.3, a1 + 0.3, c0 - 0.3, c1 + 0.3), H - 1, H, STONE_LIGHT)
  // balaustrada y pináculos de las esquinas
  for (const [ca, cc] of [[a0, c0], [a0, c1], [a1, c0]] as const) {
    k.walls(rectRing(ca - 1.2, ca + 1.2, cc - 1.2, cc + 1.2), H + 1, STONE, true, false)
    k.pinnacle(ca, cc, 1.2, H + 1, H + 6)
  }
  for (const [th, fa, fc, w] of [[Math.PI, a0, (c0 + c1) / 2, c1 - c0], [-Math.PI / 2, (a0 + a1) / 2, c0, a1 - a0]] as const) {
    k.onWall(fa, fc, th, [[-w / 2, H], [w / 2, H], [w / 2, H + 1.4], [-w / 2, H + 1.4]], [], 0, 0.3, STONE_LIGHT)
    // pilastras y ventanas del cuerpo bajo
    k.window(fa, fc, th, 2.2, 11.5, 17, 0.12)
    for (const u of [-w / 4, w / 4]) k.onWall(fa, fc, th, [[u - 0.6, 0], [u + 0.6, 0], [u + 0.6, H - 1], [u - 0.6, H - 1]], [], 0, 0.45, STONE_LIGHT)
  }
  // tambor
  const ap = 5.3
  const R = ap / Math.cos(Math.PI / 8)
  const drum = circle(M_A, M_C, R, 8)
  const D1 = 27.6 // cornisa del tambor
  const DOME = 6.2 // alto de la cúpula
  k.piece(drum, H - 0.5, D1, STONE)
  k.piece(circle(M_A, M_C, R + 0.3, 8), D1, D1 + 0.7, STONE_LIGHT)
  for (let i = 0; i < 8; i++) {
    const th = (i / 8) * Math.PI * 2
    k.window(M_A + Math.cos(th) * ap, M_C + Math.sin(th) * ap, th, 1.5, H + 1.6, D1 - 0.8, 0.12)
    const [va, vc] = drum[i]
    k.piece(circle(va, vc, 0.55, 4), H, D1, STONE_LIGHT)
  }
  // cúpula achatada (plomo) con nervios y la linterna con su cupulín
  const y = (h: number) => k.Y(h)
  const prof: Array<[number, number]> = []
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8) * (Math.PI / 2)
    prof.push([ap * Math.cos(t), y(D1 + 0.7 + DOME * Math.sin(t))])
  }
  prof[prof.length - 1][0] = 1.3
  p.lathe(M_A, M_C, prof, LEAD, 16)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    const pts: Array<[number, number, number]> = []
    for (let j = 0; j <= 4; j++) {
      const s = (j / 4) * (Math.PI / 2) * 0.93
      const r = ap * Math.cos(s) + 0.12
      pts.push([M_A + r * Math.cos(t), M_C + r * Math.sin(t), D1 + 0.7 + DOME * Math.sin(s) + 0.05])
    }
    for (let j = 0; j < 4; j++) k.flyer(pts[j], pts[j + 1], 0.3, 0.25)
  }
  const L0 = D1 + 0.7 + DOME - 0.3
  p.cylinder(M_A, M_C, 1.25, y(L0), y(L0 + 2.6), STONE_LIGHT, 8)
  p.lathe(M_A, M_C, [[1.5, y(L0 + 2.6)], [1.5, y(L0 + 3)], [1.1, y(L0 + 3.5)], [0.5, y(L0 + 4)], [0.15, y(L0 + 4.3)], [0.3, y(L0 + 4.6)], [0, y(L0 + 5)]], LEAD, 8)
  k.flyer([M_A, M_C, L0 + 4.8], [M_A, M_C, L0 + 6.2], 0.1, 0.1)
  k.solids.cyl(M_A, M_C, ap, y(H), y(D1 + DOME))
}

/** claustro (dos pisos) y dependencias del norte */
function cloister(k: Cathedral): void {
  const p = k.p
  // suelo del claustro: 1,5 m sobre la iglesia, o lo que pida el relieve
  let gMax = -Infinity
  for (const [a, c] of [...GARTH, [23, -40] as P2]) gMax = Math.max(gMax, k.ground(a, c) ?? k.y0)
  const hG = Math.max(1.5, gMax - k.y0 + 0.08)
  // jardín con sus cuadros de boj, y suelo de las galerías
  k.walls(rectRing(GX[0], GX[1], GX[2], GX[3]), hG, PATH, true, false)
  const ga0 = 6.6
  const ga1 = 40.4
  const gc0 = -57.4
  const gc1 = -22.4
  const nq = 4
  const qa = (ga1 - ga0) / nq
  const qc = (gc1 - gc0) / nq
  for (let i = 0; i < nq; i++) {
    for (let j = 0; j < nq; j++) {
      const a = ga0 + qa * i + 0.9
      const c = gc0 + qc * j + 0.9
      p.box(a, a + qa - 1.8, c, c + qc - 1.8, k.Y(hG), k.Y(hG + 0.15), GARDEN)
      p.box(a, a + qa - 1.8, c, c + 0.5, k.Y(hG), k.Y(hG + 0.8), HEDGE)
      p.box(a, a + qa - 1.8, c + qc - 2.3, c + qc - 1.8, k.Y(hG), k.Y(hG + 0.8), HEDGE)
      p.box(a, a + 0.5, c + 0.5, c + qc - 2.3, k.Y(hG), k.Y(hG + 0.8), HEDGE)
      p.box(a + qa - 2.3, a + qa - 1.8, c + 0.5, c + qc - 2.3, k.Y(hG), k.Y(hG + 0.8), HEDGE)
    }
  }
  // crujías: de dentro (galería abierta al jardín, 4 m de fondo) hacia fuera
  const G = GAL
  const top = hG + 12.5
  const ridge = top + 3.6
  // oeste, norte, este y sur (contra la iglesia)
  k.block(-3.5, 52.3, -69.6, -58.6 - G, top, STONE, false)
  k.gable(-3.5, 52.3, -69.6, -58.6, top, ridge, false, TILE, true, STONE)
  k.block(41.8 + G, 52.3, -58.6, -21.3, top, STONE, false)
  k.gable(41.8, 52.3, -64.1, -16.4, top, ridge, true, TILE, false)
  k.block(-3.5, 52.3, -21.3 + G, -11.5, top, STONE, false)
  k.gable(-3.5, 52.3, -21.3, -11.5, top, ridge, false, TILE, true, STONE)
  k.block(A_N, 5.3 - G, -58.6, -21.3, top - 1, STONE, false)
  k.shed([5.3, -64.1], [5.3, -16.4], top - 1, [A_N + 0.1, -64.1], [A_N + 0.1, -16.4], top + 2.2, TILE)
  // arquerías de las galerías: dos pisos de arcos hacia el jardín
  const arcade = (a: number, c: number, th: number, len: number, nArch: number) => {
    const holes: P2[][] = []
    const w = len / nArch
    for (let i = 0; i < nArch; i++) {
      const u0 = -len / 2 + w * i + 0.55
      holes.push(pointed(u0, u0 + w - 1.1, hG + 0.6, hG + 6.6))
      holes.push(pointed(u0 + 0.6, u0 + w - 1.7, hG + 8.2, hG + 11.4))
    }
    const outline: P2[] = [[-len / 2, k.foot(a, c) - k.y0], [len / 2, k.foot(a, c) - k.y0], [len / 2, top], [-len / 2, top]]
    k.onWall(a, c, th, outline, holes, -0.9, 0, STONE)
    // fondo de la galería (en sombra)
    k.onWall(a - Math.cos(th) * (G - 0.2), c - Math.sin(th) * (G - 0.2), th, [[-len / 2, hG], [len / 2, hG], [len / 2, top - 0.5], [-len / 2, top - 0.5]], [], -0.1, 0, STONE_DARK)
    // suelo del piso alto
    const ma = a - Math.cos(th) * G / 2
    const mc = c - Math.sin(th) * G / 2
    const alongA = Math.abs(Math.cos(th)) < 0.5
    for (const [y0, y1] of [[hG + 7.4, hG + 7.8], [top - 0.4, top]]) {
      if (alongA) p.box(ma - len / 2, ma + len / 2, mc - G / 2, mc + G / 2, k.Y(y0), k.Y(y1), STONE_DARK)
      else p.box(ma - G / 2, ma + G / 2, mc - len / 2, mc + len / 2, k.Y(y0), k.Y(y1), STONE_DARK)
    }
  }
  arcade(23.5, -58.6, Math.PI / 2, 41.8 - 5.3 + 2 * G, 8) // galería oeste, mira al este
  arcade(41.8, -40, Math.PI, 37.3 + 2 * G, 8) // norte, mira al sur
  arcade(23.5, -21.3, -Math.PI / 2, 41.8 - 5.3 + 2 * G, 8) // este, mira al oeste
  arcade(5.3, -40, 0, 37.3 + 2 * G, 8) // sur, mira al norte
  // dependencias del noreste del claustro (librería, capilla de San Pedro…): plomo
  k.block(24, 57.5, -11.5, -3.2, 19, STONE, false)
  k.hipRoof(24, 57.5, -11.5, -3.2, 19, 23.5, LEAD)
  k.block(-3.5, 24, -11.5, TR0, 15, STONE, false)
  k.hipRoof(-3.5, 24, -11.5, TR0, 15, 19, ROOF_LOW)
  // ala norte (vía 1552164150)
  k.walls([[51, -32.5], [58.6, -33], [61.7, -25.7], [63.5, -25.5], [64.2, -13.4], [57.3, -11.5], [51.7, -10.9]], 17, STONE, false)
  k.hipRoof(52.3, 63.8, -32, -11.5, 17, 21, LEAD)
}

/** Sagrario, Ochavo, sacristía, capillas ochavadas y demás dependencias de la cabecera */
function chevet(k: Cathedral): void {
  const p = k.p
  // capilla del Sagrario (1552164142): cuerpo con tejado piramidal de plomo y linterna
  k.block(4.2, 18.7, 9.2, 24.5, 22, STONE, false)
  k.hipRoof(4.2, 18.7, 9.2, 24.5, 22, 28, LEAD)
  p.cylinder(11.4, 16.8, 1.3, k.Y(27), k.Y(30), STONE_LIGHT, 8)
  p.spire(circle(11.4, 16.8, 1.5, 8), k.Y(30), k.Y(32.5), LEAD)
  // Ochavo (1552164144): tambor octogonal, cúpula y linterna
  const OA = 28.1
  const OC = 16.4
  const ring: P2[] = [[25.8, 9.8], [21.8, 13.4], [21.5, 18.7], [25.1, 22.8], [30.4, 23], [34.4, 19.3], [34.7, 14], [31.1, 10]]
  k.walls(ring, 27, STONE, true, true)
  k.piece(ring.map(([a, c]) => [OA + (a - OA) * 1.04, OC + (c - OC) * 1.04] as P2), 26.4, 27.2, STONE_LIGHT)
  for (let i = 0; i < 8; i++) {
    const [a0, c0] = ring[i]
    const [a1, c1] = ring[(i + 1) % 8]
    const ma = (a0 + a1) / 2
    const mc = (c0 + c1) / 2
    const th = Math.atan2(mc - OC, ma - OA)
    k.window(ma, mc, th, 1.4, 21.5, 25.5, 0.12)
  }
  const prof: Array<[number, number]> = []
  for (let i = 0; i <= 7; i++) {
    const t = (i / 7) * (Math.PI / 2)
    prof.push([5.9 * Math.cos(t), k.Y(27.2 + 6.4 * Math.sin(t))])
  }
  prof[prof.length - 1][0] = 1.2
  p.lathe(OA, OC, prof, LEAD, 16)
  p.cylinder(OA, OC, 1.1, k.Y(33.4), k.Y(36.4), STONE_LIGHT, 8)
  p.lathe(OA, OC, [[1.3, k.Y(36.4)], [0.9, k.Y(37.4)], [0.3, k.Y(38.2)], [0, k.Y(39.2)]], LEAD, 8)
  // sacristía (1552164138) y dependencias del Tesoro, vestuario… (1552164132/133)
  k.block(6.2, 34.2, 24.5, 35, 16, STONE, false)
  k.hipRoof(6.2, 34.2, 24.5, 35, 16, 20, ROOF_LOW)
  k.block(-2.5, 6.2, 24.5, 40, 13, STONE, false)
  k.gable(-2.5, 6.2, 24.5, 40, 13, 15.5, true, ROOF_LOW, true)
  k.block(24.6, 34.2, 35, 67.4, 15, STONE, false)
  k.hipRoof(24.6, 34.2, 35, 67.4, 15, 18.5, ROOF_LOW)
  k.block(6.2, 24.6, 35, 57, 14, STONE, false)
  k.hipRoof(6.2, 24.6, 35, 57, 14, 17.5, ROOF_LOW)
  k.walls([[7.6, 57.2], [24.2, 57.1], [23.6, 66.9], [12.3, 66.4], [8.7, 66.3], [6.9, 65.7]], 11, STONE, false)
  k.hipRoof(7.6, 24, 57.2, 66.3, 11, 14, ROOF_LOW)
  k.walls([[6.2, 40], [6.2, 57], [-5, 57], [-3.6, 40]], 12, STONE, false)
  k.hipRoof(-3.6, 6.2, 40, 57, 12, 14.5, ROOF_LOW)

  // capillas ochavadas de la girola: San Ildefonso (1552164146) y Santiago (1552164147)
  const octs: P2[][] = [
    [[-21.5, 55.1], [-25.7, 51.4], [-31.2, 51.9], [-34.9, 56.1], [-34.5, 61.7], [-30.3, 65.3], [-24.7, 65], [-21, 60.7]],
    [[-12.7, 45.9], [-16.3, 48.2], [-18, 56.2], [-14.4, 61.4], [-8.1, 62.7], [-2.9, 59.1], [-1.7, 52.8], [-5.2, 47.5]],
  ]
  for (const r of octs) {
    k.walls(r, 18, STONE, true, true)
    const ca = r.reduce((s, q) => s + q[0], 0) / 8
    const cc = r.reduce((s, q) => s + q[1], 0) / 8
    k.piece(r.map(([a, c]) => [ca + (a - ca) * 1.05, cc + (c - cc) * 1.05] as P2), 17.4, 18.2, STONE_LIGHT)
    p.spire(r.map(([a, c]) => [ca + (a - ca) * 1.02, cc + (c - cc) * 1.02] as P2), k.Y(18.2), k.Y(24), SLATE)
    for (const [va, vc] of r) k.pinnacle(va, vc, 0.8, 18.2, 22.2)
    for (let i = 0; i < 8; i++) {
      const [a0, c0] = r[i]
      const [a1, c1] = r[(i + 1) % 8]
      const ma = (a0 + a1) / 2
      const mc = (c0 + c1) / 2
      if (pip([ma + (ma - ca) * 0.3, mc + (mc - cc) * 0.3], [[AX - GIR_R + 1, APSE_C], [AX - GIR_R + 1, APSE_C + 26], [AX + GIR_R - 1, APSE_C + 26], [AX + GIR_R - 1, APSE_C]])) continue
      k.window(ma, mc, Math.atan2(mc - cc, ma - ca), 1.6, 9, 15, 0.12)
    }
  }
  // sala capitular y capillas del sureste (1552164131/134/136/137) y del sur (1552164139/140)
  k.walls([[-39.7, 73.4], [-40.4, 64.6], [-41.1, 52.3], [-51.5, 52.4], [-50.2, 74.3], [-49.3, 76.5]], 13, STONE, false)
  k.hipRoof(-50.5, -40.6, 52.4, 74.5, 13, 16.5, ROOF_LOW)
  k.walls([[-36.7, 72.6], [-37.4, 64], [-40.4, 64.6], [-39.7, 73.4]], 8.5, STONE, true)
  k.walls([[-51.6, 51.6], [-51.6, 47], [-50.6, 45.8], [-53.1, 36.5], [-56.9, 37.5], [-58.7, 33.5], [-62.9, 32.7], [-62.9, 35.1], [-64, 35.2], [-57.5, 40.5], [-55.8, 42.6], [-56.1, 43.6]], 9.5, STONE, true)
  k.walls([[-62.9, 32.7], [-55.2, 32.8], [-57.1, 25.4], [-56.7, 23], [-59, 23.1], [-58.9, 24.8], [-62.7, 25.1]], 10, STONE, true)
  k.hipRoof(-62.6, -56.5, 25, 32.6, 10, 12.5, ROOF_LOW)
  // linterna del Transparente, sobre la girola detrás del altar mayor
  const la = AX
  const lc = APSE_C + C_HALF + 3.2
  k.piece(rectRing(la - 1.9, la + 1.9, lc - 1.6, lc + 1.6), H_IN_LO - 1, H_IN_HI + 2.2, STONE_LIGHT)
  k.window(la, lc + 1.6, Math.PI / 2, 1.6, H_IN_HI - 0.8, H_IN_HI + 1.6, 0.1)
  k.hipRoof(la - 2.1, la + 2.1, lc - 1.8, lc + 1.8, H_IN_HI + 2.2, H_IN_HI + 4.2, LEAD)
  // torrecilla de escalera junto al crucero norte (1552164141)
  k.walls(circle(-1.9, 22, 1.5, 8), 25, STONE_LIGHT, true, false)
  p.spire(circle(-1.9, 22, 1.6, 8), k.Y(25), k.Y(29), LEAD)
  // torrecilla del sureste de la girola (1552164135)
  k.walls(circle(-31.8, 50.6, 1.4, 8), 21, STONE_LIGHT, true, false)
  p.spire(circle(-31.8, 50.6, 1.5, 8), k.Y(21), k.Y(24.5), STONE_LIGHT)
}

/**
 * Lo que queda dentro del contorno de la relación sin pieza propia (patios, crujías bajas): un
 * relleno bajo de tejado, con el jardín del claustro de hueco.
 */
function north(k: Cathedral): void {
  const p = k.p
  const top = 8
  const yt = k.Y(top)
  // contorno, sin el compás de la puerta de los Leones (abierto)
  const fill: P2[] = []
  for (const q of OUTLINE) {
    if (q[0] < -60 && q[1] > -1 && q[1] < 17) continue
    fill.push(q)
    if (q[0] === -64 && q[1] === -16.7) fill.push([-63.8, -1.5], [-58.4, -1.5], [-58.4, 14], [-63, 14])
  }
  k.walls(fill, top, STONE, false, false)
  // cubierta con el hueco del claustro (jardín y galerías)
  const hole: P2[] = rectRing(GX[0], GX[1], GX[2], GX[3])
  const tris = ShapeUtils.triangulateShape(
    fill.map(([a, c]) => new Vector2(a, c)),
    [hole.map(([a, c]) => new Vector2(a, c))],
  )
  const all = [...fill, ...hole]
  for (const [i, j, l] of tris) {
    const A = p.P(all[i][0], all[i][1], yt)
    const B = p.P(all[j][0], all[j][1], yt)
    const C = p.P(all[l][0], all[l][1], yt)
    p.quad(A, B, C, C, shade(ROOF_LOW, -0.5), p.P(all[i][0], all[i][1], yt - 1))
  }
}

// ---------------------------------------------------------------------------------------------------

/** la zona que se quita de OSM: dentro del contorno de la relación */
function inZone(lat: number, lon: number): boolean {
  if (Math.abs(lat - LAT) > 0.0012 || Math.abs(lon - LON) > 0.0015) return false
  return pip(toLocal(LAT, LON, lat, lon), OUTLINE)
}

export const TOLEDO_CATHEDRAL: LandmarkDef = {
  id: 'catedral-toledo',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: inZone,
  extent: 105,
  build,
}
