// Catedral de Cádiz (Catedral Nueva, de la Santa Cruz), frente al Campo del Sur: barroca y neoclásica
// (Vicente Acero, 1722; acabada en 1838, las torres en 1845 y 1862). Planta de cruz latina de tres
// naves con capillas, crucero y una gran girola; muros de fuera de piedra ostionera (caliza conchífera
// gris parda) abajo y caliza blanca y mármol arriba; sobre el crucero, la gran cúpula de azulejos
// dorados (la «cúpula de oro», que se ve desde el mar) sobre un tambor blanco con ventanas, y detrás,
// sobre la girola, otra cúpula menor ochavada de piedra con su linterna; a los pies, la fachada
// cóncava y convexa entre las dos torres (de Poniente y de Levante o del Reloj) de ~54 m, rematadas
// en cuerpos de campanas ochavado y redondo con cupulines a modo de observatorio.
//
// En OpenStreetMap: la catedral es la vía 66648047 (building=cathedral, height=20) y las torres, las
// vías 1253014625 (Torre de Poniente) y 1253014626 (Torre de Levante), height=54; el juego dibujaba un
// bloque plano. Se quitan las tres (`zone`: lo que tiene el centro dentro del contorno de la catedral,
// que abarca las torres). La Catedral Vieja (Santa Cruz) con la Torre del Sagrario, la Casa de la
// Contaduría y las casas de alrededor quedan.
//
// Planta: esas vías y la ortofoto PNOA, en metros desde el punto de la vía 66648047 (36.5289521,
// −6.2953183), con el modelo girado al eje de la iglesia: `a` hacia la fachada (rumbo 18°, de ahí
// `yaw`) y `c` hacia el este-sureste (rumbo 108°). De la ortofoto: cúpula del crucero en (4, 1,3), con
// el tambor de ~19 m de diámetro; cúpula de la girola, ochavada, en (−14,6, 2,5), de ~15 m; torres en
// (37,5, −23,7) y (38,6, 25,8), de ~14 m de lado en la base; la fachada en a ≈ 44–46; la girola cierra
// en a ≈ −42 con la capilla saliente hasta −50; capilla ochavada de las reliquias en (−11, −27).
//
// Medidas (es.wikipedia.org/wiki/Catedral_de_la_Santa_Cruz_(Cádiz); en.wikipedia.org/wiki/Cádiz_Cathedral):
// - torres de unos 54 m sobre el suelo (58 sobre el mar), las más altas de la ciudad;
// - cúpula del crucero sobre tambor y pechinas, «cubierta por azulejos dorados»; otra cúpula menor
//   sobre el altar mayor y la girola; otra menor en la capilla de las reliquias;
// - piedra ostionera y caliza en los muros de fuera; mármol en la portada.
// La cúpula, hasta unos 52 m (pie de foto en ipernity.com, «topped by a 52 m. high 'golden' dome»);
// el resto, medido en las fotos de Wikimedia Commons «Vista panorámica de la Catedral de Cádiz desde el
// Campo del Sur» y «Cúpulas de la Catedral de Cádiz» (con las torres de 54 m de escala), «Catedral of
// Cadiz» (desde la playa) y «Torres de la Catedral de Cádiz y torreón de la iglesia de Santa Cruz»:
// muros de ostionera hasta ~19 m con su cornisa blanca, cuerpos altos blancos de las naves, el crucero
// y la girola hasta ~27–29 m, basamento cuadrado de la cúpula hasta ~33,5, tambor hasta ~42,5, casquete
// dorado hasta ~52; cúpula de la girola hasta ~38,5 con la linterna hasta ~44; en las torres, cuerpo
// cuadrado hasta ~29,5, campanas ochavado hasta ~41, cuerpo redondo hasta ~47,5 y cupulín hasta 54.
// En las fotos la cúpula de la girola es de piedra gris clara, no dorada: se pinta así.
// Colores pálidos de partida (el sol del juego satura los tonos cálidos).

import { Color, type Material } from 'three'
import { circle, meshOf, Painter, rgb, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 36.5289521
const LON = -6.2953183

// --- colores ------------------------------------------------------------------------------------
const OST = rgb(0xcdc5b3) // piedra ostionera, gris parda
const WHITE = rgb(0xedebe5) // caliza blanca y mármol
const WHITE_SH = rgb(0xdcd9d1)
const GOLD = rgb(0xdccc9f) // azulejos dorados de la cúpula
const GOLD_DARK = rgb(0xcbbd90)
const GREY = rgb(0xd2cec6) // cúpula de piedra de la girola
const TERRACE = rgb(0xe3e0d9) // azoteas encaladas
const DARK = rgb(0x2b2926)

// --- planta (modelo: a hacia la fachada, c hacia el este-sureste) ---------------------------------

/** contorno de la vía 66648047 en el modelo */
const OUTLINE: P2[] = [[-48.3, 14.4], [-42.0, 14.3], [-28.3, 27.8], [-25.2, 27.1], [-20.2, 26.9], [-6.7, 26.4], [-1.7, 32.1], [-0.2, 32.0], [2.1, 30.0], [9.5, 30.0], [10.5, 31.6], [12.3, 31.1], [16.9, 25.9], [20.7, 26.1], [31.4, 25.6], [32.1, 28.2], [31.5, 29.0], [36.0, 33.0], [36.6, 32.1], [39.0, 32.4], [40.9, 31.8], [41.7, 32.3], [45.8, 28.5], [44.9, 27.6], [45.3, 25.6], [44.8, 23.1], [45.7, 22.3], [41.5, 18.6], [42.6, 15.9], [42.5, 13.3], [41.4, 11.5], [46.2, 8.6], [46.0, 7.1], [44.9, 6.2], [44.8, 0.9], [44.6, -4.8], [45.8, -5.9], [45.6, -7.1], [41.3, -10.3], [42.3, -12.7], [41.7, -15.1], [40.6, -16.8], [44.8, -20.8], [43.9, -21.8], [44.3, -23.9], [43.7, -26.1], [44.6, -26.9], [40.5, -31.1], [39.8, -30.4], [37.3, -30.6], [35.1, -30.1], [34.3, -31.2], [30.3, -26.8], [31.0, -26.1], [30.5, -24.8], [30.5, -22.9], [23.7, -22.7], [13.6, -22.4], [9.2, -27.0], [8.0, -25.4], [0.6, -25.4], [-1.6, -27.9], [-2.3, -27.7], [-5.6, -30.9], [-27.8, -30.4], [-27.1, -21.8], [-29.1, -22.0], [-36.7, -12.9], [-42.0, -7.8], [-44.9, -7.8], [-46.3, -7.2], [-46.2, -5.2], [-46.8, -3.7], [-46.3, -2.1], [-47.8, -1.4], [-48.3, -0.7], [-49.5, 0.6], [-50.1, 2.3], [-49.6, 4.4], [-48.8, 5.4], [-46.8, 7.6], [-48.1, 7.6]]

/** el mismo contorno en metros (norte, este) desde (LAT, LON): lo que se quita de OSM */
const OUTLINE_NE: P2[] = [[-50.4, -1.2], [-44.4, 0.7], [-35.5, 17.7], [-32.3, 18.0], [-27.6, 19.3], [-14.6, 23.1], [-11.5, 30.0], [-10.0, 30.4], [-7.3, 29.2], [-0.2, 31.5], [0.2, 33.3], [2.1, 33.4], [8.1, 29.8], [11.6, 31.2], [22.0, 34.1], [21.9, 36.7], [21.0, 37.3], [24.0, 42.5], [24.9, 41.9], [27.1, 42.9], [29.1, 42.9], [29.6, 43.6], [34.7, 41.2], [34.2, 40.1], [35.1, 38.4], [35.4, 35.8], [36.5, 35.4], [33.7, 30.5], [35.6, 28.3], [36.3, 25.8], [35.8, 23.7], [41.3, 22.5], [41.5, 21.0], [40.8, 19.8], [42.3, 14.7], [44.0, 9.2], [45.4, 8.5], [45.5, 7.3], [42.4, 2.9], [44.1, 1.0], [44.3, -1.5], [43.8, -3.4], [49.0, -6.0], [48.5, -7.2], [49.5, -9.1], [49.6, -11.4], [50.7, -11.8], [48.1, -17.0], [47.2, -16.6], [44.9, -17.6], [42.7, -17.8], [42.3, -19.0], [37.1, -16.2], [37.6, -15.2], [36.6, -14.1], [36.1, -12.3], [29.5, -14.3], [19.8, -17.1], [17.1, -22.8], [15.4, -21.7], [8.5, -24.0], [7.1, -27.0], [6.3, -27.0], [4.3, -31.1], [-17.1, -37.5], [-19.1, -29.1], [-20.9, -29.9], [-30.9, -23.6], [-37.5, -20.4], [-40.3, -21.3], [-41.8, -21.2], [-42.3, -19.2], [-43.4, -17.9], [-43.4, -16.3], [-45.0, -16.1], [-45.7, -15.6], [-47.3, -14.8], [-48.3, -13.3], [-48.5, -11.2], [-48.1, -9.9], [-46.9, -7.2], [-48.1, -7.7]]

const DOME_A = 4.0 // cúpula del crucero
const DOME_C = 1.3
const GIR_A = -14.6 // cúpula de la girola
const GIR_C = 2.5
const TOWERS: P2[] = [[37.5, -23.7], [38.6, 25.8]] // Poniente, Levante
const NAVE_C = 1.3 // eje de la nave (c)

// alturas sobre el suelo de la iglesia
const H_LOW = 19 // muros de ostionera
const H_CORN = 20.2 // con la cornisa blanca
const H_UP = 28 // cuerpos altos blancos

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

/** polígono regular de apotema `ap` */
function poly(a: number, c: number, ap: number, n = 8): P2[] {
  return circle(a, c, ap / Math.cos(Math.PI / n), n)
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

class Catedral {
  readonly p = new Painter()
  readonly solids = new Solids()
  readonly ground: GroundFn
  readonly y0 = 0

  constructor(ground: GroundFn) {
    this.ground = ground
  }

  Y(h: number): number {
    return this.y0 + h
  }

  foot(a: number, c: number): number {
    return Math.min(this.ground(a, c) ?? this.y0, this.y0) - 2
  }

  /** prisma que baja hasta el relieve; `top` sobre el suelo de la iglesia; `win` pone huecos en los lados */
  walls(ring: P2[], top: number, col: Color, cap: Color | null = col, solid = true, win?: (pa: number, pc: number, qa: number, qc: number, na: number, nc: number) => void): void {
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
      win?.(a0, c0, a1, c1, na, nc)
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

  piece(ring: P2[], h0: number, h1: number, col: Color, top = true, bottom = false): void {
    this.p.prism(ring, this.Y(h0), this.Y(h1), col, top, bottom)
  }

  /** hueco plano (silueta [u, h]) en un muro de (pa, pc) con dirección `dir` y normal (na, nc) hacia fuera */
  hole(pa: number, pc: number, dir: number, na: number, nc: number, outline: P2[], col = DARK): void {
    // el grueso del slab va a la derecha de `dir`: (−sin, cos)
    const right = -Math.sin(dir) * na + Math.cos(dir) * nc
    const t0 = right > 0 ? -0.05 : -0.14
    const t1 = right > 0 ? 0.14 : 0.05
    this.p.slab(pa, pc, dir, outline.map(([u, h]): P2 => [u, this.Y(h)]), [], t0, t1, col)
  }

  /** cúpula pequeña encalada (bóveda vista sobre la azotea) */
  vault(a: number, c: number, r: number, h: number): void {
    const p = this.p
    p.lathe(a, c, [[r, this.Y(h - 0.2)], [r, this.Y(h + 0.3)], [r * 0.85, this.Y(h + 0.3 + r * 0.25)], [r * 0.55, this.Y(h + 0.3 + r * 0.42)], [0, this.Y(h + 0.3 + r * 0.5)]], TERRACE, 12)
  }
}

/** ventanas del muro bajo: una cuadrada abajo y un óculo arriba cada ~9 m */
function lowWindows(k: Catedral) {
  return (a0: number, c0: number, a1: number, c1: number, na: number, nc: number): void => {
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 7) return
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const n = Math.max(1, Math.round(len / 9))
    for (let i = 0; i < n; i++) {
      const u = (len * (i + 0.5)) / n
      k.hole(a0, c0, dir, na, nc, [[u - 0.8, 7.5], [u + 0.8, 7.5], [u + 0.8, 10], [u - 0.8, 10]])
      k.hole(a0, c0, dir, na, nc, circle(u, 14.5, 0.9, 10))
    }
  }
}

// --- cuerpo de la iglesia -------------------------------------------------------------------------

function body(k: Catedral): void {
  // muros de ostionera con la cornisa blanca y la azotea
  k.walls(OUTLINE, H_LOW, OST, null, true, lowWindows(k))
  k.piece(OUTLINE, H_LOW, H_CORN, WHITE_SH, false)
  k.p.cap(OUTLINE, k.Y(H_CORN), TERRACE, true)
  k.piece(OUTLINE, H_CORN, H_CORN + 0.8, WHITE, false) // pretil

  // nave central, alta y blanca, de la fachada al crucero
  const nc0 = NAVE_C - 9.5
  const nc1 = NAVE_C + 9.5
  k.walls(rect(13.5, 41, nc0, nc1), H_UP, WHITE_SH, TERRACE)
  k.piece(rect(13.5, 41, nc0 - 0.4, nc1 + 0.4), H_UP, H_UP + 0.8, WHITE, false)
  for (const a of [18, 24, 30, 36]) {
    for (const [c, s] of [[nc0, -1], [nc1, 1]] as const) k.hole(a - 1, c, 0, 0, s, arched(0, 2, 22, 26.2))
  }
  // brazos del crucero
  k.walls(rect(-5.5, 13.5, -27, 29), H_UP - 1, WHITE_SH, TERRACE)
  k.piece(rect(-5.9, 13.9, -27.4, 29.4), H_UP - 1, H_UP - 0.2, WHITE, false)
  for (const [c, s] of [[-27, -1], [29, 1]] as const) {
    // frente del brazo: ventana grande y frontón
    k.p.slab(4 - 1.6, c, 0, arched(0, 3.2, k.Y(20.5), k.Y(25.5)).map(([u, y]): P2 => [u, y]), [], s > 0 ? -0.05 : -0.14, s > 0 ? 0.14 : 0.05, DARK)
    const pts: P2[] = [[-5.5, k.Y(H_UP - 1)], [13.5, k.Y(H_UP - 1)], [4, k.Y(H_UP + 2.6)]]
    k.p.slab(0, c - (s > 0 ? 0 : 0.8), 0, pts, [], 0, 0.8, WHITE)
  }
  // cuerpo alto de la girola (ochavado) alrededor de la cúpula menor
  k.walls(poly(GIR_A, GIR_C, 10.5), H_UP - 1.5, WHITE_SH, TERRACE)
  k.piece(poly(GIR_A, GIR_C, 10.8), H_UP - 1.5, H_UP - 0.8, WHITE, false)

  // bóvedas encaladas sobre las azoteas
  for (const a of [33, 24]) k.vault(a, NAVE_C, 3.6, H_UP + 0.1)
  for (const a of [34, 22]) {
    k.vault(a, NAVE_C - 15.5, 3.2, H_CORN)
    k.vault(a, NAVE_C + 15.5, 3.2, H_CORN)
  }
  k.vault(3.5, -16.5, 3.4, H_UP - 0.9)
  k.vault(3.5, 19.5, 3.4, H_UP - 0.9)
  for (const deg of [100, 128, 154, 180, 206, 232, 260]) {
    const t = (deg * Math.PI) / 180
    k.vault(GIR_A + 18 * Math.cos(t), GIR_C + 18 * Math.sin(t), 3.0, H_CORN)
  }

  // capilla ochavada de las reliquias, con su cupulín
  k.walls(poly(-11, -26.5, 3.2), H_CORN + 2.5, WHITE_SH, null)
  k.p.lathe(-11, -26.5, [[3.4, k.Y(H_CORN + 2.5)], [3.2, k.Y(H_CORN + 3.6)], [2.4, k.Y(H_CORN + 4.8)], [1.2, k.Y(H_CORN + 5.5)], [0.4, k.Y(H_CORN + 5.7)], [0.4, k.Y(H_CORN + 6.4)], [0, k.Y(H_CORN + 6.8)]], GREY, 8)
}

// --- cúpulas ---------------------------------------------------------------------------------------

function domes(k: Catedral): void {
  const p = k.p
  // basamento cuadrado del crucero, con machones en las esquinas
  const B = 10.4
  k.walls(rect(DOME_A - B, DOME_A + B, DOME_C - B, DOME_C + B), 33.5, WHITE, TERRACE)
  k.piece(rect(DOME_A - B - 0.4, DOME_A + B + 0.4, DOME_C - B - 0.4, DOME_C + B + 0.4), 32.6, 33.5, WHITE_SH, false)
  for (const [sa, sc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const a = DOME_A + sa * (B - 1.3)
    const c = DOME_C + sc * (B - 1.3)
    k.piece(rect(a - 1.6, a + 1.6, c - 1.6, c + 1.6), 33.5, 36.5, WHITE)
    p.lathe(a, c, [[0.7, k.Y(36.5)], [0.9, k.Y(37.2)], [0.5, k.Y(38)], [0, k.Y(38.6)]], WHITE, 8)
  }
  for (const [dir, na, nc, ua, uc] of [[Math.PI / 2, -1, 0, DOME_A - B, DOME_C - B], [Math.PI / 2, 1, 0, DOME_A + B, DOME_C - B], [0, 0, -1, DOME_A - B, DOME_C - B], [0, 0, 1, DOME_A - B, DOME_C + B]] as const) {
    for (const u of [B - 3, B + 3]) k.hole(ua, uc, dir, na, nc, arched(u - 1, u + 1, 28.5, 31.8))
  }

  // tambor blanco con ocho ventanas y pilastras pareadas
  const RD = 9.4
  p.lathe(DOME_A, DOME_C, [[RD, k.Y(33.3)], [RD, k.Y(42.4)]], WHITE, 32)
  p.lathe(DOME_A, DOME_C, [[RD + 0.1, k.Y(42.3)], [RD + 0.7, k.Y(42.7)], [RD + 0.7, k.Y(43.5)], [RD - 0.2, k.Y(43.6)]], WHITE_SH, 32)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    const na = Math.cos(t)
    const nc = Math.sin(t)
    const dir = t + Math.PI / 2
    const a = DOME_A + na * (RD - 0.1) - Math.cos(dir) * 1.1
    const c = DOME_C + nc * (RD - 0.1) - Math.sin(dir) * 1.1
    k.hole(a, c, dir, na, nc, arched(0, 2.2, 35.3, 40.6))
    for (const dt of [-0.17, -0.12]) {
      const tt = (i / 8) * Math.PI * 2 + dt + 0.145
      p.cylinder(DOME_A + Math.cos(tt) * (RD + 0.2), DOME_C + Math.sin(tt) * (RD + 0.2), 0.32, k.Y(33.5), k.Y(42.3), WHITE_SH, 6)
    }
  }
  // casquete de azulejos dorados (un poco rebajado) con sus nervios y el remate
  const RC = 9.3
  const prof: P2[] = []
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * (Math.PI / 2)
    prof.push([Math.max(0.6, RC * Math.cos(t)), k.Y(43.5 + 8.2 * Math.sin(t))])
  }
  prof.push([0, k.Y(51.75)])
  p.lathe(DOME_A, DOME_C, prof, GOLD, 32)
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2
    let prev: [number, number, number] | null = null
    for (let j = 0; j <= 6; j++) {
      const s = (j / 6) * (Math.PI / 2) * 0.93
      const r = RC * Math.cos(s) + 0.08
      const q: [number, number, number] = [DOME_A + Math.cos(t) * r, DOME_C + Math.sin(t) * r, k.Y(43.5 + 8.2 * Math.sin(s) + 0.05)]
      if (prev) p.beam(prev, q, 0.28, 0.16, GOLD_DARK)
      prev = q
    }
  }
  p.lathe(DOME_A, DOME_C, [[0.9, k.Y(51.6)], [0.9, k.Y(52.6)], [0.6, k.Y(52.9)], [0.35, k.Y(53.6)], [0, k.Y(54.0)]], WHITE, 10)
  k.solids.cyl(DOME_A, DOME_C, RD, 0, 51.5)

  // cúpula de la girola: tambor ochavado, casquete de ocho paños de piedra y linterna
  k.walls(poly(GIR_A, GIR_C, 7.2), 32.5, WHITE, null)
  k.piece(poly(GIR_A, GIR_C, 7.6), 32.3, 33.1, WHITE_SH, true)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2
    const na = Math.cos(t)
    const nc = Math.sin(t)
    const dir = t + Math.PI / 2
    const ap = 7.2
    k.hole(GIR_A + na * ap - Math.cos(dir) * 0.9, GIR_C + nc * ap - Math.sin(dir) * 0.9, dir, na, nc, arched(0, 1.8, 28.3, 31.3))
  }
  const gp: P2[] = []
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8) * (Math.PI / 2)
    gp.push([Math.max(1.4, 7.3 * Math.cos(t)), k.Y(33.1 + 5.6 * Math.sin(t))])
  }
  p.lathe(GIR_A, GIR_C, gp, GREY, 8)
  p.lathe(GIR_A, GIR_C, [[1.4, k.Y(38.6)], [1.4, k.Y(41.2)], [1.7, k.Y(41.5)], [1.0, k.Y(42.4)], [0.35, k.Y(42.8)], [0.35, k.Y(43.6)], [0, k.Y(44.2)]], WHITE, 8)
  k.solids.cyl(GIR_A, GIR_C, 7.6, 0, 38.6)
}

// --- torres y fachada ----------------------------------------------------------------------------

function towers(k: Catedral): void {
  const p = k.p
  for (const [A, C] of TOWERS) {
    const H = 6.8
    k.walls(rect(A - H, A + H, C - H, C + H), 29.5, WHITE, TERRACE)
    for (const h of [H_CORN - 1.2, 28.7]) k.piece(rect(A - H - 0.3, A + H + 0.3, C - H - 0.3, C + H + 0.3), h, h + 0.8, WHITE_SH, true)
    // pilastras en las esquinas
    for (const [sa, sc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const a = A + sa * (H - 0.5)
      const c = C + sc * (H - 0.5)
      k.piece(rect(a - 0.7, a + 0.7, c - 0.7, c + 0.7), 0, 28.7, WHITE_SH, false)
      p.lathe(A + sa * (H - 0.6), C + sc * (H - 0.6), [[0.55, k.Y(29.5)], [0.7, k.Y(30.4)], [0.3, k.Y(31.4)], [0, k.Y(31.9)]], WHITE, 8)
    }
    // ventanas del cuerpo cuadrado
    for (const [dir, na, nc, oa, oc] of [[Math.PI / 2, 1, 0, A + H, C - H], [Math.PI / 2, -1, 0, A - H, C - H], [0, 0, 1, A - H, C + H], [0, 0, -1, A - H, C - H]] as const) {
      k.hole(oa, oc, dir, na, nc, arched(H - 0.8, H + 0.8, 22.5, 26.3))
    }
    // cuerpo de campanas ochavado con sus arcos y columnas
    const AP = 5.1
    k.piece(poly(A, C, AP), 29.5, 41, WHITE, false)
    k.piece(poly(A, C, AP + 0.4), 40.6, 41.6, WHITE_SH, true)
    k.piece(poly(A, C, AP + 0.6), 29.5, 30.4, WHITE_SH, true)
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) / 8) * Math.PI * 2
      const na = Math.cos(t)
      const nc = Math.sin(t)
      const dir = t + Math.PI / 2
      k.hole(A + na * AP - Math.cos(dir) * 0.85, C + nc * AP - Math.sin(dir) * 0.85, dir, na, nc, arched(0, 1.7, 32.5, 38.8))
      const tc = (i / 8) * Math.PI * 2
      const rc = AP / Math.cos(Math.PI / 8) + 0.15
      p.cylinder(A + Math.cos(tc) * rc, C + Math.sin(tc) * rc, 0.3, k.Y(30.4), k.Y(40.6), WHITE_SH, 6)
    }
    // cuerpo redondo, cupulín y linterna (observatorio)
    const RR = 3.7
    p.lathe(A, C, [[RR, k.Y(41.5)], [RR, k.Y(47)], [RR + 0.4, k.Y(47.3)], [RR + 0.4, k.Y(47.9)], [RR - 0.1, k.Y(48)]], WHITE, 16)
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2
      const dir = t + Math.PI / 2
      k.hole(A + Math.cos(t) * (RR - 0.05) - Math.cos(dir) * 0.6, C + Math.sin(t) * (RR - 0.05) - Math.sin(dir) * 0.6, dir, Math.cos(t), Math.sin(t), arched(0, 1.2, 42.8, 46.2))
    }
    p.lathe(A, C, [[RR - 0.1, k.Y(47.9)], [RR - 0.4, k.Y(49.3)], [2.6, k.Y(50.5)], [1.4, k.Y(51.3)], [0.7, k.Y(51.5)], [0.7, k.Y(52.6)], [0.9, k.Y(52.8)], [0.4, k.Y(53.4)], [0, k.Y(54)]], WHITE_SH, 16)
    k.solids.box(A - H, A + H, C - H, C + H, -3, 29.5)
    k.solids.cyl(A, C, AP + 0.5, 29.5, 54)
  }
}

function facade(k: Catedral): void {
  const p = k.p
  // cuerpo de la fachada entre las torres: los lados algo hundidos y el centro adelantado
  const c0 = -16.9
  const c1 = 18.8
  k.walls(rect(40.5, 44.8, c0, c1), 27, WHITE, TERRACE)
  k.walls(rect(44.8, 46.2, NAVE_C - 7, NAVE_C + 7), 25.5, WHITE, TERRACE)
  k.piece(rect(40.5, 45.2, c0, c1), 26.2, 27.2, WHITE_SH, true)
  k.piece(rect(46.2, 46.6, NAVE_C - 7.3, NAVE_C + 7.3), 24.7, 25.7, WHITE_SH, true)
  // columnas pareadas en los dos cuerpos
  for (const dc of [-6.3, -4.9, 4.9, 6.3]) {
    p.cylinder(46.5, NAVE_C + dc, 0.42, k.Y(0), k.Y(12), WHITE_SH, 8)
    p.cylinder(46.5, NAVE_C + dc, 0.36, k.Y(13), k.Y(24.5), WHITE_SH, 8)
  }
  k.piece(rect(46.2, 47.0, NAVE_C - 7.3, NAVE_C + 7.3), 12, 13, WHITE_SH, true)
  for (const dc of [-13, -10, 11, 14]) p.cylinder(45.2, NAVE_C + dc, 0.4, k.Y(0), k.Y(25.8), WHITE_SH, 8)
  // portada: puerta, hornacina y ventana alta
  k.hole(46.2, NAVE_C - 2.2, Math.PI / 2, 1, 0, arched(0, 4.4, 0, 9.5))
  k.hole(46.2, NAVE_C - 1.6, Math.PI / 2, 1, 0, arched(0, 3.2, 15.5, 21.5))
  for (const dc of [-12, 12.5]) {
    k.hole(44.8, NAVE_C + dc - 1.2, Math.PI / 2, 1, 0, arched(0, 2.4, 0, 6.5))
    k.hole(44.8, NAVE_C + dc - 0.9, Math.PI / 2, 1, 0, arched(0, 1.8, 15, 19.5))
  }
  // remate: frontón curvo sobre el centro con la cruz
  const pts: P2[] = []
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * Math.PI
    pts.push([NAVE_C + 6.5 * Math.cos(t), k.Y(25.7 + 4.3 * Math.sin(t))])
  }
  k.p.slab(46.4, 0, Math.PI / 2, pts, [], 0, 1.4, WHITE)
  k.piece(rect(45.3, 45.9, NAVE_C - 0.25, NAVE_C + 0.25), 29.8, 33, WHITE_SH, true)
  k.piece(rect(45.3, 45.9, NAVE_C - 1.0, NAVE_C + 1.0), 31.6, 32.1, WHITE_SH, true)
  // estatuas sobre la cornisa
  for (const dc of [-14, -9, 11, 16]) {
    k.piece(rect(43.5, 44.5, NAVE_C + dc - 0.5, NAVE_C + dc + 0.5), 27.2, 28, WHITE_SH, true)
    p.lathe(44, NAVE_C + dc, [[0.35, k.Y(28)], [0.4, k.Y(29.5)], [0.25, k.Y(30)], [0.2, k.Y(30.4)], [0, k.Y(30.6)]], WHITE, 6)
  }
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const k = new Catedral(ground)
  body(k)
  domes(k)
  towers(k)
  facade(k)
  return { object: meshOf(k.p, material), inside: (x, y, z) => k.solids.inside(x, y, z) }
}

function inZone(lat: number, lon: number): boolean {
  if (Math.abs(lat - LAT) > 0.0006 || Math.abs(lon - LON) > 0.0007) return false
  return pip(toLocal(LAT, LON, lat, lon), OUTLINE_NE)
}

export const CADIZ_CATHEDRAL: LandmarkDef = {
  id: 'catedral-cadiz',
  lat: LAT,
  lon: LON,
  // el eje de la iglesia va a rumbo 18° (de la girola a la fachada)
  yaw: -18,
  replaces: 0,
  zone: inZone,
  extent: 60,
  build,
}
