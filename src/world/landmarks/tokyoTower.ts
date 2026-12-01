// Torre de Tokio (東京タワー, «Japan Radio Tower»), en Shiba-kōen (Minato), 1958, de Tachū Naitō.
// Torre de celosía de acero inspirada en la Eiffel, pintada en franjas de naranja internacional y
// blanco (señalización aeronáutica): cuatro patas que nacen de dados de hormigón, unidas en cada
// cara por un arco rebajado bajo la viga de los 40 m; de ahí un solo fuste de planta cuadrada que se
// estrecha; el Main Deck (dos pisos acristalados, blanco, algo más ancho arriba) a ~118–130 m; el
// Top Deck (anillo de 16 lados) a ~223 m; dos tambores de antenas (blanco y rojo) a ~241–253 m; y
// el mástil de antenas por franjas hasta los 333 m. Entre las patas, el edificio FootTown.
//
// OpenStreetMap: relación 4247312 («東京タワー», man_made=tower, contorno de FootTown, height=21) y la
// 4247313 (FootTown, 4 plantas, 20 m), más piezas que el juego dibujaba como una pirámide blanca
// maciza: building:part 315657519 (fuste, 150 m), «大展望台» 313815246 (Main Deck, 120–130 m),
// «特別展望台» 313815247, tejados piramidales por tramos (relaciones 17133569–17133578: anillos del
// fuste a 53, 66, 77, 88, 97, 106, 120, 161, 188 y 217 m), tejados «skillion» de las patas hasta
// 40 m y los cuatro dados de hormigón de 7 m de las patas (vías 1244967004–1244967007). Se quitan
// todos (`zone`: un cuadrado de ±48 m en los ejes de la torre; el edificio 1419103534, a 62 m al
// sur, se queda). FootTown se rehace aquí con la planta de la vía 30526374.
// Centro del modelo: el de los cuatro dados de hormigón. Ejes de la torre: las caras miran a
// 33,5°/123,5°/213,5°/303,5° (la media de los rumbos de las cuatro patas menos 45°, y el lado del
// Main Deck de OSM), separación de patas entre centros ~83 m en OSM (ja.wikipedia da 88,0 m entre
// centros de pata; se usa lo de OSM para que case con las calles y FootTown).
//
// Medidas (ja.wikipedia.org/wiki/東京タワー; en.wikipedia.org/wiki/Tokyo_Tower):
// - altura 332,9–333 m; 4000 t de acero; las cuatro patas se unen en arco a los 40 m;
// - pasarelas de evacuación a 53 m y 88 m (los anillos de OSM caen ahí);
// - Main Deck (antes «大展望台»): dos pisos; los «145 m/150 m» oficiales son sobre el nivel del mar;
//   en la inauguración se daban 125 m sobre el suelo («地上120メートルより上»); OSM: 120–130 m;
// - Top Deck (antes «特別展望台»): 223,55 m sobre el suelo (los «250 m» oficiales, sobre el mar);
// - antena digital: cilindro de ~13 m de diámetro;
// - pintura: blanco e «インターナショナルオレンジ»; bajo el Main Deck todo naranja (el Main Deck se
//   pintó de blanco en 1998); por encima, franjas alternas.
// Lo que no dan las fuentes (alturas de las franjas, de los tambores y del mástil, anchos del fuste)
// sale de los anillos de OSM y de las fotos de Wikimedia Commons «Tokyo Tower during daytime.jpg»
// (desde Roppongi Hills), «Tokyo Tower seen from Azabudai Hills JP Tower 33F.jpg», «Tokyo Tower as
// seen from Mori Tower.jpg» y «Tokyo Tower lower part seen from Tokyo Tower-dori street.jpg»,
// a escala con el Main Deck y el Top Deck (la razón de alturas casa al 1 %): franjas naranja
// 131–160, blanca 160–189, naranja 189–218, blanca 218–241 (con el Top Deck); tambor blanco
// 241–247, rojo 247–253; mástil rojo 253–276, blanco 276–304, rojo 304–333.

import type { Color, Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel, toLocal } from './kit.ts'

/** centro de los cuatro dados de hormigón de las patas (OSM) */
const LAT = 35.6585925
const LON = 139.7454545

/** rumbo de la normal de una cara de la torre (grados desde el norte hacia el este) */
const FACE = 33.5
const TH = (FACE * Math.PI) / 180
const CT = Math.cos(TH)
const ST = Math.sin(TH)

// colores (sRGB): naranja internacional de la pintura aeronáutica y blanco
const ORANGE = rgb(0xf8a070) // (más claro que en las fotos: con la luz del juego el 0xe24a1e salía rojo puro)
const ORANGE_DARK = rgb(0xd89070) // interior cerrado bajo el Main Deck
const WHITE = rgb(0xeeeeea)
const WHITE_SHADE = rgb(0xd8d8d4)
const GLASS = rgb(0x7a8896)
const ROOF = rgb(0xcac8c2)
const CONCRETE = rgb(0xd2cec6)
const CORE_LIGHT = rgb(0xd2d0ca) // escaleras (malla)
const CORE_DARK = rgb(0xb8a49c) // ascensores
const FT_WALL = rgb(0xececea)
const FT_GLASS = rgb(0x9aa6b2)
const FT_ROOF = rgb(0xbcbcb8)
const FT_GREEN = rgb(0xa8c0a0)

type P3 = [number, number, number]

/** punto en los ejes de la torre (u hacia la cara de 33,5°, v hacia la de 123,5°) → (a, c, y) */
const W = (u: number, v: number, y: number): P3 => [u * CT - v * ST, u * ST + v * CT, y]
/** (a, c) → (u, v) */
const toUV = (a: number, c: number): [number, number] => [a * CT + c * ST, -a * ST + c * CT]

function table(t: Array<[number, number]>, y: number): number {
  if (y <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    if (y <= t[i][0]) {
      const [y0, v0] = t[i - 1]
      const [y1, v1] = t[i]
      return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0)
    }
  }
  return t[t.length - 1][1]
}

/** semiancho exterior (m) según la altura: patas hasta 40 m, luego el fuste (anillos de OSM) */
const OUT: Array<[number, number]> = [
  [0, 45], [6, 41.6], [13, 37.9], [21, 34], [30, 29.6], [40, 25.3], [50, 21.6], [60, 18.9], [70, 16.9], [80, 15.2],
  [90, 13.7], [100, 12.3], [109, 11.1], [118.3, 10.0], [131, 9.3], [145.5, 8.5], [160, 7.6], [174.5, 6.7], [189, 5.85],
  [203.5, 4.95], [218, 4.1], [229.5, 4.05], [241, 4.0],
]
/** semiancho interior de cada pata (la cara de dentro), hasta que se unen a los 40 m */
const LEG_IN = (y: number) => 38 - 0.575 * y

const LEG_LEVELS = [0, 6, 13, 21, 30, 40]
const SHAFT_LEVELS = [40, 50, 60, 70, 80, 90, 100, 109, 118.3, 131, 145.5, 160, 174.5, 189, 203.5, 218, 229.5, 241]

/** color de la celosía según la altura (franjas por encima del Main Deck) */
function band(y: number): Color {
  if (y < 160) return ORANGE
  if (y < 189) return WHITE
  if (y < 218) return ORANGE
  return WHITE
}

/** grueso de los cordones (m) según la altura */
const chordW = (y: number) => (y < 40 ? 1.7 - y * 0.008 : Math.max(0.5, 1.38 - (y - 40) * 0.0045))

// Main Deck: octógono (cuadrado de ~29,4 m con chaflanes de ~5 m), más ancho arriba
const DECK_Y0 = 118.3
const DECK_Y1 = 129.6
const deckHalf = (y: number) => 14.6 + ((y - DECK_Y0) / (DECK_Y1 - DECK_Y0)) * 0.9
const CHAMFER = 0.34 // proporción del semilado que se come el chaflán

function octUV(h: number): Array<[number, number]> {
  const k = h * (1 - CHAMFER)
  return [[h, -k], [h, k], [k, h], [-k, h], [-h, k], [-h, -k], [-k, -h], [k, -h]]
}
const ringAC = (uv: Array<[number, number]>): Array<[number, number]> => uv.map(([u, v]) => {
  const [a, c] = W(u, v, 0)
  return [a, c]
})
const sqUV = (h: number): Array<[number, number]> => [[h, h], [-h, h], [-h, -h], [h, -h]]

// FootTown: planta de la vía 30526374 de OSM (m al norte y al este del centro), partida en dos
// polígonos convexos (tiene una muesca junto a la pata del sur)
const FT_A: Array<[number, number]> = [[-2.75, 43.37], [39.45, -20.03], [1.95, -45.93], [-28.95, -0.33]]
const FT_B: Array<[number, number]> = [[-28.95, -0.33], [-31.85, -2.23], [-36.15, -1.03], [-45.85, 14.07], [-2.75, 43.37]]
const FT_H = 18

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const beam = (q: P3, r: P3, w: number, col: Color, h = w) => p.beam(q, r, w, h, col)

  // ---------------------------------------------------------------- patas (0–40 m)
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      // dado de hormigón (al suelo de cada pata)
      const [la, lc] = W(su * 41.5, sv * 41.5, 0)
      const g = ground(la, lc) ?? 0
      const top = g + 2.5
      p.prism(ringAC(sqUV(4.2).map(([u, v]) => [su * 41.5 + u, sv * 41.5 + v])), g - 1.5, top, CONCRETE)
      const levels = [Math.min(0, top - 0.5), ...LEG_LEVELS.slice(1)]
      // cuatro cordones: esquina de fuera, los dos de las caras y el de dentro
      const chords = (y: number): P3[] => {
        const o = table(OUT, y)
        const i = LEG_IN(y)
        return [W(su * o, sv * o, y), W(su * o, sv * i, y), W(su * i, sv * i, y), W(su * i, sv * o, y)]
      }
      for (let k = 0; k + 1 < levels.length; k++) {
        const y0 = levels[k]
        const y1 = levels[k + 1]
        const A = chords(y0)
        const B = chords(y1)
        const cw = chordW(y0)
        const mw = Math.max(0.45, cw * 0.5)
        for (let j = 0; j < 4; j++) {
          const n = (j + 1) % 4
          beam(A[j], B[j], cw, ORANGE) // cordón
          beam(B[j], B[n], mw, ORANGE) // horizontal
          beam(A[j], B[n], mw * 0.8, ORANGE) // aspa
          beam(A[n], B[j], mw * 0.8, ORANGE)
        }
      }
      // choque: la pata por tramos
      for (const [y0, y1] of [[0, 20], [20, 40]]) {
        const ym = (y0 + y1) / 2
        const o = table(OUT, ym)
        const i = LEG_IN(ym)
        const [ca, cc] = W((su * (o + i)) / 2, (sv * (o + i)) / 2, 0)
        solids.obox(ca, cc, TH, (o - i) / 2 + 1, (o - i) / 2 + 1, y0, y1)
      }
    }
  }

  // arcos rebajados de cada cara (entre las caras interiores de las patas) bajo la viga de 40 m
  const SPRING = 28
  const CROWN = 38.6
  const half = LEG_IN(SPRING)
  for (let f = 0; f < 4; f++) {
    // cara f: normal en la dirección (cos, sin) de f·90° en los ejes (u, v)
    const nu = Math.round(Math.cos((f * Math.PI) / 2))
    const nv = Math.round(Math.sin((f * Math.PI) / 2))
    const onFace = (s: number, y: number): P3 => {
      const o = table(OUT, y)
      return W(nu * o - nv * s, nv * o + nu * s, y)
    }
    const N = 14
    let prev = onFace(-half, SPRING)
    for (let k = 1; k <= N; k++) {
      const t = Math.PI - (k / N) * Math.PI
      const s = half * Math.cos(t)
      const y = SPRING + (CROWN - SPRING) * Math.sin(t)
      const cur = onFace(s, y)
      beam(prev, cur, 0.9, ORANGE, 1.5)
      prev = cur
    }
    // péndolas entre el arco y la viga
    for (const s of [-14, -7, 0, 7, 14]) {
      const t = Math.acos(Math.max(-1, Math.min(1, s / half)))
      const y = SPRING + (CROWN - SPRING) * Math.sin(t)
      beam(onFace(s, y), onFace(s, 40), 0.45, ORANGE)
    }
  }

  // ---------------------------------------------------------------- fuste (40–241 m)
  for (let k = 0; k + 1 < SHAFT_LEVELS.length; k++) {
    const y0 = SHAFT_LEVELS[k]
    const y1 = SHAFT_LEVELS[k + 1]
    const h0 = table(OUT, y0)
    const h1 = table(OUT, y1)
    const col = band((y0 + y1) / 2)
    const cw = chordW(y0)
    const mw = Math.max(0.35, cw * 0.55)
    const inDeck = y0 >= DECK_Y0 - 0.1 && y1 <= 131.1 // tapado por el Main Deck: solo los cordones
    for (let f = 0; f < 4; f++) {
      const nu = Math.round(Math.cos((f * Math.PI) / 2))
      const nv = Math.round(Math.sin((f * Math.PI) / 2))
      // punto de la cara f: s a lo ancho (−1..1 del semiancho), a la altura y
      const F = (s: number, y: number): P3 => {
        const h = y === y0 ? h0 : y === y1 ? h1 : table(OUT, y)
        return W(nu * h - nv * s * h, nv * h + nu * s * h, y)
      }
      beam(F(-1, y0), F(-1, y1), cw, col) // cordón de la esquina
      if (inDeck) continue
      const ym = (y0 + y1) / 2
      beam(F(-1, y1), F(1, y1), mw, col) // horizontal
      beam(F(-1, y0), F(1, y1), mw * 0.85, col) // aspa
      beam(F(1, y0), F(-1, y1), mw * 0.85, col)
      // rombo de barras secundarias entre los puntos medios del recuadro
      const sw = Math.max(0.3, mw * 0.6)
      beam(F(0, y0), F(1, ym), sw, col)
      beam(F(1, ym), F(0, y1), sw, col)
      beam(F(0, y1), F(-1, ym), sw, col)
      beam(F(-1, ym), F(0, y0), sw, col)
    }
    // diafragma horizontal (planta) en algunos niveles
    if (y1 === 40 || y1 === 80 || y1 === 160 || y1 === 218) {
      const c = band(y1 + 0.1)
      beam(W(h1, h1, y1), W(-h1, -h1, y1), mw * 0.7, c)
      beam(W(h1, -h1, y1), W(-h1, h1, y1), mw * 0.7, c)
    }
  }
  // viga de los 40 m (más gruesa: en ella se unen las patas)
  {
    const h = table(OUT, 40)
    for (const [a, b] of [[[h, -h], [h, h]], [[h, h], [-h, h]], [[-h, h], [-h, -h]], [[-h, -h], [h, -h]]] as Array<[[number, number], [number, number]]>) {
      beam(W(a[0], a[1], 40), W(b[0], b[1], 40), 1.1, ORANGE, 2.2)
    }
  }
  // choque del fuste por tramos
  for (let k = 0; k + 1 < SHAFT_LEVELS.length; k++) {
    const y0 = SHAFT_LEVELS[k]
    const y1 = SHAFT_LEVELS[k + 1]
    const h = Math.max(table(OUT, y0), table(OUT, y1))
    solids.obox(0, 0, TH, h, h, y0, y1)
  }

  // núcleo de ascensores y escaleras (del tejado de FootTown al Main Deck)
  p.prism(ringAC([[0, -5], [5, -5], [5, 5], [0, 5]]), FT_H - 0.5, DECK_Y0, CORE_DARK, false)
  p.prism(ringAC([[-5, -5], [0, -5], [0, 5], [-5, 5]]), FT_H - 0.5, DECK_Y0, CORE_LIGHT, false)
  // recinto cerrado bajo el Main Deck
  p.prism(ringAC(sqUV(table(OUT, 109) - 1.2)), 109, DECK_Y0, ORANGE_DARK, false, true)

  // ---------------------------------------------------------------- Main Deck
  {
    const oct = (h: number) => ringAC(octUV(h))
    const fr = (y0: number, y1: number, d0: number, d1: number, col: Color, top = false, bottom = false) =>
      p.frustum(oct(deckHalf(y0) + d0), oct(deckHalf(y1) + d1), y0, y1, col, top, bottom)
    fr(DECK_Y0, 119.3, 0, 0, WHITE, true, true)
    fr(119.3, 123.4, -0.35, -0.35, GLASS)
    fr(123.4, 124.8, 0, 0, WHITE, true, true)
    fr(124.8, 128.6, -0.35, -0.35, GLASS)
    fr(128.6, DECK_Y1, 0.1, 0.1, WHITE, false, true)
    p.cap(oct(deckHalf(DECK_Y1) + 0.1), DECK_Y1, ROOF, true)
    // montantes blancos de los ventanales
    for (const [y0, y1] of [[119.3, 123.4], [124.8, 128.6]]) {
      const A = octUV(deckHalf(y0) - 0.1)
      const B = octUV(deckHalf(y1) - 0.1)
      for (let e = 0; e < 8; e++) {
        const n = (e + 1) % 8
        const len = Math.hypot(A[n][0] - A[e][0], A[n][1] - A[e][1])
        const cnt = Math.max(1, Math.round(len / 1.7))
        for (let j = 0; j < cnt; j++) {
          const t = j / cnt
          const pa: [number, number] = [A[e][0] + (A[n][0] - A[e][0]) * t, A[e][1] + (A[n][1] - A[e][1]) * t]
          const pb: [number, number] = [B[e][0] + (B[n][0] - B[e][0]) * t, B[e][1] + (B[n][1] - B[e][1]) * t]
          beam(W(pa[0], pa[1], y0), W(pb[0], pb[1], y1), 0.6, WHITE_SHADE, 0.5)
        }
      }
    }
    // barandilla de la azotea
    const R = octUV(deckHalf(DECK_Y1) - 0.1)
    for (let e = 0; e < 8; e++) {
      const n = (e + 1) % 8
      beam(W(R[e][0], R[e][1], DECK_Y1 + 0.55), W(R[n][0], R[n][1], DECK_Y1 + 0.55), 0.2, WHITE, 1.1)
    }
    solids.obox(0, 0, TH, 15.5, 15.5, DECK_Y0, DECK_Y1 + 1)
    // cuarto de equipos blanco sobre el Main Deck, dentro de la celosía
    p.prism(ringAC(sqUV(table(OUT, 138) - 1.0)), DECK_Y1, 138, WHITE, true)
    // galerías blancas que asoman en la franja blanca
    for (const y of [166, 176, 186]) {
      const h = table(OUT, y) + 1.6
      for (const [a, b] of [[[h, -h], [h, h]], [[h, h], [-h, h]], [[-h, h], [-h, -h]], [[-h, -h], [h, -h]]] as Array<[[number, number], [number, number]]>) {
        beam(W(a[0], a[1], y), W(b[0], b[1], y), 0.35, WHITE, 0.6)
      }
    }
  }

  // platos de antena (discos blancos en las caras)
  {
    const dishes: Array<[number, number, number, number]> = [
      // [cara, s (−1..1), altura, diámetro]
      [0, -0.45, 112, 2.6], [0, 0.5, 136, 2.4], [1, 0.3, 114, 2.6], [1, -0.55, 142, 2.2], [2, 0.1, 111, 2.6],
      [2, -0.5, 150, 2.2], [3, 0.4, 140, 2.4], [3, -0.2, 113, 2.6], [0, 0.1, 196, 1.8], [1, -0.3, 172, 1.8],
      [2, 0.4, 182, 1.8], [3, -0.4, 205, 1.6], [0, -0.6, 152, 2.0], [2, 0.6, 128.6 + 9, 2.0],
    ]
    for (const [f, s, y, d] of dishes) {
      const nu = Math.round(Math.cos((f * Math.PI) / 2))
      const nv = Math.round(Math.sin((f * Math.PI) / 2))
      const h = table(OUT, y) + 0.6
      const [a, c] = W(nu * h - nv * s * h, nv * h + nu * s * h, 0)
      const dir = TH + (f * Math.PI) / 2 + Math.PI / 2
      const ring: Array<[number, number]> = []
      for (let k = 0; k < 10; k++) {
        const t = (k / 10) * Math.PI * 2
        ring.push([(d / 2) * Math.cos(t), y + (d / 2) * Math.sin(t)])
      }
      p.slab(a, c, dir, ring, [], -0.25, 0.25, WHITE)
    }
  }

  // ---------------------------------------------------------------- Top Deck y tambores
  p.lathe(0, 0, [[4.0, 220.8], [6.3, 222.6], [6.4, 223.6]], WHITE, 16)
  p.lathe(0, 0, [[6.1, 223.6], [6.1, 226.6]], GLASS, 16)
  p.lathe(0, 0, [[6.5, 226.6], [6.5, 227.6], [4.8, 228.4]], WHITE, 16)
  solids.cyl(0, 0, 6.6, 220.8, 228.4)
  // equipos blancos entre el Top Deck y los tambores
  p.prism(ringAC(sqUV(3.2)), 228.4, 241.3, WHITE_SHADE, false)
  for (const y of [232, 236.5]) p.lathe(0, 0, [[4.9, y], [4.9, y + 0.6]], WHITE, 16)
  const drum = (y0: number, y1: number, col: Color) => {
    // (escalones exactamente horizontales: así lathe orienta bien las repisas y los vuelos)
    const prof: Array<[number, number]> = [[4.6, y0], [6.6, y0]]
    const n = 4
    const step = (y1 - y0) / n
    for (let k = 0; k < n; k++) {
      const yb = y0 + k * step
      if (k > 0) prof.push([6.6, yb])
      prof.push([6.6, yb + step - 0.2], [6.2, yb + step - 0.2], [6.2, yb + step])
    }
    prof.push([4.6, y1])
    p.lathe(0, 0, prof, col, 20)
  }
  drum(241.3, 246.7, WHITE)
  p.lathe(0, 0, [[4.6, 246.7], [4.6, 247.3]], WHITE_SHADE, 16)
  drum(247.3, 252.6, ORANGE)
  solids.cyl(0, 0, 6.7, 228.4, 252.6)

  // ---------------------------------------------------------------- mástil de antenas
  const mast = (y0: number, y1: number, h0: number, h1: number, col: Color, panels: number) => {
    // núcleo macizo (de lejos se lee como un palo de color) y celosía alrededor
    p.frustum(ringAC(sqUV(h0 * 0.6)), ringAC(sqUV(h1 * 0.6)), y0, y1, col, true)
    for (let k = 0; k < panels; k++) {
      const ya = y0 + ((y1 - y0) * k) / panels
      const yb = y0 + ((y1 - y0) * (k + 1)) / panels
      const ha = h0 + ((h1 - h0) * k) / panels
      const hb = h0 + ((h1 - h0) * (k + 1)) / panels
      const C = (h: number, y: number): P3[] => [W(h, h, y), W(-h, h, y), W(-h, -h, y), W(h, -h, y)]
      const A = C(ha, ya)
      const B = C(hb, yb)
      for (let j = 0; j < 4; j++) {
        const n = (j + 1) % 4
        beam(A[j], B[j], 0.3, col)
        beam(B[j], B[n], 0.2, col)
        beam(A[j], B[n], 0.15, col)
      }
    }
  }
  mast(252.6, 276, 2.4, 2.1, ORANGE, 5)
  mast(276, 304, 2.0, 1.7, WHITE, 6)
  mast(304, 314.5, 1.5, 1.3, ORANGE, 2)
  p.frustum(ringAC(sqUV(0.4)), ringAC(sqUV(0.15)), 314.5, 332.9, ORANGE, true)
  // varillas de antena rojas alrededor del tramo rojo
  for (const [u, v] of [[3.3, 0], [-3.3, 0], [0, 3.3], [0, -3.3]]) beam(W(u, v, 253), W(u, v, 268), 0.35, ORANGE)
  solids.cyl(0, 0, 2.6, 252.6, 314.5)
  solids.cyl(0, 0, 0.6, 314.5, 332.9)

  // ---------------------------------------------------------------- FootTown
  {
    const floors = 4
    const fh = FT_H / floors
    // la planta baja baja hasta el suelo más hondo de la planta (el solar está en ladera)
    const full = [...FT_A.slice(0, 3), ...FT_B]
    const base = Math.min(-2, ...full.map(([a, c]) => (ground(a, c) ?? 0) - 1))
    for (const ring of [FT_A, FT_B]) {
      for (let k = 0; k < floors; k++) {
        const y = k * fh
        p.prism(ring, k === 0 ? base : y, y + fh * 0.66, FT_WALL, false)
        p.prism(ring, y + fh * 0.66, y + fh, k === 0 ? FT_WALL : FT_GLASS, false)
      }
      p.cap(ring, FT_H, FT_ROOF, true)
    }
    // antepecho y pilastras blancas (solo por el contorno de fuera)
    const cx = full.reduce((t, q) => t + q[0], 0) / full.length
    const cy = full.reduce((t, q) => t + q[1], 0) / full.length
    for (let k = 0; k < full.length; k++) {
      const [a0, c0] = full[k]
      const [a1, c1] = full[(k + 1) % full.length]
      beam([a0, c0, FT_H + 0.5], [a1, c1, FT_H + 0.5], 0.35, FT_WALL, 1.0)
      const len = Math.hypot(a1 - a0, c1 - c0)
      const n = Math.floor(len / 6)
      for (let j = 1; j < n; j++) {
        const t = j / n
        // un poco hacia fuera del muro
        let a = a0 + (a1 - a0) * t
        let c = c0 + (c1 - c0) * t
        const dl = Math.hypot(a - cx, c - cy)
        a += ((a - cx) / dl) * 0.25
        c += ((c - cy) / dl) * 0.25
        beam([a, c, fh], [a, c, FT_H], 0.6, FT_WALL)
      }
    }
    // volúmenes de instalaciones en la azotea (y una terraza verde)
    const roofBox = (u: number, v: number, hu: number, hv: number, h: number, col: Color) =>
      p.prism(ringAC([[u - hu, v - hv], [u + hu, v - hv], [u + hu, v + hv], [u - hu, v + hv]]), FT_H, FT_H + h, col)
    roofBox(-16, -20, 7, 9, 4.5, FT_WALL)
    roofBox(-17, 18, 6, 8, 3, shade(FT_ROOF, 0.6))
    roofBox(12, -26, 5, 6, 2.2, shade(FT_ROOF, 0.9))
    p.prism(ringAC([[8, 14], [19, 14], [19, 32], [8, 32]]), FT_H, FT_H + 0.15, FT_GREEN)
    // choque: el rectángulo de la planta en los ejes de la torre
    const uv = [...FT_A, ...FT_B].map(([a, c]) => toUV(a, c))
    const u0 = Math.min(...uv.map((q) => q[0]))
    const u1 = Math.max(...uv.map((q) => q[0]))
    const v0 = Math.min(...uv.map((q) => q[1]))
    const v1 = Math.max(...uv.map((q) => q[1]))
    const [ca, cc] = W((u0 + u1) / 2, (v0 + v1) / 2, 0)
    solids.obox(ca, cc, TH, (u1 - u0) / 2 - 1.5, (v1 - v0) / 2 - 1.5, -2, FT_H + 1)
  }

  /** suelo para posarse: azotea de FootTown y azotea del Main Deck */
  const deckAt = (x: number, z: number): number | null => {
    const [u, v] = toUV(-z, x)
    const m = Math.max(Math.abs(u), Math.abs(v))
    if (m < deckHalf(DECK_Y1) - 0.5 && m > table(OUT, DECK_Y1) + 0.5) return DECK_Y1
    if (m < 7) return null
    if (inConvex(FT_A, -z, x) || inConvex(FT_B, -z, x)) return FT_H
    return null
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z), deckAt }
}

/** ¿(a, c) dentro de un polígono convexo? */
function inConvex(ring: Array<[number, number]>, a: number, c: number): boolean {
  let sign = 0
  for (let i = 0; i < ring.length; i++) {
    const [a0, c0] = ring[i]
    const [a1, c1] = ring[(i + 1) % ring.length]
    const cr = (a1 - a0) * (c - c0) - (c1 - c0) * (a - a0)
    if (cr === 0) continue
    const s = Math.sign(cr)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

/** lo de OSM de la torre (fuste, miradores, tejados de las patas, dados) y FootTown: ±48 m en los ejes de la torre */
function inZone(lat: number, lon: number): boolean {
  const [a, c] = toLocal(LAT, LON, lat, lon)
  const [u, v] = toUV(a, c)
  return Math.abs(u) < 48 && Math.abs(v) < 48
}

export const TOKYO_TOWER: LandmarkDef = {
  id: 'tokyo-tower',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 0,
  zone: inZone,
  extent: 70,
  build,
}
