// Ópera de Sídney (Jørn Utzon, 1957–1973) en Bennelong Point: las «velas» de azulejo blanco sobre el
// gran podio de hormigón. En OpenStreetMap es la relación 9596872 (building=civic, el contorno del
// podio, «base ~10 m») con las cubiertas por capas de altura (relaciones 9596873–9596883, 9677501–
// 9677509, building:part=roof) y las líneas de mantenimiento que siguen las cumbreras (9596874,
// 9596876, 9596880); el juego lo dibujaba como bloques blancos planos. Aquí se rehace el conjunto y
// se quitan solo esas piezas (lo que cae dentro del contorno del podio); el resto del puerto se queda.
//
// Las conchas («spherical solution» de Utzon): cada media concha es un triángulo esférico cortado de
// una esfera de 75 m de radio (246 ft 8½ in) por dos planos que pasan por su centro (un gajo: los
// nervios salen en abanico del pedestal como círculos máximos) y por el plano de simetría de la sala
// (la cumbrera, donde se junta con su gemela). Tres vértices: el pedestal P (en el podio, a un lado),
// la punta T y el final de la cumbrera R, los dos en el eje de la sala. La cumbrera no baja al podio:
// acaba en alto, bajo la boca de la concha siguiente, y de ahí bajan a los lados las conchas
// laterales (también triángulos de esfera de 75 m) que cierran lo que queda entre los pedestales y
// dejan solo la rendija de vidrio junto al borde de la siguiente, como en las fotos. Las bocas y las
// bases se cierran con vidrio ámbar oscuro; las conchas se sombrean lisas con la normal de su esfera.
//
// Planta y puntos de cada concha (en metros desde el centro, a = norte, c = este) de las capas de
// cubierta y de las cumbreras de OSM, comprobadas sobre la ortofoto (Esri World Imagery, que se ve
// algo inclinada desde el norte). Dos salas casi paralelas: la Concert Hall al oeste (eje a 2°) y la
// Joan Sutherland Theatre al este (eje a 24°), con tres conchas de cara al puerto cada vez más altas
// hacia el sur y una mayor mirando atrás, hacia la escalinata; el restaurante Bennelong al suroeste
// con dos conchas espalda con espalda.
// Alturas (en.wikipedia «Sydney Opera House»: la concha más alta a 67 m sobre el nivel del mar;
// 183 m de largo y 120 m de ancho) y el resto medidas en fotos de Commons con esa como escala:
// «Sydney opera house side view.jpg» (desde el oeste), «Aerial view of the Sydney Opera House.jpg»,
// «Sydney Opera House - Dec 2008.jpg» y «Sydney Opera House and Harbour Bridge, southeast view
// 20230224 1.jpg», «AUS Sydney, Central Business District, Sydney Opera House Forecourt 001.jpg».
// Podio a ~13,5 m sobre el mar, el paseo (Broadwalk) a ~2,5 m. Escalinata monumental (relación
// 4645750) de 97 m de ancho entre el patio y el podio.
//
// El relieve mundial trae la Ópera como un bulto de hasta 28 m: el parche (`patch`) lo aplana al
// nivel del paseo dentro del podio y la escalinata y lo funde con lo de alrededor.

import { BufferAttribute, Color, Group, Mesh, Vector3, type Material } from 'three'
import { Painter, rgb, shade, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'
import type { TerrainPatch } from '../Runways.ts'

const LAT = -33.857198
const LON = 151.2151234
const M_LAT = 110574
const M_LON = 111320 * Math.cos((LAT * Math.PI) / 180)

// cotas sobre el nivel del mar (las del relieve del juego)
const FLOOR = 2.5 // paseo y patio (el relieve aplanado)
const PODIUM = 13.5 // suelo del podio
const PARAPET = 0.9 // antepecho del borde del podio
const SPHERE_R = 75 // radio de todas las esferas de las conchas
const OPEN_RECESS = 0.35 // vidrio de las bocas a la vista, metido bajo la concha
const SHELL_T = 0.9 // grueso de las conchas

/** contorno del podio (relación 9596872), (a, c) */
const FOOT: Array<[number, number]> = [
  [-81.0, 19.4], [-71.6, -20.2], [-69.5, -29.1], [-62.2, -60.6], [-61.3, -64.4], [-54.7, -62.7], [-36.3, -58.3],
  [-24.3, -55.3], [-16.5, -53.5], [-11.4, -52.3], [11.4, -46.9], [27.6, -43.1], [31.3, -42.1], [41.0, -39.8],
  [42.4, -40.1], [44.8, -40.6], [47.1, -41.0], [56.7, -42.9], [68.4, -39.8], [75.0, -38.0], [76.1, -43.2],
  [83.9, -41.4], [86.2, -40.9], [94.6, -39.0], [96.0, -34.8], [97.3, -28.0], [98.3, -22.4], [98.7, -15.8],
  [98.5, -9.0], [97.9, -2.8], [95.5, 7.4], [92.6, 15.6], [88.8, 16.3], [82.1, 17.4], [73.6, 18.1], [73.1, 14.7],
  [66.0, 15.6], [59.2, 16.6], [57.9, 21.0], [77.5, 36.0], [77.1, 39.3], [76.9, 43.7], [75.5, 50.1], [73.6, 54.9],
  [71.3, 59.8], [68.7, 64.0], [66.4, 67.5], [62.6, 70.8], [34.1, 64.1], [20.9, 54.6], [-38.3, 40.4],
  [-49.8, 37.3], [-53.4, 36.4], [-60.7, 34.5], [-58.5, 25.1], [-73.3, 21.6],
]
/** escalinata monumental (relación 4645750): borde de arriba (el del podio) y de abajo, de este a oeste */
const STEPS_TOP: Array<[number, number]> = [[-81.0, 19.4], [-61.3, -64.4]]
const STEPS_BOTTOM: Array<[number, number]> = [[-98.0, 15.3], [-78.2, -68.4]]
const STEPS_RING: Array<[number, number]> = [STEPS_BOTTOM[0], STEPS_BOTTOM[1], STEPS_TOP[1], STEPS_TOP[0]]

/** una concha: punta T y final de la cumbrera R (en el eje, con su cota), pedestales a los dos lados */
interface ShellDef {
  T: [number, number, number]
  R: [number, number, number]
  P1: [number, number]
  P2: [number, number]
  /** boca a la vista (sin otra concha delante): el vidrio va metido bajo la concha */
  open?: boolean
}

const SHELLS: ShellDef[] = [
  // Concert Hall (oeste): tres de cara al puerto, de norte a sur cada vez más altas, y la de atrás
  { T: [95.55, -11.0, 45], R: [71.6, -11.85, 40], P1: [76.0, -35.1], P2: [74.4, 11.6], open: true },
  { T: [71.6, -11.85, 54], R: [48.25, -12.7, 46], P1: [57.3, -39.3], P2: [55.4, 14.5] },
  { T: [53.8, -12.5, 67], R: [9.5, -14.1, 34], P1: [36.9, -37.65], P2: [35.2, 11.35] },
  { T: [-28.05, -15.45, 39], R: [9.5, -14.1, 34], P1: [-13.0, -30.1], P2: [-14.1, 0.2], open: true },
  // Joan Sutherland Theatre (este)
  { T: [71.55, 55.45, 41], R: [54.6, 47.7, 37], P1: [64.5, 32.0], P2: [50.2, 66.0], open: true },
  { T: [54.6, 47.7, 50], R: [40.4, 41.2, 43], P1: [51.5, 23.4], P2: [35.9, 61.8] },
  { T: [41.65, 41.8, 62.5], R: [9.0, 26.9, 31], P1: [37.0, 18.7], P2: [21.3, 53.5] },
  { T: [-16.85, 15.1, 37], R: [9.0, 26.9, 31], P1: [-2.3, 9.6], P2: [-11.4, 29.7], open: true },
  // restaurante Bennelong: dos conchas espalda con espalda
  { T: [-15.7, -35.55, 27], R: [-30.8, -39.15, 20], P1: [-24.3, -48.3], P2: [-28.4, -27.6], open: true },
  { T: [-56.95, -45.35, 28.5], R: [-30.8, -39.15, 20], P1: [-35.3, -55.0], P2: [-41.5, -27.9], open: true },
]

/**
 * Conchas laterales bajo el final de cada cumbrera: la de la concha `apex` baja a cada lado hasta su
 * pedestal y hasta el de la concha `to`, tapando lo que queda entre una y otra (capas 3 C, 3 D y 3 A
 * de OSM); con la boca de la siguiente deja la rendija de vidrio que se ve en las fotos.
 */
const RISE = 0.65
const SIDES: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [8, 9]]

// colores: azulejo blanco brillante con algo de crema, los bordes de las tapas algo más beis, el
// intradós de nervios de hormigón, el vidrio ámbar oscuro y el podio de hormigón rosado
const TILE = rgb(0xf5f2ea)
const TILE_LID = rgb(0xe2d9c8)
const RIBS = rgb(0xb9ad98)
const GLASS = rgb(0x5c4836)
const GLASS_PANE = rgb(0x6f5946)
const PODIUM_WALL = rgb(0xe8dacd)
const PODIUM_TOP = rgb(0xdccabb)
const PODIUM_BAND = rgb(0x5e4a3c)
const STEP_COL = rgb(0xd9c1ae)

type V3 = Vector3

function inPoly(ring: Array<[number, number]>, a: number, c: number): boolean {
  let ins = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ai, ci] = ring[i]
    const [aj, cj] = ring[j]
    if (ci > c !== cj > c && a < ((aj - ai) * (c - ci)) / (cj - ci) + ai) ins = !ins
  }
  return ins
}

function distPoly(ring: Array<[number, number]>, a: number, c: number): number {
  let d = Infinity
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a0, c0] = ring[j]
    const [a1, c1] = ring[i]
    const da = a1 - a0
    const dc = c1 - c0
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((a - a0) * da + (c - c0) * dc) / L2)) : 0
    d = Math.min(d, Math.hypot(a - a0 - t * da, c - c0 - t * dc))
  }
  return d
}

/** distancia (m) por fuera del podio y la escalinata (0 dentro) */
function outside(a: number, c: number): number {
  if (inPoly(FOOT, a, c) || inPoly(STEPS_RING, a, c)) return 0
  return Math.min(distPoly(FOOT, a, c), distPoly(STEPS_RING, a, c))
}

/** trozo de esfera ya resuelto (coordenadas de Three del modelo): nervios en abanico desde `origin` */
interface Piece {
  C: V3
  origin: V3
  /** borde lejano del abanico (t de 0 a 1) */
  far: (t: number) => V3
  /** planos que lo limitan, normales hacia dentro (para los choques) */
  planes: Array<{ n: V3; d: number }>
  /** concha lateral (si no, media concha grande) */
  side: boolean
  /** dónde va el vidrio de la boca: 0 bajo el borde; más, metido bajo la concha (fracción del abanico) */
  recess: number
}

/** centro de la esfera de 75 m que pasa por a, b y c, del lado de `inner` */
function sphereCentre(a: V3, b: V3, c: V3, inner: V3): V3 {
  const e1 = new Vector3().subVectors(b, a)
  const e2 = new Vector3().subVectors(c, a)
  const n = new Vector3().crossVectors(e1, e2)
  const n2 = n.lengthSq()
  const cc = new Vector3()
    .crossVectors(n, e1)
    .multiplyScalar(e2.lengthSq())
    .add(new Vector3().crossVectors(e2, n).multiplyScalar(e1.lengthSq()))
    .divideScalar(2 * n2)
  const O = new Vector3().addVectors(a, cc)
  const off = Math.sqrt(Math.max(0, SPHERE_R * SPHERE_R - cc.lengthSq()))
  n.normalize()
  const sgn = n.dot(new Vector3().subVectors(inner, O)) >= 0 ? 1 : -1
  return O.addScaledVector(n, sgn * off)
}

/** plano por C, a y b con la normal hacia `inner` */
function planeThrough(C: V3, a: V3, b: V3, inner: V3): { n: V3; d: number } {
  const n = new Vector3().subVectors(a, C).cross(new Vector3().subVectors(b, C)).normalize()
  if (n.dot(new Vector3().subVectors(inner, C)) < 0) n.negate()
  return { n, d: n.dot(C) }
}

/**
 * Resuelve las dos medias conchas de una concha: hace simétricos los pedestales respecto al eje,
 * busca el centro de la esfera de 75 m que pasa por T, R y P (del lado de dentro de la sala) y la
 * cumbrera como el círculo en que el plano de simetría corta esa esfera.
 */
function solveShell(s: ShellDef, P: (a: number, c: number, y: number) => V3, yOf: (h: number) => number): { R: V3; peds: V3[]; halves: Piece[] } {
  const [ta, tc, th] = s.T
  const [ra, rc, rh] = s.R
  const hP = yOf(PODIUM)
  // eje de la sala (de R a T, en planta) y su perpendicular
  let ua = ta - ra
  let uc = tc - rc
  const ul = Math.hypot(ua, uc)
  ua /= ul
  uc /= ul
  const la = -uc
  const lc = ua
  const loc = (p: [number, number]) => {
    const da = p[0] - ta
    const dc = p[1] - tc
    return [da * ua + dc * uc, da * la + dc * lc]
  }
  const q1 = loc(s.P1)
  const q2 = loc(s.P2)
  const along = (q1[0] + q2[0]) / 2
  const lat = (Math.abs(q1[1]) + Math.abs(q2[1])) / 2
  const T = P(ta, tc, yOf(th))
  const R = P(ra, rc, yOf(rh))
  const halves: Piece[] = []
  const peds: V3[] = []
  for (const side of [-1, 1]) {
    const Pp = P(ta + along * ua + side * lat * la, tc + along * uc + side * lat * lc, hP)
    peds.push(Pp)
    // el centro, del lado de dentro de la sala (bajo la cumbrera, a la altura del podio)
    const I = new Vector3().addVectors(T, R).multiplyScalar(0.5)
    I.y = hP
    const C = sphereCentre(T, R, Pp, I)
    // cumbrera: círculo del plano de simetría (normal m, horizontal y perpendicular al eje)
    const m = P(la, lc, 0).sub(P(0, 0, 0)).normalize()
    const Q = C.clone().addScaledVector(m, -new Vector3().subVectors(C, T).dot(m))
    const tv = new Vector3().subVectors(T, Q)
    const rv = new Vector3().subVectors(R, Q)
    const rs = tv.length()
    const b1 = tv.clone().normalize()
    const b2 = rv.clone().addScaledVector(b1, -rv.dot(b1)).normalize()
    let ang = Math.atan2(rv.dot(b2), rv.dot(b1))
    const mid = Q.clone()
      .addScaledVector(b1, rs * Math.cos(ang / 2))
      .addScaledVector(b2, rs * Math.sin(ang / 2))
    if (mid.y < (T.y + R.y) / 2) ang = ang - 2 * Math.PI // el arco que va por arriba
    const far = (t: number) =>
      Q.clone()
        .addScaledVector(b1, rs * Math.cos(ang * t))
        .addScaledVector(b2, rs * Math.sin(ang * t))
    // planos que la cierran: el del borde de delante (C, P, T), el de la base (C, P, R) y el de simetría
    const inner = Pp.clone().add(T).add(R).divideScalar(3)
    const symN = m.clone().multiplyScalar(m.dot(new Vector3().subVectors(Pp, T)) >= 0 ? 1 : -1)
    halves.push({
      C,
      origin: Pp,
      far,
      planes: [planeThrough(C, Pp, T, inner), planeThrough(C, Pp, R, inner), { n: symN, d: symN.dot(T) }],
      side: false,
      recess: s.open ? OPEN_RECESS : 0,
    })
  }
  return { R, peds, halves }
}

/** concha lateral: triángulo esférico del final de una cumbrera (`apex`) a dos puntos del podio */
function solveSide(apex: V3, A: V3, B: V3, under?: V3): Piece {
  // el centro, del lado de dentro: bajo el vértice alto, a la altura del podio
  const I = under ?? apex.clone().setY(Math.min(A.y, B.y))
  const C = sphereCentre(apex, A, B, I)
  const uA = new Vector3().subVectors(A, C).normalize()
  const uB = new Vector3().subVectors(B, C).normalize()
  const inner = apex.clone().add(A).add(B).divideScalar(3)
  return {
    C,
    origin: apex,
    far: (t) => C.clone().addScaledVector(slerp(uA, uB, t), SPHERE_R),
    planes: [planeThrough(C, apex, A, inner), planeThrough(C, apex, B, inner), planeThrough(C, A, B, inner)],
    side: true,
    recess: 0,
  }
}

/** dirección esférica entre dos (slerp de vectores unitarios) */
function slerp(u: V3, v: V3, t: number): V3 {
  const d = Math.max(-1, Math.min(1, u.dot(v)))
  const w = Math.acos(d)
  if (w < 1e-6) return u.clone()
  const s = Math.sin(w)
  return u
    .clone()
    .multiplyScalar(Math.sin((1 - t) * w) / s)
    .addScaledVector(v, Math.sin(t * w) / s)
}

class Opera {
  p = new Painter()
  /** tramos de vértices con normal de esfera (centro y signo) para sombrear las conchas lisas */
  smooth: Array<{ from: number; to: number; C: V3; sign: number }> = []
  pieces: Piece[] = []
  yOf: (h: number) => number

  constructor(ySea: number) {
    this.yOf = (h) => h + ySea
  }

  /** triángulo con la cara hacia `dir` */
  triTo(a: V3, b: V3, c: V3, col: Color, dir: V3): void {
    const n = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a))
    if (n.dot(dir) < 0) this.p.tri(a, c, b, col)
    else this.p.tri(a, b, c, col)
  }

  /** las dos caras (vidrio, cortinas finas) */
  both(a: V3, b: V3, c: V3, col: Color): void {
    this.p.tri(a, b, c, col)
    this.p.tri(a, c, b, col)
  }

  /** cortina de vidrio vertical bajo una línea de puntos, hasta el podio */
  curtain(line: V3[]): void {
    const floor = this.yOf(PODIUM)
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k]
      const b = line[k + 1]
      if (a.y - floor < 0.3 && b.y - floor < 0.3) continue
      const a0 = new Vector3(a.x, floor, a.z)
      const b0 = new Vector3(b.x, floor, b.z)
      // paños de vidrio alternos, como los montantes de bronce de las cristaleras
      const g = k % 2 === 0 ? GLASS : GLASS_PANE
      this.both(a, b, b0, g)
      this.both(a, b0, a0, g)
    }
  }

  /**
   * Un trozo de concha: nervios (círculos máximos) en abanico desde `origin` hasta el borde lejano,
   * cara de fuera de azulejo, intradós de nervios SHELL_T por dentro, cantos y cortinas de vidrio.
   */
  shell(h: Piece, tone: number): void {
    const { C, origin } = h
    const f0 = h.far(0)
    const f1 = h.far(1)
    const span = f0.distanceTo(f1)
    const rib = Math.max(f0.distanceTo(origin), f1.distanceTo(origin))
    const NR = Math.max(6, Math.min(16, Math.round(span / 3.6)))
    const NK = Math.max(6, Math.min(14, Math.round(rib / 4)))
    const uO = new Vector3().subVectors(origin, C).normalize()
    const dirs: V3[][] = []
    for (let i = 0; i <= NR; i++) {
      const uQ = new Vector3().subVectors(h.far(i / NR), C).normalize()
      const row: V3[] = []
      for (let k = 0; k <= NK; k++) row.push(slerp(uO, uQ, k / NK))
      dirs.push(row)
    }
    const at = (i: number, k: number, r: number) => C.clone().addScaledVector(dirs[i][k], r)
    const ro = SPHERE_R
    const ri = SPHERE_R - SHELL_T
    for (const [r, c, sign] of [[ro, shade(TILE, tone), 1], [ri, shade(RIBS, tone), -1]] as const) {
      const from = this.p.pos.length / 3
      for (let i = 0; i < NR; i++) {
        for (let k = 0; k < NK; k++) {
          const a = at(i, k, r)
          const b = at(i + 1, k, r)
          const c2 = at(i + 1, k + 1, r)
          const d = at(i, k + 1, r)
          const mid = dirs[i][k].clone().add(dirs[i + 1][k + 1]).multiplyScalar(sign)
          if (k > 0) this.triTo(a, b, c2, c, mid)
          this.triTo(a, c2, d, c, mid)
        }
      }
      this.smooth.push({ from, to: this.p.pos.length / 3, C, sign })
    }
    // cantos de los dos nervios de los lados, con el color de las tapas
    for (const i of [0, NR]) {
      const j = i === 0 ? 1 : NR - 1
      for (let k = 0; k < NK; k++) {
        const a = at(i, k, ro)
        const b = at(i, k + 1, ro)
        const c2 = at(i, k + 1, ri)
        const d = at(i, k, ri)
        const away = new Vector3().subVectors(at(i, k + 1, ro), at(j, k + 1, ro))
        this.triTo(a, b, c2, TILE_LID, away)
        this.triTo(a, c2, d, TILE_LID, away)
      }
    }
    // vidrio bajo los bordes abiertos: la boca y la base de las conchas grandes; en las laterales,
    // el borde que da a la boca de la concha siguiente y el de abajo
    const line = (i: number) => Array.from({ length: NK + 1 }, (_, k) => at(i, k, ri))
    this.curtain(line(NR))
    if (!h.side) this.curtain(line(Math.round(h.recess * NR)))
    else this.curtain(Array.from({ length: NR + 1 }, (_, i) => at(i, NK, ri)))
  }

  /** pared vertical alrededor de un anillo (a, c), hacia fuera */
  walls(ring: Array<[number, number]>, y0: number, y1: number, col: Color): void {
    const p = this.p
    let area = 0
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      area += c0 * a1 - c1 * a0
    }
    const ccw = area > 0 // en (este, norte)
    for (let i = 0; i < ring.length; i++) {
      const [a0, c0] = ring[i]
      const [a1, c1] = ring[(i + 1) % ring.length]
      const de = c1 - c0
      const dn = a1 - a0
      // normal hacia fuera en (este, norte)
      let oe = dn
      let on = -de
      if (!ccw) {
        oe = -oe
        on = -on
      }
      const dir = p.P(on, oe, 0).sub(p.P(0, 0, 0))
      const A = p.P(a0, c0, y0)
      const B = p.P(a1, c1, y0)
      const Cc = p.P(a1, c1, y1)
      const D = p.P(a0, c0, y1)
      this.triTo(A, B, Cc, col, dir)
      this.triTo(A, Cc, D, col, dir)
    }
  }

  podium(): void {
    const p = this.p
    const base = this.yOf(-2)
    const top = this.yOf(PODIUM)
    // cuerpo del podio con una banda oscura de ventanas y el antepecho
    this.walls(FOOT, base, top - 3.4, PODIUM_WALL)
    this.walls(FOOT, top - 3.4, top - 2.6, PODIUM_BAND)
    this.walls(FOOT, top - 2.6, top + PARAPET, shade(PODIUM_WALL, 0.3))
    p.cap(FOOT, top, PODIUM_TOP, true)
    // escalinata: peldaños corridos del patio al podio
    const N = 30
    const yb = this.yOf(FLOOR)
    const lerp2 = (u: [number, number], v: [number, number], t: number): [number, number] => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]
    for (let i = 0; i < N; i++) {
      const t0 = i / N
      const t1 = (i + 1) / N
      const ring: Array<[number, number]> = [
        lerp2(STEPS_BOTTOM[0], STEPS_TOP[0], t0),
        lerp2(STEPS_BOTTOM[1], STEPS_TOP[1], t0),
        lerp2(STEPS_BOTTOM[1], STEPS_TOP[1], t1),
        lerp2(STEPS_BOTTOM[0], STEPS_TOP[0], t1),
      ]
      const h = yb + ((i + 1) / N) * (top - yb)
      const col = shade(STEP_COL, i % 2 === 0 ? 0.1 : -0.1)
      this.walls(ring, base, h, col)
      p.cap(ring, h, col, true)
    }
  }

  build(material: Material): Group {
    this.podium()
    const solved = SHELLS.map((sh) => solveShell(sh, this.p.P, this.yOf))
    for (const sh of solved) for (const h of sh.halves) this.pieces.push(h)
    for (const [i, j] of SIDES) {
      const R = solved[i].R
      // si la siguiente mira al puerto, la lateral sube bajo su boca hasta dejar solo una rendija
      // (RISE de lo que va del final de la cumbrera a la punta de la siguiente) y un relleno cierra
      // lo que queda entre la base de esta concha y la lateral; si no, baja del final de la cumbrera
      const front = SHELLS[j].T[0] > SHELLS[i].R[0] === SHELLS[i].T[0] > SHELLS[i].R[0]
      const apex = R.clone()
      apex.y = front ? R.y + RISE * (this.yOf(SHELLS[j].T[2]) - R.y) : R.y - 0.6
      const under = R.clone().setY(this.yOf(PODIUM))
      const behind = solved[j].peds[0].clone().add(solved[j].peds[1]).multiplyScalar(0.5)
      for (const A of solved[i].peds) {
        const B = solved[j].peds.reduce((m, q) => (q.distanceTo(A) < m.distanceTo(A) ? q : m))
        this.pieces.push(solveSide(apex, A, B, under))
        if (front) this.pieces.push(solveSide(apex, R.clone().setY(R.y - 0.6), A, behind))
      }
    }
    let k = 0
    for (const h of this.pieces) this.shell(h, ((k++ * 7) % 5) / 10 - 0.2)
    const g = this.p.geometry()
    // conchas lisas: la normal de la esfera en cada vértice
    const pos = g.getAttribute('position') as BufferAttribute
    const nor = g.getAttribute('normal') as BufferAttribute
    const v = new Vector3()
    for (const r of this.smooth) {
      for (let i = r.from; i < r.to; i++) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(r.C).normalize().multiplyScalar(r.sign)
        nor.setXYZ(i, v.x, v.y, v.z)
      }
    }
    nor.needsUpdate = true
    return new Group().add(new Mesh(g, material))
  }
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  // nivel del mar en el modelo: el relieve del agua de alrededor (bahías de Sydney Cove, Farm Cove y
  // el puerto) respecto al del centro
  const sea: number[] = []
  for (const [a, c] of [[175, 0], [150, -110], [20, -165], [10, 150], [140, 100]] as Array<[number, number]>) {
    const g = ground(a, c)
    if (g !== null) sea.push(g)
  }
  const ySea = sea.length ? Math.min(...sea) : -23
  const op = new Opera(ySea)
  const group = op.build(material)
  const top = op.yOf(PODIUM)
  const yb = op.yOf(FLOOR)
  const stepH = (a: number, c: number): number | null => {
    if (!inPoly(STEPS_RING, a, c)) return null
    // fracción entre el borde de abajo y el de arriba
    const [b0, b1] = STEPS_BOTTOM
    const [t0] = STEPS_TOP
    const ea = b1[0] - b0[0]
    const ec = b1[1] - b0[1]
    const el = Math.hypot(ea, ec)
    const na = -ec / el
    const nc = ea / el
    const depth = (t0[0] - b0[0]) * na + (t0[1] - b0[1]) * nc
    const t = Math.max(0, Math.min(1, ((a - b0[0]) * na + (c - b0[1]) * nc) / depth))
    return yb + (Math.ceil(t * 30) / 30) * (top - yb)
  }
  const inside = (x: number, y: number, z: number): boolean => {
    const a = -z
    const c = x
    if (inPoly(FOOT, a, c)) {
      if (y <= top) return true
    } else {
      const s = stepH(a, c)
      if (s !== null && y <= s) return true
    }
    if (y < top) return false
    const p = new Vector3(x, y, z)
    for (const h of op.pieces) {
      if (p.distanceToSquared(h.C) > SPHERE_R * SPHERE_R) continue
      if (h.planes.every((pl) => pl.n.dot(p) >= pl.d - 0.05)) return true
    }
    return false
  }
  const deckAt = (x: number, z: number): number | null => {
    const a = -z
    const c = x
    if (inPoly(FOOT, a, c)) return top
    return stepH(a, c)
  }
  return { object: group, inside, deckAt }
}

/** el relieve: el bulto de la Ópera aplanado al nivel del paseo dentro del podio y la escalinata */
function operaPatch(): TerrainPatch {
  const IN = 8 // aplanado del todo hasta aquí por fuera del podio
  const FADE = 22 // y fundido con el relieve en estos metros
  const r = 135
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return {
    key: 'landmark:sydney-opera:podio',
    south: LAT - r / M_LAT,
    north: LAT + r / M_LAT,
    west: LON - r / M_LON,
    east: LON + r / M_LON,
    maxCell: 40,
    apply(lat: number, lon: number, h: number): number {
      if (h <= FLOOR) return h
      const a = (lat - LAT) * M_LAT
      const c = (lon - LON) * M_LON
      if (Math.abs(a) > 125 || Math.abs(c) > 115) return h
      const d = outside(a, c)
      if (d >= IN + FADE) return h
      const w = d <= IN ? 1 : smooth(1 - (d - IN) / FADE)
      return h - w * (h - FLOOR)
    },
  }
}

/** lo que dibujaba OSM de la Ópera: lo que cae dentro del podio (con 4 m de margen) */
function inZone(lat: number, lon: number): boolean {
  const [a, c] = toLocal(LAT, LON, lat, lon)
  if (Math.abs(a) > 110 || Math.abs(c) > 90) return false
  return inPoly(FOOT, a, c) || distPoly(FOOT, a, c) < 4
}

export const SYDNEY_OPERA: LandmarkDef = {
  id: 'sydney-opera',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: inZone,
  extent: 130,
  patch: operaPatch(),
  build,
}
