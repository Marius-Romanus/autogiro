// Castillo de Neuschwanstein (Schwangau, Baviera), en el espolón rocoso («Jugend») sobre la garganta
// del Pöllat. En OpenStreetMap: vía 221601969 (tourism=attraction, historic=castle) y cuatro relaciones
// type=building con sus partes: el Palas 21839392 (contorno 221599090), la casa del portal o Torbau
// 12817460 (221599096), el Viereckturm 15015217 (1573767748) y el Ritterhaus 21839393 (223311650);
// la Kemenate es la vía 221599087 con sus partes 1573767740–1573767742; el patio de arriba (Oberer
// Hof) la 221600218 y el de abajo (Unterer Hof) la 221600217. El juego los dibujaba como bloques
// blancos con torres sin chapiteles.
//
// Planta: las partes de OSM tal cual, en metros desde (47.55755, 10.7497), un punto del patio de
// arriba (a = norte, c = este). Las alturas de OSM (height, min_height, roof:height) están medidas
// desde el pie de cada cuerpo, que no es el mismo (el Palas y el Ritterhaus bajan por la roca); aquí
// van todas sobre el patio de arriba, ajustadas con las fotos:
// - Palas (cuerpo principal): «fünfgeschossig», dos cuerpos que «knicken leicht ab» (Wikipedia de;
//   en OSM 223140032, 33,6 × 15,1 m a 66,7°, y 223110819, 24,8 × 21,8 m a 55°) con dos tejados a dos
//   aguas de pizarra de 12 m (OSM roof:height); alero a 25 m sobre el patio (la Kemenate, de tres
//   plantas, tiene el alero 11–12 m más bajo en la foto del Marienbrücke). Torre de la escalera norte
//   «mit 65 Metern Höhe» (Wikipedia de/en; OSM 1573767747 + 221599097 + torrecilla 223116018), en
//   el ángulo norte entre los dos cuerpos; la del sur (223140028) en el ángulo sur, con chapitel
//   cónico. Söller (balcón de dos plantas) en el hastial de poniente (223145713), Wintergarten
//   (223179003) y cuerpo transversal (223179004) al norte; torrecillas en las esquinas del hastial del
//   patio (223145711/223145712). León de cobre en el hastial del patio y caballero en el de fuera.
// - Viereckturm: «45 Meter hoch» (Wikipedia de) sobre el patio de abajo; fuste cuadrado (221599098),
//   galería volada de arcos (223069515), torrecilla redonda (1573767743) y chapitel (223069514).
// - Kemenate (casa de las damas, tres plantas) al sur del patio de arriba; Ritterhaus (casa de los
//   caballeros, tres plantas) al norte, con su torre redonda (223069511) y la galería de arcos ciegos
//   (223069513) que lo une con el Viereckturm y el Torbau (221599086).
// - Torbau (casa del portal): «die Außenmauern sind mit roten Ziegeln, die Hoffassaden mit gelbem
//   Kalkstein verkleidet», almenas, «Staffelgiebel» en el cuerpo central y dos torres de escalera
//   (221599083/221599084); alas de 12 m, centro de 17,5 m y el piso del hastial hasta 22 m (OSM),
//   sobre el patio de abajo, que está ~5 m bajo el de arriba (OSM: building=courtyard height=6).
// - Piedra caliza blanca grisácea, pizarra gris azulada, chapiteles verdosos; fotos de Wikimedia
//   Commons: «Schloss Neuschwanstein 2013» (desde el Marienbrücke, sureste), «Aerial image of
//   Neuschwanstein Castle (view from the northwest)», «Neuschwanstein Castle helicopterflight».
//
// El relieve del juego no trae el espolón: es una loma suave con la cima bajo el Palas. El patio de
// arriba se pone a la altura de lo más alto del terreno bajo el castillo y todo baja hasta ground(a, c):
// los muros de fuera llegan al suelo (abajo roca con su falda, encima sillería y arriba la caliza).

import { Color, type Material } from 'three'
import { circle, meshOf, orect, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

type P2 = [number, number]

const LAT = 47.55755
const LON = 10.7497

// --- niveles (m sobre el patio de arriba) -------------------------------------------------------
/** patio de abajo (el del Torbau) */
const YL = -5
/** alero y cumbrera del Palas */
const E = 25
const RIDGE = 37

/** eje del castillo (la cresta): rumbo 66,7° */
const AX = 66.7

// --- colores ---------------------------------------------------------------------------------
const WALL = rgb(0xdedbd3) // caliza blanca
const LIME = rgb(0xe3dccb) // caliza amarilla (hoffassaden del Torbau, portal)
const BRICK = rgb(0xd6b0a4) // ladrillo rojo del Torbau
const MASONRY = rgb(0xc7c3b9) // sillería almohadillada del zócalo
const ROCK = rgb(0xb6b1a6)
const STONE = rgb(0xd0ccc3) // cornisas, impostas
const SLATE = rgb(0x6c727a)
const SLATE_DARK = rgb(0x60666e)
const SPIRE = rgb(0x5a6662) // chapiteles (pizarra verdosa)
const COPPER = rgb(0x4f5b56) // cubiertas de cobre del Torbau
const WINDOW = rgb(0x2c2e33)
const DORMER = rgb(0xc99a76) // ventanas de las buhardillas (marcos de cobre)
const PAVING = rgb(0xaaa59b)
const METAL = rgb(0x3d4442)

// --- planta (OSM, metros desde el centro: a = norte, c = este) ---------------------------------

// Palas
const R_PALAS_E: P2[] = [[-14.1, -61.1], [-12.4, -57.0], [-7.0, -44.5], [-5.2, -40.4], [-1.7, -32.2], [-1.3, -31.3], [-0.9, -30.4], [-1.7, -30.0], [-2.5, -29.7], [-4.1, -28.9], [-13.6, -24.8], [-14.7, -24.3], [-15.0, -25.1], [-16.5, -28.6], [-20.7, -38.4], [-26.4, -51.6], [-27.3, -53.6], [-27.8, -54.8], [-27.9, -55.1], [-19.5, -58.8]]
const R_PALAS_W: P2[] = [[-25.4, -82.6], [-15.6, -68.7], [-14.1, -66.4], [-11.2, -62.2], [-27.8, -54.8], [-28.9, -54.3], [-31.3, -53.2], [-43.1, -69.9], [-38.7, -73.2], [-29.8, -79.3]]
const R_CROSS_N: P2[] = [[-1.4, -46.9], [0.3, -42.8], [-1.7, -41.9], [-5.2, -40.4], [-9.8, -38.4], [-11.6, -42.4], [-7.0, -44.5]]
const R_WINTERGARTEN: P2[] = [[-1.7, -41.9], [1.8, -33.7], [-1.7, -32.2], [-5.2, -40.4]]
const R_STAIR_N: P2[] = [[-19.5, -58.8], [-14.1, -61.1], [-11.1, -62.5], [-9.3, -58.3], [-12.4, -57.0], [-17.7, -54.7]]
const R_ANNEX_S: P2[] = [[-20.7, -38.4], [-16.5, -28.6], [-18.2, -27.8], [-20.0, -27.0], [-24.2, -36.9]]
const R_SOLLER: P2[] = [[-29.8, -79.3], [-38.7, -73.2], [-39.6, -74.4], [-30.7, -80.6]]
const R_NTOWER: P2[] = [[-15.7, -68.6], [-16.3, -65.5], [-14.5, -62.9], [-11.4, -62.3], [-11.1, -62.5], [-8.8, -64.0], [-8.2, -67.1], [-9.9, -69.8], [-13.0, -70.4]]
// Kemenate
const R_KEM_MAIN: P2[] = [[-20.6, -9.8], [-23.1, -15.4], [-20.6, -16.5], [-21.7, -19.0], [-17.3, -20.9], [-15.3, -16.1], [-13.8, -12.7], [-11.8, -7.8], [-8.7, -0.6], [-13.0, 1.3], [-12.3, 2.9], [-15.7, 4.3], [-16.8, 4.8], [-20.6, -4.0], [-18.5, -4.9]]
const R_KEM_CROSS: P2[] = [[-20.6, -4.0], [-18.5, -4.9], [-11.8, -7.8], [-10.6, -8.3], [-12.7, -13.2], [-13.8, -12.7], [-20.6, -9.8], [-22.7, -8.9]]
const R_KEM_APSE: P2[] = [[-22.7, -8.9], [-23.8, -8.5], [-24.5, -6.7], [-23.5, -4.4], [-21.6, -3.5], [-20.6, -4.0]]
const R_KEM_TOWER: P2[] = [[-22.7, -21.4], [-21.7, -19.0], [-20.6, -16.5], [-23.1, -15.4], [-25.2, -14.5], [-27.4, -19.4]]
const R_KEM_LINK: P2[] = [[-20.0, -27.0], [-17.3, -20.9], [-19.6, -19.9], [-21.7, -19.0], [-22.7, -21.4], [-24.3, -25.1]]
// Ritterhaus y galerías
const R_RITTER: P2[] = [[19.9, -14.6], [16.0, -23.8], [7.7, -20.2], [11.6, -11.0], [15.8, -12.8], [18.5, -14.0]]
const R_RITTER_W: P2[] = [[14.7, -23.2], [13.2, -26.6], [10.8, -25.6], [6.2, -23.6], [7.7, -20.2]]
const R_RITTER_E: P2[] = [[14.2, -4.9], [18.4, -6.7], [16.8, -10.3], [15.8, -12.8], [11.6, -11.0]]
const R_RITTER_W2: P2[] = [[10.8, -25.6], [8.3, -31.3], [3.7, -29.3], [6.2, -23.6]]
const R_GALLERY: P2[] = [[1.8, -33.7], [3.7, -29.3], [6.2, -23.6], [7.7, -20.2], [11.6, -11.0], [14.2, -4.9], [20.3, 9.2], [16.8, 10.7], [-0.9, -30.4], [-1.3, -31.3], [-1.7, -32.2]]
const R_GALLERY_L: P2[] = [[26.6, 16.2], [33.7, 32.6], [30.7, 33.9], [24.4, 19.4], [23.6, 17.5]]
// Viereckturm
const R_VIERECK: P2[] = [[24.1, 7.5], [27.7, 15.7], [26.6, 16.2], [23.6, 17.5], [19.2, 19.4], [17.4, 15.2], [15.7, 11.2], [16.8, 10.7], [20.3, 9.2]]
const R_VIERECK_TOP: P2[] = [[24.6, 6.5], [28.8, 16.3], [18.9, 20.6], [14.7, 10.9]]
const VIERECK_C: P2 = [21.8, 13.5]
// Torbau
const R_TOR_N: P2[] = [[24.1, 36.8], [27.5, 35.3], [28.9, 34.7], [30.7, 33.9], [33.7, 32.6], [35.3, 36.5], [36.1, 38.4], [34.3, 39.2], [26.5, 42.5], [23.5, 43.8], [21.1, 38.1]]
const R_TOR_S: P2[] = [[13.6, 48.1], [5.4, 51.6], [3.8, 52.3], [3.2, 50.9], [3.0, 50.3], [2.7, 49.5], [1.4, 46.6], [11.2, 42.4], [14.2, 41.1], [16.6, 46.8]]
const R_TOR_MID: P2[] = [[16.8, 47.4], [13.8, 48.7], [13.6, 48.1], [12.4, 45.3], [11.2, 42.4], [10.8, 41.5], [13.8, 40.2], [17.1, 38.8], [20.8, 37.2], [23.7, 35.9], [24.1, 36.8], [25.3, 39.8], [26.5, 42.5], [26.7, 43.1], [23.8, 44.4]]
const R_TOR_GABLE: P2[] = [[23.8, 44.4], [16.8, 47.4], [16.6, 46.8], [14.2, 41.1], [13.8, 40.2], [17.1, 38.8], [20.8, 37.2], [21.1, 38.1], [23.5, 43.8]]
const R_TOR_GATE: P2[] = [[21.1, 38.1], [23.5, 43.8], [23.8, 44.4], [24.3, 45.5], [20.6, 47.1], [17.3, 48.5], [16.8, 47.4], [16.6, 46.8], [14.2, 41.1]]
/** rumbo del Torbau (eje largo) */
const TOR = 156.8
// patios
const R_COURT_UP: P2[] = [[17.4, 15.2], [15.7, 11.2], [16.8, 10.7], [6.1, -13.9], [-0.9, -30.4], [-1.7, -30.0], [-2.5, -29.7], [-4.1, -28.9], [-13.6, -24.8], [-14.7, -24.3], [-15.0, -25.1], [-16.5, -28.6], [-18.2, -27.8], [-20.0, -27.0], [-15.3, -16.1], [-13.8, -12.7], [-12.7, -13.2], [-10.6, -8.3], [-11.8, -7.8], [-8.7, -0.6], [-13.0, 1.3], [-12.3, 2.9], [-15.7, 4.3], [-12.7, 11.9], [-13.4, 13.0], [-9.8, 21.9], [-15.4, 24.3], [-9.7, 37.5], [-7.5, 36.5], [-5.4, 35.6], [-9.3, 26.7], [0.0, 22.7], [3.6, 21.1], [8.0, 23.1], [12.6, 21.0], [14.6, 16.3]]
const R_COURT_LOW: P2[] = [[-9.7, 37.5], [-7.8, 41.7], [-10.7, 43.0], [-9.5, 45.8], [-6.6, 44.6], [-4.0, 50.8], [-3.3, 51.6], [-2.0, 52.0], [-0.8, 51.9], [3.0, 50.3], [2.7, 49.5], [1.4, 46.6], [11.2, 42.4], [10.8, 41.5], [17.1, 38.8], [23.7, 35.9], [24.1, 36.8], [27.5, 35.3], [28.9, 34.7], [30.7, 33.9], [24.4, 19.4], [23.6, 17.5], [19.2, 19.4], [17.4, 15.2], [14.6, 16.3], [12.6, 21.0], [8.0, 23.1], [3.6, 21.1], [0.0, 22.7], [-9.3, 26.7], [-5.4, 35.6], [-7.5, 36.5]]

interface Win {
  w: number
  h: number
  step: number
  /** ventanas geminadas (dos huecos juntos) */
  pair?: boolean
}

interface Part {
  osm: number
  kind: 'bld' | 'court'
  /** coronación de los muros (alero, terraza o patio) sobre el patio de arriba */
  top: number
  ring: P2[]
  col: Color
  /** en el Torbau: ladrillo por fuera y caliza amarilla hacia el patio */
  brick?: boolean
  /** filas de ventanas (alturas del alféizar sobre el patio de arriba) */
  rows?: number[]
  win?: Win
  /** hasta dónde llega la sillería del zócalo (sobre el patio de arriba) */
  plinth?: number
  /** rumbo para la caja de choque (por defecto el eje del castillo) */
  brg?: number
}

const W_PALAS: Win = { w: 0.72, h: 2.3, step: 3.3, pair: true }
const W_SMALL: Win = { w: 0.85, h: 1.9, step: 3.0 }
const W_STAIR: Win = { w: 0.6, h: 1.6, step: 3.2 }
const PALAS_ROWS = [-7.5, -3, 1.5, 6, 10.5, 15, 19.5]

const PARTS: Part[] = [
  // patios
  { osm: 221600218, kind: 'court', top: 0, ring: R_COURT_UP, col: WALL, plinth: -0.6 },
  { osm: 221600217, kind: 'court', top: YL, ring: R_COURT_LOW, col: WALL, plinth: YL - 0.6 },
  // Palas
  { osm: 223140032, kind: 'bld', top: E, ring: R_PALAS_E, col: WALL, rows: PALAS_ROWS, win: W_PALAS, plinth: -1 },
  { osm: 223110819, kind: 'bld', top: E, ring: R_PALAS_W, col: WALL, rows: PALAS_ROWS, win: W_PALAS, plinth: -1, brg: 55 },
  { osm: 223179004, kind: 'bld', top: E, ring: R_CROSS_N, col: WALL, rows: PALAS_ROWS, win: W_PALAS, plinth: -1 },
  { osm: 223179003, kind: 'bld', top: 21, ring: R_WINTERGARTEN, col: WALL, rows: [10.5, 15.5], win: { w: 2.2, h: 3.2, step: 3.4 }, plinth: -1 },
  { osm: 223140029, kind: 'bld', top: E, ring: R_STAIR_N, col: WALL, rows: PALAS_ROWS, win: W_SMALL, plinth: -1 },
  { osm: 223069512, kind: 'bld', top: 12, ring: R_ANNEX_S, col: WALL, rows: [1.5, 6], win: W_SMALL, plinth: -1 },
  { osm: 223145713, kind: 'bld', top: 19, ring: R_SOLLER, col: WALL, rows: [-3, 1.5, 6.5, 12], win: { w: 1.5, h: 3.0, step: 2.2 }, plinth: -1, brg: 145 },
  { osm: 1573767747, kind: 'bld', top: E + 8, ring: R_NTOWER, col: WALL, rows: [-6, -1, 4, 9, 14, 19, 24, 29], win: W_STAIR, plinth: -1 },
  // Kemenate
  { osm: 1573767740, kind: 'bld', top: 13, ring: R_KEM_MAIN, col: WALL, rows: [-3.5, 1, 5, 9], win: W_SMALL, plinth: 0.6 },
  { osm: 1573767742, kind: 'bld', top: 13, ring: R_KEM_CROSS, col: WALL, rows: [-3.5, 1, 5, 9], win: { w: 0.7, h: 2.0, step: 2.6, pair: true }, plinth: 0.6, brg: 156.6 },
  { osm: 1573767741, kind: 'bld', top: 13, ring: R_KEM_APSE, col: WALL, rows: [1, 5, 9], win: W_SMALL, plinth: 0.6 },
  { osm: 223110824, kind: 'bld', top: 17, ring: R_KEM_TOWER, col: WALL, rows: [-3.5, 1, 5, 9, 13], win: W_SMALL, plinth: 0.6 },
  { osm: 223071829, kind: 'bld', top: 10, ring: R_KEM_LINK, col: WALL, rows: [1, 5.5], win: W_SMALL, plinth: 0.6 },
  // Ritterhaus y galería de arcos
  { osm: 1573692063, kind: 'bld', top: 15, ring: R_RITTER, col: WALL, rows: [-6, -2, 1.5, 5.5, 9.5], win: { w: 0.7, h: 2.0, step: 2.9, pair: true }, plinth: -1 },
  { osm: 1573692064, kind: 'bld', top: 14.5, ring: R_RITTER_W, col: WALL, rows: [-6, -2, 1.5, 5.5, 9.5], win: W_SMALL, plinth: -1, brg: 156.5 },
  { osm: 1573692065, kind: 'bld', top: 14.5, ring: R_RITTER_E, col: WALL, rows: [-6, -2, 1.5, 5.5, 9.5], win: W_SMALL, plinth: -1 },
  { osm: 1573767744, kind: 'bld', top: 5, ring: R_RITTER_W2, col: WALL, rows: [-6, -2, 1.3], win: W_SMALL, plinth: -1 },
  { osm: 223069513, kind: 'bld', top: 5, ring: R_GALLERY, col: WALL, rows: [-6, -2, 0.6], win: { w: 1.1, h: 2.6, step: 2.4 }, plinth: -1 },
  { osm: 221599086, kind: 'bld', top: 6, ring: R_GALLERY_L, col: WALL, rows: [-9, YL + 0.6, YL + 5], win: { w: 1.0, h: 2.2, step: 2.4 }, plinth: YL - 1 },
  // Viereckturm (el fuste)
  { osm: 221599098, kind: 'bld', top: 23, ring: R_VIERECK, col: WALL, rows: [-9, YL + 1, 1, 7, 13, 18.5], win: { w: 0.7, h: 2.0, step: 3.6, pair: true }, plinth: YL - 1, brg: 156.4 },
  // Torbau
  { osm: 223110818, kind: 'bld', top: YL + 10.5, ring: R_TOR_N, col: BRICK, brick: true, rows: [YL - 4, YL + 1.6, YL + 5.8], win: W_SMALL, plinth: YL - 0.8, brg: TOR },
  { osm: 223110825, kind: 'bld', top: YL + 10.5, ring: R_TOR_S, col: BRICK, brick: true, rows: [YL - 4, YL + 1.6, YL + 5.8], win: W_SMALL, plinth: YL - 0.8, brg: TOR },
  { osm: 223110820, kind: 'bld', top: YL + 16.5, ring: R_TOR_MID, col: BRICK, brick: true, rows: [YL - 4, YL + 1.6, YL + 5.8, YL + 10, YL + 13.5], win: W_SMALL, plinth: YL - 0.8, brg: TOR },
  { osm: 223110823, kind: 'bld', top: YL + 12, ring: R_TOR_GATE, col: LIME, rows: [YL + 6.5], win: { w: 0.7, h: 2.0, step: 2.6, pair: true }, plinth: YL - 0.8, brg: TOR },
]

interface Tower {
  a: number
  c: number
  r: number
  /** coronación del cuerpo (sobre el patio de arriba) */
  top: number
}

/** torres redondas (para el cálculo de qué tapa a qué) */
const SOUTH_TOWER: Tower = { a: -29.1, c: -51.6, r: 2.8, top: E + 11.5 }
const RITTER_TOWER: Tower = { a: 17.7, c: -12.1, r: 2.0, top: 21 }
const TOR_TOWERS: Tower[] = [
  { a: 36.3, c: 38.4, r: 2.15, top: YL + 18 },
  { a: 3.8, c: 52.9, r: 2.15, top: YL + 18 },
]
const ROUND: Tower[] = [SOUTH_TOWER, RITTER_TOWER, ...TOR_TOWERS]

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

function signedArea(r: P2[]): number {
  let s = 0
  for (let i = 0; i < r.length; i++) {
    const [a0, c0] = r[i]
    const [a1, c1] = r[(i + 1) % r.length]
    s += a0 * c1 - a1 * c0
  }
  return s / 2
}

/** rectángulo de un anillo en el marco de rumbo `brg`: [A, B, C, D], A→B y D→C a lo largo del rumbo */
function obb(ring: P2[], brg: number, grow = 0): [P2, P2, P2, P2] {
  const b = (brg * Math.PI) / 180
  const ua = Math.cos(b)
  const uc = Math.sin(b)
  const ss = ring.map(([a, c]) => a * ua + c * uc)
  const ts = ring.map(([a, c]) => -a * uc + c * ua)
  const s0 = Math.min(...ss) - grow
  const s1 = Math.max(...ss) + grow
  const t0 = Math.min(...ts) - grow
  const t1 = Math.max(...ts) + grow
  const P = (s: number, t: number): P2 => [s * ua - t * uc, s * uc + t * ua]
  return [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)]
}

/** envolvente convexa (para la zona que se quita de OSM) */
function hull(pts: P2[]): P2[] {
  const s = pts.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1])
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo: P2[] = []
  for (const p of s) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop()
    lo.push(p)
  }
  const up: P2[] = []
  for (const p of s.slice().reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop()
    up.push(p)
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)]
}

const HULL = hull([...PARTS.flatMap((p) => p.ring), ...ROUND.flatMap((t) => circle(t.a, t.c, t.r, 8))])

/** ruido suave (−1..1) para la roca */
function wobble(a: number, c: number): number {
  return 0.45 * Math.sin(a * 0.31 + c * 0.17) + 0.35 * Math.sin(a * 0.13 - c * 0.29 + 1.3) + 0.2 * Math.sin(a * 0.83 + c * 0.71 + 0.4)
}

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

const rad = (deg: number) => (deg * Math.PI) / 180

// --- tejados ---------------------------------------------------------------------------------

interface Roof {
  /** cuatro esquinas (a, c): la cumbrera va de la mitad de q0–q3 a la de q1–q2 */
  q: [P2, P2, P2, P2]
  /** alero y cumbrera sobre el patio de arriba */
  e: number
  r: number
  /** largo de los faldones de los extremos (0 = hastial) */
  h0: number
  h1: number
  col?: Color
  /** color del hastial */
  gcol?: Color
  /** hastial escalonado */
  step?: boolean
  /** buhardillas cada tantos metros en los faldones largos */
  dorm?: number
  /** chimeneas con caperuza cada tantos metros */
  chim?: number
  over?: number
  /** ventanas en los hastiales (alturas del alféizar sobre el alero) */
  gwin?: number[]
}

function roof(p: Painter, rf: Roof, Y0: number): void {
  const col = rf.col ?? SLATE
  const gcol = rf.gcol ?? WALL
  const [A, B, C, D] = rf.q
  const M0: P2 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2]
  const M1: P2 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]
  const L = Math.hypot(M1[0] - M0[0], M1[1] - M0[1])
  const d: P2 = [(M1[0] - M0[0]) / L, (M1[1] - M0[1]) / L]
  const n: P2 = [-d[1], d[0]]
  const yE = Y0 + rf.e
  const yR = Y0 + rf.r
  const over = rf.over ?? 0.5
  const drop = 0.4
  const ex = (P: P2, end: -1 | 1, hip: number): P2 => {
    const s = Math.sign((P[0] - M0[0]) * n[0] + (P[1] - M0[1]) * n[1]) || 1
    const along = hip > 0 ? over : 0.15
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
  p.quad(v(A2, ye), v(B2, ye), v(R1, yR), v(R0, yR), col, below)
  p.quad(v(C2, ye), v(D2, ye), v(R0, yR), v(R1, yR), shade(col, -0.3), below)
  const end = (P: P2, Qp: P2, R: P2, hip: number, inward: P2) => {
    if (hip > 0.01) {
      p.quad(v(P, ye), v(Qp, ye), v(R, yR), v(R, yR), shade(col, -0.15), below)
      return
    }
    const ref = p.P(R[0] + inward[0] * 2, R[1] + inward[1] * 2, (ye + yR) / 2)
    p.quad(v(P, ye), v(Qp, ye), v(R, yR), v(R, yR), gcol, ref)
    if (rf.gwin) {
      // ventanas geminadas en el triángulo del hastial
      const W = Math.hypot(Qp[0] - P[0], Qp[1] - P[1])
      const dir = Math.atan2(Qp[1] - P[1], Qp[0] - P[0])
      const ua = (Qp[0] - P[0]) / W
      const uc = (Qp[1] - P[1]) / W
      for (const h of rf.gwin) {
        const y0 = ye + h
        const y1 = y0 + 2.1
        const half = (W / 2) * (1 - (y1 - ye) / (yR - ye)) - 0.8
        if (half < 0.8) continue
        const n = Math.max(1, Math.floor((2 * half) / 3.2))
        for (let k = 0; k < n; k++) {
          const s = W / 2 + (k - (n - 1) / 2) * 3.2
          for (const o of [-0.53, 0.53]) {
            const x = s + o
            p.obox(P[0] + ua * x - inward[0] * 0.06, P[1] + uc * x - inward[1] * 0.06, dir, 0.35, 0.1, y0, y1, WINDOW, false)
          }
        }
      }
    }
    if (rf.step) {
      // hastial escalonado: piñones sobre los faldones
      const W = Math.hypot(Qp[0] - P[0], Qp[1] - P[1])
      const dir = Math.atan2(Qp[1] - P[1], Qp[0] - P[0])
      const steps = 5
      const xL = (i: number) => (W / 2 - 0.45) * (i / steps)
      const yS = (i: number) => ye + (yR - ye) * ((i + 1) / steps) + 0.6
      const out: P2[] = [[0, ye - 0.2]]
      for (let i = 0; i < steps; i++) out.push([xL(i), yS(i)], [xL(i + 1), yS(i)])
      const top = yS(steps - 1) + 0.6
      out.push([W / 2 - 0.45, top], [W / 2 + 0.45, top])
      for (let i = steps - 1; i >= 0; i--) out.push([W - xL(i + 1), yS(i)], [W - xL(i), yS(i)])
      out.push([W, ye - 0.2])
      p.slab(P[0], P[1], dir, out, [], -0.3, 0.3, gcol)
    } else {
      // albardilla del hastial
      const o: P2 = [inward[0] * -0.05, inward[1] * -0.05]
      p.beam([P[0] + o[0], P[1] + o[1], ye + 0.1], [R[0] + o[0], R[1] + o[1], yR + 0.25], 0.55, 0.35, STONE)
      p.beam([Qp[0] + o[0], Qp[1] + o[1], ye + 0.1], [R[0] + o[0], R[1] + o[1], yR + 0.25], 0.55, 0.35, STONE)
    }
  }
  end(D2, A2, R0, rf.h0, d)
  end(B2, C2, R1, rf.h1, [-d[0], -d[1]])

  const hd = (Math.abs((A[0] - M0[0]) * n[0] + (A[1] - M0[1]) * n[1]) + Math.abs((B[0] - M1[0]) * n[0] + (B[1] - M1[1]) * n[1])) / 2 + over
  const slope = (yR - ye) / hd
  const Mc: P2 = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2]
  for (const [E0, E1] of [[A2, B2], [C2, D2]] as Array<[P2, P2]>) {
    const ea = E1[0] - E0[0]
    const ec = E1[1] - E0[1]
    const EL = Math.hypot(ea, ec)
    let inw: P2 = [-ec / EL, ea / EL]
    if ((Mc[0] - E0[0]) * inw[0] + (Mc[1] - E0[1]) * inw[1] < 0) inw = [-inw[0], -inw[1]]
    const dirE = Math.atan2(ec, ea)
    // buhardillas
    if (rf.dorm) {
      const k = Math.floor((EL - 2 * (Math.max(rf.h0, rf.h1) + 1.8)) / rf.dorm)
      for (let i = 0; i < k; i++) {
        const t = 0.5 + ((i - (k - 1) / 2) * rf.dorm) / EL
        const x = 2.4
        const F: P2 = [E0[0] + ea * t + inw[0] * x, E0[1] + ec * t + inw[1] * x]
        const yF = ye + x * slope
        const ca = F[0] + inw[0] * 0.9
        const cc = F[1] + inw[1] * 0.9
        p.obox(ca, cc, dirE, 0.65, 0.95, yF - 0.7, yF + 1.4, WALL)
        p.spire(orect(ca, cc, dirE, 0.8, 1.1), yF + 1.4, yF + 2.6, SLATE_DARK)
        p.obox(F[0] - inw[0] * 0.03, F[1] - inw[1] * 0.03, dirE, 0.4, 0.06, yF + 0.05, yF + 1.2, DORMER, false)
      }
    }
    // chimeneas altas con caperuza puntiaguda, a media altura del faldón
    if (rf.chim) {
      const k = Math.floor((EL - 6) / rf.chim)
      for (let i = 0; i < k; i++) {
        const t = 0.5 + ((i - (k - 1) / 2 + 0.5) * rf.chim) / EL
        if (t < 0.08 || t > 0.92) continue
        const x = hd * 0.62
        const F: P2 = [E0[0] + ea * t + inw[0] * x, E0[1] + ec * t + inw[1] * x]
        const yF = ye + x * slope
        const topC = yF + (yR - yF) * 0.75 + 1.2
        p.obox(F[0], F[1], dirE, 0.45, 0.45, yF - 1.2, topC, WALL)
        p.obox(F[0], F[1], dirE, 0.55, 0.55, topC, topC + 0.3, STONE)
        p.spire(orect(F[0], F[1], dirE, 0.5, 0.5), topC + 0.3, topC + 1.6, SLATE_DARK)
      }
    }
  }
}

const ROOFS: Roof[] = [
  // Palas: cuerpo del patio (hastial con el león) y cuerpo de poniente (hastial con el caballero)
  { q: [[-0.9, -30.4], [-14.1, -61.1], [-27.9, -55.1], [-15.0, -25.1]], e: E, r: RIDGE, h0: 0, h1: 0, dorm: 4.6, chim: 9, gwin: [0.8, 4.3, 7.6] },
  { q: [[-11.2, -62.2], [-25.4, -82.6], [-43.1, -69.9], [-31.3, -53.2]], e: E, r: RIDGE, h0: 0, h1: 0, dorm: 4.6, chim: 8, gwin: [0.8, 4.3, 7.6] },
  // cuerpo transversal del norte y el de junto a la torre de la escalera
  { q: [[0.3, -42.8], [-9.8, -38.4], [-11.6, -42.4], [-1.4, -46.9]], e: E, r: E + 5.5, h0: 0, h1: 0 },
  { q: [[-11.1, -62.5], [-19.5, -58.8], [-17.7, -54.7], [-9.3, -58.3]], e: E, r: E + 3.5, h0: 2.2, h1: 0 },
  // anejo del sur, junto al patio
  { q: obb(R_ANNEX_S, AX), e: 12, r: 14.5, h0: 1.5, h1: 1.5 },
  // Kemenate: cuerpo largo, cuerpo transversal (hastial al patio con el balcón de Elsa) y enlace
  { q: obb(R_KEM_MAIN, AX), e: 13, r: 18.5, h0: 0, h1: 3, dorm: 3.6 },
  { q: obb(R_KEM_CROSS, 156.6), e: 13, r: 19, h0: 0, h1: 0 },
  { q: obb(R_KEM_LINK, AX), e: 10, r: 12.5, h0: 2, h1: 0 },
  // Ritterhaus: hastial al norte; alas a un agua quebrada
  { q: obb(R_RITTER, 156.7), e: 15, r: 20.5, h0: 0, h1: 0, dorm: 3.2 },
  { q: obb(R_RITTER_W, 156.5), e: 14.5, r: 17.5, h0: 1.6, h1: 0 },
  { q: obb(R_RITTER_E, AX), e: 14.5, r: 17.5, h0: 0, h1: 1.6 },
  { q: obb(R_RITTER_W2, AX), e: 5, r: 7.2, h0: 1.5, h1: 0 },
  // galerías de arcos
  { q: obb(R_GALLERY, AX), e: 5, r: 7.3, h0: 0, h1: 0, over: 0.35 },
  { q: obb(R_GALLERY_L, AX), e: 6, r: 8.3, h0: 0, h1: 0, over: 0.35 },
  // Torbau: alas de cobre detrás de las almenas, cuerpo central y el piso del hastial escalonado
  { q: obb(R_TOR_N, TOR, -0.4), e: YL + 10.5, r: YL + 12.3, h0: 2.5, h1: 2.5, col: COPPER },
  { q: obb(R_TOR_S, TOR, -0.4), e: YL + 10.5, r: YL + 12.3, h0: 2.5, h1: 2.5, col: COPPER },
  { q: obb(R_TOR_MID, TOR, -0.4), e: YL + 16.5, r: YL + 17.5, h0: 1, h1: 1, col: COPPER },
  { q: obb(R_TOR_GABLE, TOR + 90), e: YL + 16.5, r: YL + 22.5, h0: 0, h1: 0, col: COPPER, gcol: BRICK, step: true },
]

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (a: number, c: number) => ground(a, c) ?? 0

  // nivel del patio de arriba: lo más alto del terreno bajo el patio y el Palas (el relieve no trae
  // el espolón y la loma tiene la cima bajo el Palas)
  let hi = -Infinity
  for (const ring of [R_COURT_UP, R_PALAS_E, R_PALAS_W, R_KEM_MAIN])
    for (const [a, c] of ring) {
      const h = ground(a, c)
      if (h !== null) hi = Math.max(hi, h)
    }
  const Y0 = Number.isFinite(hi) ? hi + 0.3 : 0
  const rockTop = (a: number, c: number) => Y0 - 7 + 2.5 * wobble(a, c)

  // ¿qué hay al otro lado de un punto? (coronación de lo que lo cubre, sobre el patio de arriba)
  const topAt = (pt: P2, self: number): number | null => {
    let best: number | null = null
    for (let i = 0; i < PARTS.length; i++) {
      if (i === self) continue
      if (inPoly(pt, PARTS[i].ring)) best = Math.max(best ?? -Infinity, PARTS[i].top)
    }
    for (const t of ROUND) if ((pt[0] - t.a) ** 2 + (pt[1] - t.c) ** 2 < t.r * t.r) best = Math.max(best ?? -Infinity, t.top)
    return best
  }
  const courtAt = (pt: P2): number | null => {
    for (const q of PARTS) if (q.kind === 'court' && inPoly(pt, q.ring)) return q.top
    return null
  }

  /**
   * Paño de muro de P a Q (cara hacia `out`), de b0/b1 (absolutos) a `top` (absoluto). Abajo roca, luego
   * la sillería del zócalo hasta `plinth` y arriba el color del muro.
   */
  const wallSeg = (P: P2, Q: P2, out: P2, b0: number, b1: number, top: number, col: Color, plinth: number, rock = true) => {
    const inside = p.P((P[0] + Q[0]) / 2 - out[0] * 0.5, (P[1] + Q[1]) / 2 - out[1] * 0.5, (Math.min(b0, b1) + top) / 2)
    const r0 = rock ? rockTop(P[0], P[1]) : -1e4
    const r1 = rock ? rockTop(Q[0], Q[1]) : -1e4
    const bands: Array<[number, number, number, number, Color]> = [
      [b0, b1, Math.min(r0, top), Math.min(r1, top), ROCK],
      [Math.max(b0, r0), Math.max(b1, r1), Math.min(plinth, top), Math.min(plinth, top), MASONRY],
      [Math.max(b0, plinth), Math.max(b1, plinth), top, top, col],
    ]
    for (const [lo0, lo1, hi0, hi1, bc] of bands) {
      if (hi0 <= lo0 + 0.01 && hi1 <= lo1 + 0.01) continue
      const l0 = Math.min(lo0, hi0)
      const l1 = Math.min(lo1, hi1)
      p.quad(p.P(P[0], P[1], l0), p.P(Q[0], Q[1], l1), p.P(Q[0], Q[1], hi1), p.P(P[0], P[1], hi0), bc === ROCK ? shade(ROCK, 1.6 * wobble(P[1] * 1.7, P[0] * 1.3)) : bc, inside)
    }
    // la roca no baja a plomo: se abre hacia fuera como la falda del espolón
    const t0 = Math.min(r0, top)
    const t1 = Math.min(r1, top)
    if (!rock || (t0 - b0 < 3 && t1 - b1 < 3)) return
    const K = 0.25
    const SKIRT = 18
    const foot = (X: P2, t: number, b: number): [P2, number, number] => {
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

  const windows: Array<{ a: number; c: number; dir: number; y0: number; y1: number; w: number; col: Color }> = []
  const addWin = (a: number, c: number, dir: number, y0: number, y1: number, w: number, pair: boolean, col = WINDOW) => {
    if (!pair) {
      windows.push({ a, c, dir, y0, y1, w, col })
      return
    }
    const s = w / 2 + 0.18
    windows.push({ a: a + Math.cos(dir) * s, c: c + Math.sin(dir) * s, dir, y0, y1, w, col })
    windows.push({ a: a - Math.cos(dir) * s, c: c - Math.sin(dir) * s, dir, y0, y1, w, col })
  }

  /** parapeto y almenas a lo largo de A→B, hacia `inw` */
  const parapet = (A: P2, B: P2, inw: P2, y0: number, y1: number, t: number, col: Color) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    if (L < 0.05) return
    const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
    p.obox((A[0] + B[0]) / 2 + (inw[0] * t) / 2, (A[1] + B[1]) / 2 + (inw[1] * t) / 2, dir, L / 2 + t / 2, t / 2, y0, y1, col)
  }
  const merlons = (A: P2, B: P2, inw: P2, y0: number, h: number, t: number, col: Color, w = 0.7, gap = 0.55) => {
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

  // --- partes de OSM: muros del suelo a la coronación -----------------------------------------
  PARTS.forEach((part, idx) => {
    const ring = part.ring
    const ccw = signedArea(ring) > 0
    const plinth = Y0 + (part.plinth ?? -1)
    const top = Y0 + part.top
    for (let i = 0; i < ring.length; i++) {
      const A = ring[i]
      const B = ring[(i + 1) % ring.length]
      const da = B[0] - A[0]
      const dc = B[1] - A[1]
      const L = Math.hypot(da, dc)
      if (L < 1e-3) continue
      const out: P2 = ccw ? [dc / L, -da / L] : [-dc / L, da / L]
      // el Torbau: ladrillo hacia fuera (levante), caliza amarilla hacia el patio (poniente)
      const toCourt = out[0] * Math.cos(rad(TOR + 90)) + out[1] * Math.sin(rad(TOR + 90)) > 0.5
      const col = part.brick ? (toCourt ? LIME : BRICK) : shade(part.col, (hash(part.osm % 997) - 0.5) * 0.25)
      const k = Math.max(1, Math.ceil(L / 3.5))
      for (let s = 0; s < k; s++) {
        const P: P2 = [A[0] + (da * s) / k, A[1] + (dc * s) / k]
        const Q: P2 = [A[0] + (da * (s + 1)) / k, A[1] + (dc * (s + 1)) / k]
        const M: P2 = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2]
        const nb = topAt([M[0] + out[0] * 0.7, M[1] + out[1] * 0.7], idx)
        if (nb !== null) {
          if (nb >= part.top - 0.01) continue
          wallSeg(P, Q, out, Y0 + nb, Y0 + nb, top, col, plinth)
          continue
        }
        const gm = g(M[0], M[1])
        const b0 = Math.min(g(P[0], P[1]), gm) - 1.2
        const b1 = Math.min(g(Q[0], Q[1]), gm) - 1.2
        if (b0 >= top && b1 >= top) continue
        wallSeg(P, Q, out, b0, b1, top, col, plinth)
      }
      // cornisa del alero en los paños que quedan a la vista
      if (part.kind === 'bld' && !part.brick && L > 0.8) {
        const nbE = topAt([(A[0] + B[0]) / 2 + out[0] * 0.7, (A[1] + B[1]) / 2 + out[1] * 0.7], idx)
        if (nbE === null || nbE < part.top - 1) p.obox((A[0] + B[0]) / 2 + out[0] * 0.12, (A[1] + B[1]) / 2 + out[1] * 0.12, Math.atan2(dc, da), L / 2 + 0.12, 0.3, top - 0.6, top + 0.05, STONE)
      }
      // ventanas
      if (!part.rows || !part.win || L < part.win.w * (part.win.pair ? 2.6 : 1.4)) continue
      const wn = part.win
      const n = Math.max(1, Math.round(L / wn.step))
      const dir = Math.atan2(dc, da)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n
        const W: P2 = [A[0] + da * t, A[1] + dc * t]
        const probe: P2 = [W[0] + out[0] * 0.7, W[1] + out[1] * 0.7]
        const nbTop = topAt(probe, idx)
        const court = courtAt(probe)
        if (nbTop !== null && court === null) continue
        const floor = court !== null ? court + 0.8 : -Infinity
        const gw = g(W[0], W[1])
        for (const y of part.rows) {
          const y0 = Y0 + y
          const y1 = y0 + wn.h
          if (y < floor || y1 > top - 0.7 || y0 < gw + 1 || y0 < rockTop(W[0], W[1]) + 1) continue
          addWin(W[0] + out[0] * 0.05, W[1] + out[1] * 0.05, dir, y0, y1, wn.w, Boolean(wn.pair))
        }
      }
    }
    // coronación: patio, terraza o cubierta (bajo los tejados)
    p.cap(ring, top, part.kind === 'court' ? PAVING : SLATE_DARK, true)
    // choques: caja del anillo en su rumbo, del suelo a la coronación
    const q = obb(ring, part.brg ?? AX)
    const ca = (q[0][0] + q[2][0]) / 2
    const cc = (q[0][1] + q[2][1]) / 2
    const ha = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 2
    const hc = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) / 2
    const gmin = Math.min(...ring.map(([a, c]) => g(a, c)))
    if (part.kind === 'court') {
      // el patio: solo el suelo (los edificios llevan sus cajas)
      solids.obox(ca, cc, rad(part.brg ?? AX), ha * 0.9, hc * 0.9, gmin - 2, top)
    } else solids.obox(ca, cc, rad(part.brg ?? AX), ha, hc, gmin - 2, top + 2)
  })
  for (const w of windows) p.obox(w.a, w.c, w.dir, w.w / 2, 0.1, w.y0, w.y1, w.col, false)

  // --- antepechos de los patios y almenas del Torbau ------------------------------------------
  PARTS.forEach((part, idx) => {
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
      const nb = topAt(M, idx)
      if (part.kind === 'court') {
        if (nb !== null && nb >= part.top - 1) continue
        parapet(A, B, inw, Y0 + part.top - 0.2, Y0 + part.top + 1.0, 0.5, STONE)
      } else if (part.brick || part.osm === 223110823) {
        if (nb !== null && nb >= part.top) continue
        const toCourt = -inw[0] * Math.cos(rad(TOR + 90)) - inw[1] * Math.sin(rad(TOR + 90)) > 0.5
        const col = part.brick && !toCourt ? BRICK : LIME
        parapet(A, B, inw, Y0 + part.top - 0.3, Y0 + part.top + 0.7, 0.5, col)
        merlons(A, B, inw, Y0 + part.top + 0.7, 0.9, 0.5, col, 0.75, 0.6)
      } else if (part.osm === 223179003 || part.osm === 223145713) {
        // Wintergarten y Söller: terraza con antepecho calado
        if (nb !== null && nb >= part.top) continue
        parapet(A, B, inw, Y0 + part.top - 0.2, Y0 + part.top + 1.1, 0.4, STONE)
      }
    }
  })

  // --- tejados ---------------------------------------------------------------------------------
  for (const rf of ROOFS) roof(p, rf, Y0)
  for (const rf of ROOFS) {
    const [A, B, C, D] = rf.q
    const ca = (A[0] + B[0] + C[0] + D[0]) / 4
    const cc = (A[1] + B[1] + C[1] + D[1]) / 4
    const dir = Math.atan2(B[1] - A[1], B[0] - A[0])
    const ha = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2
    const hc = Math.hypot(D[0] - A[0], D[1] - A[1]) / 2
    solids.obox(ca, cc, dir, Math.max(0.5, ha - 1), Math.max(0.5, hc * 0.55), Y0 + rf.e, Y0 + (rf.e + rf.r) / 2 + 1)
  }

  // --- torres redondas ---------------------------------------------------------------------------
  /** cilindro de muro de y0 (o el suelo) a y1, con roca y zócalo como los demás muros */
  const roundWall = (a: number, c: number, r: number, y1: number, col: Color, n: number, plinth: number) => {
    const ring = circle(a, c, r, n)
    const ccw = signedArea(ring) > 0
    for (let i = 0; i < n; i++) {
      const A = ring[i]
      const B = ring[(i + 1) % n]
      const da = B[0] - A[0]
      const dc = B[1] - A[1]
      const L = Math.hypot(da, dc)
      const out: P2 = ccw ? [dc / L, -da / L] : [-dc / L, da / L]
      const M: P2 = [(A[0] + B[0]) / 2 + out[0] * 0.5, (A[1] + B[1]) / 2 + out[1] * 0.5]
      const nb = topAt(M, -1)
      const self = (M[0] - a) ** 2 + (M[1] - c) ** 2 < r * r
      if (nb !== null && !self) {
        if (Y0 + nb >= y1) continue
        wallSeg(A, B, out, Y0 + nb, Y0 + nb, y1, col, plinth)
        continue
      }
      const b = Math.min(g(A[0], A[1]), g(B[0], B[1])) - 1.2
      wallSeg(A, B, out, b, b, y1, col, plinth)
    }
  }
  /** corona volada con almenas sobre un cilindro */
  const crown = (a: number, c: number, r: number, y: number, col: Color, n: number, merl = true) => {
    const ro = r + 0.45
    p.lathe(a, c, [[r, y - 0.9], [ro, y], [ro, y + 0.9]], col, n)
    if (!merl) return
    const m = Math.max(6, Math.round((2 * Math.PI * ro) / 1.3))
    for (let k = 0; k < m; k++) {
      const th = ((k + 0.5) / m) * Math.PI * 2
      p.obox(a + (ro - 0.2) * Math.cos(th), c + (ro - 0.2) * Math.sin(th), th + Math.PI / 2, Math.min(0.38, (Math.PI * ro) / m * 0.55), 0.2, y + 0.9, y + 1.8, col)
    }
  }
  /** chapitel cónico (un poco acampanado) con su remate */
  const cone = (a: number, c: number, r: number, y: number, tip: number, col: Color, n: number) => {
    const H = tip - y
    p.lathe(a, c, [[r + 0.2, y], [r * 0.78, y + 0.12 * H], [r * 0.5, y + 0.42 * H], [r * 0.22, y + 0.75 * H], [0.04, tip]], col, n)
    p.lathe(a, c, [[0.07, tip - 0.1], [0.07, tip + Math.min(1.6, 0.14 * H)], [0, tip + Math.min(1.8, 0.16 * H)]], METAL, 5)
  }
  /** ventanas alrededor de un cilindro */
  const ringWindows = (a: number, c: number, r: number, ys: number[], m: number, w: number, h: number, phase = 0) => {
    for (let k = 0; k < m; k++) {
      const th = ((k + phase) / m) * Math.PI * 2
      const pt: P2 = [a + (r + 0.6) * Math.cos(th), c + (r + 0.6) * Math.sin(th)]
      // tapada por otra parte: solo lo que queda por encima
      const nb = topAt(pt, -1)
      const vis = nb === null ? ys : ys.filter((y) => y > Y0 + nb + 0.5)
      const gw = g(pt[0], pt[1])
      for (const y of vis) if (y > gw + 1) p.obox(a + (r + 0.02) * Math.cos(th), c + (r + 0.02) * Math.sin(th), th + Math.PI / 2, w / 2, 0.12, y, y + h, WINDOW, false)
    }
  }

  // torre de la escalera norte (65 m): base poligonal de OSM hasta E+8 y, encima, la torre redonda
  {
    const a = -12.1
    const c = -66.5
    const y = (h: number) => Y0 + h
    p.lathe(a, c, [[3.05, y(E + 7.5)], [3.05, y(E + 18.4)], [3.65, y(E + 19.3)], [3.65, y(E + 21.6)], [3.85, y(E + 21.8)], [3.85, y(E + 22.3)], [2.45, y(E + 22.3)], [2.45, y(E + 28.3)], [2.8, y(E + 28.6)], [2.8, y(E + 29.0)]], WALL, 20)
    // arcos de la galería y ventanas
    for (let k = 0; k < 14; k++) {
      const th = ((k + 0.5) / 14) * Math.PI * 2
      p.obox(a + 3.67 * Math.cos(th), c + 3.67 * Math.sin(th), th + Math.PI / 2, 0.42, 0.1, y(E + 19.7), y(E + 21.2), WINDOW, false)
    }
    ringWindows(a, c, 3.05, [y(E + 10), y(E + 14.5)], 4, 0.6, 1.7, 0.2)
    ringWindows(a, c, 2.45, [y(E + 24.2)], 6, 0.5, 1.9, 0.1)
    cone(a, c, 2.8, y(E + 29.0), y(E + 39.5), SPIRE, 20)
    // torrecilla de al lado (al suroeste), con su chapitel
    const ta = a - 2.25
    const tc = c - 1.75
    p.lathe(ta, tc, [[0.2, y(E + 19)], [0.75, y(E + 20.5)], [0.75, y(E + 27.8)], [0.9, y(E + 28)]], WALL, 10)
    cone(ta, tc, 0.85, y(E + 28), y(E + 32.5), SPIRE, 10)
    solids.cyl(a, c, 3.6, y(E + 7), y(E + 29))
    solids.cyl(a, c, 1.6, y(E + 29), y(E + 34.5))
  }

  // torre de la escalera sur: redonda, saliendo de la fachada, con corona y chapitel esbelto
  {
    const t = SOUTH_TOWER
    roundWall(t.a, t.c, t.r, Y0 + t.top, WALL, 20, Y0 - 1)
    p.lathe(t.a, t.c, [[t.r, Y0 + E - 1.2], [t.r + 0.35, Y0 + E - 0.6], [t.r + 0.35, Y0 + E + 0.2], [t.r, Y0 + E + 0.5]], STONE, 20)
    crown(t.a, t.c, t.r, Y0 + t.top - 0.9, WALL, 20)
    ringWindows(t.a, t.c, t.r, [Y0 + 2, Y0 + 7, Y0 + 12, Y0 + 17, Y0 + 22, Y0 + E + 3, Y0 + E + 7], 5, 0.65, 1.8, 0.35)
    cone(t.a, t.c, t.r + 0.1, Y0 + t.top + 0.2, Y0 + E + 24, SPIRE, 20)
    solids.cyl(t.a, t.c, t.r + 0.4, g(t.a, t.c) - 2, Y0 + t.top + 1)
    solids.cyl(t.a, t.c, 1.4, Y0 + t.top, Y0 + E + 18)
  }

  // torrecillas de las esquinas del Palas (hastial del patio, hastial de fuera y fachada sur)
  for (const [a, c, r, y0, y1, tip] of [
    [-1.1, -30.5, 0.95, E - 7, E + 2.2, E + 8.5],
    [-14.5, -24.6, 0.95, E - 7, E + 2.2, E + 8.5],
    [-25.6, -82.8, 1.05, E - 5, E + 1.8, E + 9],
    [-43.3, -70.1, 1.05, E - 5, E + 1.8, E + 9],
    [-20.9, -38.5, 0.85, E - 3, E + 1.2, E + 7],
    [-11.0, -62.0, 0.8, E - 3, E + 1.2, E + 7],
  ] as Array<[number, number, number, number, number, number]>) {
    p.lathe(a, c, [[0.15, Y0 + y0 - 1.3], [r * 0.8, Y0 + y0 - 0.3], [r, Y0 + y0], [r, Y0 + y1], [r + 0.15, Y0 + y1 + 0.2]], WALL, 12)
    ringWindows(a, c, r, [Y0 + y1 - 2.6], 4, 0.35, 1.3, 0.1)
    cone(a, c, r + 0.05, Y0 + y1 + 0.2, Y0 + tip, SPIRE, 12)
    solids.cyl(a, c, r, Y0 + y0 - 1.3, Y0 + y1)
  }

  // figuras sobre los hastiales: el león (patio) y el caballero (poniente)
  for (const [a, c] of [[-7.95, -27.75], [-34.25, -76.25]] as P2[]) {
    p.obox(a, c, rad(AX), 0.5, 0.5, Y0 + RIDGE + 0.2, Y0 + RIDGE + 0.9, STONE)
    p.lathe(a, c, [[0.35, Y0 + RIDGE + 0.9], [0.3, Y0 + RIDGE + 2.2], [0.2, Y0 + RIDGE + 2.5], [0, Y0 + RIDGE + 2.8]], COPPER, 8)
  }

  // --- Viereckturm: galería volada de arcos, torrecilla redonda y chapitel -----------------------
  {
    const [a, c] = VIERECK_C
    const top = Y0 + 28
    // ménsulas: del fuste a la galería
    const lo = obb(R_VIERECK, 156.4)
    const hi = obb(R_VIERECK_TOP, 156.4)
    p.frustum(lo, hi, Y0 + 21.6, Y0 + 23, STONE, false)
    // galería: muros con arcos (huecos oscuros) y almenas
    const ccw = signedArea(hi) > 0
    for (let i = 0; i < 4; i++) {
      const A = hi[i]
      const B = hi[(i + 1) % 4]
      const L = Math.hypot(B[0] - A[0], B[1] - A[1])
      const da = (B[0] - A[0]) / L
      const dc = (B[1] - A[1]) / L
      const out: P2 = ccw ? [dc, -da] : [-dc, da]
      const inside = p.P(a, c, top - 2)
      p.quad(p.P(A[0], A[1], Y0 + 23), p.P(B[0], B[1], Y0 + 23), p.P(B[0], B[1], top), p.P(A[0], A[1], top), WALL, inside)
      const m = 5
      for (let k = 0; k < m; k++) {
        const s = ((k + 0.5) / m) * L
        p.obox(A[0] + da * s + out[0] * 0.04, A[1] + dc * s + out[1] * 0.04, Math.atan2(dc, da), 0.55, 0.1, Y0 + 23.6, Y0 + 26.6, WINDOW, false)
      }
      parapet(A, B, [-out[0], -out[1]], top - 0.1, top + 0.6, 0.45, WALL)
      merlons(A, B, [-out[0], -out[1]], top + 0.6, 0.9, 0.45, WALL, 0.7, 0.55)
    }
    p.cap(hi, top, PAVING, true)
    // pináculos de las esquinas
    for (const P of obb(R_VIERECK_TOP, 156.4, -0.3)) {
      p.lathe(P[0], P[1], [[0.15, Y0 + 21.5], [0.45, Y0 + 22.5], [0.45, top + 1.5]], WALL, 8)
      cone(P[0], P[1], 0.5, top + 1.5, top + 4, SPIRE, 8)
    }
    // torrecilla redonda con corona almenada y chapitel
    p.lathe(a, c, [[3.25, top], [3.25, Y0 + 33]], WALL, 20)
    ringWindows(a, c, 3.25, [top + 1.6], 6, 0.6, 1.8, 0.25)
    crown(a, c, 3.25, Y0 + 33, WALL, 20)
    cone(a, c, 3.65, Y0 + 34.6, Y0 + 41, SPIRE, 20)
    solids.obox(a, c, rad(156.4), 5.4, 5.3, Y0 + 21, top + 1.5)
    solids.cyl(a, c, 3.5, top, Y0 + 36)
  }

  // --- torre redonda del Ritterhaus y las dos del Torbau -----------------------------------------
  {
    const t = RITTER_TOWER
    roundWall(t.a, t.c, t.r, Y0 + t.top, WALL, 16, Y0 - 1)
    ringWindows(t.a, t.c, t.r, [Y0 - 3, Y0 + 1.5, Y0 + 6, Y0 + 10.5, Y0 + 15, Y0 + 18.3], 4, 0.55, 1.6, 0.4)
    crown(t.a, t.c, t.r, Y0 + t.top - 0.9, WALL, 16)
    cone(t.a, t.c, t.r + 0.3, Y0 + t.top + 0.9, Y0 + t.top + 6.5, SLATE, 16)
    solids.cyl(t.a, t.c, t.r + 0.4, g(t.a, t.c) - 2, Y0 + t.top + 2)
  }
  for (const t of TOR_TOWERS) {
    roundWall(t.a, t.c, t.r, Y0 + t.top, LIME, 16, Y0 + YL - 0.8)
    ringWindows(t.a, t.c, t.r, [Y0 + YL - 3, Y0 + YL + 2, Y0 + YL + 6.5, Y0 + YL + 11, Y0 + YL + 15], 4, 0.5, 1.5, 0.15)
    crown(t.a, t.c, t.r, Y0 + t.top - 0.9, LIME, 16)
    cone(t.a, t.c, t.r + 0.3, Y0 + t.top + 0.9, Y0 + t.top + 6, COPPER, 16)
    solids.cyl(t.a, t.c, t.r + 0.4, g(t.a, t.c) - 2, Y0 + t.top + 2)
  }

  // --- Torbau: el portal (arco oscuro hacia fuera y hacia el patio) ------------------------------
  {
    const d = rad(TOR)
    // cara de fuera del cuerpo del portal: (24.3, 45.5)–(17.3, 48.5); la del patio, (21.1, 38.1)–(14.2, 41.1)
    p.obox(20.85, 47.05, d, 1.9, 0.3, Y0 + YL - 0.2, Y0 + YL + 4.6, STONE)
    p.obox(20.85, 47.05, d, 1.4, 0.36, Y0 + YL - 0.1, Y0 + YL + 4.1, WINDOW)
    p.obox(17.65, 39.6, d, 1.4, 0.3, Y0 + YL - 0.1, Y0 + YL + 4.1, WINDOW)
    // escudo sobre el portal
    p.obox(20.95, 47.25, d, 0.9, 0.2, Y0 + YL + 6.2, Y0 + YL + 8.2, STONE)
    // plataforma de llegada delante del portal (el camino sube por fuera)
    const ua = Math.cos(d + Math.PI / 2)
    const uc = Math.sin(d + Math.PI / 2)
    const fa = 20.85 + ua * 4.5
    const fc = 47.05 + uc * 4.5
    const gb = Math.min(g(fa, fc), g(20.85, 47.05)) - 1.2
    if (Y0 + YL - gb > 0.5) {
      const ring = orect(fa, fc, d, 3.2, 4.2)
      const ccw = signedArea(ring) > 0
      for (let i = 0; i < 4; i++) {
        const A = ring[i]
        const B = ring[(i + 1) % 4]
        const L = Math.hypot(B[0] - A[0], B[1] - A[1])
        const out: P2 = ccw ? [(B[1] - A[1]) / L, -(B[0] - A[0]) / L] : [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]
        wallSeg(A, B, out, Math.min(g(A[0], A[1]), g(B[0], B[1])) - 1.2, Math.min(g(A[0], A[1]), g(B[0], B[1])) - 1.2, Y0 + YL - 0.05, MASONRY, Y0 + YL)
      }
      p.cap(ring, Y0 + YL - 0.05, PAVING, true)
      solids.obox(fa, fc, d, 3.2, 4.2, gb - 1, Y0 + YL)
    }
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const NEUSCHWANSTEIN: LandmarkDef = {
  id: 'neuschwanstein',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  // los edificios de OSM dentro de la envolvente del castillo (Palas, Torbau, Kemenate, Ritterhaus,
  // Viereckturm y el patio, que OSM trae como building=courtyard)
  zone: (lat, lon) => {
    const pt = toLocal(LAT, LON, lat, lon)
    return inPoly(pt, HULL) || distToPoly(pt, HULL) < 3
  },
  extent: 95,
  build,
}
