// Alcázar de Segovia: el castillo en la proa del peñón entre el Eresma (norte) y el Clamores (sur).
// En OpenStreetMap es la relación 6708094 (building=yes, castle_type=fortress) con sus partes
// (building:part 1176897209–1176897248), que el juego dibujaba como dos o tres bloques.
//
// Planta: las partes de OSM tal cual (vías 1176897209…1176897248, los patios 453107857 —del Reloj—
// y 453107858 —de Armas— y los patinillos 453107859/453107860), en metros desde el punto de la
// relación (40.9524785, −4.1321767). La barbacana con sus cubos y la puerta es la muralla 1387774661;
// el foso seco, la vía 1087466088 (water=moat); el puente sale de la puerta hacia la plaza de la
// Reina Victoria Eugenia (rumbo ~116°, comprobado con la ortofoto PNOA del IGN).
// Torres: las partes cónicas de OSM (centro y radio de cada anillo); las 12 garitas de la torre de
// Juan II son las vías 1176897215–1176897226 (building:min_level 5).
//
// Medidas y alturas (sobre el suelo del patio, que está al nivel de la plaza y del puente):
// - Torre de Juan II (1440–1465): 22,6 × 12,6 m de planta (OSM); «unos 80 m» sobre el valle
//   (Wikipedia) y 152 peldaños de caracol hasta la terraza (web del Alcázar) → terraza a ~34 m sobre
//   el patio; tres cuerpos separados por impostas; 12 garitas cilíndricas voladas (dos en cada
//   esquina y dos en medio de cada lado largo) con su remate almenado.
// - Foso seco de 26 m de hondo (Wikipedia; en el MDT05 del IGN, ~20 m bajo la plaza).
// - Palacio: crujías de 4 plantas de OSM (aleros a ~12 m del patio), el cuerpo de poniente de 5 (≈18 m),
//   cubiertas de pizarra muy apuntadas y chapiteles cónicos de pizarra en los torreones (Felipe II,
//   s. XVI); proporciones sacadas de fotos de Wikimedia Commons (vista del norte «Panorámica Otoño
//   Alcázar de Segovia», aérea del sureste «Alcazar de Segovia vista aerea», «Torre de Juan II del
//   Alcázar de Segovia»).
// - Muros encalados con esgrafiados (crema grisáceo); la roca del peñón, ocre gris.
//
// El relieve (MDT05) no trae la meseta del castillo: bajo él interpola entre el foso y las laderas y
// queda 10–35 m por debajo del patio. Por eso todo baja hasta ground(a, c): los muros de fuera llegan
// a la roca (abajo color roca, encima sillería) y el patio queda donde está de verdad, a la altura de la
// plaza.

import { Color, type Material } from 'three'
import { archCurve, circle, meshOf, orect, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 40.9524785
const LON = -4.1321767

/** eje largo del castillo: de la torre de Juan II (este-sureste) a la proa (oeste-noroeste) */
const AXIS = (292 * Math.PI) / 180
const UA = Math.cos(AXIS)
const UC = Math.sin(AXIS)
/** (u a lo largo hacia la proa, v hacia el norte-noreste) → (a, c) */
const uv = (u: number, v: number): P2 => [u * UA - v * UC, u * UC + v * UA]

// --- colores ---------------------------------------------------------------------------------
const WALL = rgb(0xe2dbcd) // enlucido con esgrafiados
const WALL_TOWER = rgb(0xe9ddd1) // la torre de Juan II, algo más rosada
const MASONRY = rgb(0xd3cbbb) // mampostería de la base
const ROCK = rgb(0xbdb099) // el peñón (caliza gris ocre)
const STONE = rgb(0xdcd5c6) // cornisas, impostas, albardillas
const SLATE = rgb(0x6d7681)
const SLATE_DARK = rgb(0x5c646f)
const PAVING = rgb(0xcfc9bb)
const WINDOW = rgb(0x2a2b2f)
const METAL = rgb(0x3a3a3c)

// --- planta (OSM, metros desde el centro: a = norte, c = este) ---------------------------------

/** contorno de la relación (vía 47800753), para la zona que se quita */
const OUTER: P2[] = [[-43.6, -4.6], [-41.2, -6.5], [-38.2, -8.8], [-38.7, -10.2], [-38.3, -11.7], [-37.3, -12.8], [-35.9, -13.3], [-34.3, -13.0], [-13.8, -50.3], [-5.1, -45.4], [-2.0, -51.0], [5.4, -64.0], [13.8, -72.3], [13.7, -73.4], [14.3, -74.3], [15.5, -74.4], [19.7, -80.4], [19.5, -81.5], [20.1, -82.4], [21.2, -82.7], [22.4, -84.9], [15.7, -96.7], [15.3, -97.3], [14.9, -97.4], [14.4, -98.3], [14.7, -99.2], [15.5, -99.7], [16.4, -99.4], [16.9, -98.6], [16.8, -98.1], [17.1, -97.5], [24.1, -85.7], [32.8, -88.6], [45.5, -90.0], [45.9, -90.9], [46.8, -91.2], [47.7, -90.8], [48.0, -89.9], [47.6, -89.0], [46.7, -88.7], [42.0, -74.9], [43.9, -74.1], [42.4, -70.4], [40.7, -71.0], [35.8, -59.4], [33.8, -55.0], [35.5, -53.9], [30.8, -39.7], [24.1, -20.9], [10.8, 6.7], [7.8, 14.1], [8.7, 14.7], [9.0, 16.1], [8.3, 17.2], [6.9, 17.5], [4.7, 25.4], [6.0, 26.2], [6.7, 27.3], [6.8, 28.4], [6.6, 29.6], [5.8, 30.6], [4.8, 31.2], [3.8, 31.3], [2.7, 31.1], [1.5, 30.2], [0.9, 28.8], [1.0, 27.3], [1.7, 26.2], [-9.4, 19.2], [-9.6, 20.0], [-10.1, 20.4], [-11.0, 20.5], [-11.6, 20.1], [-11.9, 19.5], [-11.8, 18.8], [-11.1, 18.1], [-12.3, 17.4], [-13.3, 16.8], [-14.0, 16.4], [-14.4, 16.1], [-15.2, 15.7], [-15.4, 16.6], [-16.1, 17.2], [-17.0, 17.0], [-17.6, 16.3], [-17.3, 15.2], [-16.7, 14.8], [-29.1, 7.2], [-29.5, 8.0], [-30.6, 8.4], [-31.5, 7.9], [-31.7, 6.7], [-30.9, 5.8], [-42.9, -1.3], [-43.7, -0.1], [-45.1, 0.6], [-46.6, 0.5], [-47.9, -0.4], [-48.6, -1.7], [-48.5, -3.2], [-47.8, -4.5], [-46.5, -5.3], [-44.9, -5.3]]

type Kind = 'palace' | 'tower' | 'court' | 'barbican' | 'terrace' | 'bastion'

interface Part {
  osm: number
  kind: Kind
  /** altura de la coronación (alero, patio o terraza) sobre el patio */
  top: number
  ring: P2[]
  /** filas de ventanas por fuera (alturas sobre el patio) */
  rows?: number[]
}

const PARTS: Part[] = [
  // crujía norte, sobre el Eresma
  { osm: 1176897239, kind: 'palace', top: 12, ring: [[24.1, -20.9], [2.7, -31.3], [1.4, -27.8], [-7.8, -10.3], [-10.5, -3.8], [-3.5, -0.3], [10.8, 6.7]] },
  // crujías sur y este del patio de Armas (en L)
  { osm: 1176897238, kind: 'palace', top: 12, ring: [[-9.4, -33.5], [-18.6, -16.1], [-7.8, -10.3], [-0.5, -5.8], [-3.5, -0.3], [-7.1, 6.3], [-26.1, -4.3], [-33.4, -8.3], [-36.0, -9.8], [-34.3, -13.0], [-13.8, -50.3], [-5.1, -45.4], [3.9, -40.4], [6.9, -38.7], [2.7, -31.3], [1.4, -27.8]] },
  // crujía transversal entre los dos patios
  { osm: 1176897241, kind: 'palace', top: 12, ring: [[30.8, -39.7], [17.6, -46.3], [15.3, -41.4], [7.0, -45.8], [-2.0, -51.0], [-5.1, -45.4], [-9.4, -37.5], [2.7, -31.3], [24.1, -20.9]] },
  // crujía sur del patio del Reloj
  { osm: 1176897240, kind: 'palace', top: 12, ring: [[13.8, -72.3], [5.4, -64.0], [-2.0, -51.0], [-5.1, -45.4], [3.9, -40.4], [7.0, -45.8], [13.5, -58.0], [19.2, -63.9], [22.8, -67.7], [14.9, -73.3], [14.3, -72.7]] },
  // crujía norte del patio del Reloj (más baja)
  { osm: 1176897242, kind: 'palace', top: 10, ring: [[30.8, -39.7], [17.6, -46.3], [21.3, -54.3], [24.2, -60.5], [25.2, -59.8], [33.8, -55.0], [35.5, -53.9]] },
  { osm: 1176897212, kind: 'palace', top: 13, ring: [[33.8, -55.0], [35.8, -59.4], [33.1, -60.7], [25.8, -63.9], [24.2, -60.5], [21.3, -54.3], [31.2, -49.6]] },
  // cuerpo de poniente, en la proa (5 plantas)
  { osm: 1176897247, kind: 'palace', top: 18, rows: [2.6, 6.8, 11, 14.6], ring: [[33.5, -73.0], [36.6, -70.8], [38.3, -69.6], [37.2, -68.1], [32.8, -61.8], [31.6, -60.2], [30.1, -61.2], [27.5, -63.1], [25.2, -59.8], [24.2, -60.5], [19.2, -63.9], [16.3, -66.1], [18.7, -69.6], [15.8, -71.6], [14.3, -72.7], [15.5, -74.4], [19.7, -80.4], [20.9, -82.0], [22.4, -80.9], [25.4, -78.8]] },
  // cuerpos junto a la torre de Juan II
  { osm: 1176897227, kind: 'palace', top: 13, ring: [[10.8, 6.7], [-3.5, -0.3], [-6.0, 4.3], [-6.3, 4.8], [-7.1, 6.3], [-7.6, 7.3], [-9.1, 10.0], [-9.9, 11.3], [-8.4, 12.1], [-6.6, 8.8], [-3.9, 10.2], [-5.3, 12.6], [-0.9, 15.0], [0.3, 12.6], [5.5, 15.3], [6.4, 14.2], [7.8, 14.1]] },
  { osm: 1176897229, kind: 'palace', top: 10, ring: [[-33.4, -8.3], [-36.0, -3.6], [-41.2, -6.5], [-38.2, -8.8], [-36.5, -10.1], [-36.0, -9.8]] },
  // torre de Juan II (terraza)
  { osm: 1176897232, kind: 'tower', top: 34, ring: [[-29.8, 2.4], [-29.3, 2.7], [-26.8, 4.1], [-24.3, 5.5], [-21.8, 6.9], [-18.7, 8.6], [-16.2, 10.0], [-13.8, 11.4], [-11.3, 12.8], [-10.8, 13.0], [-10.5, 12.5], [-9.9, 11.3], [-9.1, 10.0], [-7.6, 7.3], [-7.1, 6.3], [-6.3, 4.8], [-6.0, 4.3], [-6.5, 4.0], [-9.0, 2.6], [-11.5, 1.3], [-14.0, -0.1], [-17.0, -1.9], [-19.5, -3.3], [-21.9, -4.6], [-24.5, -6.0], [-25.0, -6.3], [-25.3, -5.8], [-26.1, -4.3], [-26.6, -3.3], [-28.1, -0.6], [-28.7, 0.5], [-29.5, 1.9]] },
  // barbacana: el paso entre la torre y el foso, al nivel del puente
  { osm: 1176897231, kind: 'barbican', top: 0, ring: [[-28.7, 0.5], [-36.0, -3.6], [-41.2, -6.5], [-43.6, -4.6], [-42.9, -3.6], [-42.7, -2.5], [-42.9, -1.3], [-30.9, 5.8], [-31.7, 6.7], [-31.5, 7.9], [-30.6, 8.4], [-29.5, 8.0], [-29.1, 7.2], [-16.7, 14.8], [-17.3, 15.2], [-17.6, 16.3], [-17.0, 17.0], [-16.1, 17.2], [-15.4, 16.6], [-15.2, 15.7], [-14.4, 16.1], [-14.0, 16.4], [-13.3, 16.8], [-12.3, 17.4], [-11.1, 18.1], [-11.8, 18.8], [-11.9, 19.5], [-11.6, 20.1], [-11.0, 20.5], [-10.1, 20.4], [-9.6, 20.0], [-9.4, 19.2], [1.7, 26.2], [3.1, 25.4], [4.7, 25.4], [6.9, 17.5], [5.7, 16.7], [5.5, 15.3], [0.3, 12.6], [-0.9, 15.0], [-1.4, 16.0], [-8.4, 12.1], [-9.9, 11.3], [-10.5, 12.5], [-10.8, 13.0], [-11.3, 12.8], [-13.8, 11.4], [-16.2, 10.0], [-18.7, 8.6], [-21.8, 6.9], [-24.3, 5.5], [-26.8, 4.1], [-29.3, 2.7], [-29.8, 2.4], [-29.5, 1.9]] },
  // patios y patinillos
  { osm: 453107858, kind: 'court', top: 0, ring: [[-18.6, -16.1], [-9.4, -33.5], [1.4, -27.8], [-7.8, -10.3]] }, // de Armas
  { osm: 453107857, kind: 'court', top: 0, ring: [[7.0, -45.8], [13.5, -58.0], [19.2, -63.9], [24.2, -60.5], [21.3, -54.3], [17.6, -46.3], [15.3, -41.4]] }, // del Reloj
  { osm: 453107859, kind: 'court', top: 0, ring: [[-8.4, 12.1], [-1.4, 16.0], [-0.9, 15.0], [-5.3, 12.6], [-3.9, 10.2], [-6.6, 8.8]] },
  { osm: 453107860, kind: 'court', top: 0, ring: [[-36.0, -3.6], [-33.4, -8.3], [-26.1, -4.3], [-26.6, -3.3], [-28.1, -0.6], [-28.7, 0.5]] },
  // terrazas de la proa, más bajas que el patio
  { osm: 1176897210, kind: 'terrace', top: -1, ring: [[32.8, -88.6], [45.5, -90.0], [45.9, -89.1], [46.7, -88.7], [42.0, -74.9], [43.9, -74.1], [42.4, -70.4], [40.7, -71.0], [35.8, -59.4], [33.1, -60.7], [32.8, -61.8], [37.2, -68.1], [38.3, -68.3], [38.9, -69.3], [38.7, -70.4], [37.7, -71.0], [36.6, -70.8], [33.5, -73.0], [34.5, -75.6], [34.4, -77.8], [33.2, -79.7], [31.4, -80.9], [29.2, -81.2], [27.1, -80.5], [25.4, -78.8], [22.4, -80.9], [22.2, -82.0], [33.6, -85.7]] },
  { osm: 1176897209, kind: 'terrace', top: -3, ring: [[22.2, -82.0], [21.2, -82.7], [22.4, -84.9], [15.7, -96.7], [15.3, -97.3], [15.8, -97.2], [16.7, -97.6], [16.8, -98.1], [17.1, -97.5], [24.1, -85.7], [32.8, -88.6], [33.6, -85.7]] },
  // baluarte junto al foso
  { osm: 1176897214, kind: 'bastion', top: -3, ring: [[-47.8, -4.5], [-52.8, -9.3], [-56.0, -6.7], [-54.0, -4.8], [-51.5, -2.5], [-47.4, 1.4], [-46.6, 0.5], [-47.9, -0.4], [-48.6, -1.7], [-48.5, -3.2]] },
]

interface Turret {
  osm: number
  a: number
  c: number
  r: number
  /** coronación del cilindro y alto del chapitel (sobre el patio) */
  top: number
  spire: number
  /** en el foso: sillería hasta abajo, sin peña */
  moat?: boolean
}

/** torreones y cubos con chapitel cónico de pizarra (centro y radio de los anillos de OSM) */
const TURRETS: Turret[] = [
  { osm: 1176897228, a: 4.2, c: 9.0, r: 5.2, top: 19, spire: 14 },
  { osm: 1176897233, a: 7.3, c: 15.7, r: 1.8, top: 16, spire: 6 },
  { osm: 1176897234, a: 4.0, c: 28.5, r: 3.0, top: 12, spire: 8, moat: true },
  { osm: 1176897237, a: -45.5, c: -2.4, r: 3.0, top: 12, spire: 8, moat: true },
  { osm: 1176897236, a: -35.6, c: -10.3, r: 3.0, top: 15, spire: 8.5 },
  { osm: 1176897248, a: 29.9, c: -76.9, r: 5.0, top: 24, spire: 15 },
  { osm: 1176897243, a: 20.9, c: -81.2, r: 1.5, top: 21, spire: 7.5 },
  { osm: 1176897244, a: 15.1, c: -73.0, r: 1.5, top: 21, spire: 7.5 },
  { osm: 1176897245, a: 31.6, c: -61.0, r: 1.5, top: 21, spire: 7.5 },
  { osm: 1176897246, a: 37.5, c: -69.5, r: 1.5, top: 21, spire: 7.5 },
  { osm: 1176897235, a: 46.8, c: -89.9, r: 1.25, top: 3, spire: 4.5 },
  { osm: 1176897211, a: 15.7, c: -98.3, r: 1.2, top: -0.5, spire: 3.5 },
]

/** garitas de la torre de Juan II (vías 1176897215–1176897226) */
const GARITAS: P2[] = [[-9.7, 11.4], [-6.7, 6.2], [-7.6, 3.1], [-12.6, 0.4], [-18.2, -2.7], [-23.1, -5.5], [-26.1, -4.6], [-29.0, 0.5], [-12.7, 12.3], [-17.6, 9.4], [-23.1, 6.3], [-28.2, 3.6]]
const GARITA_R = 1.55

/** la torre de Juan II como rectángulo (u, v) para impostas, cornisa y almenas */
const TOWER_U: P2 = [-16.0, -3.6]
const TOWER_V: P2 = [-26.5, -4.0]

/** muro de la barbacana sobre el foso, con sus cubos (muralla 1387774661) */
const BARBICAN_WALL: P2[] = [[-46.6, 0.5], [-45.1, 0.6], [-43.7, -0.1], [-42.9, -1.3], [-30.9, 5.8], [-31.7, 6.7], [-31.5, 7.9], [-30.6, 8.4], [-29.5, 8.0], [-29.1, 7.2], [-16.7, 14.8], [-17.3, 15.2], [-17.6, 16.3], [-17.0, 17.0], [-16.1, 17.2], [-15.4, 16.6], [-15.2, 15.7], [-14.4, 16.1], [-14.0, 16.4], [-13.3, 16.8], [-12.3, 17.4], [-11.1, 18.1], [-11.8, 18.8], [-11.9, 19.5], [-11.6, 20.1], [-11.0, 20.5], [-10.1, 20.4], [-9.6, 20.0], [-9.4, 19.2], [1.7, 26.2], [3.1, 25.4], [4.7, 25.4], [6.9, 17.5]]
/** cubos de la barbacana (los semicírculos del muro) */
const CUBOS: Array<[number, number, number]> = [[-30.5, 7.1, 1.25], [-16.5, 16.1, 1.15], [-10.8, 19.4, 1.15]]
/** puerta de la barbacana y rumbo del puente hacia la plaza */
const GATE: P2 = [-13.6, 17.4]
const BRIDGE_BRG = (116 * Math.PI) / 180
const BRIDGE_W = 4.6
/** borde del foso del lado de la plaza (contraescarpa; vía 1087466088) */
const COUNTERSCARP: P2[] = [[-55.5, 8.8], [-32.1, 28.7], [-21.5, 33.5], [-18.3, 38.9], [-3.0, 42.8]]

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

function distToPoly(p: P2, r: P2[]): number {
  let best = Infinity
  for (let i = 0; i < r.length; i++) {
    const [a0, c0] = r[i]
    const [a1, c1] = r[(i + 1) % r.length]
    const da = a1 - a0
    const dc = c1 - c0
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a0) * da + (p[1] - c0) * dc) / L2)) : 0
    best = Math.min(best, Math.hypot(p[0] - a0 - t * da, p[1] - c0 - t * dc))
  }
  return best
}

/** área con signo en (a, c): > 0 si el anillo gira de a hacia c */
function signedArea(r: P2[]): number {
  let s = 0
  for (let i = 0; i < r.length; i++) {
    const [a0, c0] = r[i]
    const [a1, c1] = r[(i + 1) % r.length]
    s += a0 * c1 - a1 * c0
  }
  return s / 2
}

/** ruido suave (−1..1) para el borde de la roca */
function wobble(a: number, c: number): number {
  return 0.45 * Math.sin(a * 0.31 + c * 0.17) + 0.35 * Math.sin(a * 0.13 - c * 0.29 + 1.3) + 0.2 * Math.sin(a * 0.83 + c * 0.71 + 0.4)
}

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (a: number, c: number) => ground(a, c) ?? 0

  // nivel del patio: el de la plaza junto al foso (el puente va a nivel)
  const plaza = [[-25, 55], [-40, 48], [-15, 58], [-50, 40]].map(([a, c]) => ground(a, c)).filter((h): h is number => h !== null).sort((x, y) => x - y)
  const Y0 = plaza.length ? plaza[Math.floor(plaza.length / 2)] - 0.3 : 21.5
  const rockTop = (a: number, c: number) => Y0 - 9 + 4.5 * wobble(a, c)

  // ¿qué hay al otro lado de un punto? (para no dibujar muros escondidos)
  const topAt = (pt: P2, self: number): number | null => {
    let best: number | null = null
    for (let i = 0; i < PARTS.length; i++) {
      if (i === self) continue
      if (inPoly(pt, PARTS[i].ring)) best = Math.max(best ?? -Infinity, PARTS[i].top)
    }
    for (const t of TURRETS) if ((pt[0] - t.a) ** 2 + (pt[1] - t.c) ** 2 < t.r * t.r) best = Math.max(best ?? -Infinity, t.top)
    return best
  }
  const isCourt = (pt: P2) => PARTS.some((q) => q.kind === 'court' && q.osm !== 453107859 && q.osm !== 453107860 && inPoly(pt, q.ring))

  /**
   * Paño de muro de P a Q (cara hacia `out`), de abajo (el suelo, o lo que haya al lado) a `top`
   * (sobre el patio). Abajo roca, luego sillería y arriba el color del muro.
   */
  const wallSeg = (P: P2, Q: P2, out: P2, b0: number, b1: number, top: number, col: Color, rock = true) => {
    const inside = p.P((P[0] + Q[0]) / 2 - out[0] * 0.5, (P[1] + Q[1]) / 2 - out[1] * 0.5, (Math.min(b0, b1) + top) / 2)
    const r0 = rock ? rockTop(P[0], P[1]) : -1e4
    const r1 = rock ? rockTop(Q[0], Q[1]) : -1e4
    const bands: Array<[number, number, number, number, Color]> = [
      [b0, b1, Math.min(r0, Y0 + top), Math.min(r1, Y0 + top), ROCK],
      [Math.max(b0, r0), Math.max(b1, r1), Math.min(Y0 - 0.4, Y0 + top), Math.min(Y0 - 0.4, Y0 + top), MASONRY],
      [Math.max(b0, Y0 - 0.4), Math.max(b1, Y0 - 0.4), Y0 + top, Y0 + top, col],
    ]
    for (const [lo0, lo1, hi0, hi1, bc] of bands) {
      if (hi0 <= lo0 + 0.01 && hi1 <= lo1 + 0.01) continue
      const l0 = Math.min(lo0, hi0)
      const l1 = Math.min(lo1, hi1)
      p.quad(p.P(P[0], P[1], l0), p.P(Q[0], Q[1], l1), p.P(Q[0], Q[1], hi1), p.P(P[0], P[1], hi0), bc === ROCK ? shade(ROCK, 1.6 * wobble(P[1] * 1.7, P[0] * 1.3)) : bc, inside)
    }
    // la roca no baja a plomo: se abre hacia fuera como la falda del peñón (el muro sigue detrás)
    const t0 = Math.min(r0, Y0 + top)
    const t1 = Math.min(r1, Y0 + top)
    if (!rock || (t0 - b0 < 3 && t1 - b1 < 3)) return
    // falda en talud de hasta SKIRT m bajo el borde de la roca y, debajo, peña a plomo hasta el suelo
    const K = 0.22
    const SKIRT = 16
    const foot = (X: P2, t: number, b: number): [P2, number, number] => {
      // el vuelo cambia un poco de un punto a otro (igual en los dos paños que lo comparten)
      const off = K * Math.min(SKIRT, Math.max(0, t - b)) * (0.8 + 0.4 * hash(Math.round(X[0] * 10) * 7.31 + Math.round(X[1] * 10) * 1.17))
      const F: P2 = [X[0] + out[0] * off, X[1] + out[1] * off]
      const gF = g(F[0], F[1]) - 1.5
      return [F, Math.min(t, Math.max(t - SKIRT, gF)), Math.min(t, gF)]
    }
    const [FP, yP, gP] = foot(P, t0, b0)
    const [FQ, yQ, gQ] = foot(Q, t1, b1)
    const k = shade(ROCK, -0.2 + 0.8 * wobble(Q[1] * 0.4, Q[0] * 0.5))
    p.quad(p.P(FP[0], FP[1], yP), p.P(FQ[0], FQ[1], yQ), p.P(Q[0], Q[1], t1), p.P(P[0], P[1], t0), k, inside)
    if (gP < yP - 0.05 || gQ < yQ - 0.05) p.quad(p.P(FP[0], FP[1], Math.min(gP, yP)), p.P(FQ[0], FQ[1], Math.min(gQ, yQ)), p.P(FQ[0], FQ[1], yQ), p.P(FP[0], FP[1], yP), shade(k, -0.4), inside)
  }

  // ventanas por fuera y galerías hacia los patios
  const windows: Array<{ a: number; c: number; dir: number; y0: number; y1: number; w: number }> = []

  // --- partes de OSM: muros de la roca a la coronación ---------------------------------------
  PARTS.forEach((part, idx) => {
    const ring = part.ring
    const ccw = signedArea(ring) > 0
    const col = part.kind === 'tower' ? WALL_TOWER : shade(WALL, (hash(part.osm % 997) - 0.5) * 0.4)
    for (let i = 0; i < ring.length; i++) {
      const A = ring[i]
      const B = ring[(i + 1) % ring.length]
      const da = B[0] - A[0]
      const dc = B[1] - A[1]
      const L = Math.hypot(da, dc)
      if (L < 1e-3) continue
      const out: P2 = ccw ? [dc / L, -da / L] : [-dc / L, da / L]
      const k = Math.max(1, Math.ceil(L / 3.5))
      for (let s = 0; s < k; s++) {
        const t0 = s / k
        const t1 = (s + 1) / k
        const P: P2 = [A[0] + da * t0, A[1] + dc * t0]
        const Q: P2 = [A[0] + da * t1, A[1] + dc * t1]
        const M: P2 = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2]
        const nb = topAt([M[0] + out[0] * 0.7, M[1] + out[1] * 0.7], idx)
        if (nb !== null) {
          // pegado a otra parte: solo lo que asoma por encima
          if (nb >= part.top - 0.01) continue
          wallSeg(P, Q, out, Y0 + nb, Y0 + nb, part.top, col)
          continue
        }
        const gm = g(M[0], M[1])
        const b0 = Math.min(g(P[0], P[1]), gm) - 1.2
        const b1 = Math.min(g(Q[0], Q[1]), gm) - 1.2
        wallSeg(P, Q, out, b0, b1, part.top, col, part.kind !== 'barbican' && part.kind !== 'bastion')
      }
      // ventanas en los paños de fuera y hacia los patios
      if (part.kind !== 'palace' || L < 2.6) continue
      const n = Math.max(1, Math.round(L / 4.2))
      const dir = Math.atan2(dc, da)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        const W: P2 = [A[0] + da * t, A[1] + dc * t]
        const probe: P2 = [W[0] + out[0] * 0.7, W[1] + out[1] * 0.7]
        const pa = W[0] + out[0] * 0.05
        const pc = W[1] + out[1] * 0.05
        if (isCourt(probe)) {
          // galería de arcos abajo y ventanas arriba
          windows.push({ a: pa, c: pc, dir, y0: Y0 + 0.2, y1: Y0 + 3.4, w: Math.min(2.4, (L / n) * 0.6) })
          windows.push({ a: pa, c: pc, dir, y0: Y0 + 5.4, y1: Y0 + 7.8, w: 1.4 })
          continue
        }
        const nbTop = topAt(probe, idx)
        if (nbTop !== null && nbTop >= 0) continue
        const rows = part.rows ?? (part.top >= 12 ? [2.6, 6.8] : [2.4, 6.0])
        for (const y of rows) if (y + 2.2 < part.top && y > (nbTop ?? -99) + 1) windows.push({ a: pa, c: pc, dir, y0: Y0 + y, y1: Y0 + y + (y > 6 && y < 8 ? 2.3 : 1.8), w: 1.05 })
        // y por debajo del patio, donde la fachada baja hasta la roca
        const gw = g(W[0], W[1])
        if (nbTop === null) for (const y of [-4.2, -8.6]) if (Y0 + y > Math.max(gw + 2, rockTop(W[0], W[1]) + 1)) windows.push({ a: pa, c: pc, dir, y0: Y0 + y, y1: Y0 + y + 1.3, w: 0.85 })
      }
    }
    // coronación: patio, terraza o cubierta plana (bajo los tejados)
    const capCol = part.kind === 'palace' ? SLATE_DARK : part.kind === 'tower' ? STONE : PAVING
    p.cap(ring, Y0 + part.top, capCol, true)
    // choques: la caja (u, v) de la parte, del suelo a la coronación
    const us = ring.map(([a, c]) => a * UA + c * UC)
    const vs = ring.map(([a, c]) => -a * UC + c * UA)
    const u0 = Math.min(...us)
    const u1 = Math.max(...us)
    const v0 = Math.min(...vs)
    const v1 = Math.max(...vs)
    const [ca, cc] = uv((u0 + u1) / 2, (v0 + v1) / 2)
    const gmin = Math.min(...ring.map(([a, c]) => g(a, c)))
    solids.obox(ca, cc, AXIS, (u1 - u0) / 2, (v1 - v0) / 2, gmin - 2, Y0 + part.top + (part.kind === 'palace' ? 4 : 0))
  })

  for (const w of windows) p.obox(w.a, w.c, w.dir, w.w / 2, 0.09, w.y0, w.y1, WINDOW, false)

  // --- parapetos y almenas ------------------------------------------------------------------
  /** muro fino a lo largo de A→B, hacia `inw` desde la línea, de y0 a y1 */
  const parapet = (A: P2, B: P2, inw: P2, y0: number, y1: number, t: number, col: Color) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    if (L < 0.05) return
    const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
    p.obox((A[0] + B[0]) / 2 + (inw[0] * t) / 2, (A[1] + B[1]) / 2 + (inw[1] * t) / 2, dir, L / 2 + t / 2, t / 2, y0, y1, col)
  }
  const merlons = (A: P2, B: P2, inw: P2, y0: number, h: number, t: number, col: Color, w = 0.75, gap = 0.6) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    const n = Math.floor((L + gap) / (w + gap))
    if (n < 1) return
    const da = (B[0] - A[0]) / L
    const dc = (B[1] - A[1]) / L
    const s0 = (L - (n * w + (n - 1) * gap)) / 2
    const dir = Math.atan2(dc, da)
    for (let i = 0; i < n; i++) {
      const s = s0 + i * (w + gap) + w / 2
      p.obox(A[0] + da * s + (inw[0] * t) / 2, A[1] + dc * s + (inw[1] * t) / 2, dir, w / 2, t / 2, y0, y0 + h, col)
    }
  }

  // terrazas de la proa y baluarte: antepecho almenado en los bordes de fuera
  PARTS.forEach((part, idx) => {
    if (part.kind !== 'terrace' && part.kind !== 'bastion') return
    const ring = part.ring
    const ccw = signedArea(ring) > 0
    for (let i = 0; i < ring.length; i++) {
      const A = ring[i]
      const B = ring[(i + 1) % ring.length]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      if (L < 0.3) continue
      const da = (B[0] - A[0]) / L
      const dc = (B[1] - A[1]) / L
      const inw: P2 = ccw ? [-dc, da] : [dc, -da]
      const M: P2 = [(A[0] + B[0]) / 2 - inw[0] * 0.7, (A[1] + B[1]) / 2 - inw[1] * 0.7]
      if (topAt(M, idx) !== null) continue
      parapet(A, B, inw, Y0 + part.top - 0.2, Y0 + part.top + 1.1, 0.6, STONE)
      if (part.kind === 'terrace') merlons(A, B, inw, Y0 + part.top + 1.1, 0.8, 0.6, STONE)
    }
  })

  // --- barbacana: muro sobre el foso con cubos y la puerta -----------------------------------
  {
    const tc = uv((TOWER_U[0] + TOWER_U[1]) / 2, (TOWER_V[0] + TOWER_V[1]) / 2)
    const H = 4.2
    for (let i = 0; i + 1 < BARBICAN_WALL.length; i++) {
      const A = BARBICAN_WALL[i]
      const B = BARBICAN_WALL[i + 1]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      if (L < 0.05) continue
      const da = (B[0] - A[0]) / L
      const dc = (B[1] - A[1]) / L
      let inw: P2 = [-dc, da]
      const M: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
      if ((tc[0] - M[0]) * inw[0] + (tc[1] - M[1]) * inw[1] < 0) inw = [dc, -da]
      parapet(A, B, inw, Y0 - 0.3, Y0 + H, 1.3, WALL)
      // albardilla redondeada
      p.beam([A[0] + inw[0] * 0.65, A[1] + inw[1] * 0.65, Y0 + H + 0.2], [B[0] + inw[0] * 0.65, B[1] + inw[1] * 0.65, Y0 + H + 0.2], 1.5, 0.45, STONE)
    }
    for (const [a, c, r] of CUBOS) {
      const gb = Math.min(g(a, c), g(a + r, c + r), g(a - r, c - r)) - 1
      cylBanded(a, c, r, gb, Y0 + H + 0.2, WALL, 14, false)
      p.lathe(a, c, [[r + 0.1, Y0 + H + 0.2], [r * 0.75, Y0 + H + 0.75], [0, Y0 + H + 1.05]], STONE, 14)
      solids.cyl(a, c, r, gb, Y0 + H + 1)
    }
    // puerta: hueco oscuro con su marco de piedra y el escudo encima
    const fdir = BRIDGE_BRG + Math.PI / 2
    p.obox(GATE[0], GATE[1], fdir, 1.7, 0.9, Y0 - 0.2, Y0 + 3.9, STONE)
    p.obox(GATE[0], GATE[1], fdir, 1.15, 0.95, Y0 - 0.1, Y0 + 3.3, WINDOW)
    const ga = GATE[0] + Math.cos(BRIDGE_BRG) * 0.75
    const gc = GATE[1] + Math.sin(BRIDGE_BRG) * 0.75
    p.obox(ga, gc, fdir, 0.6, 0.2, Y0 + H - 0.2, Y0 + H + 1.4, STONE)
  }

  // --- puente sobre el foso -------------------------------------------------------------------
  {
    const ua = Math.cos(BRIDGE_BRG)
    const uc = Math.sin(BRIDGE_BRG)
    // largo: hasta cruzar la contraescarpa
    let Lb = 18
    for (let i = 0; i + 1 < COUNTERSCARP.length; i++) {
      const [a0, c0] = COUNTERSCARP[i]
      const [a1, c1] = COUNTERSCARP[i + 1]
      const ea = a1 - a0
      const ec = c1 - c0
      const den = ua * ec - uc * ea
      if (Math.abs(den) < 1e-9) continue
      const s = ((a0 - GATE[0]) * ec - (c0 - GATE[1]) * ea) / den
      const t = ((a0 - GATE[0]) * uc - (c0 - GATE[1]) * ua) / den
      if (s > 2 && t >= 0 && t <= 1) Lb = s + 1.5
    }
    const start = 0.9
    const samples: P2[] = []
    for (let i = 0; i <= 12; i++) {
      const s = start + ((Lb - start) * i) / 12
      samples.push([s, g(GATE[0] + ua * s, GATE[1] + uc * s) - 1.5])
    }
    const outline: P2[] = [[start, Y0], [Lb, Y0], ...samples.slice().reverse().map(([s, y]) => [s, Math.min(y, Y0 - 1)] as P2)]
    // un arco grande sobre lo más hondo del foso
    const holes: P2[][] = []
    const deep = samples.reduce((m, x) => (x[1] < m[1] ? x : m), samples[0])
    const span = Math.min(8, Lb * 0.45)
    const u0 = Math.max(start + 1.2, Math.min(Lb - span - 1.5, deep[0] - span / 2))
    const floor = Math.max(...samples.filter(([s]) => s >= u0 - 0.5 && s <= u0 + span + 0.5).map(([, y]) => y)) + 1.8
    const crown = Y0 - 1.6
    const r = span / 2
    if (crown - r > floor + 1.5) {
      const curve = archCurve(u0, r, crown - r, r, 12)
      holes.push([[u0, floor], [u0 + span, floor], ...curve.slice().reverse()])
    }
    p.slab(GATE[0], GATE[1], BRIDGE_BRG, outline, holes, -BRIDGE_W / 2, BRIDGE_W / 2, MASONRY)
    // pretiles
    for (const side of [-1, 1]) {
      const off = side * (BRIDGE_W / 2 - 0.25)
      const A: P2 = [GATE[0] + ua * start - uc * off, GATE[1] + uc * start + ua * off]
      const B: P2 = [GATE[0] + ua * Lb - uc * off, GATE[1] + uc * Lb + ua * off]
      parapet(A, B, [0, 0], Y0 - 0.05, Y0 + 1.0, 0.5, STONE)
    }
    const mid = (start + Lb) / 2
    solids.obox(GATE[0] + ua * mid, GATE[1] + uc * mid, BRIDGE_BRG, (Lb - start) / 2, BRIDGE_W / 2, Math.min(...samples.map(([, y]) => y)), Y0 + 1)
  }

  // --- contraescarpa: el muro del foso del lado de la plaza -------------------------------------
  for (let i = 0; i + 1 < COUNTERSCARP.length; i++) {
    const A = COUNTERSCARP[i]
    const B = COUNTERSCARP[i + 1]
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    const da = (B[0] - A[0]) / L
    const dc = (B[1] - A[1]) / L
    // hacia fuera del foso (lado de la plaza): a la derecha de la línea, que va de sur a norte
    const away: P2 = [-dc, da]
    const k = Math.max(1, Math.ceil(L / 3))
    for (let s = 0; s < k; s++) {
      const P: P2 = [A[0] + (B[0] - A[0]) * (s / k), A[1] + (B[1] - A[1]) * (s / k)]
      const Q: P2 = [A[0] + (B[0] - A[0]) * ((s + 1) / k), A[1] + (B[1] - A[1]) * ((s + 1) / k)]
      // coronación a nivel del terreno de detrás (la plaza baja hacia el norte), nunca sobre el patio
      const topP = Math.min(Y0, g(P[0] + away[0] * 9, P[1] + away[1] * 9) + 0.15)
      const topQ = Math.min(Y0, g(Q[0] + away[0] * 9, Q[1] + away[1] * 9) + 0.15)
      const bP = g(P[0], P[1]) - 1.2
      const bQ = g(Q[0], Q[1]) - 1.2
      if (topP < bP + 1.5 && topQ < bQ + 1.5) continue
      const P2_: P2 = [P[0] + away[0] * 9, P[1] + away[1] * 9]
      const Q2_: P2 = [Q[0] + away[0] * 9, Q[1] + away[1] * 9]
      const inside = p.P((P[0] + Q[0]) / 2 + away[0] * 4, (P[1] + Q[1]) / 2 + away[1] * 4, (topP + bP) / 2)
      // cara hacia el foso
      p.quad(p.P(P[0], P[1], bP), p.P(Q[0], Q[1], bQ), p.P(Q[0], Q[1], topQ), p.P(P[0], P[1], topP), MASONRY, inside)
      // relleno hasta la plaza (tapa) y su cara de atrás, casi siempre enterrada
      const tP2 = topP - 0.3
      const tQ2 = topQ - 0.3
      p.quad(p.P(P[0], P[1], topP), p.P(Q[0], Q[1], topQ), p.P(Q2_[0], Q2_[1], tQ2), p.P(P2_[0], P2_[1], tP2), PAVING, p.P((P[0] + Q[0]) / 2 + away[0] * 4, (P[1] + Q[1]) / 2 + away[1] * 4, Math.min(topP, topQ) - 50))
      // antepecho sobre el borde
      p.beam([P[0] + away[0] * 0.25, P[1] + away[1] * 0.25, topP + 0.4], [Q[0] + away[0] * 0.25, Q[1] + away[1] * 0.25, topQ + 0.4], 0.5, 1.1, STONE)
    }
  }

  // --- torre de Juan II: impostas, cornisa volada, almenas y garitas ---------------------------
  {
    const rect = (grow: number): P2[] => [uv(TOWER_U[0] - grow, TOWER_V[0] - grow), uv(TOWER_U[1] + grow, TOWER_V[0] - grow), uv(TOWER_U[1] + grow, TOWER_V[1] + grow), uv(TOWER_U[0] - grow, TOWER_V[1] + grow)]
    const T = 34
    for (const y of [10.6, 20.6]) p.prism(rect(0.22), Y0 + y, Y0 + y + 0.45, STONE)
    // cornisa sobre canecillos y terraza
    p.frustum(rect(0.05), rect(0.45), Y0 + T - 1.1, Y0 + T, STONE, false)
    p.prism(rect(0.45), Y0 + T, Y0 + T + 0.5, STONE)
    // almenas
    const R = rect(0.45)
    for (let i = 0; i < 4; i++) {
      const A = R[i]
      const B = R[(i + 1) % 4]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      const da = (B[0] - A[0]) / L
      const dc = (B[1] - A[1]) / L
      const cen = uv((TOWER_U[0] + TOWER_U[1]) / 2, (TOWER_V[0] + TOWER_V[1]) / 2)
      let inw: P2 = [-dc, da]
      if ((cen[0] - A[0]) * inw[0] + (cen[1] - A[1]) * inw[1] < 0) inw = [dc, -da]
      parapet(A, B, inw, Y0 + T + 0.5, Y0 + T + 1.3, 0.55, WALL_TOWER)
      merlons(A, B, inw, Y0 + T + 1.3, 1.0, 0.55, WALL_TOWER, 0.8, 0.65)
    }
    // ventanas pequeñas de los tres cuerpos
    for (const [u, out] of [[TOWER_U[0], -0.08], [TOWER_U[1], 0.08]]) {
      for (const t of [0.3, 0.5, 0.7]) {
        const v = TOWER_V[0] + (TOWER_V[1] - TOWER_V[0]) * t
        const [wa, wc] = uv(u + out, v)
        for (const y of [13.5, 23.5]) p.obox(wa, wc, AXIS + Math.PI / 2, 0.45, 0.12, Y0 + y, Y0 + y + 1.6, WINDOW, false)
      }
    }
    for (const [a, c] of GARITAS) {
      const r = GARITA_R
      const b = Y0 + T - 11
      const top = Y0 + T + 4.4
      p.lathe(a, c, [[0.25, b], [r * 0.55, b + 1.4], [r * 0.95, b + 2.6], [r, b + 3.0]], STONE, 12)
      p.lathe(a, c, [[r, b + 3.0], [r, top - 1.0]], WALL_TOWER, 12)
      p.lathe(a, c, [[r, top - 1.0], [r + 0.22, top - 0.75], [r + 0.22, top]], STONE, 12)
      for (let j = 0; j < 6; j++) {
        const th = (j / 6) * Math.PI * 2
        p.obox(a + (r + 0.05) * Math.cos(th), c + (r + 0.05) * Math.sin(th), th + Math.PI / 2, 0.36, 0.17, top, top + 0.9, WALL_TOWER)
      }
      solids.cyl(a, c, r, b, top + 0.9)
    }
    const cen = uv((TOWER_U[0] + TOWER_U[1]) / 2, (TOWER_V[0] + TOWER_V[1]) / 2)
    solids.obox(cen[0], cen[1], AXIS, (TOWER_U[1] - TOWER_U[0]) / 2 + 0.4, (TOWER_V[1] - TOWER_V[0]) / 2 + 0.4, g(cen[0], cen[1]) - 2, Y0 + T + 2.3)
  }

  // --- tejados de pizarra ---------------------------------------------------------------------
  for (const rf of ROOFS) roof(p, rf, Y0)
  for (const rf of ROOFS) {
    // choque: la mitad baja del tejado
    const Q = rf.q.map(([u, v]) => uv(u, v))
    const ca = Q.reduce((s, x) => s + x[0], 0) / 4
    const cc = Q.reduce((s, x) => s + x[1], 0) / 4
    const us = rf.q.map(([u]) => u)
    const vs = rf.q.map(([, v]) => v)
    solids.obox(ca, cc, AXIS, (Math.max(...us) - Math.min(...us)) / 2 - 1, (Math.max(...vs) - Math.min(...vs)) / 2 - 1, Y0 + rf.e, Y0 + (rf.e + rf.r) / 2)
  }

  // --- torreones con chapitel ------------------------------------------------------------------
  for (const t of TURRETS) {
    const n = t.r > 3.5 ? 24 : t.r > 2 ? 18 : 12
    let gb = Infinity
    for (const [a, c] of circle(t.a, t.c, t.r, 8)) gb = Math.min(gb, g(a, c))
    gb = Math.min(gb, g(t.a, t.c)) - 1.2
    cylBanded(t.a, t.c, t.r, gb, Y0 + t.top, WALL, n, !t.moat)
    // cornisa y chapitel cóncavo de pizarra
    const top = Y0 + t.top
    const ro = t.r + Math.max(0.2, t.r * 0.07)
    p.lathe(t.a, t.c, [[t.r, top - 0.8], [ro, top - 0.3], [ro, top]], STONE, n)
    const H = t.spire
    p.lathe(t.a, t.c, [[ro + 0.25, top], [ro * 0.7, top + 0.22 * H], [ro * 0.42, top + 0.5 * H], [ro * 0.17, top + 0.82 * H], [0.05, top + H]], SLATE, n)
    p.lathe(t.a, t.c, [[0.07, top + H], [0.07, top + H + Math.min(2, 0.15 * H)], [0, top + H + Math.min(2.3, 0.17 * H)]], METAL, 5)
    // ventanas del cuerpo (los grandes)
    if (t.r > 2.5) {
      for (let k = 0; k < 6; k++) {
        const th = ((k + 0.25) / 6) * Math.PI * 2
        const wa = t.a + (t.r + 0.02) * Math.cos(th)
        const wc = t.c + (t.r + 0.02) * Math.sin(th)
        if (topAt([t.a + (t.r + 0.8) * Math.cos(th), t.c + (t.r + 0.8) * Math.sin(th)], -1) !== null) continue
        for (const y of [t.top - 5, t.top - 10]) if (Y0 + y > gb + 3) p.obox(wa, wc, th + Math.PI / 2, 0.5, 0.12, Y0 + y, Y0 + y + 1.8, WINDOW, false)
      }
    }
    solids.cyl(t.a, t.c, t.r, gb, top)
    solids.cyl(t.a, t.c, t.r * 0.6, top, top + H * 0.5)
  }

  function cylBanded(a: number, c: number, r: number, y0: number, y1: number, col: Color, n: number, rock = true): void {
    const ring = circle(a, c, r, n)
    const ccw = signedArea(ring) > 0
    for (let i = 0; i < n; i++) {
      const A = ring[i]
      const B = ring[(i + 1) % n]
      const da = B[0] - A[0]
      const dc = B[1] - A[1]
      const L = Math.hypot(da, dc)
      const out: P2 = ccw ? [dc / L, -da / L] : [-dc / L, da / L]
      wallSeg(A, B, out, y0, y0, y1 - Y0, col, rock)
    }
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

interface Roof {
  /** cuatro esquinas (u, v): la cumbrera va de la mitad de q0–q3 a la de q1–q2 */
  q: [P2, P2, P2, P2]
  /** alero y cumbrera sobre el patio */
  e: number
  r: number
  /** largo de los faldones de los extremos (0 = hastial) */
  h0: number
  h1: number
  /** hastiales escalonados */
  step?: boolean
  /** buhardillas cada tantos metros en los faldones largos */
  dorm?: number
}

const ROOFS: Roof[] = [
  // crujía norte (la del Eresma): cumbrera a lo largo
  { q: [[-2.0, -11.2], [30.5, -9.2], [28.4, 14.5], [-2.1, 12.6]], e: 12, r: 24, h0: 7, h1: 0, step: true, dorm: 4.6 },
  // crujía transversal entre los patios: cumbrera de norte a sur, hastiales escalonados
  { q: [[30.6, -22.6], [28.4, 14.5], [48.4, 13.7], [46.4, -21.2]], e: 12, r: 22, h0: 0, h1: 0, step: true, dorm: 4.6 },
  // crujía sur del patio de Armas
  { q: [[-4.6, -37.4], [41.4, -31.7], [40.2, -21.6], [-5.9, -23.6]], e: 12, r: 18.6, h0: 6, h1: 5, dorm: 4.6 },
  // crujía este (entre el patio y la torre)
  { q: [[-4.6, -25.0], [-6.2, -3.6], [7.2, -3.6], [8.2, -25.0]], e: 12, r: 18.2, h0: 0, h1: 0 },
  // crujía sur del patio del Reloj
  { q: [[45.0, -21.3], [72.4, -14.3], [71.3, -4.2], [45.0, -10.7]], e: 12, r: 17.5, h0: 0, h1: 0, dorm: 4.6 },
  // crujía norte del patio del Reloj y su cuerpo de poniente
  { q: [[48.4, -1.0], [60.0, -0.5], [60.0, 13.0], [48.4, 13.7]], e: 10, r: 16.5, h0: 0, h1: 0 },
  { q: [[57.7, -0.6], [68.9, 0.0], [68.5, 11.0], [57.7, 10.4]], e: 13, r: 18.3, h0: 5.4, h1: 5.4 },
  // cuerpo de poniente (proa)
  { q: [[67.2, -11.4], [81.8, -12.2], [79.0, 9.0], [67.6, 7.2]], e: 18, r: 25, h0: 6, h1: 6, dorm: 4 },
  // cuerpos junto a la torre de Juan II
  { q: [[-1.2, -3.6], [-13.6, -4.6], [-13.4, 2.6], [-1.4, 3.0]], e: 13, r: 16.4, h0: 3.4, h1: 3.4 },
  { q: [[-4.4, -34.1], [-10.2, -34.7], [-9.6, -40.4], [-4.4, -37.6]], e: 10, r: 12.6, h0: 2.2, h1: 2.2 },
]

/** tejado a dos aguas o a cuatro (faldones h0/h1 en los extremos) sobre un cuadrilátero (u, v) */
function roof(p: Painter, rf: Roof, Y0: number): void {
  const Q = rf.q.map(([u, v]) => uv(u, v))
  const [A, B, C, D] = Q
  const M0: P2 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2]
  const M1: P2 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]
  const L = Math.hypot(M1[0] - M0[0], M1[1] - M0[1])
  const d: P2 = [(M1[0] - M0[0]) / L, (M1[1] - M0[1]) / L]
  const n: P2 = [-d[1], d[0]]
  const yE = Y0 + rf.e
  const yR = Y0 + rf.r
  const over = 0.55
  const drop = 0.45
  // esquinas con el vuelo del alero (en los hastiales casi nada)
  const ex = (P: P2, end: -1 | 1, hip: number): P2 => {
    const s = Math.sign((P[0] - M0[0]) * n[0] + (P[1] - M0[1]) * n[1]) || 1
    const along = hip > 0 ? over : 0.12
    return [P[0] + d[0] * end * along + n[0] * s * over, P[1] + d[1] * end * along + n[1] * s * over]
  }
  const A2 = ex(A, -1, rf.h0)
  const D2 = ex(D, -1, rf.h0)
  const B2 = ex(B, 1, rf.h1)
  const C2 = ex(C, 1, rf.h1)
  const R0: P2 = [M0[0] + d[0] * rf.h0, M0[1] + d[1] * rf.h0]
  const R1: P2 = [M1[0] - d[0] * rf.h1, M1[1] - d[1] * rf.h1]
  const below = p.P((M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2, yE - 3)
  const v = (P: P2, y: number) => p.P(P[0], P[1], y)
  const ye = yE - drop
  p.quad(v(A2, ye), v(B2, ye), v(R1, yR), v(R0, yR), SLATE, below)
  p.quad(v(C2, ye), v(D2, ye), v(R0, yR), v(R1, yR), shade(SLATE, -0.25), below)
  // extremos: faldón o hastial
  const end = (P: P2, Qp: P2, R: P2, hip: number, inward: P2) => {
    if (hip > 0.01) {
      p.quad(v(P, ye), v(Qp, ye), v(R, yR), v(R, yR), SLATE_DARK, below)
      return
    }
    const ref = p.P(R[0] + inward[0] * 2, R[1] + inward[1] * 2, (ye + yR) / 2)
    p.quad(v(P, ye), v(Qp, ye), v(R, yR), v(R, yR), WALL, ref)
    if (rf.step) {
      // hastial escalonado: piñones de piedra sobre los faldones
      const W = Math.hypot(Qp[0] - P[0], Qp[1] - P[1])
      const dir = Math.atan2(Qp[1] - P[1], Qp[0] - P[0])
      const steps = 5
      const xL = (i: number) => (W / 2 - 0.4) * (i / steps)
      const yS = (i: number) => ye + (yR - ye) * ((i + 1) / steps) + 0.7
      const out: P2[] = [[0, ye - 0.2]]
      for (let i = 0; i < steps; i++) out.push([xL(i), yS(i)], [xL(i + 1), yS(i)])
      const top = yS(steps - 1) + 0.5
      out.push([W / 2 - 0.4, top], [W / 2 + 0.4, top])
      for (let i = steps - 1; i >= 0; i--) out.push([W - xL(i + 1), yS(i)], [W - xL(i), yS(i)])
      out.push([W, ye - 0.2])
      p.slab(P[0], P[1], dir, out, [], -0.3, 0.3, WALL)
    }
  }
  end(D2, A2, R0, rf.h0, d)
  end(B2, C2, R1, rf.h1, [-d[0], -d[1]])

  // buhardillas en los faldones largos
  if (!rf.dorm) return
  const hd = (Math.abs((A[0] - M0[0]) * n[0] + (A[1] - M0[1]) * n[1]) + Math.abs((B[0] - M1[0]) * n[0] + (B[1] - M1[1]) * n[1])) / 2 + over
  const slope = (yR - ye) / hd
  const Mc: P2 = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2]
  for (const [E0, E1] of [[A2, B2], [C2, D2]] as Array<[P2, P2]>) {
    const ea = E1[0] - E0[0]
    const ec = E1[1] - E0[1]
    const EL = Math.hypot(ea, ec)
    let inw: P2 = [-ec / EL, ea / EL]
    if ((Mc[0] - E0[0]) * inw[0] + (Mc[1] - E0[1]) * inw[1] < 0) inw = [-inw[0], -inw[1]]
    const k = Math.floor((EL - 2 * (Math.max(rf.h0, rf.h1) + 1.5)) / rf.dorm)
    const dirE = Math.atan2(ec, ea)
    for (let i = 0; i < k; i++) {
      const t = 0.5 + ((i - (k - 1) / 2) * rf.dorm) / EL
      const x = 2.2
      const F: P2 = [E0[0] + ea * t + inw[0] * x, E0[1] + ec * t + inw[1] * x]
      const yF = ye + x * slope
      const ca = F[0] + inw[0] * 0.9
      const cc = F[1] + inw[1] * 0.9
      p.obox(ca, cc, dirE, 0.65, 0.9, yF - 0.6, yF + 1.3, WALL)
      p.spire(orect(ca, cc, dirE, 0.8, 1.05), yF + 1.3, yF + 2.1, SLATE_DARK)
      p.obox(F[0] - inw[0] * 0.03, F[1] - inw[1] * 0.03, dirE, 0.38, 0.06, yF + 0.05, yF + 1.1, WINDOW, false)
    }
  }
}

export const ALCAZAR_SEGOVIA: LandmarkDef = {
  id: 'alcazar-segovia',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  // los edificios de OSM dentro del contorno del castillo (y el baluarte junto al foso)
  zone: (lat, lon) => {
    const pt = toLocal(LAT, LON, lat, lon)
    return inPoly(pt, OUTER) || distToPoly(pt, OUTER) < 2.5 || inPoly(pt, PARTS[PARTS.length - 1].ring)
  },
  extent: 115,
  build,
}
