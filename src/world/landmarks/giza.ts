// Necrópolis de Guiza: las pirámides de Keops, Kefrén y Micerino con sus pirámides de las reinas, y
// la Gran Esfinge en su foso excavado.
//
// PLANTAS Y CENTROS (OpenStreetMap). Keops: vía 4420397 (building, tomb=pyramid, height 138,8): lados
// de 224–228 m (el núcleo escalonado, sin el revestimiento) a −0,2°…−0,4° de los puntos cardinales;
// centro de las cuatro esquinas 29,979162 N, 31,134213 E. Kefrén: vía 4420396, lados de 209,6 m a
// −0,22°; centro 29,975990, 31,130737. Micerino: vía 4420398, 98,5 m norte–sur × 95 m este–oeste a
// 0,25°; centro 29,972510, 31,128261. La orientación es casi exacta (Keops: −3′ 6″ según en.wikipedia):
// el modelo va sin giro. Las pirámides de las reinas y la Esfinge, de las huellas de las teselas
// vectoriales que dibuja el juego (OpenFreeMap): G1-a, G1-b y G1-c en fila norte–sur a ~190 m al este
// del centro de Keops (44–46 m de lado, 30–31 m de alto en OSM); G3-a, G3-b y G3-c en fila este–oeste
// a ~98 m al sur del centro de Micerino (35, 31 y 30 m en OSM; tres partes de 22 m); la Esfinge en
// cuatro building:part (cuerpo de 11 m, cabeza de 11 a 20 m, garras de 4 m y el contorno de 75 × 19 m)
// orientada exactamente este–oeste, con la cabeza a 6,5 m al este del centro y las garras hasta +32 m.
//
// MEDIDAS (en.wikipedia). Keops («Great Pyramid of Giza»): 230,33 m de lado con el revestimiento,
// 146,6 m de alto en origen y 138,5 m hoy, sin el piramidión; pendiente 51°50′40″; 203 hiladas, de
// 1,49 m la de abajo a ~0,5–0,6 m las de arriba. Kefrén («Pyramid of Khafre»): 215,25 m, 143,5 m en
// origen y 136,4 m hoy, 53°10′; conserva el revestimiento de caliza de Tura en lo alto (en la foto
// «Egypt.Giza.Sphinx.02.jpg», de frente, la cuarta parte de arriba: desde ~100 m); se asienta 10 m más
// alta que Keops. Micerino («Pyramid of Menkaure»): 102,2 × 104,6 m, 65,5 m en origen y 61 m hoy,
// 51°20′25″; quedan hiladas del revestimiento de granito rojo abajo y la brecha de 1196 en la cara
// norte (a ~20 m: «Air view of pyramids.png»). G3-a, pirámide verdadera de 84 codos (44 m), 52°15′,
// 25,4 m hoy; G3-b y G3-c, escalonadas de cuatro cuerpos (la c, muy gastada). Esfinge («Great Sphinx
// of Giza»): 73 m de la cola a las garras, 19 m de ancho en las ancas traseras, 20 m del suelo a lo
// alto de la cabeza, mirando al este; la Estela del Sueño entre las garras. El cuerpo con las capas
// de la roca a bandas (las blandas, más comidas), la cabeza con el nemes, la cara de 4,1 m y la nariz
// perdida, las garras forradas de sillares; el foso: muro de roca al oeste (detrás de la cola, ~11 m),
// al norte (ancho) y al sur (estrecho, junto a la calzada de Kefrén), abierto al este hacia el templo
// de la Esfinge (ortofoto del juego y «Great_Sphinx_of_Giza_-_20080716a.jpg»).
// Fotos de referencia (Commons): «All Gizah Pyramids.jpg» (las tres desde el suroeste, con las reinas
// de Micerino), «Kheops-Pyramid.jpg», «Egypt.Giza.Sphinx.02.jpg», «Egypt.Giza.Menkaure.01.jpg».
//
// HILADAS. Escalones de verdad de medio metro salían con aguas en la sombra del sol: las caras son
// planas, en filas de una hilada (o de un sillar de revestimiento) con color por vértice oscuro abajo
// y claro arriba (la sombra del vuelo de cada escalón) y sillares de tono distinto en cada fila.
//
// RELIEVE. El relieve mundial (Terrarium, ~30 m, del SRTM) trae cada pirámide como un bulto romo y
// desplazado (Keops, de 106 m sobre una meseta a 61 m, corrido ~40 m al sureste; Kefrén, de 124 m sobre
// 70 m) con hoyos de sombra de radar alrededor: los parches (`patch`) dejan la base de cada pirámide en
// una explanada horizontal (Keops 61 m, con sus reinas; Kefrén 70 m —10 m más alta, como la real—;
// Micerino 71 m y cada reina a la cota de su sitio, la meseta baja hacia el este) con un fundido
// alrededor, y el foso de la Esfinge a 20,5 m. El modelo calcula el suelo con el mismo parche; el suelo
// del centro en absoluto sale de la media del relieve en un anillo de referencia medida aparte con las
// mismas teselas (z15) y el mismo muestreo bilineal que HeightSource.

import { Color, Vector3, type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'
import type { TerrainPatch } from '../Runways.ts'

// ---------------------------------------------------------------------------
// Comunes: ruido, cuadriláteros con color por vértice, parches de explanadas
// ---------------------------------------------------------------------------

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

/** ruido suave (−1..1) en dos dimensiones */
function noise2(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const h = (i: number, j: number) => hash(i * 157.1 + j * 311.7 + seed * 71.3) * 2 - 1
  const a = h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx
  const b = h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx
  return a * (1 - sy) + b * sy
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t))
const smooth = (t: number) => t * t * (3 - 2 * t)

const _e1 = new Vector3()
const _e2 = new Vector3()
const _n = new Vector3()

/**
 * Cuadrilátero A-B-C-D con un color en cada vértice; la cara mira hacia `out` (un vector) o, si se da
 * `inside` (un punto), hacia fuera de él.
 */
function quad4(p: Painter, A: Vector3, B: Vector3, C: Vector3, D: Vector3, cA: Color, cB: Color, cC: Color, cD: Color, dir: { out?: Vector3; inside?: Vector3 }): void {
  _e1.subVectors(B, A)
  _e2.subVectors(D, A)
  _n.crossVectors(_e1, _e2)
  if (_n.lengthSq() < 1e-12) {
    _e1.subVectors(C, A)
    _n.crossVectors(_e1, _e2)
    if (_n.lengthSq() < 1e-12) {
      _e2.subVectors(C, B)
      _e1.subVectors(B, A)
      _n.crossVectors(_e1, _e2)
    }
  }
  const s = dir.out ? _n.dot(dir.out) : _n.dot(_e1.subVectors(A, dir.inside!))
  const put = (v: Vector3, c: Color) => {
    p.pos.push(v.x, v.y, v.z)
    p.col.push(c.r, c.g, c.b)
  }
  if (s < 0) {
    put(A, cA), put(D, cD), put(C, cC)
    put(A, cA), put(C, cC), put(B, cB)
  } else {
    put(A, cA), put(B, cB), put(C, cC)
    put(A, cA), put(C, cC), put(D, cD)
  }
}

const M_LAT = 110574
const mLon = (lat: number) => 111320 * Math.cos((lat * Math.PI) / 180)

/** Explanada: rectángulo (a = norte, c = este, m desde el centro del monumento) a una cota fija, con fundido por fuera. */
interface Platform {
  a0: number
  a1: number
  c0: number
  c1: number
  /** cota absoluta (m, la del relieve) */
  level: number
  /** fundido por fuera (m); `fadeE`, el del lado este si es distinto */
  fade: number
  fadeE?: number
}

/** relieve corregido por las explanadas (en orden: la última manda dentro de la suya) */
function platformsApply(pl: Platform[], a: number, c: number, h: number): number {
  for (const q of pl) {
    const fE = q.fadeE ?? q.fade
    const t = Math.max((a - q.a1) / q.fade, (q.a0 - a) / q.fade, (c - q.c1) / fE, (q.c0 - c) / q.fade, 0)
    if (t >= 1) continue
    const w = smooth(1 - t)
    h -= w * (h - q.level)
  }
  return h
}

function plateauPatch(key: string, lat: number, lon: number, pl: Platform[]): TerrainPatch {
  let n = -Infinity
  let s = Infinity
  let e = -Infinity
  let w = Infinity
  for (const q of pl) {
    n = Math.max(n, q.a1 + q.fade + 2)
    s = Math.min(s, q.a0 - q.fade - 2)
    e = Math.max(e, q.c1 + (q.fadeE ?? q.fade) + 2)
    w = Math.min(w, q.c0 - q.fade - 2)
  }
  const ml = mLon(lat)
  return {
    key,
    south: lat + s / M_LAT,
    north: lat + n / M_LAT,
    west: lon + w / ml,
    east: lon + e / ml,
    maxCell: 40,
    apply(la: number, lo: number, h: number): number {
      return platformsApply(pl, (la - lat) * M_LAT, (lo - lon) * ml, h)
    },
  }
}

/** Anillo de referencia: media del relieve (absoluta) a `r` m del centro, en 24 puntos; y el relieve del centro, por si no hay datos. */
interface RefRing {
  r: number
  mean: number
  center: number
}

/** Cota absoluta del suelo del centro (el 0 del modelo) a partir del anillo de referencia. */
function centerAbs(ground: GroundFn, ref: RefRing): number {
  let s = 0
  let n = 0
  for (let k = 0; k < 24; k++) {
    const t = (2 * Math.PI * k) / 24
    const g = ground(ref.r * Math.cos(t), ref.r * Math.sin(t))
    if (g === null) continue
    s += g
    n++
  }
  return n >= 12 ? ref.mean - s / n : ref.center
}

/** suelo del modelo (m sobre el 0 del centro) con las explanadas aplicadas */
function patchedGround(ground: GroundFn, pl: Platform[], G: number): (a: number, c: number) => number {
  return (a, c) => platformsApply(pl, a, c, (ground(a, c) ?? 0) + G) - G
}

// ---------------------------------------------------------------------------
// Caras de pirámide en hiladas
// ---------------------------------------------------------------------------

interface FaceOpts {
  /** centro (a, c) y semilados en la base */
  ca: number
  cc: number
  ha: number
  hc: number
  /** lo que entra cada cara por metro de altura (1 / tangente de la pendiente) */
  run: number
  /** cota (modelo) de la base; las alturas h van sobre ella */
  base: number
  /** desde (negativo: por debajo del suelo) y hasta qué altura */
  hBot: number
  hTop: number
  /** alto de la hilada a la altura h */
  course: (h: number) => number
  /** ancho aproximado de cada sillar de color (m) */
  colW: number
  seed: number
  /** contraste de la sombra de cada escalón (oscuro abajo, claro arriba) */
  contrast: number
  /** tono de la cara f (0 norte, 1 este, 2 sur, 3 oeste) en u (m desde el centro de la cara, hacia el este en la norte) y h */
  tone: (f: number, u: number, h: number) => Color
  /** variación del tono de un sillar a otro y de una hilada a otra */
  mottle: number
  /** tapa arriba */
  top?: Color
}

const FN: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/** distancia del centro a la cara f a la altura h, y medio largo de la cara */
function faceDims(o: FaceOpts, f: number, h: number): [number, number] {
  const ha = o.ha - o.run * h
  const hc = o.hc - o.run * h
  return f % 2 === 0 ? [ha, hc] : [hc, ha]
}

/** punto de la cara f en (u, h), separado `off` m hacia fuera en horizontal */
function facePoint(p: Painter, o: FaceOpts, f: number, u: number, h: number, off = 0): Vector3 {
  const [na, nc] = FN[f]
  const ta = -nc
  const tc = na
  const [d] = faceDims(o, f, h)
  return p.P(o.ca + na * (d + off) + ta * u, o.cc + nc * (d + off) + tc * u, o.base + h)
}

function pyramidFaces(p: Painter, o: FaceOpts): void {
  const inside = p.P(o.ca, o.cc, o.base + o.hTop * 0.3)
  for (let f = 0; f < 4; f++) {
    let h = o.hBot
    let k = 0
    while (h < o.hTop - 1e-6) {
      const ch = o.course(Math.max(0, h))
      let h2 = Math.min(o.hTop, h + ch)
      if (o.hTop - h2 < 0.35 * ch) h2 = o.hTop
      const [, L0] = faceDims(o, f, h)
      const [, L1] = faceDims(o, f, h2)
      const n = Math.max(1, Math.round((L0 + L1) / o.colW))
      const split: number[] = [0]
      for (let j = 1; j < n; j++) split.push((j + (hash(o.seed * 13 + f * 7919 + k * 131 + j) - 0.5) * 0.7) / n)
      split.push(1)
      const rowTone = (hash(o.seed * 7 + f * 3301 + k * 17.7) - 0.5) * o.mottle
      for (let j = 0; j < n; j++) {
        const s0 = split[j]
        const s1 = split[j + 1]
        const um = (-1 + s0 + s1) * ((L0 + L1) / 2)
        const base = o.tone(f, um, (h + h2) / 2)
        const t = shade(base, rowTone + (hash(o.seed * 3 + f * 911 + k * 37 + j * 5.3) - 0.5) * o.mottle)
        const lo = shade(t, -o.contrast)
        const hi = shade(t, o.contrast * 0.6)
        const A = facePoint(p, o, f, -L0 + 2 * L0 * s0, h)
        const B = facePoint(p, o, f, -L0 + 2 * L0 * s1, h)
        const C = facePoint(p, o, f, -L1 + 2 * L1 * s1, h2)
        const D = facePoint(p, o, f, -L1 + 2 * L1 * s0, h2)
        quad4(p, A, B, C, D, lo, lo, hi, hi, { inside })
      }
      h = h2
      k++
    }
  }
  if (o.top) {
    const ha = o.ha - o.run * o.hTop
    const hc = o.hc - o.run * o.hTop
    p.box(o.ca - ha, o.ca + ha, o.cc - hc, o.cc + hc, o.base + o.hTop - 0.4, o.base + o.hTop, o.top)
  }
}

/** mancha plana sobre una cara (puerta, brecha…), `off` m por fuera: de u0–u1 a la altura h0 a u2–u3 a h1 */
function decalQ(p: Painter, o: FaceOpts, f: number, u0: number, u1: number, h0: number, u2: number, u3: number, h1: number, off: number, col: Color): void {
  const inside = p.P(o.ca, o.cc, o.base + (h0 + h1) / 2)
  quad4(p, facePoint(p, o, f, u0, h0, off), facePoint(p, o, f, u1, h0, off), facePoint(p, o, f, u3, h1, off), facePoint(p, o, f, u2, h1, off), col, col, col, col, { inside })
}

function decal(p: Painter, o: FaceOpts, f: number, u0: number, u1: number, h0: number, h1: number, off: number, col: Color, skew = 0): void {
  decalQ(p, o, f, u0, u1, h0, u0 + skew, u1 + skew, h1, off, col)
}

/** choques: rebanadas de la pirámide */
function pyramidSolids(solids: Solids, o: FaceOpts, n = 12): void {
  for (let i = 0; i < n; i++) {
    const h0 = (o.hTop * i) / n
    const h1 = (o.hTop * (i + 1)) / n
    const hm = (h0 + h1) / 2
    solids.obox(o.ca, o.cc, 0, o.ha - o.run * hm, o.hc - o.run * hm, o.base + (i === 0 ? o.hBot - 20 : h0), o.base + h1)
  }
}

/**
 * Pirámide escalonada o arruinada (reinas): cuerpos de talud empinado con su terraza, cada uno con
 * sus hiladas. `tiers`: [alto, lo que entra la terraza al pie del cuerpo siguiente].
 */
function steppedPyramid(
  p: Painter,
  solids: Solids,
  o: { a: number; c: number; ha: number; hc: number; base: number; run: number; tiers: Array<[number, number]>; stone: Color; seed: number; tone?: (f: number, u: number, h: number) => Color },
): void {
  let y = 0
  let ha = o.ha
  let hc = o.hc
  for (let k = 0; k < o.tiers.length; k++) {
    const [th, step] = o.tiers[k]
    const last = k === o.tiers.length - 1
    const opts: FaceOpts = {
      ca: o.a,
      cc: o.c,
      ha: ha + o.run * y,
      hc: hc + o.run * y,
      run: o.run,
      base: o.base,
      hBot: k === 0 ? -1.5 : y,
      hTop: y + th,
      course: () => 0.75,
      colW: 2.6,
      seed: o.seed * 10 + k,
      contrast: 0.7,
      mottle: 1.0,
      tone: o.tone ?? (() => o.stone),
      top: shade(o.stone, 0.6 + (last ? 0 : 0.3)),
    }
    pyramidFaces(p, opts)
    solids.obox(o.a, o.c, 0, ha, hc, o.base + (k === 0 ? -20 : y), o.base + y + th)
    ha -= o.run * th + step
    hc -= o.run * th + step
    y += th
  }
  // lo alto, roto: un montón de sillares
  const r = Math.min(ha, hc)
  if (r > 0.6) {
    p.spire(
      [[o.a - ha * 0.8, o.c - hc * 0.7], [o.a + ha * 0.7, o.c - hc * 0.8], [o.a + ha * 0.8, o.c + hc * 0.75], [o.a - ha * 0.75, o.c + hc * 0.8]],
      o.base + y - 0.2,
      o.base + y + Math.min(2.5, r * 0.8),
      shade(o.stone, 0.2),
      o.a + ha * 0.15,
      o.c - hc * 0.1,
    )
  }
}

// ---------------------------------------------------------------------------
// Keops y sus reinas
// ---------------------------------------------------------------------------

const KH_LAT = 29.979162
const KH_LON = 31.134213
const KH_REF: RefRing = { r: 120, mean: 74.321, center: 106.56 }
/** la explanada de Keops y de las tres reinas (al este) */
const KH_PLAT: Platform[] = [{ a0: -172, a1: 156, c0: -158, c1: 228, level: 61, fade: 50 }]

const KH_STONE = rgb(0xc8b594)
const KH_DARK = rgb(0x4d4337)
const KH_QUEEN = rgb(0xc2af90)

// núcleo escalonado de 227 m (230,33 m con el revestimiento perdido), 51°50′40″, 138,5 m
const KH_HALF = 113.5
const KH_RUN = 1 / Math.tan((51.844 * Math.PI) / 180)
const KH_H = 138.5

function buildKhufu(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = centerAbs(ground, KH_REF)
  const base = 61 - G
  const o: FaceOpts = {
    ca: 0,
    cc: 0,
    ha: KH_HALF,
    hc: KH_HALF,
    run: KH_RUN,
    base,
    hBot: -1.5,
    hTop: KH_H,
    // 1,49 m la de abajo, ~0,55 m arriba (203 hiladas)
    course: (h) => Math.max(0.56, 1.45 - 1.4 * (h / KH_H)),
    colW: 9,
    seed: 1,
    contrast: 1.0,
    mottle: 0.9,
    tone: (f, u, h) => {
      // manchas grandes de desgaste y la parte de abajo algo más sucia
      const n = noise2(u / 26 + f * 9.1, h / 17, 3) * 0.9 + noise2(u / 9 + f * 3.3, h / 6, 5) * 0.4
      return shade(KH_STONE, n - (h < 8 ? 0.6 * (1 - h / 8) : 0))
    },
    top: shade(KH_STONE, 0.5),
  }
  pyramidFaces(p, o)
  pyramidSolids(solids, o, 14)
  // cara norte: la entrada original (a 17 m, 7,3 m al este del eje) con sus dovelas en chevron, y
  // debajo el boquete de al-Mamún
  decal(p, o, 0, 5.6, 9.0, 15.6, 18.4, 0.25, KH_DARK)
  const lintel = shade(KH_STONE, 1.4)
  decalQ(p, o, 0, 4.4, 10.2, 18.4, 6.6, 8.0, 21.6, 0.3, lintel)
  decal(p, o, 0, -0.6, 3.2, 5.4, 8.6, 0.25, KH_DARK, 0.3)
  // en lo alto, el mástil que marca la altura original (Gill, 1874)
  const yt = base + KH_H
  p.beam([0, 0, yt - 0.2], [0, 0, yt + 8.1], 0.28, 0.28, rgb(0x4a4540))
  p.beam([-1.1, -0.9, yt], [0, 0, yt + 6.2], 0.12, 0.12, rgb(0x4a4540))
  p.beam([1.0, -0.9, yt], [0, 0, yt + 6.2], 0.12, 0.12, rgb(0x4a4540))
  p.beam([0, 1.2, yt], [0, 0, yt + 6.2], 0.12, 0.12, rgb(0x4a4540))
  // unos sillares sueltos en la cima
  for (let k = 0; k < 6; k++) {
    const a = (hash(k * 3.1) - 0.5) * 6.5
    const c = (hash(k * 5.7 + 1) - 0.5) * 6.5
    p.box(a - 0.7, a + 0.7, c - 0.6, c + 0.6, yt - 0.1, yt + 0.6 + hash(k) * 0.4, shade(KH_STONE, 0.3 + hash(k * 2.3)))
  }
  // reinas G1-a, G1-b, G1-c: pirámides escalonadas arruinadas
  const queens: Array<[number, number, number, number]> = [
    // a, c, semilado, alto
    [-32.6, 192.6, 22.0, 21],
    [-90.9, 193.0, 23.2, 22.5],
    [-142.1, 192.1, 23.4, 24],
  ]
  queens.forEach(([a, c, half, h], i) => {
    const n = 5
    const tiers: Array<[number, number]> = []
    for (let k = 0; k < n; k++) tiers.push([(h / n) * (1.15 - 0.08 * k), 1.5 + hash(i * 7 + k) * 1.2])
    steppedPyramid(p, solids, {
      a,
      c,
      ha: half,
      hc: half,
      base,
      run: 0.42,
      tiers,
      stone: KH_QUEEN,
      seed: 20 + i,
      tone: (f, u, hh) => shade(KH_QUEEN, noise2(u / 7 + f * 4, hh / 5, 30 + i) * 0.9),
    })
  })
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

function inKhufu(lat: number, lon: number): boolean {
  const a = (lat - KH_LAT) * M_LAT
  const c = (lon - KH_LON) * mLon(KH_LAT)
  return (Math.abs(a) < 122 && Math.abs(c) < 122) || (c > 165 && c < 221 && a > -172 && a < -5)
}

export const KHUFU_PYRAMID: LandmarkDef = {
  id: 'giza-keops',
  lat: KH_LAT,
  lon: KH_LON,
  yaw: 0,
  replaces: 0,
  zone: inKhufu,
  extent: 280,
  patch: plateauPatch('landmark:giza:keops', KH_LAT, KH_LON, KH_PLAT),
  build: buildKhufu,
}

// ---------------------------------------------------------------------------
// Kefrén
// ---------------------------------------------------------------------------

const KF_LAT = 29.97599
const KF_LON = 31.130737
const KF_REF: RefRing = { r: 120, mean: 80.892, center: 117.875 }
const KF_PLAT: Platform[] = [{ a0: -150, a1: 150, c0: -150, c1: 155, level: 70, fade: 45 }]

const KF_STONE = rgb(0xc0ad91)
const KF_CASING = rgb(0xe2d9c5)

// 215,25 m con el revestimiento, 53°10′, 136,4 m; revestimiento desde ~100 m; el núcleo, 1,3 m más dentro
const KF_HALF = 107.6
const KF_RUN = 1 / Math.tan((53.167 * Math.PI) / 180)
const KF_H = 136.4
const KF_CAS = 100
const KF_THICK = 1.3

function buildKhafre(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = centerAbs(ground, KF_REF)
  const base = 70 - G
  const core: FaceOpts = {
    ca: 0,
    cc: 0,
    ha: KF_HALF - KF_THICK,
    hc: KF_HALF - KF_THICK,
    run: KF_RUN,
    base,
    hBot: -1.5,
    hTop: KF_CAS,
    course: (h) => Math.max(0.6, 1.25 - 0.6 * (h / KF_CAS)),
    colW: 8,
    seed: 2,
    contrast: 1.0,
    mottle: 0.9,
    tone: (f, u, h) => {
      const n = noise2(u / 24 + f * 7.7, h / 15, 8) * 0.8 + noise2(u / 8 + f * 2.1, h / 5, 9) * 0.4
      // la hilada de abajo, de granito rosa, y restos del revestimiento al pie
      if (h < 1.2) return shade(rgb(0xa58a7a), n)
      return shade(KF_STONE, n - (h < 6 ? 0.5 * (1 - h / 6) : 0))
    },
  }
  pyramidFaces(p, core)
  // revestimiento liso de lo alto: sillares grandes, poco contraste; el borde de abajo, roto
  const cas: FaceOpts = {
    ca: 0,
    cc: 0,
    ha: KF_HALF,
    hc: KF_HALF,
    run: KF_RUN,
    base,
    hBot: KF_CAS,
    hTop: KF_H,
    course: () => 1.6,
    colW: 4,
    seed: 3,
    contrast: 0.25,
    mottle: 0.5,
    tone: (f, u, h) => {
      const L = KF_HALF - KF_RUN * h
      const edge = KF_CAS + 1.5 + 7 * (noise2(u / 7 + f * 5, 0.5, 12) * 0.5 + 0.5) + 4 * hash(Math.floor(u / 4) + f * 97) + 3 * (1 - Math.abs(u) / Math.max(1, L))
      if (h < edge) return shade(KF_STONE, 0.6 + noise2(u / 3, h, 13) * 0.6)
      return shade(KF_CASING, noise2(u / 14 + f * 3, h / 9, 14) * 0.5 - (h < edge + 6 ? 0.35 : 0))
    },
    top: shade(KF_CASING, 0.2),
  }
  pyramidFaces(p, cas)
  // repisa: la cara de abajo del revestimiento, sobre el núcleo
  const yc = base + KF_CAS
  const hi = KF_HALF - KF_RUN * KF_CAS
  const lo = hi - KF_THICK
  const P = p.P
  const ref = P(0, 0, yc - 5)
  const dk = shade(KF_STONE, -1.2)
  const C: Array<[number, number]> = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  for (let i = 0; i < 4; i++) {
    const [a0, c0] = C[i]
    const [a1, c1] = C[(i + 1) % 4]
    p.quad(P(a0 * hi, c0 * hi, yc), P(a1 * hi, c1 * hi, yc), P(a1 * lo, c1 * lo, yc), P(a0 * lo, c0 * lo, yc), dk, ref)
  }
  pyramidSolids(solids, { ...cas, hBot: -1.5, hTop: KF_H }, 14)
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

function inKhafre(lat: number, lon: number): boolean {
  const a = (lat - KF_LAT) * M_LAT
  const c = (lon - KF_LON) * mLon(KF_LAT)
  return Math.abs(a) < 115 && Math.abs(c) < 115
}

export const KHAFRE_PYRAMID: LandmarkDef = {
  id: 'giza-kefren',
  lat: KF_LAT,
  lon: KF_LON,
  yaw: 0,
  replaces: 0,
  zone: inKhafre,
  extent: 160,
  patch: plateauPatch('landmark:giza:kefren', KF_LAT, KF_LON, KF_PLAT),
  build: buildKhafre,
}

// ---------------------------------------------------------------------------
// Micerino y sus reinas
// ---------------------------------------------------------------------------

const MK_LAT = 29.97251
const MK_LON = 31.128261
const MK_REF: RefRing = { r: 120, mean: 69.36, center: 72.883 }
/** reinas: a, c, semilado, cota de su explanada */
const MK_QUEENS: Array<[number, number, number, number]> = [
  [-97.8, 4.3, 20.5, 64],
  [-97.0, -43.4, 15.6, 67],
  [-99.0, -88.7, 15.3, 69.5],
]
const MK_PLAT: Platform[] = [
  { a0: -68, a1: 70, c0: -70, c1: 70, level: 71, fade: 40 },
  ...MK_QUEENS.map(([a, c, h, level]): Platform => ({ a0: a - h - 5, a1: a + h + 5, c0: c - h - 5, c1: c + h + 5, level, fade: 14 })),
]

const MK_STONE = rgb(0xc3b094)
const MK_GRANITE = rgb(0xa58f82)
const MK_DARK = shade(rgb(0xc3b094), -2.2)
const MK_QUEEN = rgb(0xc2af90)

// 104,6 (norte–sur) × 102,2 m, 51°20′25″, 61 m hoy
const MK_HA = 52.3
const MK_HC = 51.1
const MK_RUN = 1 / Math.tan((51.34 * Math.PI) / 180)
const MK_H = 61

function buildMenkaure(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = centerAbs(ground, MK_REF)
  const base = 71 - G
  const o: FaceOpts = {
    ca: 0,
    cc: 0,
    ha: MK_HA,
    hc: MK_HC,
    run: MK_RUN,
    base,
    hBot: -1.5,
    hTop: MK_H,
    course: (h) => Math.max(0.6, 1.1 - 0.5 * (h / MK_H)),
    colW: 6,
    seed: 4,
    contrast: 1.0,
    mottle: 0.9,
    tone: (f, u, h) => {
      const n = noise2(u / 16 + f * 6.1, h / 10, 21) * 0.8 + noise2(u / 5 + f * 2.7, h / 4, 22) * 0.4
      // restos del revestimiento de granito abajo (más en las caras norte y este) y escombros al pie
      const g = (f <= 1 ? 4.5 : 1.5) + 3 * noise2(u / 9 + f * 3, 0.3, 23)
      const k = clamp01((g - h) / 1.5) * clamp01(noise2(u / 6 + f * 7, h / 3, 24) + 0.6)
      return shade(MK_STONE.clone().lerp(MK_GRANITE, k * 0.8), n - (h < 5 ? 0.3 : 0))
    },
    top: shade(MK_STONE, 0.5),
  }
  pyramidFaces(p, o)
  pyramidSolids(solids, o, 10)
  // la brecha de la cara norte (1196): un tajo oscuro y estrecho de ~8 a ~30 m, algo al oeste del eje
  decalQ(p, o, 0, -5.4, -1.0, 9, -4.9, -2.1, 19, 0.3, MK_DARK)
  decalQ(p, o, 0, -4.9, -2.1, 19, -4.1, -3.5, 25, 0.3, shade(MK_DARK, 1.0))
  // reinas: G3-a pirámide verdadera (52°15′, 25,4 m), G3-b y G3-c escalonadas de cuatro cuerpos
  const pg = patchedGround(ground, MK_PLAT, G)
  MK_QUEENS.forEach(([a, c, half], i) => {
    const qb = pg(a, c)
    if (i === 0) {
      const q: FaceOpts = {
        ca: a,
        cc: c,
        ha: half,
        hc: half,
        run: 1 / Math.tan((52.25 * Math.PI) / 180),
        base: qb,
        hBot: -1.5,
        hTop: 24.6,
        course: () => 0.8,
        colW: 3,
        seed: 40,
        contrast: 0.9,
        mottle: 1.1,
        tone: (f, u, h) => shade(MK_QUEEN, noise2(u / 6 + f * 4, h / 5, 41) * 0.9 - (h < 3 ? 0.5 : 0)),
        top: shade(MK_QUEEN, 0.4),
      }
      pyramidFaces(p, q)
      pyramidSolids(solids, q, 5)
    } else {
      const tiers: Array<[number, number]> = i === 1 ? [[5, 1.8], [4.6, 1.7], [4.4, 1.6], [4.2, 0]] : [[4.8, 1.8], [4.4, 1.7], [4.2, 1.6], [2.2, 0]]
      steppedPyramid(p, solids, {
        a,
        c,
        ha: half,
        hc: half,
        base: qb,
        run: 0.3,
        tiers,
        stone: MK_QUEEN,
        seed: 41 + i,
        tone: (f, u, hh) => shade(MK_QUEEN, 0.6 + noise2(u / 5 + f * 4, hh / 4, 50 + i) * 0.8),
      })
    }
  })
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

function inMenkaure(lat: number, lon: number): boolean {
  const a = (lat - MK_LAT) * M_LAT
  const c = (lon - MK_LON) * mLon(MK_LAT)
  return (Math.abs(a) < 58 && Math.abs(c) < 58) || (a > -125 && a < -74 && c > -110 && c < 27)
}

export const MENKAURE_PYRAMID: LandmarkDef = {
  id: 'giza-micerino',
  lat: MK_LAT,
  lon: MK_LON,
  yaw: 0,
  replaces: 0,
  zone: inMenkaure,
  extent: 160,
  patch: plateauPatch('landmark:giza:micerino', MK_LAT, MK_LON, MK_PLAT),
  build: buildMenkaure,
}

// ---------------------------------------------------------------------------
// La Gran Esfinge
// ---------------------------------------------------------------------------

/** eje del cuerpo (las building:part de OSM) */
const SX_LAT = 29.9752815
const SX_LON = 31.13765
const SX_REF: RefRing = { r: 120, mean: 27.006, center: 24.499 }
/** suelo del foso (cota absoluta) y muros: norte, sur, oeste; abierto al este hasta c = 40 */
const SX_FLOOR = 20.5
const SX_N = 24
const SX_S = -13.5
const SX_W = -55
const SX_E = 40
/** lo que el parche ahonda por fuera de los muros (una celda del relieve dibujado) y el ancho del borde que lo tapa */
const SX_TRENCH = 1.5
const SX_RIM = 10
const SX_PLAT: Platform[] = [{ a0: SX_S - SX_TRENCH, a1: SX_N + SX_TRENCH, c0: SX_W - SX_TRENCH, c1: SX_E, level: SX_FLOOR, fade: 1.5, fadeE: 26 }]

const SX_BODY = rgb(0xdccaa6)
const SX_LAYER = rgb(0xc8b48f)
const SX_HEAD = rgb(0xd6c29e)
const SX_FACE = rgb(0xd0b894)
const SX_PAW = rgb(0xdccfb3)
const SX_ROCK = rgb(0xd2c09e)
const SX_RIMC = rgb(0xe3d6b8)
const SX_GRANITE = rgb(0x948178)

/**
 * Superficie de lado a lado sobre una rejilla (c, y): a cada lado del eje a0, a ±w(c, y). Donde w
 * se hace 0 los dos lados se juntan (lo alto, las puntas): sale cerrada si w es 0 en el contorno.
 */
function sideGrid(p: Painter, cs: number[], ys: number[], a0: number, w: (c: number, y: number) => number, col: (c: number, y: number, side: number) => Color, y0: number): void {
  const W = cs.map((c) => ys.map((y) => Math.max(0, w(c, y))))
  for (const side of [1, -1]) {
    const out = p.P(side, 0, 0).sub(p.P(0, 0, 0))
    for (let i = 0; i + 1 < cs.length; i++) {
      for (let j = 0; j + 1 < ys.length; j++) {
        const w00 = W[i][j]
        const w10 = W[i + 1][j]
        const w11 = W[i + 1][j + 1]
        const w01 = W[i][j + 1]
        if (w00 + w10 + w11 + w01 < 1e-6) continue
        const V = (c: number, y: number, ww: number) => p.P(a0 + side * ww, c, y0 + y)
        quad4(
          p,
          V(cs[i], ys[j], w00),
          V(cs[i + 1], ys[j], w10),
          V(cs[i + 1], ys[j + 1], w11),
          V(cs[i], ys[j + 1], w01),
          col(cs[i], ys[j], side),
          col(cs[i + 1], ys[j], side),
          col(cs[i + 1], ys[j + 1], side),
          col(cs[i], ys[j + 1], side),
          { out },
        )
      }
    }
  }
}

function range(a: number, b: number, step: number): number[] {
  const out: number[] = []
  const n = Math.max(1, Math.round((b - a) / step))
  for (let k = 0; k <= n; k++) out.push(a + ((b - a) * k) / n)
  return out
}

/** perfil interpolado por tramos: [x, valor] */
function lerpTable(t: Array<[number, number]>, x: number): number {
  if (x <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) {
      const [x0, v0] = t[i - 1]
      const [x1, v1] = t[i]
      return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0)
    }
  }
  return t[t.length - 1][1]
}

// cuerpo (de la cola, c −43, al pecho, +13,8): lomo, ancas traseras (19 m de ancho) y hombros
const SX_TOP: Array<[number, number]> = [[-43.2, 0], [-42.6, 4.5], [-41.2, 8.2], [-39, 9.6], [-30, 10.1], [-16, 10.5], [-4, 10.9], [3, 11.6], [8, 11.6], [11, 10.6], [12.6, 7.5], [13.6, 4.2], [14.0, 0]]
const SX_SPINE: Array<[number, number]> = [[-43.2, 0.5], [-41, 4.6], [-38, 5.6], [-12, 5.8], [-2, 5.8], [3, 6.1], [8, 6.2], [12, 5.4], [14.0, 3]]
const SX_HAUNCH: Array<[number, number]> = [[-43.2, 0], [-41.5, 7.6], [-39, 9.3], [-22, 9.4], [-17.5, 8.0], [-15.5, 5.8], [-2, 5.8], [3, 7.6], [6, 8.1], [11, 8.0], [13.2, 7.5], [14.0, 3]]
const SX_HAUNCH_H: Array<[number, number]> = [[-43.2, 1], [-41, 4.4], [-30, 5.6], [-18, 5.0], [-15.5, 2.0], [0, 2.0], [4, 4.2], [12, 4.2], [14, 3.5]]

function bodyW(c: number, y: number): number {
  const t = lerpTable(SX_TOP, c)
  if (y >= t || t <= 0) return 0
  const spine = lerpTable(SX_SPINE, c)
  const W = lerpTable(SX_HAUNCH, c)
  const hH = lerpTable(SX_HAUNCH_H, c)
  // lomo redondeado (radio ~3 m)
  const r = Math.min(3, t * 0.4)
  let w = spine
  if (y > t - r) w = spine * Math.sqrt(Math.max(0, 1 - ((y - (t - r)) / r) ** 2))
  // ancas y patas dobladas a los lados, abajo, con el canto redondeado
  // ancas y patas dobladas: un abultamiento redondeado de la base a hH
  if (y < hH) w = Math.max(w, spine + (W - spine) * Math.sqrt(Math.max(0, 1 - (Math.max(0, y) / hH) ** 2)))
  // capas de la roca: las blandas, algo comidas (bandas de ~1,6 m)
  const band = 0.5 + 0.5 * Math.sin((y / 1.6) * Math.PI * 2 + 0.7)
  return Math.max(0, w - 0.16 * band * clamp01(y / 2))
}

function headW(c: number, y: number): number {
  let w = 0
  // nemes (tocado): la nuca a c 2,6 hasta 14,9 m y de ahí la espalda inclinada a lo alto (c 6,8, 20 m);
  // las alas a los lados de la cara (hasta 8,6 m de ancho) y las bandas que caen a los hombros
  const back = y < 14.9 ? 2.6 + 0.12 * (14.9 - y) : 2.6 + (4.2 * (y - 14.9)) / 5.1
  if (c >= back && c <= 8.9 && y >= 10.9 && y <= 20.2) {
    let ww: number
    if (y <= 13) ww = c > 4.6 ? 3.7 : 3.0
    else if (y <= 17.6) ww = 3.7 + 0.6 * Math.sin((Math.PI * (y - 13)) / 4.6)
    else ww = 3.7 * Math.sqrt(Math.max(0, 1 - ((y - 17.6) / 2.6) ** 2))
    w = Math.max(w, ww)
  }
  // cuello bajo la barbilla
  if (c >= 4 && c <= 9.9 && y >= 10.9 && y <= 13.4) w = Math.max(w, 2.7)
  // cara (4,1 m): de la barbilla (13,2) a la frente (18,4); la nariz, perdida, apenas un resalte
  const front = lerpTable([[13.2, 10.75], [13.9, 11.05], [14.6, 11.2], [15.1, 11.5], [15.9, 11.45], [16.3, 11.2], [17.0, 11.3], [17.6, 11.25], [18.4, 11.1]], y)
  if (c > 8.0 && c <= front && y >= 13.2 && y <= 18.4) w = Math.max(w, (2.05 - 0.2 * clamp01((y - 16.8) / 1.6)) * (1 - 0.35 * clamp01((c - 8) / Math.max(0.1, front - 8)) ** 3))
  // la banda del tocado sobre la frente
  const capFront = 11.0 - 1.4 * clamp01((y - 19.2) / 1.0) ** 2
  if (c > 8.0 && c <= capFront && y > 18.4 && y <= 20.2) w = Math.max(w, 3.7 * Math.sqrt(Math.max(0, 1 - ((y - 17.6) / 2.6) ** 2)))
  return w
}

function pawW(c: number, y: number): number {
  // garras forradas de sillares: c 12 a 32, 4,2 m de ancho, 3,2 m de alto, la punta redondeada
  if (c < 11.5 || c > 32.2) return 0
  const h = 3.2 - 0.4 * clamp01((c - 26) / 6)
  if (y >= h) return 0
  let w = 2.2
  if (c > 30.0) w = 2.2 * Math.sqrt(Math.max(0, 1 - ((c - 30.0) / 2.2) ** 2))
  if (y > h - 0.35) w *= Math.sqrt(Math.max(0, 1 - ((y - (h - 0.35)) / 0.35) ** 2))
  return w
}

function buildSphinx(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = centerAbs(ground, SX_REF)
  const yF = SX_FLOOR - G
  const raw = (a: number, c: number) => ground(a, c) ?? SX_FLOOR + 5 - G

  // cuerpo: color por capas
  const strata = (base: Color, layer: Color) => (c: number, y: number) => {
    const band = 0.5 + 0.5 * Math.sin((y / 1.6) * Math.PI * 2 + 0.7)
    const n = noise2(c / 6, y / 2.2, 61) * 0.6
    const col = band > 0.6 ? layer : base
    return shade(col, n + (band - 0.5) * 0.8)
  }
  const bodyCol = strata(SX_BODY, SX_LAYER)
  sideGrid(p, range(-43.4, 14.2, 0.75), range(-1, 11.8, 0.32), 0, bodyW, bodyCol, yF)
  // cabeza
  const headCol = (c: number, y: number) => {
    if (c > 8.05 && y < 18.4 && y > 13.1) {
      // ojos y cejas, más oscuros
      const eye = y > 16.2 && y < 17.0 ? -1.2 : 0
      return shade(SX_FACE, eye + noise2(c, y, 62) * 0.4)
    }
    // las rayas del nemes
    const stripe = Math.sin((y / 0.55) * Math.PI) > 0.3 ? 0.5 : -0.3
    return shade(SX_HEAD, stripe + noise2(c / 2, y / 2, 63) * 0.4)
  }
  sideGrid(p, range(2.0, 11.8, 0.3), range(10.9, 20.4, 0.3), 0, headW, headCol, yF)
  // garras
  const pawCol = (c: number, y: number) => shade(SX_PAW, (Math.floor(y / 0.55) % 2 === 0 ? 0.3 : -0.4) + noise2(c / 1.3, y, 64) * 0.5)
  for (const s of [1, -1]) sideGrid(p, range(11.3, 32.4, 0.7), range(-1, 3.4, 0.275), s * 4.4, pawW, pawCol, yF)
  // la Estela del Sueño entre las garras, con su recinto bajo
  p.box(13.75, 14.45, -1.15, 1.15, yF - 0.5, yF + 3.6, SX_GRANITE)
  p.box(14.45, 22, -2.2, -1.9, yF - 0.5, yF + 1.4, shade(SX_PAW, -0.5))
  p.box(14.45, 22, 1.9, 2.2, yF - 0.5, yF + 1.4, shade(SX_PAW, -0.5))
  solids.box(-9.4, 9.4, -43, 14, yF - 20, yF + 10.5)
  solids.box(-3.9, 3.9, 2, 11.5, yF + 10.5, yF + 20)
  solids.box(-6.8, 6.8, 14, 32, yF - 20, yF + 3.2)

  // muros del foso (norte, oeste, sur): roca a capas del suelo a lo alto del relieve, y por fuera un
  // borde que tapa la zanja con que el parche baja el relieve junto al muro
  const wallCol = (y: number, k: number) => {
    const band = 0.5 + 0.5 * Math.sin(((y - yF) / 1.3) * Math.PI * 2)
    return shade(SX_ROCK, (band - 0.5) * 1.1 + noise2(k / 3, y / 2, 65) * 0.6)
  }
  const top = (a: number, c: number) => raw(a, c) + 0.3
  type Wall = { pts: Array<[number, number]>; out: [number, number] }
  const walls: Wall[] = [
    { pts: range(SX_W, SX_E, 2.5).map((c) => [SX_N, c] as [number, number]), out: [1, 0] },
    { pts: range(SX_S, SX_N, 2.5).map((a) => [a, SX_W] as [number, number]), out: [0, -1] },
    { pts: range(SX_W, SX_E, 2.5).map((c) => [SX_S, c] as [number, number]), out: [-1, 0] },
  ]
  for (const wl of walls) {
    // la cara mira hacia dentro del foso
    const face = p.P(-wl.out[0], -wl.out[1], 0).sub(p.P(0, 0, 0))
    for (let i = 0; i + 1 < wl.pts.length; i++) {
      const [a0, c0] = wl.pts[i]
      const [a1, c1] = wl.pts[i + 1]
      const j0 = (hash(i * 3.3 + a0) - 0.5) * 0.6
      const j1 = (hash((i + 1) * 3.3 + a1) - 0.5) * 0.6
      const t0 = top(a0, c0)
      const t1 = top(a1, c1)
      const tmax = Math.max(t0, t1)
      let y = yF - 0.5
      while (y < tmax - 0.05) {
        const y2 = Math.min(tmax, y + 1.3)
        const ya0 = Math.min(y, t0)
        const ya1 = Math.min(y, t1)
        const yb0 = Math.min(y2, t0)
        const yb1 = Math.min(y2, t1)
        if (yb0 - ya0 + yb1 - ya1 > 1e-3) {
          const J = (a: number, c: number, j: number, yy: number) => p.P(a - wl.out[0] * j * (0.6 + 0.4 * Math.sin(yy)), c - wl.out[1] * j * (0.6 + 0.4 * Math.sin(yy)), yy)
          quad4(p, J(a0, c0, j0, ya0), J(a1, c1, j1, ya1), J(a1, c1, j1, yb1), J(a0, c0, j0, yb0), wallCol(ya0, i), wallCol(ya1, i + 1), wallCol(yb1, i + 1), wallCol(yb0, i), { out: face })
        }
        y = y2
      }
    }
  }
  // borde: tres franjas (norte, sur, oeste) a ras del relieve, la orilla de fuera hundida
  const rimStrip = (aA: number, aB: number, cA: number, cB: number, outer: (a: number, c: number) => boolean) => {
    const as = range(aA, aB, 4)
    const cs = range(cA, cB, 2.5)
    const H = (a: number, c: number) => (outer(a, c) ? raw(a, c) - 0.8 : top(a, c))
    const up = p.P(0, 0, 1).sub(p.P(0, 0, 0))
    for (let i = 0; i + 1 < as.length; i++) {
      for (let j = 0; j + 1 < cs.length; j++) {
        const V = (a: number, c: number) => p.P(a, c, H(a, c))
        const C = (a: number, c: number) => shade(SX_RIMC, noise2(a / 7, c / 7, 66) * 0.6)
        const [a0, a1, c0, c1] = [as[i], as[i + 1], cs[j], cs[j + 1]]
        quad4(p, V(a0, c0), V(a1, c0), V(a1, c1), V(a0, c1), C(a0, c0), C(a1, c0), C(a1, c1), C(a0, c1), { out: up })
      }
    }
  }
  const R = SX_RIM
  const eps = 0.01
  rimStrip(SX_N, SX_N + R, SX_W - R, SX_E, (a, c) => a > SX_N + R - eps || c < SX_W - R + eps)
  rimStrip(SX_S - R, SX_S, SX_W - R, SX_E, (a, c) => a < SX_S - R + eps || c < SX_W - R + eps)
  rimStrip(SX_S, SX_N, SX_W - R, SX_W, (_a, c) => c < SX_W - R + eps)
  // los cabos de las franjas norte y sur al este: un corte de roca hasta el suelo
  for (const [aA, aB] of [[SX_N, SX_N + R], [SX_S - R, SX_S]]) {
    const as = range(aA, aB, 4)
    const east = p.P(0, 1, 0).sub(p.P(0, 0, 0))
    for (let i = 0; i + 1 < as.length; i++) {
      const a0 = as[i]
      const a1 = as[i + 1]
      const outer0 = a0 === SX_N + R || a0 === SX_S - R
      const outer1 = a1 === SX_N + R || a1 === SX_S - R
      const h0 = outer0 ? raw(a0, SX_E) - 0.8 : top(a0, SX_E)
      const h1 = outer1 ? raw(a1, SX_E) - 0.8 : top(a1, SX_E)
      const ca = wallCol(yF, i)
      const cb = wallCol((h0 + h1) / 2, i)
      quad4(p, p.P(a0, SX_E, yF - 0.5), p.P(a1, SX_E, yF - 0.5), p.P(a1, SX_E, h1), p.P(a0, SX_E, h0), ca, ca, cb, cb, { out: east })
    }
  }
  // choques de los muros (hasta lo bajo del borde)
  for (let c = SX_W; c < SX_E; c += 10) {
    solids.box(SX_N, SX_N + 2, c, c + 10, yF - 20, Math.min(top(SX_N, c), top(SX_N, c + 10)) - 0.2)
    solids.box(SX_S - 2, SX_S, c, c + 10, yF - 20, Math.min(top(SX_S, c), top(SX_S, c + 10)) - 0.2)
  }
  for (let a = SX_S; a < SX_N; a += 10) solids.box(a, Math.min(SX_N, a + 10), SX_W - 2, SX_W, yF - 20, Math.min(top(a, SX_W), top(Math.min(SX_N, a + 10), SX_W)) - 0.2)
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

function inSphinx(lat: number, lon: number): boolean {
  const a = (lat - SX_LAT) * M_LAT
  const c = (lon - SX_LON) * mLon(SX_LAT)
  return Math.abs(a) < 11 && c > -45 && c < 34
}

export const GREAT_SPHINX: LandmarkDef = {
  id: 'giza-esfinge',
  lat: SX_LAT,
  lon: SX_LON,
  yaw: 0,
  replaces: 0,
  zone: inSphinx,
  extent: 90,
  patch: plateauPatch('landmark:giza:esfinge', SX_LAT, SX_LON, SX_PLAT),
  build: buildSphinx,
}
