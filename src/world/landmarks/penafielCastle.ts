// Castillo de Peñafiel (Valladolid): el «barco de piedra» sobre la cresta del cerro, encima de la
// villa y de la vega del Duero y el Duratón. En OpenStreetMap es la relación 11784401
// (historic=castle) cuyo anillo exterior son las murallas 34360527 y 862832805; el juego solo
// dibujaba algún bloque suelto (la torre y el museo como edificios de OSM).
//
// Planta (OSM, metros desde el punto de la relación, 41.5967043, −4.1143370; a = norte, c = este):
// - Recinto interior: las dos murallas de la relación tal cual, con los semicírculos de sus cubos
//   cambiados por la cuerda (el muro) y un cilindro en cada cubo (centro y radio ajustados a los
//   semicírculos de OSM; los pequeños, algo agrandados: en las fotos miden unos 3 m de ancho). Sale
//   una planta de ~180 m (sin la barrera) por 18–22 m de ancho, del noroeste al sureste (rumbo
//   ~140°, comprobado con la ortofoto PNOA del IGN).
// - 28 cubos (Wikipedia: «28 cubos almenados repartidos a intervalos regulares»), entre ellos el
//   torreón del norte en la proa (artillero, con corona volada; en OSM r ≈ 3 m, aquí 4,2 m y 10 m
//   sobre el adarve, que es como sale en las fotos desde el suroeste) y la torre de la popa sureste.
// - Torre del homenaje: vía 34415137, con su cara suroeste en la muralla de ese lado (la ortofoto lo
//   confirma); 14,6 × 15,9 m de planta según OSM (turismo de España da 14,5 × 20). «Unos 34 m de
//   altura» (Wikipedia); terraza con canecillos y almenas y ocho garitas cilíndricas voladas, una en
//   cada esquina y otra en medio de cada cara («la coronan ocho pequeños cubos», spain.info).
// - Museo Provincial del Vino: el patio sur (relación 11784400, cerrada al noroeste por el muro
//   862832804); por fuera no se ve: su cubierta es la terraza de tablas al nivel del adarve
//   (foto «Castillo de Peñafiel, terraza» de Wikimedia Commons).
// - Barrera: la muralla exterior baja y lisa, sin almenas (vía 34415111) y la de la entrada (34415139),
//   con la liza entre ella y el recinto (el aparcamiento del lado noreste) unos 2,6 m bajo el patio,
//   o sobre el relieve si este queda más alto, y en talud junto al pie de los lienzos.
// Alturas sacadas de las fotos de Commons («Panorámica del Castillo de Peñafiel», «Castillo de
// Peñafiel (Valladolid). Torre del Homenaje», «Castillo de Peñafiel (Valladolid).JPG», «Fundación
// Joaquín Díaz - Castillo - Peñafiel (12)», «Peñafiel - Castillo 01»): adarve a ~11 m sobre los
// patios, cubos ~1,5 m más altos que las almenas del muro, la torre casi tres veces el muro.
// Material: mampostería y sillería de caliza clara (crema), muy blanca al sol.
//
// El relieve (MDT05) baja unos 9 m de la mitad sureste a la proa noroeste; el castillo lo sigue
// (en las fotos desde la villa la proa queda más baja): el suelo de los patios es el del relieve a lo
// largo del eje y el adarve va 11 m por encima. Los muros bajan hasta ground(a, c) por fuera.

import { type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 41.5967043
const LON = -4.114337

// --- colores ---------------------------------------------------------------------------------
const WALL = rgb(0xf3ede0) // caliza del recinto
const WALL_TOWER = rgb(0xf5f0e3) // la torre, sillería más fina y clara
const MERLON = rgb(0xf7f3e8)
const BARRERA = rgb(0xebe5d6)
const CORBEL = rgb(0xb3ab98) // sombra de los canecillos y matacanes
const DECK = rgb(0x8a867d) // tablas de la terraza del museo
const LIZA = rgb(0xc9c2b0)
const DARK = rgb(0x2c2a27)

// --- planta (OSM) ------------------------------------------------------------------------------

/** recinto interior (vías 34360527 + 862832805) con los cubos cambiados por su cuerda */
const RING: P2[] = [[-3.7, 10.4], [5.3, 4.0], [11.0, 0.2], [15.4, 5.1], [16.8, 5.4], [25.9, 0.9], [28.2, -0.7], [36.1, -8.9], [36.4, -10.7], [34.5, -17.0], [42.4, -22.6], [45.7, -27.3], [50.5, -33.7], [51.5, -35.5], [55.2, -40.9], [56.1, -42.8], [59.6, -48.0], [60.7, -50.0], [63.3, -55.1], [64.2, -57.3], [66.2, -62.4], [63.2, -64.1], [60.5, -60.6], [59.0, -58.9], [54.3, -54.5], [52.5, -53.0], [47.5, -49.0], [46.0, -47.3], [41.9, -42.6], [40.7, -40.7], [35.1, -34.5], [30.7, -30.6], [18.7, -22.4], [6.7, -14.0], [-3.5, -7.1], [-4.9, -6.2], [-10.7, -2.2], [-15.3, 1.0], [-19.7, 4.0], [-30.3, 11.5], [-32.1, 12.9], [-42.6, 21.4], [-46.8, 24.7], [-55.8, 32.1], [-57.6, 33.1], [-66.6, 40.6], [-58.2, 50.3], [-49.0, 43.0], [-46.9, 41.5], [-37.6, 34.2], [-33.2, 30.7], [-23.4, 23.6], [-21.3, 22.1], [-11.2, 15.2], [-6.6, 12.1]]
/** índice en RING del tramo que es la cara suroeste de la torre (no lleva muro) */
const KEEP_EDGE = 32
/** el patio sur (museo): de RING[36] a RING[54] y RING[0], cerrado por el muro 862832804 */
const MUSEUM_FROM = 36

/** cubos: centro (a, c), radio y tipo (0 cubo, 1 torreón de la proa, 2 torre de la popa) */
const CUBOS: Array<[number, number, number, number]> = [
  [-0.3, 8.3, 1.65, 0], [4.4, 5.1, 1.5, 0], [16.1, 5.6, 1.5, 0], [27.3, 0.3, 1.6, 0], [36.5, -9.7, 1.4, 0],
  [44.6, -24.5, 3.0, 0], [50.6, -34.8, 1.45, 0], [55.5, -41.9, 1.45, 0], [60.2, -49.0, 1.5, 0], [63.7, -56.2, 1.5, 0],
  [66.0, -65.3, 4.2, 1],
  [59.4, -60.1, 1.55, 0], [53.0, -54.2, 1.6, 0], [46.3, -48.6, 1.6, 0], [40.8, -42.0, 1.55, 0], [31.8, -33.8, 3.35, 0],
  [-4.7, -7.4, 1.5, 0], [-17.9, 2.0, 2.7, 0], [-31.4, 12.0, 1.5, 0], [-45.1, 22.4, 2.7, 0], [-56.8, 32.4, 1.4, 0],
  [-67.6, 41.6, 1.4, 0], [-65.1, 47.9, 4.0, 2], [-59.3, 51.6, 1.4, 0],
  [-47.8, 42.4, 1.6, 0], [-34.9, 33.0, 2.9, 0], [-22.1, 23.1, 1.6, 0], [-8.5, 14.2, 2.85, 0],
]

/** torre del homenaje (vía 34415137 sin las garitas): esquinas oeste, sur, este y norte */
const KEEP: P2[] = [[18.7, -22.4], [6.7, -14.0], [16.1, -1.2], [27.9, -9.6]]

/** muros que cruzan el recinto: el del museo (862832804) y el de la torre al lienzo noreste */
const CROSS: Array<[P2, P2]> = [
  [[-10.7, -2.2], [-3.7, 10.4]],
  [[27.9, -9.6], [27.6, -0.3]],
]

/** barrera (vía 34415111), del noroeste por el suroeste y la popa a la entrada */
const BARRERA_LINE: P2[] = [[68.7, -75.1], [52.7, -61.5], [43.0, -50.8], [34.9, -43.0], [25.7, -35.9], [9.0, -25.1], [-28.8, 0.2], [-73.9, 39.8], [-75.5, 39.2], [-81.8, 47.3], [-89.2, 56.6], [-89.1, 63.5], [-66.0, 71.9], [-44.9, 63.1], [-5.3, 35.2], [21.0, 21.7], [35.1, 12.6]]
/** muro de la entrada (vía 34415139, sin el detalle de su puertecilla) */
const ENTRY_WALL: P2[] = [[13.3, 11.5], [11.3, 8.6], [-4.6, 22.2], [-6.7, 27.7], [-10.0, 27.3], [-12.4, 25.6], [-15.2, 25.6], [-18.5, 27.6]]

/** eje del castillo (de la proa a la popa) para el suelo de los patios */
const AXIS: P2[] = [[66, -63], [52, -45], [38, -30], [22, -14], [8, -4], [-8, 7], [-25, 18], [-42, 29], [-58, 40], [-64, 46]]

const WALL_H = 11 // adarve sobre el patio
const WALL_T = 2.6 // grueso del muro
const PARAPET = 1.0
const MERLON_H = 1.1
const BARRERA_T = 1.6
const KEEP_H = 29.6 // arranque de los canecillos de la torre

// --- utilidades ----------------------------------------------------------------------------------

function inPoly(p: P2, r: P2[]): boolean {
  let ins = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ai, ci] = r[i]
    const [aj, cj] = r[j]
    if (ci > p[1] !== cj > p[1] && p[0] < ((aj - ai) * (p[1] - ci)) / (cj - ci) + ai) ins = !ins
  }
  return ins
}

/** punto más cercano de una línea quebrada (cerrada o no) y su parámetro (índice + t) */
function closest(p: P2, r: P2[], closed: boolean): { q: P2; s: number; d: number } {
  let best = { q: r[0], s: 0, d: Infinity }
  const n = closed ? r.length : r.length - 1
  for (let i = 0; i < n; i++) {
    const [a0, c0] = r[i]
    const [a1, c1] = r[(i + 1) % r.length]
    const da = a1 - a0
    const dc = c1 - c0
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a0) * da + (p[1] - c0) * dc) / L2)) : 0
    const q: P2 = [a0 + t * da, c0 + t * dc]
    const d = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (d < best.d) best = { q, s: i + t, d }
  }
  return best
}

/** anillo metido `d` m hacia dentro (inglete por vértice, limitado en los picos) */
function inset(r: P2[], d: number): P2[] {
  const n = r.length
  const nin = r.map((A, i) => {
    const B = r[(i + 1) % n]
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1
    const v: P2 = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]
    const m: P2 = [(A[0] + B[0]) / 2 + v[0] * 0.3, (A[1] + B[1]) / 2 + v[1] * 0.3]
    return inPoly(m, r) ? v : ([-v[0], -v[1]] as P2)
  })
  return r.map((q, i) => {
    const a = nin[(i + n - 1) % n]
    const b = nin[i]
    let ma = a[0] + b[0]
    let mc = a[1] + b[1]
    const ml = Math.hypot(ma, mc) || 1
    ma /= ml
    mc /= ml
    const k = Math.min(2.5, 1 / Math.max(0.2, ma * b[0] + mc * b[1]))
    return [q[0] + ma * d * k, q[1] + mc * d * k] as P2
  })
}

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (a: number, c: number) => ground(a, c) ?? 0

  // suelo de los patios a lo largo del eje (relieve suavizado)
  const raw = AXIS.map(([a, c]) => (g(a, c) + g(a + 3, c) + g(a - 3, c) + g(a, c + 3) + g(a, c - 3)) / 5)
  const fl = raw.map((v, i) => 0.25 * raw[Math.max(0, i - 1)] + 0.5 * v + 0.25 * raw[Math.min(raw.length - 1, i + 1)])
  const floorAt = (a: number, c: number): number => {
    const { s } = closest([a, c], AXIS, false)
    const i = Math.min(AXIS.length - 2, Math.floor(s))
    const t = s - i
    return fl[i] + (fl[i + 1] - fl[i]) * t
  }
  const adarveAt = (a: number, c: number) => floorAt(a, c) + WALL_H

  const nearCubo = (a: number, c: number, pad: number) => CUBOS.some(([ca, cc, r]) => Math.hypot(a - ca, c - cc) < r + pad)

  // --- muros del recinto ---
  const inward = (a0: number, c0: number, a1: number, c1: number): P2 => {
    const L = Math.hypot(a1 - a0, c1 - c0)
    const n: P2 = [-(c1 - c0) / L, (a1 - a0) / L]
    const m: P2 = [(a0 + a1) / 2 + n[0] * 0.8, (c0 + c1) / 2 + n[1] * 0.8]
    return inPoly(m, RING) ? n : [-n[0], -n[1]]
  }
  /** lienzo con parapeto y almenas del lado `out` (o de los dos lados si es un muro de dentro) */
  const curtain = (A: P2, B: P2, n: P2, top: number, foot: number, both: boolean, seed: number) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    if (L < 0.3) return
    const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
    const ua = (B[0] - A[0]) / L
    const uc = (B[1] - A[1]) / L
    const ma = (A[0] + B[0]) / 2 + (n[0] * WALL_T) / 2
    const mc = (A[1] + B[1]) / 2 + (n[1] * WALL_T) / 2
    const ext = WALL_T / 2
    const tone = shade(WALL, hash(seed) * 1.4 - 0.7)
    p.obox(ma, mc, dir, L / 2 + ext, WALL_T / 2, foot, top, tone)
    solids.obox(ma, mc, dir, L / 2 + ext, WALL_T / 2, foot, top + PARAPET)
    // parapeto y almenas: por fuera (y por dentro en los muros que cruzan)
    for (const side of both ? [0, 1] : [0]) {
      const off = side === 0 ? 0.3 : WALL_T - 0.3
      const pa = (A[0] + B[0]) / 2 + n[0] * off
      const pc = (A[1] + B[1]) / 2 + n[1] * off
      p.obox(pa, pc, dir, L / 2 + ext * 0.9, 0.3, top, top + PARAPET, tone)
      const count = Math.floor((L + 0.6) / 2.5)
      const s0 = -((count - 1) * 2.5) / 2
      for (let k = 0; k < count; k++) {
        const s = s0 + k * 2.5
        const xa = pa + ua * s
        const xc = pc + uc * s
        if (nearCubo(xa, xc, 0.4)) continue
        p.obox(xa, xc, dir, 0.65, 0.3, top + PARAPET, top + PARAPET + MERLON_H, MERLON)
      }
    }
  }

  // tramos del anillo: muro desde el lienzo hacia dentro
  const segTop: number[] = []
  for (let i = 0; i < RING.length; i++) {
    const A = RING[i]
    const B = RING[(i + 1) % RING.length]
    const ma = (A[0] + B[0]) / 2
    const mc = (A[1] + B[1]) / 2
    const top = adarveAt(ma, mc)
    segTop.push(top)
    if (i === KEEP_EDGE) continue
    const n = inward(A[0], A[1], B[0], B[1])
    // pie: lo más bajo del relieve por fuera del lienzo
    let foot = Infinity
    for (const t of [0, 0.5, 1]) {
      const a = A[0] + (B[0] - A[0]) * t - n[0] * 1.2
      const c = A[1] + (B[1] - A[1]) * t - n[1] * 1.2
      foot = Math.min(foot, g(a, c), g(a + n[0] * 3, c + n[1] * 3))
    }
    curtain(A, B, n, top, foot - 1.5, false, i)
  }

  // muros que cruzan el recinto (almenas a los dos lados)
  CROSS.forEach(([A, B], k) => {
    const ma = (A[0] + B[0]) / 2
    const mc = (A[1] + B[1]) / 2
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    const n: P2 = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]
    // centrado en la línea
    const A2: P2 = [A[0] - (n[0] * WALL_T) / 2, A[1] - (n[1] * WALL_T) / 2]
    const B2: P2 = [B[0] - (n[0] * WALL_T) / 2, B[1] - (n[1] * WALL_T) / 2]
    const foot = Math.min(g(A[0], A[1]), g(B[0], B[1]), g(ma, mc)) - 1.5
    curtain(A2, B2, n, adarveAt(ma, mc) - 0.6, foot, true, 100 + k)
  })

  // puerta en el entrante del lado noreste (arco oscuro en el lienzo)
  {
    const A = RING[1]
    const B = RING[2]
    const n = inward(A[0], A[1], B[0], B[1])
    const ma = (A[0] + B[0]) / 2 - n[0] * 0.06
    const mc = (A[1] + B[1]) / 2 - n[1] * 0.06
    const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
    const y0 = Math.min(g(A[0] - n[0], A[1] - n[1]), g(B[0] - n[0], B[1] - n[1]))
    const arch: P2[] = [[-1.3, y0], [1.3, y0], [1.3, y0 + 3.2]]
    for (let k = 1; k < 8; k++) {
      const t = (k / 8) * Math.PI
      arch.push([1.3 * Math.cos(t), y0 + 3.2 + 1.3 * Math.sin(t)])
    }
    arch.push([-1.3, y0 + 3.2])
    p.slab(ma, mc, dir, arch, [], -0.08, 0.08, DARK)
  }

  // --- cubos ---
  CUBOS.forEach(([a, c, r, kind], k) => {
    const top = adarveAt(a, c) + (kind === 1 ? 10 : kind === 2 ? 4.4 : r > 2.5 ? 3.2 : 2.7)
    let foot = Infinity
    for (let q = 0; q < 6; q++) {
      const t = (q / 6) * Math.PI * 2
      foot = Math.min(foot, g(a + (r + 0.6) * Math.cos(t), c + (r + 0.6) * Math.sin(t)))
    }
    foot -= 1.5
    const tone = shade(WALL, hash(k + 50) * 1.4 - 0.5)
    const n = r > 2.5 ? 20 : 14
    let rimR = r + 0.15
    if (kind === 1) {
      // torreón artillero de la proa: corona volada sobre matacanes
      p.lathe(a, c, [[r, foot], [r, top - 2.4]], tone, n)
      p.lathe(a, c, [[r, top - 2.4], [r + 0.55, top - 1.5]], CORBEL, n)
      p.lathe(a, c, [[r + 0.55, top - 1.5], [r + 0.55, top]], tone, n)
      rimR = r + 0.55
    } else {
      p.lathe(a, c, [[r, foot], [r, top - 0.9], [r + 0.15, top - 0.9], [r + 0.15, top]], tone, n)
    }
    solids.cyl(a, c, rimR, foot, top + MERLON_H)
    // almenas por el borde
    const m = Math.max(4, Math.round((2 * Math.PI * rimR) / 2.3))
    for (let q = 0; q < m; q++) {
      const t = ((q + 0.5) / m) * Math.PI * 2
      const ma = a + (rimR - 0.25) * Math.cos(t)
      const mc = c + (rimR - 0.25) * Math.sin(t)
      p.obox(ma, mc, t + Math.PI / 2, Math.min(0.55, (Math.PI * rimR) / m - 0.25), 0.25, top, top + MERLON_H, MERLON)
    }
  })

  // --- torre del homenaje ---
  {
    const ka = KEEP.reduce((s, q) => s + q[0], 0) / 4
    const kc = KEEP.reduce((s, q) => s + q[1], 0) / 4
    const base = floorAt(ka, kc)
    let foot = Infinity
    for (const [a, c] of KEEP) foot = Math.min(foot, g(a + (a - ka) * 0.15, c + (c - kc) * 0.15))
    foot -= 1.5
    // normales hacia fuera de cada cara
    const faces = KEEP.map((A, i) => {
      const B = KEEP[(i + 1) % 4]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      let n: P2 = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]
      const m: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
      if ((m[0] + n[0] - ka) ** 2 + (m[1] + n[1] - kc) ** 2 < (m[0] - ka) ** 2 + (m[1] - kc) ** 2) n = [-n[0], -n[1]]
      return { A, B, L, n, dir: Math.atan2(B[1] - A[1], B[0] - A[0]) }
    })
    const out = (o: number): P2[] =>
      KEEP.map((q, i) => {
        const n0 = faces[(i + 3) % 4].n
        const n1 = faces[i].n
        return [q[0] + (n0[0] + n1[0]) * o, q[1] + (n0[1] + n1[1]) * o] as P2
      })
    const y1 = base + KEEP_H
    const KO = out(0.45)
    p.prism(KEEP, foot, y1, WALL_TOWER, false)
    p.frustum(KEEP, KO, y1, y1 + 0.8, CORBEL, false)
    p.prism(KO, y1 + 0.8, y1 + 1.8, WALL_TOWER, true)
    solids.box(Math.min(...KEEP.map((q) => q[0])), Math.max(...KEEP.map((q) => q[0])), Math.min(...KEEP.map((q) => q[1])), Math.max(...KEEP.map((q) => q[1])), foot, y1 + 3.2)
    // parapeto y almenas de la terraza
    const yP = y1 + 1.8
    for (let i = 0; i < 4; i++) {
      const A = KO[i]
      const B = KO[(i + 1) % 4]
      const { n, dir } = faces[i]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      const ma = (A[0] + B[0]) / 2 - n[0] * 0.3
      const mc = (A[1] + B[1]) / 2 - n[1] * 0.3
      p.obox(ma, mc, dir, L / 2, 0.3, yP, yP + 1.0, WALL_TOWER)
      const count = Math.floor(L / 1.9)
      for (let k = 0; k < count; k++) {
        const s = -L / 2 + (L - (count - 1) * 1.9) / 2 + k * 1.9
        const xa = ma + Math.cos(dir) * s
        const xc = mc + Math.sin(dir) * s
        if (Math.abs(s) < 1.6 || Math.abs(s) > L / 2 - 1.6) continue // garitas
        p.obox(xa, xc, dir, 0.45, 0.3, yP + 1.0, yP + 2.0, MERLON)
      }
      // ventana en lo alto de cada cara
      const fa = (faces[i].A[0] + faces[i].B[0]) / 2 + n[0] * 0.04 + Math.cos(dir) * -2.6
      const fc = (faces[i].A[1] + faces[i].B[1]) / 2 + n[1] * 0.04 + Math.sin(dir) * -2.6
      p.obox(fa, fc, dir, 0.55, 0.05, base + 20, base + 21.8, DARK)
    }
    // ocho garitas: en las esquinas y en medio de cada cara
    const garita = (a: number, c: number, R: number, yb: number, k: number) => {
      const yt = yP + 1.3
      p.lathe(a, c, [[0.2, yb], [0.7, yb + 0.5], [0.95, yb + 1.0], [1.15, yb + 1.5], [R, yb + 2.0], [R, yt]], WALL_TOWER, 12)
      for (let q = 0; q < 4; q++) {
        const t = ((q + 0.5 + k * 0.13) / 4) * Math.PI * 2
        p.obox(a + (R - 0.22) * Math.cos(t), c + (R - 0.22) * Math.sin(t), t + Math.PI / 2, 0.42, 0.22, yt, yt + 1.0, MERLON)
      }
    }
    for (let i = 0; i < 4; i++) {
      const q = KEEP[i]
      const n0 = faces[(i + 3) % 4].n
      const n1 = faces[i].n
      garita(q[0] + (n0[0] + n1[0]) * 0.55, q[1] + (n0[1] + n1[1]) * 0.55, 1.3, base + 17.5, i)
      const { A, B, n } = faces[i]
      garita((A[0] + B[0]) / 2 + n[0] * 0.75, (A[1] + B[1]) / 2 + n[1] * 0.75, 1.2, base + 16.5, i + 4)
    }
  }

  // --- museo: el patio sur con su cubierta-terraza al nivel del adarve ---
  {
    // metido en el grueso de los muros, para que sus costados no asomen por los lienzos
    const ring = inset([...RING.slice(MUSEUM_FROM), RING[0]], WALL_T * 0.6)
    let deck = Infinity
    for (let i = MUSEUM_FROM; i < RING.length; i++) deck = Math.min(deck, segTop[i])
    deck -= 0.15
    let low = Infinity
    for (const [a, c] of ring) low = Math.min(low, floorAt(a, c))
    p.prism(ring, low - 1, deck, DECK, true)
    for (let i = 0; i + 1 < AXIS.length; i++) {
      const [a0, c0] = AXIS[i]
      const [a1, c1] = AXIS[i + 1]
      const ma = (a0 + a1) / 2
      const mc = (c0 + c1) / 2
      if (!inPoly([ma, mc], ring)) continue
      solids.obox(ma, mc, Math.atan2(c1 - c0, a1 - a0), Math.hypot(a1 - a0, c1 - c0) / 2, 7, low - 1, deck)
    }
  }

  // --- barrera y liza ---
  const barrera = (line: P2[], ribbon: boolean, seed: number) => {
    // trocitos de ~4 m
    const pts: P2[] = [line[0]]
    for (let i = 0; i + 1 < line.length; i++) {
      const [a0, c0] = line[i]
      const [a1, c1] = line[i + 1]
      const k = Math.max(1, Math.round(Math.hypot(a1 - a0, c1 - c0) / 4))
      for (let j = 1; j <= k; j++) pts.push([a0 + ((a1 - a0) * j) / k, c0 + ((c1 - c0) * j) / k])
    }
    // liza: del pie de la barrera al recinto, 3,2 m bajo el patio o sobre el relieve
    const inner: P2[] = []
    const lev: number[] = []
    /** la liza en cada muestra: de la barrera al recinto en tres tiras, sin quedar bajo el relieve */
    const strip: Array<Array<[P2, number]>> = []
    for (const q of pts) {
      const cl = closest(q, RING, true)
      const dl = Math.max(cl.d, 0.01)
      const na = (cl.q[0] - q[0]) / dl
      const nc = (cl.q[1] - q[1]) / dl
      const e: P2 = [cl.q[0] + na * 0.6, cl.q[1] + nc * 0.6]
      inner.push(e)
      const m: P2 = [(q[0] + cl.q[0]) / 2, (q[1] + cl.q[1]) / 2]
      const l0 = Math.max(g(m[0], m[1]) + 0.4, g(q[0] + na * 2, q[1] + nc * 2) + 0.4, floorAt(cl.q[0], cl.q[1]) - 2.6)
      lev.push(l0)
      const o: P2 = [q[0] + na * BARRERA_T * 0.5, q[1] + nc * BARRERA_T * 0.5]
      // junto al muro sube en talud casi hasta el patio (tapa el escalón del relieve al pie del lienzo)
      const l1 = Math.max(l0, g(e[0], e[1]) + 0.45, floorAt(cl.q[0], cl.q[1]) - 1.2)
      const row: Array<[P2, number]> = []
      for (const f of [0, 1 / 3, 2 / 3, 1]) {
        const x: P2 = [o[0] + (e[0] - o[0]) * f, o[1] + (e[1] - o[1]) * f]
        row.push([x, f === 0 ? l0 : Math.max(l0 + (l1 - l0) * f, g(x[0], x[1]) + 0.45)])
      }
      strip.push(row)
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = pts[i]
      const B = pts[i + 1]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      if (L < 0.05) continue
      const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
      // grueso hacia el recinto
      const toward: P2 = [(inner[i][0] + inner[i + 1][0]) / 2 - (A[0] + B[0]) / 2, (inner[i][1] + inner[i + 1][1]) / 2 - (A[1] + B[1]) / 2]
      let n: P2 = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]
      if (n[0] * toward[0] + n[1] * toward[1] < 0) n = [-n[0], -n[1]]
      const ma = (A[0] + B[0]) / 2 + (n[0] * BARRERA_T) / 2
      const mc = (A[1] + B[1]) / 2 + (n[1] * BARRERA_T) / 2
      const top = (lev[i] + lev[i + 1]) / 2 + 1.4
      const foot = Math.min(g(A[0] - n[0], A[1] - n[1]), g(B[0] - n[0], B[1] - n[1]), g(ma - n[0] * 2, mc - n[1] * 2)) - 1.5
      p.obox(ma, mc, dir, L / 2 + 0.5, BARRERA_T / 2, foot, top, shade(BARRERA, hash(seed + i) - 0.5))
      solids.obox(ma, mc, dir, L / 2 + 0.5, BARRERA_T / 2, foot, top)
      if (!ribbon) continue
      // suelo de la liza (cara de arriba)
      const P = ([q, y]: [P2, number]) => p.P(q[0], q[1], y)
      const below = p.P(ma, mc, Math.min(lev[i], lev[i + 1]) - 20)
      for (let k = 0; k < 3; k++) p.quad(P(strip[i][k]), P(strip[i + 1][k]), P(strip[i + 1][k + 1]), P(strip[i][k + 1]), LIZA, below)
    }
    // remates de los extremos: cara de la liza hasta el suelo
    if (ribbon) {
      for (const i of [0, pts.length - 1]) {
        const q = pts[i]
        const e = inner[i]
        const yb = Math.min(g(q[0], q[1]), g(e[0], e[1])) - 1
        const L = Math.max(0.01, Math.hypot(e[0] - q[0], e[1] - q[1]))
        const pa = -(e[1] - q[1]) / L
        const pc = (e[0] - q[0]) / L
        const ma = (q[0] + e[0]) / 2
        const mc = (q[1] + e[1]) / 2
        // por las dos caras
        for (const sgn of [1, -1]) {
          for (let k = 0; k < 3; k++) {
            const [x0, h0] = strip[i][k]
            const [x1, h1] = strip[i][k + 1]
            p.quad(p.P(x0[0], x0[1], h0), p.P(x1[0], x1[1], h1), p.P(x1[0], x1[1], yb), p.P(x0[0], x0[1], yb), BARRERA, p.P(ma + sgn * pa, mc + sgn * pc, (lev[i] + yb) / 2))
          }
        }
      }
    }
  }
  barrera(BARRERA_LINE, true, 300)
  barrera(ENTRY_WALL, false, 400)

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/** el recinto con la barrera: lo que se quita de los edificios de OSM */
const ZONE: P2[] = [...RING]

export const PENAFIEL_CASTLE: LandmarkDef = {
  id: 'castillo-penafiel',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: (lat, lon) => {
    const q = toLocal(LAT, LON, lat, lon)
    return inPoly(q, ZONE) || closest(q, ZONE, true).d < 3
  },
  extent: 120,
  build,
}
