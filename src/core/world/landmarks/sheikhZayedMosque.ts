// Gran Mezquita Sheikh Zayed (Abu Dabi, 1996–2007, Yusef Abdelky): toda de mármol blanco de
// Macedonia, con 82 cúpulas, cuatro minaretes en las esquinas del gran patio, galerías de arcos con
// columnas de capitel dorado alrededor del patio y estanques azules que la rodean. En OpenStreetMap
// es una relación multipolígono (1635169, building=mosque, height=33) con las cúpulas como
// building:part, y el juego la dibujaba como un bloque marrón con cilindros.
//
// Planta y orientación (OpenStreetMap):
//  - contorno exterior: vía 93045372; patio (sahn): vía 391867879, 120 × 146 m (Wikipedia:
//    unos 17 000 m²). El eje de la qibla va a rumbo 257,9° (del patio a la sala de oración); el
//    modelo se dibuja en un marco girado: u a lo largo del eje hacia el este (rumbo 77,9°, hacia
//    la puerta principal) y v a su derecha (rumbo 167,9°), con origen en 24.41245, 54.47427.
//  - cúpulas (building:part=dome, vías 118727324…, 1489520188…): la central (vía 118727326) de
//    37,7 m de huella con el tambor y 85 m de alto; dos de 65 m a sus lados (25,8 m de huella); cinco
//    de 50 m (la de la entrada de la sala, la de la puerta este, las de los pabellones norte y sur y
//    la del muro de la qibla) y 34 pequeñas sobre las galerías (10 m de huella).
//  - minaretes (man_made=tower, tower:type=minaret, vías 118727327/28/29/34): 9,2 m de lado en las
//    cuatro esquinas del patio.
//  - estanques (natural=water): cuatro al norte, cuatro al sur, dos grandes al este junto a la
//    puerta y dos semicirculares en la plaza del oeste.
// Medidas (Wikipedia en inglés y español, «Sheikh Zayed Grand Mosque»; web de la mezquita): cúpula
// central de 32,8 m de diámetro exterior y 85 m de alto; minaretes de 107 m; 1096 columnas en las
// galerías exteriores con capiteles de palmera dorados; patio de mármol con dibujo floral de
// incrustaciones.
// Proporciones del alzado sacadas de fotos de Wikimedia Commons («Sheikh Zayed Mosque view»,
// «Front of Sheikh Zayed Mosque», «Inner court yard of Shekh Zayed Mosque», «Sheikh Zayed Mosque in
// Abu Dhabi», «Sheikh Zayed Grand Mosque Picture»): galerías de ~15,5 m con merlones, arcos
// apuntados sobre columnas de ~6,4 m, cúpulas pequeñas con tambor de ventanitas; minarete con fuste
// cuadrado hasta la mitad, cuerpo octogonal con hornacinas, balcón, cilindro con celosía, balcón,
// templete de columnas, cupulín y remate dorado.
//
// RELIEVE. El relieve mundial (Terrarium, del SRTM) trae aquí bultos de radar de hasta 60 m (la
// mezquita y la puerta este salían sobre un cerro). El parche (`patch`) deja la terraza de la
// mezquita en una explanada a 12 m (la cota del relieve en la sala de oración, que va sobre una
// plataforma por encima de los jardines) y la funde con lo de alrededor en 85 m. El modelo pone su
// suelo a esa cota: el suelo del centro en absoluto sale de la media del relieve en un anillo de
// referencia (150 m, 24 puntos) medida aparte con las mismas teselas (z15) y el mismo muestreo.

import { Color, type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'
import type { TerrainPatch } from '../Runways.ts'

/** origen del marco (u, v) y rumbo del eje u */
const LAT0 = 24.41245
const LON0 = 54.47427
const AXIS = 77.914
/** centro del modelo en (u, v): el centro del contorno */
const U0 = 63
const V0 = 17

const B = (AXIS * Math.PI) / 180
const COSLAT = Math.cos((LAT0 * Math.PI) / 180)
/** (u, v) → (lat, lon) */
function geoOf(u: number, v: number): [number, number] {
  const n = u * Math.cos(B) - v * Math.sin(B)
  const e = u * Math.sin(B) + v * Math.cos(B)
  return [LAT0 + n / 110574, LON0 + e / (111320 * COSLAT)]
}
/** (lat, lon) → (u, v) */
function uvOf(lat: number, lon: number): [number, number] {
  const n = (lat - LAT0) * 110574
  const e = (lon - LON0) * 111320 * COSLAT
  return [n * Math.cos(B) + e * Math.sin(B), -n * Math.sin(B) + e * Math.cos(B)]
}
const CENTRE = geoOf(U0, V0)

/** cota de la explanada (la del relieve) y fundido alrededor */
const LEVEL = 12
const FADE = 85
/** rectángulo (u, v) aplanado del todo: la terraza y los estanques */
const FLAT = { u0: -64, u1: 230, v0: -95, v1: 130 }
/** anillo de referencia: media del relieve (Terrarium z15) a 150 m del centro, y el del centro */
const REF = { r: 150, mean: 16.327, center: 13.457 }

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}
/** relieve corregido (cota absoluta) en (u, v) */
function flatten(u: number, v: number, h: number): number {
  const d = Math.hypot(Math.max(FLAT.u0 - u, 0, u - FLAT.u1), Math.max(FLAT.v0 - v, 0, v - FLAT.v1))
  if (d >= FADE) return h
  const w = smooth(1 - d / FADE)
  return h + w * (LEVEL - h)
}
function mosquePatch(): TerrainPatch {
  // caja en lat/lon que cubre el rectángulo con su fundido
  let s = Infinity
  let n = -Infinity
  let w = Infinity
  let e = -Infinity
  for (const u of [FLAT.u0 - FADE, FLAT.u1 + FADE]) {
    for (const v of [FLAT.v0 - FADE, FLAT.v1 + FADE]) {
      const [la, lo] = geoOf(u, v)
      s = Math.min(s, la)
      n = Math.max(n, la)
      w = Math.min(w, lo)
      e = Math.max(e, lo)
    }
  }
  return {
    key: 'landmark:mezquita-sheikh-zayed',
    south: s,
    north: n,
    west: w,
    east: e,
    maxCell: 40,
    apply(lat: number, lon: number, h: number): number {
      const [u, v] = uvOf(lat, lon)
      return flatten(u, v, h)
    },
  }
}

// mármol blanco (algo apagado: la luz del juego lo quema), sombras de los huecos, oro y agua
const MARBLE = rgb(0xebe9e4)
const DOMEW = rgb(0xeae8e3)
const TERRACE = rgb(0xd8d3c8)
const FLOOR = rgb(0xe0ddd5)
const RECESS = rgb(0xb4b1aa)
const SHADOW = rgb(0x8d8b86)
const GLASS = rgb(0x4a4d52)
const GOLD = rgb(0xd2ab4c)
const POOL = rgb(0x5b95c0)
const LEAF = rgb(0xb4baa6)
const PETAL = rgb(0xcfc29b)
const PETAL2 = rgb(0xb9b0b6)

// alturas (m sobre el suelo del patio)
const SPRING = 6.4 // arranque de los arcos de las galerías (columnas con capitel dorado)
const RISE = 4.4 // flecha del arco apuntado
const GAL_TOP = 13.6 // muro de las galerías
const CORNICE = 14.2
const MERLON = 1.4 // merlones sobre la cornisa
const HALL_TOP = 24 // azotea de la sala de oración
const BAY = 4.3 // de columna a columna
const PIER = 1.05 // ancho del pilar (las columnas pareadas)

/** cúpulas pequeñas de las galerías (OSM, building:part=dome de 10 m de huella), en (u, v) */
const SMALL_DOMES: Array<[number, number]> = [
  [-32.9, -57.9], [4.2, -59.3], [21.2, -59.6], [37.2, -59.7], [55.0, -60.0], [72.4, -60.4], [90.1, -60.4], [106.7, -60.4], [124.3, -60.7], [140.8, -60.5], [154.7, -60.4],
  [170.7, -45.3], [171.0, -30.6], [170.6, -15.8], [171.5, 45.0], [171.4, 61.4], [171.4, 75.3],
  [155.0, 98.4], [140.3, 98.0], [124.3, 98.2], [107.9, 97.8], [89.6, 97.9], [72.4, 97.8], [56.7, 97.9], [37.4, 98.1], [22.6, 97.5], [6.7, 97.8], [-32.0, 97.8],
  [37.5, -45.1], [37.3, -30.6], [37.4, -14.9], [37.7, 47.6], [37.4, 62.2], [37.4, 77.7],
]
/** minaretes (OSM) */
const MINARETS: Array<[number, number]> = [
  [45.5, -53.4], [163.9, -53.5], [164.8, 91.3], [45.2, 91.5],
]
/** estanques (OSM, natural=water), en (u, v) */
const POOLS: Array<Array<[number, number]>> = [
  [[0.7, 118.0], [35.5, 117.6], [35.4, 106.6], [0.6, 106.8]],
  [[41.2, 117.1], [77.7, 116.9], [77.6, 106.4], [41.2, 106.5]],
  [[83.3, 117.0], [119.5, 117.0], [119.5, 106.3], [83.3, 106.4]],
  [[124.8, 106.1], [124.8, 117.3], [165.8, 117.2], [165.7, 107.3], [159.8, 107.4], [159.8, 106.0]],
  [[0.2, -65.8], [34.0, -66.0], [34.0, -82.4], [0.2, -82.1]],
  [[40.3, -66.1], [76.5, -66.2], [76.4, -82.8], [40.2, -82.4]],
  [[82.4, -66.3], [118.7, -66.5], [118.3, -83.1], [82.3, -82.8]],
  [[123.9, -66.5], [158.7, -66.7], [158.6, -74.7], [166.3, -74.7], [166.2, -83.5], [124.1, -83.2]],
  [[183.2, 36.5], [208.7, 36.4], [208.9, 89.7], [184.0, 89.6], [183.9, 84.4], [177.9, 84.4], [177.5, 40.5], [183.2, 40.4]],
  [[182.9, -2.8], [208.4, -3.0], [207.9, -56.0], [182.7, -55.8], [182.7, -51.7], [176.6, -51.7], [177.1, -6.3], [182.8, -6.3]],
  [[-91.6, 4.0], [-90.3, 1.3], [-88.0, -0.8], [-85.1, -1.8], [-82.0, -1.7], [-79.2, -0.5], [-77.1, 1.7], [-75.9, 4.6], [-74.8, 7.9], [-74.0, 11.3], [-73.6, 14.7], [-94.4, 14.2], [-93.6, 10.7], [-92.7, 7.4]],
  [[-91.4, 34.6], [-89.8, 37.4], [-87.1, 39.3], [-84.0, 39.9], [-80.8, 39.1], [-78.3, 37.1], [-76.6, 34.7], [-74.9, 30.8], [-73.9, 26.7], [-73.7, 22.4], [-94.3, 22.3], [-94.2, 26.6], [-93.2, 30.7]],
]
/** patio (OSM vía 391867879, simplificado) */
const COURT = { u0: 45.1, u1: 164.6, v0: -54.5, v1: 91.4 }

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

/** arco apuntado de luz `w` desde u0: puntos [u, y] del intradós de un arranque al otro */
function pointed(u0: number, w: number, spring: number, rise: number, n = 6): Array<[number, number]> {
  const s = w / 2
  const R = (s * s + rise * rise) / (2 * s)
  const top = Math.atan2(rise, R - s) // ángulo del centro izquierdo a la clave
  const out: Array<[number, number]> = []
  for (let k = 0; k <= n; k++) {
    const t = Math.PI - (k / n) * (Math.PI - top)
    out.push([u0 + R + R * Math.cos(t), spring + R * Math.sin(t)])
  }
  for (let k = n - 1; k >= 0; k--) {
    const [u, y] = out[k]
    out.push([2 * u0 + w - u, y])
  }
  return out
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  // del marco (u, v) al del modelo (a, c)
  const A = (u: number) => u - U0
  const C = (v: number) => v - V0
  // cota absoluta del suelo del centro (el 0 que pone Landmarks.ts) y la del suelo del modelo
  let sum = 0
  let cnt = 0
  for (let k = 0; k < 24; k++) {
    const t = (2 * Math.PI * k) / 24
    const g = ground(REF.r * Math.cos(t), REF.r * Math.sin(t))
    if (g === null) continue
    sum += g
    cnt++
  }
  const g0 = cnt >= 12 ? REF.mean - sum / cnt : REF.center
  // todo se dibuja con el suelo de la terraza en y = 0 (15 cm sobre la explanada) y al final se baja o sube FL
  const FL = LEVEL + 0.15 - g0
  /** suelo corregido bajo (u, v), respecto al de la terraza */
  const gAt = (u: number, v: number) => flatten(u, v, (ground(A(u), C(v)) ?? LEVEL - g0) + g0) - LEVEL - 0.15
  /** caja en (u, v) */
  const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, col: Color, top = true) =>
    p.box(A(u0), A(u1), C(v0), C(v1), y0, y1, col, top)
  const sbox = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => solids.box(A(u0), A(u1), C(v0), C(v1), y0, y1)
  const poly = (ring: Array<[number, number]>) => ring.map(([u, v]) => [A(u), C(v)] as [number, number])
  // dirección (radianes desde la a del modelo) de los ejes u y v
  const DIR_U = 0
  const DIR_V = Math.PI / 2

  /** polígono plano vertical de una cara, mirando hacia `out` (normal en el plano a-c) */
  const facePoly = (pts: Array<[number, number, number]>, col: Color, outA: number, outC: number) => {
    const ca = pts.reduce((s, q) => s + q[0], 0) / pts.length
    const cc = pts.reduce((s, q) => s + q[1], 0) / pts.length
    const cy = pts.reduce((s, q) => s + q[2], 0) / pts.length
    const ref = p.P(ca - outA, cc - outC, cy)
    for (let i = 1; i + 1 < pts.length; i++) {
      const P0 = p.P(...pts[0])
      p.quad(P0, p.P(...pts[i]), p.P(...pts[i + 1]), p.P(...pts[i + 1]), col, ref)
    }
  }

  /**
   * Ventana o hueco oscuro de arco apuntado pegado a una fachada: la fachada pasa por (a, c), su
   * tangente es `dir` y la normal hacia fuera queda a la izquierda (`side` = −1) o a la derecha (+1).
   */
  const window = (a: number, c: number, dir: number, side: number, w: number, y0: number, y1: number, col: Color) => {
    const ua = Math.cos(dir)
    const uc = Math.sin(dir)
    const na = -uc * side
    const nc = ua * side
    const off = 0.06
    const rise = Math.min(w * 0.75, (y1 - y0) * 0.45)
    const arch = pointed(-w / 2, w, y1 - rise, rise, 4)
    const ring: Array<[number, number]> = [[-w / 2, y0], [w / 2, y0], ...arch.slice().reverse()]
    // (el polígono es convexo: abanico desde el primer punto)
    const pts = ring.map(([u, y]) => [a + u * ua + na * off, c + u * uc + nc * off, y] as [number, number, number])
    facePoly(pts, col, na, nc)
  }

  /**
   * Muro con una fila de arcos apuntados abiertos (galería): de (a, c) a lo largo de `dir`, `L` m,
   * grosor de t0 a t1 (a la derecha de `dir`), arcos de luz BAY − PIER que arrancan a `spring`.
   */
  const arcade = (a: number, c: number, dir: number, L: number, t0: number, t1: number, yTop: number, spring = SPRING, rise = RISE, bay = BAY) => {
    const n = Math.max(1, Math.round(L / bay))
    const b = L / n
    const w = b - PIER
    const outline: Array<[number, number]> = [[0, yTop], [0, 0]]
    for (let k = 0; k < n; k++) {
      const u0 = k * b + PIER / 2
      outline.push([u0, 0])
      outline.push(...pointed(u0, w, spring, rise, 4))
      outline.push([u0 + w, 0])
    }
    outline.push([L, 0], [L, yTop])
    p.slab(a, c, dir, outline, [], t0, t1, MARBLE)
    // capiteles dorados de palmera y basas en cada pilar
    const ua = Math.cos(dir)
    const uc = Math.sin(dir)
    const ta = -uc
    const tc = ua
    const tm = (t0 + t1) / 2
    for (let k = 0; k <= n; k++) {
      const u = k * b
      const ca = a + u * ua + tm * ta
      const cc = c + u * uc + tm * tc
      const half = k === 0 || k === n ? PIER / 4 : PIER / 2 + 0.12
      const hu = k === 0 ? [0, half] : k === n ? [-half, 0] : [-half, half]
      const qa = ca + ((hu[0] + hu[1]) / 2) * ua
      const qc = cc + ((hu[0] + hu[1]) / 2) * uc
      p.obox(qa, qc, dir, (hu[1] - hu[0]) / 2, Math.abs(t1 - t0) / 2 + 0.12, spring - 1.0, spring, GOLD)
    }
  }

  /** cornisa y merlones a lo largo de un muro (de (a, c) por `dir`, `L` m, grosor t0..t1) */
  const crest = (a: number, c: number, dir: number, L: number, t0: number, t1: number, y: number) => {
    const ua = Math.cos(dir)
    const uc = Math.sin(dir)
    const ta = -uc
    const tc = ua
    const tm = (t0 + t1) / 2
    p.obox(a + (L / 2) * ua + tm * ta, c + (L / 2) * uc + tm * tc, dir, L / 2 + 0.25, Math.abs(t1 - t0) / 2 + 0.25, y - 0.6, y, MARBLE)
    // merlones de punta (siluetas de hoja), cada 2,4 m
    const n = Math.max(1, Math.round(L / 2.4))
    const s = L / n
    const outline: Array<[number, number]> = [[0, y]]
    for (let k = 0; k < n; k++) {
      const u = k * s
      outline.push([u + 0.12 * s, y], [u + 0.2 * s, y + MERLON * 0.6], [u + 0.5 * s, y + MERLON], [u + 0.8 * s, y + MERLON * 0.6], [u + 0.88 * s, y])
    }
    outline.push([L, y])
    const tq = t0 + (t1 - t0) * 0.5
    p.slab(a, c, dir, outline, [], tq - 0.18, tq + 0.18, MARBLE)
  }

  /** cúpula: perfil algo peraltado y apuntado de radio R y alto H sobre y0 */
  const domeShape = (a: number, c: number, R: number, y0: number, H: number, n: number, steps: number, col: Color) => {
    const prof: Array<[number, number]> = [[R * 0.97, y0]]
    for (let k = 1; k <= steps; k++) {
      const t = (k / steps) * (Math.PI / 2)
      // un poco abombada por abajo (más ancha que el anillo) y con algo de punta arriba
      const r = R * Math.cos(t) * (1 + 0.07 * Math.sin(2 * t))
      const y = y0 + H * (Math.sin(t) * 0.94 + 0.06 * (k / steps) ** 3)
      prof.push([k === steps ? 0 : r, y])
    }
    p.lathe(a, c, prof, col, n)
  }

  /** remate dorado: vástago, bolas y media luna */
  const finial = (a: number, c: number, y0: number, h: number, n = 8) => {
    const s = h / 6
    p.lathe(a, c, [[0.32 * s, y0], [0.32 * s, y0 + s * 0.6], [0.7 * s, y0 + s * 1.1], [0.32 * s, y0 + s * 1.6], [0.22 * s, y0 + s * 2.4],
      [0.62 * s, y0 + s * 2.8], [0.62 * s, y0 + s * 3.4], [0.15 * s, y0 + s * 3.9], [0.15 * s, y0 + s * 4.6], [0.42 * s, y0 + s * 4.9], [0.08 * s, y0 + s * 5.3], [0, y0 + h]], GOLD, n)
  }

  /** tambor con ventanas de arco y cúpula encima, con remate (total hasta `top`) */
  const fullDome = (u: number, v: number, R: number, drumY: number, drumH: number, domeH: number, top: number, nWin: number, sides: number) => {
    const a = A(u)
    const c = C(v)
    const rd = R * 1.04
    p.cylinder(a, c, rd, drumY, drumY + drumH, MARBLE, sides, false)
    // anillo de cornisa sobre el tambor
    p.lathe(a, c, [[rd, drumY + drumH], [rd + 0.04 * R + 0.15, drumY + drumH], [rd + 0.04 * R + 0.15, drumY + drumH + 0.05 * R + 0.2], [R * 0.97, drumY + drumH + 0.05 * R + 0.2]], MARBLE, sides)
    // ventanas
    const ap = (Math.PI * 2) / sides
    const ww = Math.min(2 * rd * Math.sin(ap / 2) * 0.55, 2.2)
    for (let k = 0; k < nWin; k++) {
      const t = ((k + 0.5) / nWin) * Math.PI * 2
      // cara del polígono más cercana (cylinder() pone los vértices en (i+0.5)/n): la normal de la
      // cara i va a i·ap… se alinea con la ventana
      const fi = Math.round(t / ap - 0.0)
      const tf = fi * ap
      const apo = rd * Math.cos(ap / 2)
      const fa = a + apo * Math.cos(tf)
      const fc = c + apo * Math.sin(tf)
      window(fa, fc, tf + Math.PI / 2, -1, ww, drumY + drumH * 0.2, drumY + drumH * 0.85, GLASS)
    }
    const y0 = drumY + drumH + 0.05 * R + 0.2
    domeShape(a, c, R, y0, domeH, Math.max(12, sides), R > 8 ? 12 : 7, DOMEW)
    finial(a, c, y0 + domeH - 0.1, top - (y0 + domeH - 0.1), 8)
    solids.cyl(a, c, rd, drumY, drumY + drumH)
    solids.cyl(a, c, R * 0.85, y0, y0 + domeH * 0.8)
  }

  /** cúpula pequeña de galería sobre su tambor bajo */
  const smallDome = (u: number, v: number, y: number, R = 4.1) => {
    const a = A(u)
    const c = C(v)
    // tambor de 10 caras con una ventanita en cada otra cara (la normal de la cara k va a k·36°)
    const ap = Math.PI / 5
    p.cylinder(a, c, R * 1.06, y, y + 1.9, MARBLE, 10, false)
    for (let k = 0; k < 10; k += 2) {
      const t = k * ap
      const apo = R * 1.06 * Math.cos(ap / 2)
      window(a + apo * Math.cos(t), c + apo * Math.sin(t), t + Math.PI / 2, -1, 0.9, y + 0.35, y + 1.6, SHADOW)
    }
    domeShape(a, c, R, y + 1.9, R * 1.3, 10, 5, DOMEW)
    // remate dorado sencillo: vástago, bola y punta
    const yf = y + 1.9 + R * 1.3 - 0.05
    p.lathe(a, c, [[0.14, yf], [0.32, yf + 0.7], [0.3, yf + 1.1], [0.07, yf + 1.4], [0, yf + 2.6]], GOLD, 5)
    solids.cyl(a, c, R, y, y + 1.9 + R)
  }

  // ---------------------------------------------------------------- terraza, patio y estanques
  // terraza (la explanada está a ras: por debajo, un zócalo por si el relieve dibujado baja algo)
  box(-62, 212, -88, 121, -2, 0, TERRACE)
  // plaza del oeste con los dos estanques semicirculares (ya en el fundido: a su suelo)
  let gW = 0
  for (const [u, v] of [[-97, -6], [-62, -6], [-97, 43], [-62, 43], [-84, 18]] as Array<[number, number]>) gW = Math.min(gW, gAt(u, v))
  const yW = gAt(-84, 18)
  box(-97, -62, -6, 43, gW - 1.5, yW, TERRACE)
  // patio de mármol
  box(COURT.u0, COURT.u1, COURT.v0, COURT.v1, -0.02, 0.06, FLOOR)
  // dibujo floral del patio (sobre todo en una banda junto a los bordes): hojas y pétalos
  {
    const y = 0.1
    const leaf = (u: number, v: number, ang: number, len: number, wid: number, col: Color) => {
      const ca = Math.cos(ang)
      const sa = Math.sin(ang)
      const q = (x: number, w: number) => p.P(A(u + x * ca - w * sa), C(v + x * sa + w * ca), y)
      const ref = p.P(A(u), C(v), y - 1)
      p.quad(q(0, 0), q(len * 0.5, wid), q(len, 0), q(len * 0.5, -wid), col, ref)
    }
    let k = 0
    for (let u = COURT.u0 + 4; u < COURT.u1 - 3; u += 6.5) {
      for (let v = COURT.v0 + 4; v < COURT.v1 - 3; v += 6.5) {
        k++
        const edge = Math.min(u - COURT.u0, COURT.u1 - u, v - COURT.v0, COURT.v1 - v)
        // banda de flores de ~22 m junto a los bordes, y alguna suelta hacia el centro
        if (edge > 22 && hash(k * 3.1) > 0.12) continue
        const ju = u + (hash(k) - 0.5) * 4
        const jv = v + (hash(k + 0.3) - 0.5) * 4
        const rot = hash(k + 0.7) * Math.PI * 2
        // tallo con hojas
        for (let j = 0; j < 3; j++) leaf(ju, jv, rot + (j - 1) * 0.9, 3.2 + hash(k + j) * 1.6, 0.42, shade(LEAF, hash(k + j * 2) * 2 - 1))
        // flor de cinco pétalos
        const fu = ju + Math.cos(rot) * 1.2
        const fv = jv + Math.sin(rot) * 1.2
        const pc = hash(k + 0.9) > 0.5 ? PETAL : PETAL2
        for (let j = 0; j < 5; j++) leaf(fu, fv, rot + (j * Math.PI * 2) / 5, 1.3, 0.45, pc)
      }
    }
  }
  // estanques: lámina azul hundida con borde de mármol
  for (const ring of POOLS) {
    const y = ring[0][0] < -60 ? yW : 0
    p.prism(poly(ring), y - 0.25, y + 0.01, POOL, true)
    // borde (bordillo bajo alrededor)
    for (let i = 0; i < ring.length; i++) {
      const [u0, v0] = ring[i]
      const [u1, v1] = ring[(i + 1) % ring.length]
      const L = Math.hypot(u1 - u0, v1 - v0)
      if (L < 0.5) continue
      const dir = Math.atan2(v1 - v0, u1 - u0)
      p.obox(A((u0 + u1) / 2), C((v0 + v1) / 2), dir, L / 2 + 0.2, 0.25, y - 0.02, y + 0.22, MARBLE)
    }
  }

  // ---------------------------------------------------------------- sala de oración
  // cuerpo principal
  box(-43, 24, -56, 96, 0, HALL_TOP, MARBLE)
  sbox(-43, 24, -56, 96, 0, HALL_TOP)
  crest(A(-43), C(-56), DIR_V, 152, 0, -0.6, HALL_TOP)
  crest(A(-43), C(-56), DIR_U, 67, 0, 0.6, HALL_TOP)
  crest(A(-43), C(96), DIR_U, 67, 0, -0.6, HALL_TOP)
  // muro de la qibla (oeste): ventanas altas en dos filas
  for (let v = -50; v <= 90; v += 7) {
    if (v > 4 && v < 32) continue
    window(A(-43), C(v), DIR_V, 1, 2.4, 3.5, 10.5, GLASS)
    window(A(-43), C(v), DIR_V, 1, 2.4, 13, 20.5, GLASS)
  }
  // saliente de la qibla (el mihrab) con su cúpula de 50 m
  box(-56, -43, 7.7, 30.8, 0, 26, MARBLE)
  sbox(-56, -43, 7.7, 30.8, 0, 26)
  crest(A(-56), C(7.7), DIR_V, 23.1, 0, -0.6, 26)
  window(A(-56), C(19.25), DIR_V, 1, 6, 4, 19, RECESS)
  // galerías exteriores norte y sur de la sala (arcos hacia fuera)
  for (const [vo, vi, s] of [[-66, -56, 1], [106.5, 96, -1]] as Array<[number, number, number]>) {
    const t = s > 0 ? [0, 1.1] : [-1.1, 0]
    arcade(A(-43), C(vo), DIR_U, 67, s > 0 ? t[0] : -t[1], s > 0 ? t[1] : -t[0], GAL_TOP)
    box(-43, 24, Math.min(vo, vi), Math.max(vo, vi), GAL_TOP - 0.6, GAL_TOP, MARBLE)
    crest(A(-43), C(vo), DIR_U, 67, s > 0 ? 0 : -0.6, s > 0 ? 0.6 : 0, CORNICE)
    // sombra del fondo de la galería: el muro de la sala, más oscuro en su parte baja
    box(-43, 24, s > 0 ? -56.4 : 96, s > 0 ? -56 : 96.4, 0, GAL_TOP - 0.7, RECESS, false)
    sbox(-43, 24, Math.min(vo, vi), Math.max(vo, vi), SPRING, CORNICE)
  }
  // pabellones de las puertas norte y sur, con cúpula de 50 m
  for (const [v0, v1, out] of [[-73.7, -55, -1], [96, 109, 1]] as Array<[number, number, number]>) {
    box(-25, -2.5, v0, v1, 0, 28, MARBLE)
    sbox(-25, -2.5, v0, v1, 0, 28)
    const vf = out < 0 ? v0 : v1
    crest(A(-25), C(vf), DIR_U, 22.5, out < 0 ? 0 : -0.6, out < 0 ? 0.6 : 0, 28)
    window(A(-13.75), C(vf), DIR_U, out < 0 ? -1 : 1, 10, 0, 19, SHADOW)
    window(A(-13.75), C(vf), DIR_U, out < 0 ? -1 : 1, 3.2, 0, 7, GLASS)
  }
  // pórtico delante de la sala (hacia el patio), con su galería de arcos
  box(24, 45, -54.5, 91.4, GAL_TOP - 0.6, GAL_TOP, MARBLE)
  arcade(A(45), C(-54.5), DIR_V, 54.5, -1.1, 0, GAL_TOP)
  arcade(A(45), C(36), DIR_V, 55.4, -1.1, 0, GAL_TOP)
  crest(A(45), C(-54.5), DIR_V, 54.5, -0.6, 0, CORNICE)
  crest(A(45), C(36), DIR_V, 55.4, -0.6, 0, CORNICE)
  box(24, 24.4, -54.5, 91.4, 0, GAL_TOP - 0.7, RECESS, false)
  sbox(24, 45, -54.5, 91.4, SPRING, CORNICE)
  // portada de la sala: bloque alto con el gran arco hacia el patio
  box(22, 46.5, -1, 37, 0, 31, MARBLE)
  sbox(22, 46.5, -1, 37, 0, 31)
  crest(A(46.5), C(-1), DIR_V, 38, -0.6, 0, 31)
  window(A(46.5), C(18), DIR_V, -1, 15, 0, 25, RECESS)
  window(A(46.5), C(18), DIR_V, -1, 5.5, 0, 12, GLASS)
  for (const v of [3.2, 32.8]) window(A(46.5), C(v), DIR_V, -1, 3.2, 0, 9, SHADOW)
  // cúpulas de la sala
  // la central, sobre su base octogonal
  p.prism(poly(octagon(-14.4, 18.1, 21.5)), HALL_TOP, 40, MARBLE)
  solids.cyl(A(-14.4), C(18.1), 21, HALL_TOP, 40)
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) / 8) * Math.PI * 2
    const apo = 21.5 * Math.cos(Math.PI / 8)
    const fa = A(-14.4) + apo * Math.cos(t)
    const fc = C(18.1) + apo * Math.sin(t)
    window(fa, fc, t + Math.PI / 2, -1, 4.2, HALL_TOP + 2.5, 37.5, RECESS)
  }
  fullDome(-14.4, 18.1, 16.4, 40, 11, 24.5, 86, 24, 32)
  // las dos de 65 m a los lados
  for (const [u, v] of [[-11.8, -29.8], [-9.9, 62.3]] as Array<[number, number]>) {
    box(u - 13, u + 13, v - 13, v + 13, HALL_TOP, 29, MARBLE)
    sbox(u - 13, u + 13, v - 13, v + 13, HALL_TOP, 29)
    fullDome(u, v, 10.8, 29, 8.5, 16.5, 64, 16, 24)
  }
  // las de 50 m: pabellones norte y sur, qibla y entrada a la sala
  fullDome(-13.4, -63.4, 6.3, 28, 4.6, 9.2, 46, 10, 16)
  fullDome(-11.4, 96.5, 6.3, 28, 4.6, 9.2, 46, 10, 16)
  fullDome(-45, 18.3, 6.3, 26, 4.6, 9.2, 45, 10, 16)
  fullDome(30.1, 16.5, 7.0, 31, 4.2, 10.2, 50, 10, 16)
  // pequeñas sobre la azotea, en las esquinas de las grandes
  const roofDomes: Array<[number, number]> = [
    [-32.4, 0], [-32.4, 36.2], [3.6, 0], [3.6, 36.2],
    [-25.3, -43.3], [1.7, -43.3], [-25.3, -16.3], [1.7, -16.3],
    [-23.4, 48.8], [3.6, 48.8], [-23.4, 75.8], [3.6, 75.8],
    [-36, -45], [-36, 85], [12, -46], [12, 85],
  ]
  for (const [u, v] of roofDomes) smallDome(u, v, HALL_TOP, 3.6)

  // ---------------------------------------------------------------- galerías del patio
  // norte y sur: arcos hacia el patio y hacia los estanques
  for (const [vo, vi] of [[-66.2, -54.5], [106.5, 91.4]] as Array<[number, number]>) {
    const s = vi > vo ? 1 : -1
    const u0 = 45
    const L = 159 - u0
    arcade(A(u0), C(vo), DIR_U, L, s > 0 ? 0 : -1.1, s > 0 ? 1.1 : 0, GAL_TOP)
    arcade(A(u0), C(vi), DIR_U, L, s > 0 ? -1.1 : 0, s > 0 ? 0 : 1.1, GAL_TOP)
    box(u0, 159, Math.min(vo, vi), Math.max(vo, vi), GAL_TOP - 0.6, GAL_TOP, MARBLE)
    crest(A(u0), C(vo), DIR_U, L, s > 0 ? 0 : -0.6, s > 0 ? 0.6 : 0, CORNICE)
    crest(A(u0), C(vi), DIR_U, L, s > 0 ? -0.6 : 0, s > 0 ? 0 : 0.6, CORNICE)
    sbox(u0, 159, Math.min(vo, vi), Math.max(vo, vi), SPRING, CORNICE)
  }
  // este: dos tramos de galería entre los bloques de las esquinas y la puerta
  for (const [v0, v1] of [[-51.7, -6.3], [40.5, 84.4]] as Array<[number, number]>) {
    arcade(A(164.6), C(v0), DIR_V, v1 - v0, 0, 1.1, GAL_TOP)
    arcade(A(177.3), C(v0), DIR_V, v1 - v0, -1.1, 0, GAL_TOP)
    box(164.6, 177.3, v0, v1, GAL_TOP - 0.6, GAL_TOP, MARBLE)
    crest(A(164.6), C(v0), DIR_V, v1 - v0, 0, 0.6, CORNICE)
    crest(A(177.3), C(v0), DIR_V, v1 - v0, -0.6, 0, CORNICE)
    sbox(164.6, 177.3, v0, v1, SPRING, CORNICE)
  }
  // bloques de las esquinas del este (con ventanas, como torres bajas)
  for (const [v0, v1] of [[-74.8, -51.7], [84.4, 107.4]] as Array<[number, number]>) {
    box(159, 184, v0, v1, 0, 21, MARBLE)
    sbox(159, 184, v0, v1, 0, 21)
    crest(A(184), C(v0), DIR_V, v1 - v0, -0.6, 0, 21)
    crest(A(159), C(v0), DIR_V, v1 - v0, 0, 0.6, 21)
    const vo = v0 < 0 ? v0 : v1
    crest(A(159), C(vo), DIR_U, 25, v0 < 0 ? 0 : -0.6, v0 < 0 ? 0.6 : 0, 21)
    for (const v of [v0 + 5, (v0 + v1) / 2, v1 - 5]) {
      window(A(184), C(v), DIR_V, -1, 1.8, 4, 8, GLASS)
      window(A(184), C(v), DIR_V, -1, 1.8, 11, 16, GLASS)
    }
    for (const u of [165, 171.5, 178]) {
      window(A(u), C(vo), DIR_U, v0 < 0 ? -1 : 1, 1.8, 4, 8, GLASS)
      window(A(u), C(vo), DIR_U, v0 < 0 ? -1 : 1, 1.8, 11, 16, GLASS)
    }
  }
  // puerta principal (este): bloque alto con el gran arco a los dos lados y su cúpula
  box(164.6, 184, -6.3, 40.5, 0, 26, MARBLE)
  sbox(164.6, 184, -6.3, 40.5, 0, 26)
  crest(A(184), C(-6.3), DIR_V, 46.8, -0.6, 0, 26)
  crest(A(164.6), C(-6.3), DIR_V, 46.8, 0, 0.6, 26)
  window(A(184), C(17.1), DIR_V, -1, 12, 0, 20, RECESS)
  window(A(184), C(17.1), DIR_V, -1, 4.5, 0, 9, GLASS)
  window(A(164.6), C(17.1), DIR_V, 1, 12, 0, 20, RECESS)
  for (const v of [-1.5, 35.7]) {
    window(A(184), C(v), DIR_V, -1, 3, 0, 8, SHADOW)
    window(A(164.6), C(v), DIR_V, 1, 3, 0, 8, SHADOW)
  }
  fullDome(173.3, 15.5, 6.0, 26, 4.2, 8.8, 42, 10, 16)

  // cúpulas pequeñas de las galerías
  for (const [u, v] of SMALL_DOMES) smallDome(u, v, CORNICE)

  // ---------------------------------------------------------------- minaretes (107 m)
  for (const [u, v] of MINARETS) minaret(p, solids, A(u), C(v))

  for (let i = 1; i < p.pos.length; i += 3) p.pos[i] += FL
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y - FL, z) }
}

/** octógono (u, v) de radio r */
function octagon(u: number, v: number, r: number): Array<[number, number]> {
  const out: Array<[number, number]> = []
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) / 8) * Math.PI * 2
    out.push([u + r * Math.cos(t), v + r * Math.sin(t)])
  }
  return out
}

/**
 * Minarete de 107 m: fuste cuadrado de 9,2 m hasta 56 m (con balconcillos dorados), cuerpo
 * octogonal con hornacinas hasta 77 m, mocárabes y balcón; cilindro de celosía hasta 91 m, balcón;
 * templete de columnas, cupulín, bola dorada y remate.
 */
function minaret(p: Painter, solids: Solids, a: number, c: number): void {
  const half = 4.6
  p.box(a - half, a + half, c - half, c + half, -1, 56, MARBLE)
  // listeles y balconcillos dorados del fuste cuadrado
  for (const y of [20, 38, 55.4]) p.box(a - half - 0.2, a + half + 0.2, c - half - 0.2, c + half + 0.2, y - 0.6, y, MARBLE)
  for (const y of [24, 42]) {
    for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ca = a + da * (half + 0.5)
      const cc = c + dc * (half + 0.5)
      p.box(ca - (dc ? 0.9 : 0.5), ca + (dc ? 0.9 : 0.5), cc - (da ? 0.9 : 0.5), cc + (da ? 0.9 : 0.5), y, y + 1.1, GOLD)
    }
  }
  // hornacinas de arco en las caras del fuste (oscuras)
  for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const dir = Math.atan2(dc, da) + Math.PI / 2
    for (const [y0, y1] of [[44, 52], [26, 33]]) {
      const pts = pointedNiche(a + da * (half + 0.04), c + dc * (half + 0.04), dir, 1.4, y0, y1)
      quadFan(p, pts, RECESS, da, dc)
    }
  }
  // cuerpo octogonal con hornacinas y mocárabes (vuelo) arriba
  const oct = (r: number) => {
    const out: Array<[number, number]> = []
    for (let k = 0; k < 8; k++) {
      const t = ((k + 0.5) / 8) * Math.PI * 2
      out.push([a + r * Math.cos(t), c + r * Math.sin(t)])
    }
    return out
  }
  p.prism(oct(4.55), 56, 74, MARBLE)
  for (let k = 0; k < 8; k++) {
    // normal de la cara k del octógono (sus vértices van en (k + 0,5)/8)
    const tf = (k / 8) * Math.PI * 2
    const apo = 4.55 * Math.cos(Math.PI / 8) + 0.04
    const da = Math.cos(tf)
    const dc = Math.sin(tf)
    quadFan(p, pointedNiche(a + apo * da, c + apo * dc, tf + Math.PI / 2, 1.5, 61, 71), RECESS, da, dc)
  }
  p.frustum(oct(4.55), oct(5.5), 74, 77.5, MARBLE)
  p.prism(oct(5.5), 77.5, 78.3, MARBLE)
  // barandilla dorada del balcón
  p.lathe(a, c, [[5.45, 78.3], [5.45, 79.4], [5.3, 79.4], [5.3, 78.3]], GOLD, 16)
  // cilindro de celosía
  p.lathe(a, c, [[3.3, 78.3], [3.2, 88.5], [3.9, 90.2], [4.3, 90.9], [4.3, 91.4], [3.1, 91.4]], MARBLE, 16)
  p.lathe(a, c, [[4.25, 91.4], [4.25, 92.3], [4.1, 92.3], [4.1, 91.4]], GOLD, 16)
  // templete de columnas (fuste más estrecho y oscuro detrás de columnillas)
  p.cylinder(a, c, 1.9, 91.4, 96.2, SHADOW, 12, false)
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) / 8) * Math.PI * 2
    p.cylinder(a + 2.55 * Math.cos(t), c + 2.55 * Math.sin(t), 0.28, 91.4, 96.2, MARBLE, 6, false)
  }
  p.lathe(a, c, [[2.95, 96.2], [3.25, 96.9], [3.25, 97.5], [2.6, 97.5]], MARBLE, 16)
  p.lathe(a, c, [[3.2, 97.5], [3.2, 98.1], [3.05, 98.1], [3.05, 97.5]], GOLD, 16)
  // cupulín, bola dorada y remate
  p.lathe(a, c, [[2.5, 97.5], [2.5, 98.4], [2.1, 99.6], [1.3, 100.5], [0.5, 100.9], [0, 101.0]], MARBLE, 14)
  p.lathe(a, c, [[0.22, 100.8], [0.9, 101.4], [1.05, 102.4], [0.75, 103.2], [0.18, 103.5], [0.12, 105.5], [0.4, 105.9], [0.06, 106.6], [0, 107]], GOLD, 10)
  solids.box(a - half, a + half, c - half, c + half, -1, 78)
  solids.cyl(a, c, 3.4, 78, 101)
}

/** hornacina de arco apuntado en una cara: (a, c) en la cara, tangente `dir` */
function pointedNiche(a: number, c: number, dir: number, w: number, y0: number, y1: number): Array<[number, number, number]> {
  const ua = Math.cos(dir)
  const uc = Math.sin(dir)
  const rise = Math.min(w * 0.75, (y1 - y0) * 0.45)
  const arch = pointed(-w / 2, w, y1 - rise, rise, 4)
  const ring: Array<[number, number]> = [[-w / 2, y0], [w / 2, y0], ...arch.slice().reverse()]
  return ring.map(([u, y]) => [a + u * ua, c + u * uc, y])
}

/** abanico de triángulos mirando hacia (da, dc) */
function quadFan(p: Painter, pts: Array<[number, number, number]>, col: Color, da: number, dc: number): void {
  const ca = pts.reduce((s, q) => s + q[0], 0) / pts.length
  const cc = pts.reduce((s, q) => s + q[1], 0) / pts.length
  const cy = pts.reduce((s, q) => s + q[2], 0) / pts.length
  const ref = p.P(ca - da, cc - dc, cy)
  const P0 = p.P(...pts[0])
  for (let i = 1; i + 1 < pts.length; i++) p.quad(P0, p.P(...pts[i]), p.P(...pts[i + 1]), p.P(...pts[i + 1]), col, ref)
}

export const SHEIKH_ZAYED_MOSQUE: LandmarkDef = {
  id: 'mezquita-sheikh-zayed',
  lat: CENTRE[0],
  lon: CENTRE[1],
  // el eje a del modelo hacia el rumbo del eje u
  yaw: -AXIS,
  replaces: 0,
  // la huella de la relación, sus cúpulas y minaretes (todo dentro del contorno), con margen
  zone: (lat, lon) => {
    const [u, v] = uvOf(lat, lon)
    return u > -62 && u < 188 && v > -80 && v < 112
  },
  extent: 175,
  patch: mosquePatch(),
  build,
}
