// Catedral de Mallorca (la Seu, Palma): gótico levantino de arenisca dorada (marès) sobre la muralla
// del Parc de la Mar, junto al Palau de l'Almudaina. Tres naves sin crucero ni girola, la central
// altísima, con el bosque de contrafuertes y pináculos a los dos lados y los arbotantes dobles; en la
// cabecera, la capilla Real (más baja que la nave) con el rosetón gigante encima —el «ojo del gótico»—
// y detrás la capilla de la Trinidad, aún más baja; a los pies, la fachada neogótica (Peyronet y
// Pavía, s. XIX) con dos torres centrales de agujas finas, dos de esquina más bajas y el hastial;
// al norte, el campanario macizo y cuadrado con la casa de l'Almoina y las dependencias del cabildo.
//
// En OpenStreetMap es una sola vía, 25883629 (building=cathedral, height=44), que el juego dibujaba
// como una caja alta con ventanas; se quita (`zone`: lo que tiene el centro dentro de su contorno).
// El Palau de l'Almudaina, el Museu Diocesà y las casas de alrededor quedan.
//
// Planta: esa vía y la ortofoto PNOA, en metros desde el punto de la vía (39.5674732, 2.6481680),
// con el modelo girado al eje de la iglesia: `a` hacia la cabecera (rumbo 121°, de ahí `yaw`) y `c`
// hacia el mar (rumbo 211°). El eje de la nave central va por c = −1,5. De la ortofoto: fachada a
// a ≈ −35 (las torres salen hasta −42), muro de la cabecera de la nave en a ≈ 42,5, capilla Real y de
// la Trinidad hasta a ≈ 75; nave central de ~20 m de ancho por fuera, contrafuertes mayores en
// a = −25,7, −17,1, −7,1, 5, 15, 24,3, 33,6 y 42,9 (el tramo quinto, el de los portales, es el ancho),
// con pilas de 10 m de fondo hasta 28 m del eje; campanario en (10, −33), girado respecto a la nave.
//
// Medidas (ca.wikipedia.org/wiki/Catedral_de_Mallorca; es.wikipedia.org/wiki/Catedral_de_Palma_de_Mallorca;
// en.wikipedia.org/wiki/Palma_Cathedral):
// - 121 m de largo, 55 m de ancho (40 por dentro); nave central de 44 m de alto por dentro;
// - en cada lado 8 contrafuertes mayores y 14 menores (dos por capilla); pináculos en todos los de
//   mediodía y, a tramuntana, solo en el primero de levante;
// - rosetón mayor de 13,3–13,8 m de diámetro con la estrella de seis puntas, con el borde de abajo a
//   unos 30 m de alto; tres rosetones más en la fachada de poniente (el central, menor);
// - campanario de planta cuadrada, 47,8 m, rematado por contrafuertes en estrella, sin aguja;
// - fachada de poniente con cuatro torres (dos centrales más altas, con agujas) y un gran arbotante a
//   cada lado entre la central y la de esquina; portal del Mirador al sur, en el quinto tramo.
// Alturas por fuera medidas en las fotos de Wikimedia Commons «Palma de Mallorca cathedral seen from
// the side» (de frente al flanco sur, escala: los tramos de ~9,5 m), «Kathedrale von Palma II» (desde
// el suroeste), «Palma de Mallorca, Kathedrale La Seu -- 2009 -- 5», «Catedral palma» (desde el mar)
// y «Absis catedral mallorca» (los arbotantes dobles y el rosetón): capillas hasta ~17,5 m con sus
// pináculos hasta ~26, naves laterales hasta ~30,5, nave central hasta ~45 (tejado de poca pendiente),
// agujas de las torres centrales de la fachada hasta ~61 m y las de esquina hasta ~47.
// Colores: marès dorado (de partida muy pálido: el sol del juego satura los tonos cálidos).

import { Color, type Material } from 'three'
import { circle, meshOf, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 39.5674732
const LON = 2.648168

// --- colores ------------------------------------------------------------------------------------
const STONE = rgb(0xe0d8c6) // marès dorado
const STONE_LIGHT = rgb(0xe9e3d5)
const STONE_DARK = rgb(0xcdc4b1)
const ROOF = rgb(0xc2b9a9) // teja de la nave, parda clara
const TILE = rgb(0xc9b7a6) // teja árabe de las dependencias
const TERRACE = rgb(0xd8d0bf)
const DARK = rgb(0x2c2a2a) // vidrieras y huecos vistos desde fuera
const GLASS = rgb(0x39404a) // vidriera del rosetón

// --- planta ------------------------------------------------------------------------------------

/** contorno de la vía 25883629 en metros (norte, este) desde (LAT, LON): lo que se quita de OSM */
const OUTLINE_NE: P2[] = [[-1.6, -51.0], [-5.3, -45.5], [-4.0, -42.8], [-20.9, -16.4], [-43.7, 20.6], [-43.6, 30.5], [-46.5, 53.5], [-42.3, 61.6], [-36.1, 65.6], [-28.0, 66.3], [-17.5, 51.2], [-11.3, 54.4], [-7.5, 54.4], [-3.1, 47.9], [1.6, 51.1], [4.3, 47.0], [8.8, 49.4], [7.6, 52.0], [13.5, 54.6], [26.9, 60.6], [28.6, 61.4], [30.2, 62.1], [30.7, 61.0], [31.5, 59.3], [35.0, 51.7], [37.6, 46.3], [38.4, 44.8], [33.1, 42.4], [35.3, 40.1], [35.3, 38.8], [35.0, 37.8], [33.8, 34.7], [38.8, 22.4], [34.9, 21.3], [31.5, 20.3], [23.5, 17.0], [25.9, 13.2], [43.7, -14.1], [45.8, -12.7], [49.4, -18.1], [44.9, -21.3], [42.6, -20.4], [34.2, -25.9], [36.2, -29.4], [31.1, -33.1], [30.0, -32.3], [24.6, -35.7], [18.2, -39.8], [18.9, -41.0], [14.7, -43.3], [12.9, -42.7], [11.3, -40.7], [2.4, -45.6], [3.3, -48.0]]

const AXC = -1.5 // eje de la nave central (c)
const A_TOW = -42 // frente de las torres de la fachada
const A_FAC = -40.5 // frente del muro de la fachada
const A_W = -35 // muro de poniente de las naves (detrás de la fachada)
const A_E = 42.5 // muro de levante de la nave central (el del rosetón)
/** contrafuertes mayores (a) */
const BUTT = [-25.7, -17.1, -7.1, 5.0, 15.0, 24.3, 33.6, 42.9]
const S_NAVE = 10 // cara de fuera del claristorio (desde el eje)
const S_AISLE = 19.5 // muro de fuera de las naves laterales
const S_CHAP = 26.5 // muro de fuera de las capillas
const S_PIER0 = 18.5 // pilas de los contrafuertes mayores, de aquí…
const S_PIER1 = 28.2 // … a aquí
const PIER_HW = 1.7 // medio ancho (a lo largo de a)

// alturas sobre el suelo de la iglesia
const H_CHAP = 17.5
const H_AISLE = 30.5
const H_NAVE = 45
const H_RIDGE = 47.5
const H_PIER = 45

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

/** octógono (o polígono de n lados) de apotema `ap`, con un lado de cara a los ejes */
function poly(a: number, c: number, ap: number, n = 8): P2[] {
  const r = ap / Math.cos(Math.PI / n)
  return circle(a, c, r, n)
}

/** ventana apuntada: hueco de u0 a u1, de y0 a la clave y1 (puntos [u, y]) */
function lancet(u0: number, u1: number, y0: number, y1: number, n = 4): P2[] {
  const w = u1 - u0
  const um = (u0 + u1) / 2
  const ys = Math.max(y0 + 0.1, y1 - w * 0.9)
  const tm = Math.PI / 3
  const out: P2[] = [[u0, y0], [u1, y0], [u1, ys]]
  for (let i = 1; i < n; i++) {
    const t = (i / n) * tm
    const k = (1 - Math.cos(t)) / (1 - Math.cos(tm))
    out.push([u1 - (w / 2) * k, ys + ((y1 - ys) * Math.sin(t)) / Math.sin(tm)])
  }
  out.push([um, y1])
  for (let i = n - 1; i >= 1; i--) {
    const t = (i / n) * tm
    const k = (1 - Math.cos(t)) / (1 - Math.cos(tm))
    out.push([u0 + (w / 2) * k, ys + ((y1 - ys) * Math.sin(t)) / Math.sin(tm)])
  }
  out.push([u0, ys])
  return out
}

class Seu {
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

  /** pie de los muros: un poco por debajo del relieve (o del suelo de la iglesia) */
  foot(a: number, c: number): number {
    return Math.min(this.ground(a, c) ?? this.y0, this.y0) - 2
  }

  /** prisma que baja hasta el relieve; `top` sobre el suelo de la iglesia */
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

  block(a0: number, a1: number, c0: number, c1: number, top: number, col: Color, cap: Color | null = col): void {
    this.walls(rect(a0, a1, c0, c1), top, col, cap)
  }

  /** prisma colgado (de h0 a h1), sin bajar al relieve */
  piece(ring: P2[], h0: number, h1: number, col: Color, top = true, bottom = false): void {
    this.p.prism(ring, this.Y(h0), this.Y(h1), col, top, bottom)
  }

  /** pináculo: fuste cuadrado y aguja */
  pinnacle(a: number, c: number, h0: number, h1: number, r: number, col = STONE): void {
    const hm = h0 + (h1 - h0) * 0.42
    this.piece(rect(a - r, a + r, c - r, c + r), h0, hm, col)
    const k = r * 1.15
    this.p.spire(rect(a - k, a + k, c - k, c + k), this.Y(hm), this.Y(h1), shade(col, 0.4))
  }

  /** ventana en una cara paralela al eje a (muro en c = cFace; `out` = ±1 hacia fuera) */
  winA(aMid: number, cFace: number, out: number, w: number, h0: number, h1: number, col = DARK): void {
    const t0 = out > 0 ? -0.05 : -0.14
    const t1 = out > 0 ? 0.14 : 0.05
    this.p.slab(aMid - w / 2, cFace, 0, lancet(0, w, this.Y(h0), this.Y(h1)), [], t0, t1, col)
  }

  /** ventana en una cara perpendicular al eje (muro en a = aFace; `out` = ±1 hacia fuera) */
  winC(cMid: number, aFace: number, out: number, w: number, h0: number, h1: number, col = DARK): void {
    // (slab con dir = +c: el grueso va hacia −a)
    const t0 = out > 0 ? -0.14 : -0.05
    const t1 = out > 0 ? 0.05 : 0.14
    this.p.slab(aFace, cMid - w / 2, Math.PI / 2, lancet(0, w, this.Y(h0), this.Y(h1)), [], t0, t1, col)
  }

  /** pieza plana en un plano perpendicular al eje (a = aFace), silueta [c, h] y grueso de a0 a a1 */
  crossSlab(a0: number, a1: number, outline: P2[], holes: P2[][], col: Color): void {
    const o = outline.map(([c, h]): P2 => [c, this.Y(h)])
    const hs = holes.map((r) => r.map(([c, h]): P2 => [c, this.Y(h)]))
    // dir = +c: el grueso t va hacia −a desde el origen
    this.p.slab(a1, 0, Math.PI / 2, o, hs, 0, a1 - a0, col)
  }

  /** pieza plana en un plano a lo largo del eje (en c = c0..c1), silueta [a, h] */
  longSlab(c0: number, c1: number, outline: P2[], col: Color): void {
    const o = outline.map(([a, h]): P2 => [a, this.Y(h)])
    // dir = 0 (u = a): el grueso t va hacia +c
    this.p.slab(0, c0, 0, o, [], 0, c1 - c0, col)
  }

  /** tejado a dos aguas con la cumbrera a lo largo de a */
  gableA(a0: number, a1: number, c0: number, c1: number, hE: number, hR: number, col: Color): void {
    const p = this.p
    const ye = this.Y(hE)
    const yr = this.Y(hR)
    const cm = (c0 + c1) / 2
    const ins = p.P((a0 + a1) / 2, cm, ye - 1)
    p.quad(p.P(a0, c0, ye), p.P(a1, c0, ye), p.P(a1, cm, yr), p.P(a0, cm, yr), col, ins)
    p.quad(p.P(a0, c1, ye), p.P(a1, c1, ye), p.P(a1, cm, yr), p.P(a0, cm, yr), col, ins)
    // hastiales de piedra
    p.quad(p.P(a0, c0, ye), p.P(a0, c1, ye), p.P(a0, cm, yr), p.P(a0, cm, yr), STONE, p.P(a0 + 1, cm, ye))
    p.quad(p.P(a1, c0, ye), p.P(a1, c1, ye), p.P(a1, cm, yr), p.P(a1, cm, yr), STONE, p.P(a1 - 1, cm, ye))
  }

  /**
   * Arbotante: banda arqueada en el plano del contrafuerte (a = aC), del muro (s0) a la pila (s1)
   * por el lado `side` (±1, + hacia el mar). Arriba recta de hTop0 (muro) a hTop1 (pila); intradós
   * curvo de hIn0 (muro) a hIn1 (pila).
   */
  flyer(aC: number, side: number, s0: number, s1: number, hTop0: number, hTop1: number, hIn0: number, hIn1: number, th = 1.1): void {
    const pts: P2[] = []
    const n = 8
    pts.push([AXC + side * s0, hTop0], [AXC + side * s1, hTop1])
    for (let i = 0; i <= n; i++) {
      const t = 1 - i / n // de la pila al muro
      const s = s0 + (s1 - s0) * t
      const h = hIn1 + (hIn0 - hIn1) * Math.sqrt(Math.max(0, 1 - t * t)) // cuarto de elipse
      pts.push([AXC + side * s, h])
    }
    this.crossSlab(aC - th / 2, aC + th / 2, side > 0 ? pts : pts.slice().reverse(), [], STONE)
  }
}

// --- naves y capillas -----------------------------------------------------------------------------

function naves(k: Seu): void {
  const cN0 = AXC - S_NAVE
  const cN1 = AXC + S_NAVE
  // nave central (claristorio) con su tejado de poca pendiente
  k.walls(rect(A_W, A_E, cN0, cN1), H_NAVE, STONE, null)
  k.gableA(A_W, A_E, cN0, cN1, H_NAVE, H_RIDGE, ROOF)
  // pretil del alero
  for (const c of [cN0, cN1]) k.piece(rect(A_W, A_E, c - 0.4, c + 0.4), H_NAVE, H_NAVE + 0.9, STONE_LIGHT)

  for (const side of [-1, 1]) {
    const cIn = AXC + side * S_NAVE
    const cA = AXC + side * S_AISLE
    const cC = AXC + side * S_CHAP
    // naves laterales y capillas (terrazas)
    k.walls(rect(A_W, A_E, Math.min(cIn, cA), Math.max(cIn, cA)), H_AISLE, STONE, TERRACE)
    k.walls(rect(A_W, A_E, Math.min(cA, cC), Math.max(cA, cC)), H_CHAP, STONE, TERRACE)
    // pretiles
    k.piece(rect(A_W, A_E, cA - 0.35, cA + 0.35), H_AISLE, H_AISLE + 0.9, STONE_LIGHT)
    k.piece(rect(A_W, A_E, cC - 0.35, cC + 0.35), H_CHAP, H_CHAP + 1.0, STONE_LIGHT)

    // contrafuertes mayores: la pila de fuera y los dos arbotantes sobre la nave lateral
    for (let i = 0; i < BUTT.length; i++) {
      const a = BUTT[i]
      const last = i === BUTT.length - 1
      const hw = last ? PIER_HW + 0.6 : PIER_HW
      const s1 = S_PIER1
      const c0 = AXC + side * S_PIER0
      const c1 = AXC + side * s1
      k.walls(rect(a - hw, a + hw, Math.min(c0, c1), Math.max(c0, c1)), H_CHAP + 2, STONE)
      // de la terraza arriba la pila se adelgaza un poco hacia fuera, por tramos (impostas)
      const cOut = AXC + side * (s1 - 0.8)
      k.piece(rect(a - hw, a + hw, Math.min(c0, cOut), Math.max(c0, cOut)), H_CHAP + 2, H_PIER - 3, STONE)
      const cOut2 = AXC + side * (s1 - 1.6)
      k.piece(rect(a - hw + 0.2, a + hw - 0.2, Math.min(c0, cOut2), Math.max(c0, cOut2)), H_PIER - 3, H_PIER, STONE)
      for (const h of [24, 31, 38]) {
        const cc = AXC + side * (s1 - 0.5)
        k.piece(rect(a - hw - 0.15, a + hw + 0.15, Math.min(c0, cc), Math.max(c0, cc)), h, h + 0.45, STONE_LIGHT)
      }
      // pináculos: el de dentro, alto, en todos; en el sur, también uno más bajo en la cara de fuera
      const south = side > 0
      if (south || i === BUTT.length - 1 || i === BUTT.length - 2) {
        k.pinnacle(a, AXC + side * (S_PIER0 + 1.3), H_PIER, H_PIER + 7.5, 1.0)
      }
      if (south) k.pinnacle(a, AXC + side * (s1 - 2.6), H_PIER, H_PIER + 4, 0.75)
      if (south && !last) for (const da of [-hw + 0.45, hw - 0.45]) k.pinnacle(a + da, AXC + side * (s1 + 0.1), H_CHAP + 2, H_CHAP + 10.5, 0.42)
      // arbotantes dobles
      if (!last) {
        k.flyer(a, side, S_NAVE, S_PIER0, H_NAVE - 0.6, H_PIER - 1.0, H_NAVE - 3.2, H_PIER - 5.5)
        k.flyer(a, side, S_NAVE, S_PIER0, H_AISLE + 6.5, H_AISLE + 5.5, H_AISLE + 3.6, H_AISLE + 1.0, 1.0)
      }
      // contrafuerte del muro de la nave donde llegan los arbotantes
      k.piece(rect(a - 1.0, a + 1.0, Math.min(cIn, cIn + side * 0.8), Math.max(cIn, cIn + side * 0.8)), H_AISLE, H_NAVE + 0.9, STONE)
      if (!last) k.pinnacle(a, cIn + side * 0.4, H_NAVE + 0.9, H_NAVE + 5, 0.55)
      k.solids.box(a - hw, a + hw, Math.min(c0, c1), Math.max(c0, c1), -3, H_PIER)
    }

    // capillas: dos contrafuertes menores por tramo (con pináculos en el sur), ventanas
    const bays: Array<[number, number]> = [[A_W, BUTT[0]]]
    for (let i = 0; i + 1 < BUTT.length; i++) bays.push([BUTT[i], BUTT[i + 1]])
    for (const [b0, b1] of bays) {
      const u0 = b0 + (b0 === A_W ? 0 : PIER_HW)
      const u1 = b1 - PIER_HW
      const w = u1 - u0
      const portal = side > 0 && b0 === BUTT[2] // portal del Mirador (tramo quinto)
      for (const f of [1 / 3, 2 / 3]) {
        const a = u0 + w * f
        if (portal) continue
        const c0 = cC
        const c1 = cC + side * 1.3
        k.walls(rect(a - 0.6, a + 0.6, Math.min(c0, c1), Math.max(c0, c1)), H_CHAP - 1.5, STONE_LIGHT)
        if (side > 0) {
          k.pinnacle(a, cC + side * 0.65, H_CHAP - 1.5, H_CHAP + 8.5, 0.55)
        }
      }
      // ventanas: de las capillas (pequeñas, abajo), de las naves laterales y del claristorio
      if (!portal) {
        k.winA(u0 + w / 2, cC, side, 1.5, 4, 14.5)
      }
      const cw = Math.min(3.0, w * 0.4)
      k.winA((u0 + u1) / 2, cA, side, cw * 0.9, H_CHAP + 3.5, H_AISLE - 2.5)
      k.winA((u0 + u1) / 2, cIn, side, cw, H_AISLE + 2.5, H_NAVE - 2.5)
    }
  }

  // portal del Mirador: cuerpo saliente con arco apuntado y gablete
  {
    const a0 = BUTT[2] + PIER_HW
    const a1 = BUTT[3] - PIER_HW
    const am = (a0 + a1) / 2
    const cC = AXC + S_CHAP
    k.walls(rect(a0, a1, cC - 0.5, cC + 1.8), H_CHAP + 1, STONE_LIGHT)
    const w = 5.2
    k.winA(am, cC + 1.8, 1, w, 0, 11.5)
    k.longSlab(cC + 1.2, cC + 1.6, [[a0 + 0.3, H_CHAP + 1], [a1 - 0.3, H_CHAP + 1], [am, H_CHAP + 6.5]], STONE_LIGHT)
    k.pinnacle(a0 + 0.5, cC + 1.2, H_CHAP + 1, H_CHAP + 7.5, 0.5)
    k.pinnacle(a1 - 0.5, cC + 1.2, H_CHAP + 1, H_CHAP + 7.5, 0.5)
  }
}

// --- fachada de poniente ------------------------------------------------------------------------

function facade(k: Seu): void {
  const p = k.p
  const sT = 9.6 // torres centrales (desde el eje)
  const sE = 27.3 // torres de esquina
  // cuerpo de la fachada: central hasta el alero de la nave, los lados hasta las naves laterales
  k.block(A_FAC, A_W + 0.5, AXC - sT, AXC + sT, H_NAVE, STONE)
  for (const side of [-1, 1]) {
    const c0 = AXC + side * sT
    const c1 = AXC + side * S_AISLE
    const c2 = AXC + side * (sE - 1)
    k.block(A_FAC, A_W + 0.5, Math.min(c0, c1), Math.max(c0, c1), H_AISLE + 1, STONE, TERRACE)
    k.block(A_FAC, A_W + 0.5, Math.min(c1, c2), Math.max(c1, c2), H_CHAP + 1.5, STONE, TERRACE)
    k.piece(rect(A_FAC - 0.3, A_W + 0.5, Math.min(c0, c1) - 0.3, Math.max(c0, c1) + 0.3), H_AISLE + 1, H_AISLE + 1.8, STONE_LIGHT)
  }
  // hastial con el relieve de la Asunción y la figura encima
  k.crossSlab(A_FAC - 0.2, A_FAC + 1.2, [[AXC - sT, H_NAVE], [AXC + sT, H_NAVE], [AXC, H_NAVE + 8.5]], [], STONE_LIGHT)
  k.crossSlab(A_FAC - 0.4, A_FAC, circle(AXC, H_NAVE + 3, 1.6, 14), [], STONE_DARK)
  k.piece(rect(A_FAC - 0.2, A_FAC + 1.2, AXC - 0.5, AXC + 0.5), H_NAVE + 8, H_NAVE + 10.5, STONE_LIGHT)
  // rosetón de la fachada (menor) y ventanales ciegos de los lados
  k.crossSlab(A_FAC - 0.15, A_FAC, circle(AXC, 36.5, 4.2, 24), [], GLASS)
  k.crossSlab(A_FAC - 0.3, A_FAC, circle(AXC, 36.5, 4.8, 24), [circle(AXC, 36.5, 4.2, 24)], STONE_LIGHT)
  for (const side of [-1, 1]) {
    const cm = AXC + side * 14.5
    k.winC(cm, A_FAC, -1, 4.2, 19.5, 28.5, STONE_DARK)
  }
  // portal mayor (manierista): marco saliente y puerta
  k.block(A_TOW + 0.3, A_FAC, AXC - 5.5, AXC + 5.5, 17, STONE_LIGHT)
  k.crossSlab(A_TOW + 0.3, A_TOW + 1.0, [[AXC - 5.5, 17], [AXC + 5.5, 17], [AXC, 20.5]], [], STONE_LIGHT)
  k.winC(AXC, A_TOW + 0.3, -1, 5.4, 0, 12, DARK)

  // torres: centrales con agujas, de esquina más bajas; octogonales
  for (const side of [-1, 1]) {
    const c = AXC + side * sT
    k.walls(poly(-39, c, 2.9), 50, STONE)
    for (const h of [18, 31, 45]) k.piece(poly(-39, c, 3.2), h, h + 0.5, STONE_LIGHT)
    // cuerpo de campanas abierto (huecos en las caras)
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 2
      const da = Math.cos(t) * 2.95
      const dc = Math.sin(t) * 2.95
      if (Math.abs(da) > Math.abs(dc)) k.winC(c, -39 + da, Math.sign(da), 1.6, 39, 44.5)
      else k.winA(-39, c + dc, Math.sign(dc), 1.6, 39, 44.5)
    }
    p.spire(poly(-39, c, 2.6), k.Y(50), k.Y(63), STONE_LIGHT)
    for (const [da, dc] of [[-2.5, -2.5], [-2.5, 2.5], [2.5, -2.5], [2.5, 2.5]]) k.pinnacle(-39 + da, c + dc, 50, 54.5, 0.45)
    k.piece(rect(-39.2, -38.8, c - 0.2, c + 0.2), 62.5, 64.5, STONE_DARK)
    k.solids.cyl(-39, c, 3, 0, 61.5)

    const ce = AXC + side * sE
    k.walls(poly(-39.8, ce, 2.4), 42, STONE)
    for (const h of [17.5, 30.5]) k.piece(poly(-39.8, ce, 2.7), h, h + 0.5, STONE_LIGHT)
    p.spire(poly(-39.8, ce, 2.1), k.Y(42), k.Y(48), STONE_LIGHT)
    k.solids.cyl(-39.8, ce, 2.5, 0, 48)

    // gran arbotante de la fachada entre la torre central y la de esquina
    const s0 = sT + 2.6
    const s1 = sE - 2.2
    const pts: P2[] = [[AXC + side * s0, 43], [AXC + side * s1, 38.5]]
    for (let i = 0; i <= 8; i++) {
      const t = 1 - i / 8
      const s = s0 + (s1 - s0) * t
      pts.push([AXC + side * s, 31 + 9 * Math.sqrt(Math.max(0, 1 - t * t))])
    }
    k.crossSlab(-40, -38.6, side > 0 ? pts : pts.slice().reverse(), [], STONE)
  }
}

// --- cabecera: capilla Real con el rosetón, ábsides laterales, capilla de la Trinidad --------------

function apse(k: Seu): void {
  const p = k.p
  // rosetón mayor en el muro de levante de la nave, encima de la capilla Real
  const rc = 37.4
  const R = 6.65
  k.crossSlab(A_E, A_E + 0.15, circle(AXC, rc, R, 36), [], GLASS)
  k.crossSlab(A_E, A_E + 0.45, circle(AXC, rc, R + 0.8, 36), [circle(AXC, rc, R, 36)], STONE_LIGHT)
  k.crossSlab(A_E, A_E + 0.4, circle(AXC, rc, R * 0.3, 18), [circle(AXC, rc, R * 0.3 - 0.35, 18)], STONE_LIGHT)
  // la estrella de seis puntas y los radios
  for (let i = 0; i < 6; i++) {
    const t0 = (i / 6) * Math.PI * 2 + Math.PI / 2
    const t1 = ((i + 2) / 6) * Math.PI * 2 + Math.PI / 2
    const r = R * 0.92
    p.beam([A_E + 0.3, AXC + r * Math.cos(t0), k.Y(rc + r * Math.sin(t0))], [A_E + 0.3, AXC + r * Math.cos(t1), k.Y(rc + r * Math.sin(t1))], 0.3, 0.25, STONE_LIGHT)
  }
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2
    p.beam([A_E + 0.25, AXC + R * 0.3 * Math.cos(t), k.Y(rc + R * 0.3 * Math.sin(t))], [A_E + 0.25, AXC + R * Math.cos(t), k.Y(rc + R * Math.sin(t))], 0.18, 0.2, STONE_LIGHT)
  }

  // capilla Real: más baja que la nave, tres contrafuertes por lado y dos en la cabecera
  const RA1 = 57.5
  const RS = 8.6
  k.block(A_E, RA1, AXC - RS, AXC + RS, 30.5, STONE, TERRACE)
  k.piece(rect(A_E, RA1, AXC - RS - 0.3, AXC - RS + 0.3), 30.5, 31.4, STONE_LIGHT)
  k.piece(rect(A_E, RA1, AXC + RS - 0.3, AXC + RS + 0.3), 30.5, 31.4, STONE_LIGHT)
  for (const side of [-1, 1]) {
    for (const a of [47.5, 52.5]) {
      const c0 = AXC + side * RS
      const c1 = AXC + side * (RS + 2.6)
      k.walls(rect(a - 0.9, a + 0.9, Math.min(c0, c1), Math.max(c0, c1)), 32, STONE)
    }
    for (const a of [45, 50, 55]) k.winA(a, AXC + side * RS, side, 1.6, 21.5, 28.5)
    k.walls(rect(RA1 - 0.2, RA1 + 2.4, AXC + side * 4.6 - 0.9, AXC + side * 4.6 + 0.9), 32, STONE)
  }

  // ábsides de las naves laterales (más bajos), con sus contrafuertes
  for (const side of [-1, 1]) {
    const c0 = AXC + side * RS
    const c1 = AXC + side * S_AISLE
    k.block(A_E, 52, Math.min(c0, c1), Math.max(c0, c1), 22, STONE, TERRACE)
    const cm = AXC + side * 14
    k.walls(rect(52, 54.2, cm - 0.9, cm + 0.9), 23, STONE)
    k.winC(AXC + side * 11.2, 52, 1, 1.4, 11, 18.5)
    k.winC(AXC + side * 16.8, 52, 1, 1.4, 11, 18.5)
    k.winA(48.5, AXC + side * S_AISLE, side, 1.4, 11, 18.5)
  }

  // capilla de la Trinidad (detrás, aún más baja), con cabecera poligonal
  const TS = 5.6
  const ring: P2[] = [[RA1, AXC - TS], [69, AXC - TS], [73, AXC - 3.6], [74.6, AXC + 0.9], [73, AXC + 5.4], [69, AXC + TS + 1.5], [RA1, AXC + TS + 1.5]]
  k.walls(ring, 24, STONE, TERRACE)
  k.winC(AXC + 0.9, 74.4, 1, 1.3, 13, 20.5)
  k.winA(66, AXC - TS, -1, 0.9, 15, 21.5)
}

// --- campanario y dependencias ------------------------------------------------------------------

function tower(k: Seu): void {
  const p = k.p
  const A = 10.2
  const C = -33.2
  const H = 5.0 // medio lado
  const rot = (8 * Math.PI) / 180
  const sq = (h: number): P2[] => {
    const out: P2[] = []
    for (const [u, v] of [[-h, -h], [h, -h], [h, h], [-h, h]]) out.push([A + u * Math.cos(rot) - v * Math.sin(rot), C + u * Math.sin(rot) + v * Math.cos(rot)])
    return out
  }
  k.walls(sq(H), 44.5, STONE_DARK, STONE)
  for (const h of [17.5, 27, 35.5]) k.piece(sq(H + 0.3), h, h + 0.5, STONE_LIGHT)
  // tres pisos de ventanas pareadas en lo alto, en las cuatro caras
  for (let f = 0; f < 4; f++) {
    const t = rot + (f * Math.PI) / 2
    const na = Math.cos(t)
    const nc = Math.sin(t)
    for (const [h0, h1] of [[28.5, 33.5], [36.5, 42]]) {
      for (const off of [-2.6, 0, 2.6]) {
        const a = A + na * (H + 0.02) - nc * off
        const c = C + nc * (H + 0.02) + na * off
        const dir = t + Math.PI / 2
        p.slab(a - Math.cos(dir) * 0.6, c - Math.sin(dir) * 0.6, dir, lancet(0, 1.2, k.Y(h0), k.Y(h1)), [], -0.12, 0.05, DARK)
      }
    }
  }
  // remate: pretil y contrafuertes en estrella
  k.piece(sq(H + 0.2), 44.5, 45.6, STONE_LIGHT)
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1.15], [1.15, 0], [0, 1.15], [-1.15, 0]]) {
    const a = A + (u * Math.cos(rot) - v * Math.sin(rot)) * H
    const c = C + (u * Math.sin(rot) + v * Math.cos(rot)) * H
    k.pinnacle(a, c, 44.5, 47.8, 0.45)
  }
  k.solids.obox(A, C, rot, H, H, -3, 47.8)

  // casa de l'Almoina y dependencias del cabildo, al norte (teja)
  const north: P2[] = [[2.5, -28.8], [42.8, -28.0], [42.8, -33.0], [40.7, -33.3], [39.9, -39.7], [37.7, -57.9], [18.6, -56.0], [19.3, -50.2], [12.4, -46.8], [-0.8, -44.8], [0.3, -40.9]]
  k.walls(north, 13, STONE_DARK, TILE)
  k.piece([[14, -38.5], [36, -38.5], [36, -50], [20, -51]], 13, 16.5, STONE_DARK, true)
  // capilla y sacristía del sureste, con la cúpula elíptica de la sala capitular barroca
  const se: P2[] = [[A_E, AXC + 8.6], [A_E, 26.8], [48.6, 21.7], [69.8, 12.3], [71.5, AXC + 7.1], [57.5, AXC + 7.1], [57.5, AXC + 8.6]]
  k.walls(se, 15.5, STONE, TERRACE)
  k.piece(se, 15.5, 16.4, STONE_LIGHT, false)
  p.lathe(58.5, 12.2, [[4.6, k.Y(15.5)], [4.6, k.Y(17.5)], [4.2, k.Y(19.2)], [3.2, k.Y(20.6)], [1.6, k.Y(21.5)], [0.6, k.Y(21.7)], [0.6, k.Y(23)], [0, k.Y(23.5)]], TILE, 14)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const k = new Seu(ground)
  naves(k)
  facade(k)
  apse(k)
  tower(k)
  return { object: meshOf(k.p, material), inside: (x, y, z) => k.solids.inside(x, y, z) }
}

function inZone(lat: number, lon: number): boolean {
  if (Math.abs(lat - LAT) > 0.0009 || Math.abs(lon - LON) > 0.0011) return false
  return pip(toLocal(LAT, LON, lat, lon), OUTLINE_NE)
}

export const PALMA_CATHEDRAL: LandmarkDef = {
  id: 'catedral-palma',
  lat: LAT,
  lon: LON,
  // el eje de la nave va a rumbo 121° (de los pies a la cabecera)
  yaw: -121,
  replaces: 0,
  zone: inZone,
  extent: 95,
  build,
}
