// Meteora (Tesalia, Grecia): las agujas y paredes de roca sobre Kalambaka y Kastraki y los
// monasterios en sus cimas.
//
// LAS ROCAS. El relieve mundial (Terrarium, ~30 m) deja las peñas en lomas suaves: las cimas se
// quedan bajas y las paredes verticales son laderas de 30–40 m de ancho que rellenan los barrancos
// entre agujas. Se corrige en dos partes:
// - Un parche de relieve (`patch`, que el juego aplica al dibujo, la física, los árboles y los
//   edificios) a partir de los contornos de roca de OpenStreetMap (vías natural=bare_rock y
//   natural=cliff cerradas de más de 1200 m², con los duplicados cliff/bare_rock una sola vez, y
//   las que tienen paredes de más de 12 m: 97 rocas; Rousanou, sin contorno en OSM, es la
//   envolvente de sus edificios con 3 m de margen). En cada vértice del contorno se guarda la cima
//   (Terrarium 15 m hacia dentro, o en el centro si la roca es más estrecha) y el pie (lo más bajo
//   de Terrarium hasta 60 m hacia fuera, o la cima de la roca que la contiene). Dentro, la cima es
//   redonda: del hombro sube hasta la del borde y luego sigue el relieve, algo abombada, sin bajar
//   de la del borde; fuera, hasta 45 m, el suelo baja al pie de la pared. La rejilla del relieve
//   (vértices cada ~7 m en la más fina, mucho más en las lejanas) no hace paredes verticales: el
//   salto es una rampa de 2 m dentro a 8 m fuera del contorno, tapada por la pared del modelo.
// - Las paredes son malla propia: del pie (algo por debajo del suelo) al hombro, con talud abajo
//   que tapa la rampa y abombamientos sueltos, en columnas de ~6 m de roca gris con chorreones
//   oscuros que bajan desde el borde; arriba se mete bajo el relieve, que deja ver la foto de la
//   cima (vegetación, caminos). Las agujas estrechas (ancho medio < 22 m) llevan la cima tapada.
//   En la franja de las paredes no se ponen árboles (`zone`). Las rocas con ermitas metidas en la
//   pared (Ypapanti, San Nicolás Badovas, San Antonio…) se dejan como están.
// Cotas: Gran Meteoro 613 m (en.wikipedia «Monastery of Great Meteoron»: «613 metres above sea
// level», sobre un precipicio de más de 415 m sobre el valle del Pineios; Terrarium da 560 m: la
// roca entera se sube 53 m); Rousanou 484 m (en.wikipedia «Meteora»; Terrarium 455); Varlaam a
// 570 m (en.wikipedia «Monastery of Varlaam» da 595 m y 373 m sobre el valle, otras fuentes 514–534;
// Terrarium 511 y 510 en el camino de acceso: se sube como el Gran Meteoro, sin llegar a 595);
// San Nicolás Anapafsas sobre una roca de «unos 80 m» (en.wikipedia «Meteora»): 420 m sobre el pie
// de ~350 (Terrarium 392). Las demás salen de Terrarium (las cotas de las rocas que da Wikipedia —Agia 630, Agio Pneuma 600…— no
// casan ni con el relieve ni con las fotos y no se usan). Roca: arenisca y conglomerado
// (en.wikipedia «Meteora»), gris claro con chorreones oscuros.
//
// LOS MONASTERIOS, con las huellas de OSM de sus edificios (vías en FOOTPRINTS; se quitan solo esos
// edificios de OSM): muros de mampostería gris beis con ventanas pequeñas, tejados de teja roja a
// cuatro aguas, iglesias (katholikon) de nave con tejado a dos aguas, ábside al este y cúpulas
// pequeñas sobre tambor, galerías de madera voladas y los edificios del borde con los muros
// bajando por la roca. Gran Meteoro (vía 534903882: katholikon de la Metamorfosis con la cúpula
// alta y otra baja, el edificio largo de cuatro pisos con galerías, el campanario encalado y la
// torre del torno), Varlaam (634421149: katholikon de dos cúpulas, capilla, refectorio y torre del
// torno con galería), Rousanou (433488106: el edificio de varios pisos que ocupa toda la aguja y la
// iglesia), San Nicolás Anapafsas (379737941: la casa alta de piedra sobre su roca), Santísima
// Trinidad (379736577, sobre la roca de la vía 399713392) y San Esteban (379736573: el edificio de
// celdas sobre Kalambaka y la iglesia de San Charalambos con su cúpula). Fotos de Commons: «Great
// Meteoron Monastery 06.jpg», «Megalo Meteoro monastery1.jpg», «Varlaam Monastery, Meteora.jpg»,
// «Meteora - Varlaam monastery from below.jpg», «Roussanou Monastery, Meteora.jpg», «Meteora
// Rousanou Monastery Greece July 2009.jpg», «Monastery of the Holy Trinity, Meteora (2025-02).jpg»,
// «Meteora Agios Triadas IMG 7632.jpg», «Meteora Agios Stefanos.jpg», «Meteora - Agios Nikolaos
// Anapafsas 1.jpg».

import { Color, ShapeUtils, Vector2, type Material } from 'three'
import type { TerrainPatch } from '../Runways.ts'
import { meshOf, Painter, rgb, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** origen del modelo (entre Kastraki y los monasterios) */
const LAT0 = 39.7185
const LON0 = 21.63
/** suelo de Terrarium (nivel 15) en el origen: el que pone Landmarks.ts como y = 0 */
const G0 = 461.27
const M_LAT = 110574
const M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)

// ---------------------------------------------------------------------------
// Rocas: contornos y cotas
// ---------------------------------------------------------------------------

interface Rock {
  n: number
  a: Float64Array
  c: Float64Array
  /** cima y pie de la pared en cada vértice (m s. n. m.) */
  top: Float64Array
  base: Float64Array
  /** subida de toda la cima sobre Terrarium (cimas conocidas, agujas estrechas) */
  L: number
  a0: number
  a1: number
  c0: number
  c1: number
  /** aguja estrecha: cima tapada entera */
  cap: boolean
}

/** ancho de la rampa del relieve dentro del borde, e influencia del pie de la pared hacia fuera (m) */
const RAMP = 12
const FOOT = 45
/** la rampa del relieve: de la cima a RAMP_IN m dentro del borde al pie a RAMP_OUT m fuera */
const RAMP_IN = 2
const RAMP_OUT = 8
/** cuánto se abomba la cima hacia dentro (m) */
const DOME = 3

let rockList: Rock[] | null = null
/** rocas que pueden influir en cada celda de BUCKET m */
const BUCKET = 32
let buckets: Map<number, number[]> | null = null
let BB = { a0: 0, a1: 0, c0: 0, c1: 0 }

function rocks(): Rock[] {
  if (rockList) return rockList
  rockList = ROCK_DATA.map((s) => {
    const [ls, vs] = s.split('|')
    const pts = vs.split(' ').map((v) => v.split(',').map(Number))
    const n = pts.length
    const r: Rock = {
      n,
      a: new Float64Array(n),
      c: new Float64Array(n),
      top: new Float64Array(n),
      base: new Float64Array(n),
      L: Number(ls),
      a0: Infinity,
      a1: -Infinity,
      c0: Infinity,
      c1: -Infinity,
      cap: false,
    }
    let area = 0
    let per = 0
    for (let i = 0; i < n; i++) {
      const [a, c, t, b] = pts[i]
      r.a[i] = a
      r.c[i] = c
      r.top[i] = t
      r.base[i] = Math.min(b, t - 1)
      r.a0 = Math.min(r.a0, a)
      r.a1 = Math.max(r.a1, a)
      r.c0 = Math.min(r.c0, c)
      r.c1 = Math.max(r.c1, c)
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      area += r.c[i] * r.a[j] - r.c[j] * r.a[i]
      per += Math.hypot(r.a[j] - r.a[i], r.c[j] - r.c[i])
    }
    r.cap = (2 * Math.abs(area / 2)) / per < 22
    return r
  })
  BB = { a0: Infinity, a1: -Infinity, c0: Infinity, c1: -Infinity }
  for (const r of rockList) {
    BB.a0 = Math.min(BB.a0, r.a0 - FOOT)
    BB.a1 = Math.max(BB.a1, r.a1 + FOOT)
    BB.c0 = Math.min(BB.c0, r.c0 - FOOT)
    BB.c1 = Math.max(BB.c1, r.c1 + FOOT)
  }
  buckets = new Map()
  rockList.forEach((r, k) => {
    const i0 = Math.floor((r.a0 - FOOT - BB.a0) / BUCKET)
    const i1 = Math.floor((r.a1 + FOOT - BB.a0) / BUCKET)
    const j0 = Math.floor((r.c0 - FOOT - BB.c0) / BUCKET)
    const j1 = Math.floor((r.c1 + FOOT - BB.c0) / BUCKET)
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const key = i * 4096 + j
        let l = buckets!.get(key)
        if (!l) buckets!.set(key, (l = []))
        l.push(k)
      }
    }
  })
  return rockList
}

function near(a: number, c: number): number[] | undefined {
  rocks()
  if (a < BB.a0 || a > BB.a1 || c < BB.c0 || c > BB.c1) return undefined
  return buckets!.get(Math.floor((a - BB.a0) / BUCKET) * 4096 + Math.floor((c - BB.c0) / BUCKET))
}

/** resultado de `probe`: dentro o fuera, distancia al contorno y cima y pie en el punto más cercano */
const _e = { inside: false, d: 0, top: 0, base: 0 }

function probe(r: Rock, a: number, c: number): typeof _e {
  let inside = false
  let best = Infinity
  let top = 0
  let base = 0
  for (let i = 0, j = r.n - 1; i < r.n; j = i++) {
    const ai = r.a[i]
    const ci = r.c[i]
    const aj = r.a[j]
    const cj = r.c[j]
    if (ci > c !== cj > c && a < ((aj - ai) * (c - ci)) / (cj - ci) + ai) inside = !inside
    const da = ai - aj
    const dc = ci - cj
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((a - aj) * da + (c - cj) * dc) / L2)) : 0
    const d2 = (a - aj - t * da) ** 2 + (c - cj - t * dc) ** 2
    if (d2 < best) {
      best = d2
      top = r.top[j] + t * (r.top[i] - r.top[j])
      base = r.base[j] + t * (r.base[i] - r.base[j])
    }
  }
  _e.inside = inside
  _e.d = Math.sqrt(best)
  _e.top = top
  _e.base = base
  return _e
}

/** cima completa de una roca (sin la rampa) en un punto de dentro, con el relieve `h` de Terrarium */
function fullTop(r: Rock, e: typeof _e, h: number): number {
  // cima redonda: del hombro (algo por debajo de la cima del borde) sube en 15 m hasta ella y
  // sigue algo abombada; donde el relieve (la cima del borde es el relieve de 15 m hacia dentro)
  // queda más alto, el relieve
  const S = shoulder(e.top - e.base)
  const t = Math.min(1, e.d / 15)
  const u = Math.max(0, Math.min(1, (e.d - 15) / 25))
  return Math.max(h + r.L, e.top - S * (1 - t * t * (3 - 2 * t)) + DOME * u * u * (3 - 2 * u))
}

/** cuánto baja el hombro redondeado de una pared de altura `hh` */
function shoulder(hh: number): number {
  return Math.max(1, Math.min(8, 0.1 * hh))
}

/** relieve corregido (m s. n. m.) en (a, c) a partir del de Terrarium `h` */
function corrected(a: number, c: number, h: number): number {
  const list = near(a, c)
  if (!list) return h
  const rs = rockList!
  let rockVal = -Infinity
  let outVal = h
  for (const k of list) {
    const r = rs[k]
    if (a < r.a0 - FOOT || a > r.a1 + FOOT || c < r.c0 - FOOT || c > r.c1 + FOOT) continue
    const e = probe(r, a, c)
    const sd = e.inside ? e.d : -e.d
    if (sd > -RAMP_OUT) {
      // cima, y en el borde la rampa (queda dentro de la pared del modelo, que sale con talud)
      const T = e.inside ? fullTop(r, e, h) : e.top - shoulder(e.top - e.base)
      const v = sd >= RAMP_IN ? T : T - ((T - e.base) * (RAMP_IN - sd)) / (RAMP_IN + RAMP_OUT)
      rockVal = Math.max(rockVal, v)
    } else if (e.d < FOOT) {
      // el pie de la pared, que el relieve de 30 m rellena: a la cota del fondo
      let w = Math.min(1, (FOOT - e.d) / (FOOT - 10))
      w = w * w * (3 - 2 * w)
      outVal = Math.min(outVal, h - w * Math.max(0, h - e.base))
    }
  }
  return rockVal > -Infinity ? rockVal : outVal
}

function meteoraPatch(): TerrainPatch {
  // (los límites sin leer los datos: las rocas no pasan de ±1,6 km del origen)
  const R = 1700
  return {
    key: 'landmark:meteora:rocas',
    south: LAT0 - R / M_LAT,
    north: LAT0 + R / M_LAT,
    west: LON0 - R / M_LON,
    east: LON0 + R / M_LON,
    apply(lat: number, lon: number, h: number): number {
      return corrected((lat - LAT0) * M_LAT, (lon - LON0) * M_LON, h)
    },
  }
}

// ---------------------------------------------------------------------------
// Útiles
// ---------------------------------------------------------------------------

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

/** triángulo con color por vértice, con la cara hacia `out` (vector en coordenadas del modelo a, c, y) */
function triC(p: Painter, v: Array<[number, number, number]>, cols: Color[], out: [number, number, number]): void {
  const P = v.map(([a, c, y]) => p.P(a, c, y))
  const ux = P[1].x - P[0].x
  const uy = P[1].y - P[0].y
  const uz = P[1].z - P[0].z
  const wx = P[2].x - P[0].x
  const wy = P[2].y - P[0].y
  const wz = P[2].z - P[0].z
  const nx = uy * wz - uz * wy
  const ny = uz * wx - ux * wz
  const nz = ux * wy - uy * wx
  // out (a, c, y) → Three (c, y, −a)
  const flip = nx * out[1] + ny * out[2] - nz * out[0] < 0
  const order = flip ? [0, 2, 1] : [0, 1, 2]
  for (const i of order) {
    p.pos.push(P[i].x, P[i].y, P[i].z)
    p.col.push(cols[i].r, cols[i].g, cols[i].b)
  }
}

function quadC(p: Painter, v: Array<[number, number, number]>, cols: Color[], out: [number, number, number]): void {
  triC(p, [v[0], v[1], v[2]], [cols[0], cols[1], cols[2]], out)
  triC(p, [v[0], v[2], v[3]], [cols[0], cols[2], cols[3]], out)
}

// ---------------------------------------------------------------------------
// Paredes de roca
// ---------------------------------------------------------------------------

// (la luz del juego satura los tonos cálidos: colores de partida apagados)
const ROCK = rgb(0xa9a8a2) // arenisca y conglomerado gris (algo pardo al sol)
const ROCK_LIGHT = rgb(0xbbb9b1)
const ROCK_DARK = rgb(0x7e7c77) // chorreones
const ROCK_FOOT = rgb(0x787a6c) // pie con musgo y matas
const ROCK_TOP = rgb(0xa29f97)

/** columnas del contorno de una roca, cada ~COL m */
const COL = 6

function buildRock(p: Painter, r: Rock, k: number, raw: (a: number, c: number) => number): void {
  const n = r.n
  // normal hacia fuera en cada vértice (contorno antihorario con x = este, y = norte)
  const na = new Float64Array(n)
  const nc = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const ip = (i + n - 1) % n
    const inx = (i + 1) % n
    let ta = r.a[inx] - r.a[i]
    let tc = r.c[inx] - r.c[i]
    let l = Math.hypot(ta, tc) || 1
    let sa = ta / l
    let sc = tc / l
    ta = r.a[i] - r.a[ip]
    tc = r.c[i] - r.c[ip]
    l = Math.hypot(ta, tc) || 1
    sa += ta / l
    sc += tc / l
    l = Math.hypot(sa, sc) || 1
    na[i] = -sc / l
    nc[i] = sa / l
  }
  // hasta dónde entra el reborde de arriba: lo que deja el rayo hacia dentro (sin cruzarse)
  const inset = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    let hit = 60
    const pa = r.a[i]
    const pc = r.c[i]
    const da = -na[i]
    const dc = -nc[i]
    for (let s = 0, t = n - 1; s < n; t = s++) {
      if (s === i || t === i) continue
      // rayo p + u·d contra el segmento t→s
      const ea = r.a[s] - r.a[t]
      const ec = r.c[s] - r.c[t]
      const den = da * ec - dc * ea
      if (Math.abs(den) < 1e-9) continue
      const qa = r.a[t] - pa
      const qc = r.c[t] - pc
      const u = (qa * ec - qc * ea) / den
      const v = (qa * dc - qc * da) / den
      if (u > 0.1 && v >= 0 && v <= 1) hit = Math.min(hit, u)
    }
    inset[i] = Math.min(RAMP + 2, 0.45 * hit)
  }
  const capRing: Array<[number, number, number]> = []
  const capCols: Color[] = []
  let col = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const len = Math.hypot(r.a[j] - r.a[i], r.c[j] - r.c[i])
    const m = Math.max(1, Math.ceil(len / COL))
    for (let q = 0; q < m; q++) {
      const t0 = q / m
      const t1 = (q + 1) / m
      const S = (t: number, ci: number) => {
        // punto del contorno y sus anillos en la fracción t del lado
        const a = r.a[i] + t * (r.a[j] - r.a[i])
        const c = r.c[i] + t * (r.c[j] - r.c[i])
        let oa = na[i] + t * (na[j] - na[i])
        let oc = nc[i] + t * (nc[j] - nc[i])
        const l = Math.hypot(oa, oc) || 1
        oa /= l
        oc /= l
        const top = r.top[i] + t * (r.top[j] - r.top[i])
        const base = r.base[i] + t * (r.base[j] - r.base[i])
        const ins = inset[i] + t * (inset[j] - inset[i])
        const hh = Math.max(1, top - base)
        const sh = shoulder(hh)
        // el suelo que queda fuera (corregido) por si la rejilla lo deja más bajo
        const ga = a + oa * 3
        const gc = c + oc * 3
        const gOut = corrected(ga, gc, raw(ga, gc))
        const foot = Math.min(base, gOut) - 3
        // irregularidad de la pared por columna
        const jit = (hash(k * 977 + ci * 13.1) - 0.5) * 1.4
        // abombamientos sueltos de la pared (la misma columna comparte vértices con la de al lado)
        const bump = (lv: number) => (hash(k * 389 + ci * 5.7 + lv * 71.3) - 0.5) * 2.2
        const ring = (off: number, y: number): [number, number, number] => [a + oa * off, c + oc * off, y - G0]
        const inner = (d: number, dy: number): [number, number, number] => {
          const la = a - oa * d
          const lc = c - oc * d
          const h = raw(la, lc)
          const e = probe(r, la, lc)
          const T = e.inside ? fullTop(r, e, h) : top
          return [la, lc, T + dy - G0]
        }
        const capD = Math.max(1.5, Math.min(ins, 4))
        return {
          pts: [
            ring(RAMP_OUT + 3.5 + jit, foot),
            ring(RAMP_OUT - 1 + jit + bump(1) * 0.8, base + 0.38 * hh),
            ring(2.5 + jit * 0.6 + bump(2) * 0.5, base + 0.75 * hh),
            ring(-1.2, top - sh + 0.4),
            r.cap ? inner(capD, 0.6) : inner(RAMP_IN + 2, -0.4),
          ],
          oa,
          oc,
          hh,
        }
      }
      const A = S(t0, col)
      const B = S(t1, col + 1)
      // colores de la columna: chorreones oscuros desde el borde, pie verdoso
      const h1 = hash(k * 131 + col * 7.7)
      const streak = h1 < 0.22
      const tone = 0.86 + 0.24 * hash(k * 17 + col * 3.3)
      const band = 0.93 + 0.12 * hash(k * 53.1)
      const colsAt = (lvl: number): Color => {
        if (lvl === 0) return ROCK_FOOT
        if (lvl === 1) return ROCK.clone().multiplyScalar(tone * band * (streak ? 0.9 : 1))
        if (lvl === 2) return (streak ? ROCK_DARK : ROCK_LIGHT).clone().multiplyScalar(tone)
        if (lvl === 3) return (streak ? ROCK_DARK : ROCK).clone().multiplyScalar(tone * 0.95)
        return ROCK_TOP.clone().multiplyScalar(tone)
      }
      const levels = A.pts.length
      for (let lv = 0; lv + 1 < levels; lv++) {
        const pa = A.pts[lv]
        const pb = B.pts[lv]
        const qa = A.pts[lv + 1]
        const qb = B.pts[lv + 1]
        const ca = colsAt(lv)
        const cb = colsAt(lv + 1)
        // hacia fuera en la pared; hacia arriba en el reborde
        const out: [number, number, number] = lv < 3 ? [(A.oa + B.oa) / 2, (A.oc + B.oc) / 2, 0] : [0, 0, 1]
        quadC(p, [pa, pb, qb, qa], [ca, ca, cb, cb], out)
      }
      if (r.cap) {
        capRing.push(A.pts[levels - 1])
        capCols.push(colsAt(4))
      }
      col++
    }
  }
  if (r.cap && capRing.length >= 3) {
    // cima de la aguja: tapa algo abombada
    const tris = ShapeUtils.triangulateShape(capRing.map(([a, c]) => new Vector2(c, a)), [])
    for (const [i, j, q] of tris) triC(p, [capRing[i], capRing[j], capRing[q]], [capCols[i], capCols[j], capCols[q]], [0, 0, 1])
  }
}

/** ¿dentro de alguna roca (por debajo de su cima)? coordenadas del modelo */
function inRock(a: number, c: number, y: number): boolean {
  const list = near(a, c)
  if (!list) return false
  for (const k of list) {
    const r = rockList![k]
    if (a < r.a0 - 3 || a > r.a1 + 3 || c < r.c0 - 3 || c > r.c1 + 3) continue
    const e = probe(r, a, c)
    // la pared (el relieve corregido hace la cima y el resto)
    if ((e.inside || e.d < 2) && y < e.top - G0) return true
  }
  return false
}

// ---------------------------------------------------------------------------
// Monasterios
// ---------------------------------------------------------------------------

type V2 = [number, number]

// (la luz del juego satura los tonos cálidos: la teja parte mucho más pálida que en las fotos)
const STONE = rgb(0xc9c6bf) // mampostería de arenisca gris beis
const STONE_LOW = rgb(0xb0ada5) // muros de base, más sucios
const TILE = rgb(0xc29e8e) // teja curva roja
const TILE_DARK = rgb(0xae8f82)
const BRICK = rgb(0xb8a596) // tambores de las cúpulas (ladrillo y piedra en bandas)
const WOOD = rgb(0x6e5a4b) // galerías de madera
const WINDOW = rgb(0x3e3934)
const PLASTER = rgb(0xcfc9bd) // campanario encalado del Gran Meteoro

function ringOf(id: number): V2[] {
  return FOOTPRINTS[id].split(' ').map((s) => s.split(',').map(Number) as V2)
}

/** rectángulo mínimo: centro, rumbo del lado largo (rad desde el norte hacia el este), semilados */
function obb(ring: V2[]): { a: number; c: number; dir: number; ha: number; hc: number } {
  let best = { area: Infinity, a: 0, c: 0, dir: 0, ha: 0, hc: 0 }
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const ea = ring[j][0] - ring[i][0]
    const ec = ring[j][1] - ring[i][1]
    const l = Math.hypot(ea, ec)
    if (l < 0.5) continue
    const ua = ea / l
    const uc = ec / l
    let u0 = Infinity
    let u1 = -Infinity
    let v0 = Infinity
    let v1 = -Infinity
    for (const [a, c] of ring) {
      const u = a * ua + c * uc
      const v = -a * uc + c * ua
      u0 = Math.min(u0, u)
      u1 = Math.max(u1, u)
      v0 = Math.min(v0, v)
      v1 = Math.max(v1, v)
    }
    const area = (u1 - u0) * (v1 - v0)
    if (area < best.area) {
      const um = (u0 + u1) / 2
      const vm = (v0 + v1) / 2
      let dir = Math.atan2(uc, ua)
      let ha = (u1 - u0) / 2
      let hc = (v1 - v0) / 2
      if (hc > ha) {
        dir += Math.PI / 2
        ;[ha, hc] = [hc, ha]
      }
      best = { area, a: um * ua - vm * uc, c: um * uc + vm * ua, dir, ha, hc }
    }
  }
  // el lado largo hacia el este (el ábside de las iglesias)
  if (Math.sin(best.dir) < 0) best.dir += Math.PI
  return best
}

/** normal hacia fuera del lado i de un anillo antihorario (x = este, y = norte) */
function edgeNormal(r: V2[], i: number): V2 {
  const j = (i + 1) % r.length
  const ea = r[j][0] - r[i][0]
  const ec = r[j][1] - r[i][1]
  const l = Math.hypot(ea, ec) || 1
  return [-ec / l, ea / l]
}

/** anillo desplazado `d` m hacia fuera (negativo: hacia dentro), limitado en las partes estrechas */
function offsetRing(r: V2[], d: number): V2[] {
  const n = r.length
  return r.map((p, i) => {
    const n0 = edgeNormal(r, (i + n - 1) % n)
    const n1 = edgeNormal(r, i)
    let ba = n0[0] + n1[0]
    let bc = n0[1] + n1[1]
    const l = Math.hypot(ba, bc) || 1
    ba /= l
    bc /= l
    const k = Math.min(2.2, 1 / Math.max(0.2, ba * n1[0] + bc * n1[1]))
    let dd = d * k
    if (d < 0) {
      // hacia dentro: no más allá del 45 % de lo que hay hasta el lado de enfrente
      let hit = 200
      for (let s = 0, t = n - 1; s < n; t = s++) {
        if (s === i || t === i) continue
        const ea = r[s][0] - r[t][0]
        const ec = r[s][1] - r[t][1]
        const den = -ba * ec + bc * ea
        if (Math.abs(den) < 1e-9) continue
        const qa = r[t][0] - p[0]
        const qc = r[t][1] - p[1]
        const u = (qa * ec - qc * ea) / den
        const v = (qa * -bc + qc * ba) / den
        if (u > 0.05 && v >= 0 && v <= 1) hit = Math.min(hit, u)
      }
      dd = -Math.min(-dd, 0.45 * hit)
    }
    return [p[0] + ba * dd, p[1] + bc * dd] as V2
  })
}

interface MonBox {
  a: number
  c: number
  dir: number
  ha: number
  hc: number
  y0: number
  y1: number
}

class Mon {
  readonly p: Painter
  /** suelo corregido (y del modelo) */
  readonly G: (a: number, c: number) => number
  readonly boxes: MonBox[] = []
  constructor(p: Painter, G: (a: number, c: number) => number) {
    this.p = p
    this.G = G
  }

  /** suelo más bajo y más alto bajo un anillo (vértices, mitades de los lados y centro) */
  span(r: V2[]): [number, number] {
    let lo = Infinity
    let hi = -Infinity
    let ma = 0
    let mc = 0
    const take = (a: number, c: number) => {
      const g = this.G(a, c)
      lo = Math.min(lo, g)
      hi = Math.max(hi, g)
    }
    r.forEach(([a, c], i) => {
      const [a2, c2] = r[(i + 1) % r.length]
      take(a, c)
      take((a + a2) / 2, (c + c2) / 2)
      ma += a / r.length
      mc += c / r.length
    })
    take(ma, mc)
    return [lo, hi]
  }

  /** muros de un anillo de y0 a y1, con ventanas de pisos de ~3,2 m desde `yWin` */
  walls(r: V2[], y0: number, y1: number, col: Color, yWin = Infinity): void {
    const n = r.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const [na, nc] = edgeNormal(r, i)
      const out: [number, number, number] = [na, nc, 0]
      quadC(this.p, [[r[i][0], r[i][1], y0], [r[j][0], r[j][1], y0], [r[j][0], r[j][1], y1], [r[i][0], r[i][1], y1]], [STONE_LOW, STONE_LOW, col, col], out)
      // ventanas pequeñas (huecos oscuros apenas por fuera del muro)
      const len = Math.hypot(r[j][0] - r[i][0], r[j][1] - r[i][1])
      const nw = Math.floor((len - 1.5) / 3.4)
      if (nw < 1) continue
      const ua = ((r[j][0] - r[i][0]) / len) * 0.45
      const uc = ((r[j][1] - r[i][1]) / len) * 0.45
      const cw = [WINDOW, WINDOW, WINDOW, WINDOW]
      for (let y = Math.max(yWin, y0 + 1.2); y + 1.6 < y1 - 0.6; y += 3.2) {
        for (let w = 0; w < nw; w++) {
          const t = (w + 0.5) / nw
          const ca = r[i][0] + t * (r[j][0] - r[i][0]) + na * 0.06
          const cc = r[i][1] + t * (r[j][1] - r[i][1]) + nc * 0.06
          quadC(this.p, [[ca - ua, cc - uc, y], [ca + ua, cc + uc, y], [ca + ua, cc + uc, y + 1.4], [ca - ua, cc - uc, y + 1.4]], cw, out)
        }
      }
    }
  }

  /** tejado a cuatro aguas sobre un anillo cualquiera: faldones hasta un anillo interior y tapa */
  hipRoof(r: V2[], y: number, depth = 5, pitch = 0.5, col = TILE): void {
    const outer = offsetRing(r, 0.6)
    const inner = offsetRing(r, -depth)
    const n = r.length
    const rise = inner.map((q, i) => Math.hypot(q[0] - r[i][0], q[1] - r[i][1]) * pitch * 0.75)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      quadC(
        this.p,
        [[outer[i][0], outer[i][1], y - 0.3], [outer[j][0], outer[j][1], y - 0.3], [inner[j][0], inner[j][1], y + rise[j]], [inner[i][0], inner[i][1], y + rise[i]]],
        [TILE_DARK, TILE_DARK, col, col],
        [0, 0, 1],
      )
      // canto del alero
      const [na, nc] = edgeNormal(r, i)
      quadC(this.p, [[outer[i][0], outer[i][1], y - 0.55], [outer[j][0], outer[j][1], y - 0.55], [outer[j][0], outer[j][1], y - 0.3], [outer[i][0], outer[i][1], y - 0.3]], [TILE_DARK, TILE_DARK, TILE_DARK, TILE_DARK], [na, nc, 0])
    }
    const tris = ShapeUtils.triangulateShape(inner.map(([a, c]) => new Vector2(c, a)), [])
    for (const [i, j, k] of tris) triC(this.p, [[inner[i][0], inner[i][1], y + rise[i]], [inner[j][0], inner[j][1], y + rise[j]], [inner[k][0], inner[k][1], y + rise[k]]], [col, col, col], [0, 0, 1])
  }

  /** edificio: muros de piedra (hasta el suelo más bajo, colgando sobre el borde) y tejado */
  house(id: number, h: number, opt: { depth?: number; drop?: number; col?: Color } = {}): { r: V2[]; top: number; eave: number } {
    const r = ringOf(id)
    const [lo, hi] = this.span(r)
    const y0 = Math.max(lo - 1, hi - (opt.drop ?? 25))
    const eave = hi + h
    this.walls(r, y0 - 1, eave, opt.col ?? STONE, hi + 1)
    this.hipRoof(r, eave, opt.depth ?? 5)
    this.boxes.push({ ...obb(r), y0, y1: eave + 2 })
    return { r, top: hi, eave }
  }

  /** iglesia: nave con tejado a dos aguas, ábside al este y cúpulas sobre tambores */
  church(id: number, h: number, domes: Array<[number, number, number]>, apse = true): void {
    const r = ringOf(id)
    const [lo, hi] = this.span(r)
    const y0 = Math.max(lo - 1, hi - 20)
    const eave = hi + h
    this.walls(r, y0 - 1, eave, STONE, Infinity)
    const b = obb(r)
    const ua = Math.cos(b.dir)
    const uc = Math.sin(b.dir)
    const va = -uc
    const vc = ua
    const P = (u: number, v: number, y: number): [number, number, number] => [b.a + u * ua + v * va, b.c + u * uc + v * vc, y]
    const L = b.ha + 0.5
    const Wd = b.hc + 0.5
    const ridge = eave + b.hc * 0.55
    // faldones y piñones
    quadC(this.p, [P(-L, -Wd, eave - 0.3), P(L, -Wd, eave - 0.3), P(L, 0, ridge), P(-L, 0, ridge)], [TILE_DARK, TILE_DARK, TILE, TILE], [-va, -vc, 1])
    quadC(this.p, [P(-L, Wd, eave - 0.3), P(L, Wd, eave - 0.3), P(L, 0, ridge), P(-L, 0, ridge)], [TILE_DARK, TILE_DARK, TILE, TILE], [va, vc, 1])
    for (const s of [-1, 1]) triC(this.p, [P(s * b.ha, -b.hc, eave), P(s * b.ha, b.hc, eave), P(s * b.ha, 0, ridge - 0.3)], [STONE, STONE, STONE], [s * ua, s * uc, 0])
    // ábside semicircular (cilindro medio metido en la nave) con su tejadillo
    if (apse) {
      const [aa, ac] = P(b.ha, 0, 0)
      const ra = Math.min(b.hc * 0.7, 3.2)
      this.p.cylinder(aa, ac, ra, y0, eave - 1.2, STONE, 12, false)
      this.p.spire(circleV(aa, ac, ra + 0.35, 12), eave - 1.5, eave - 1.5 + ra * 0.45, TILE)
    }
    // cúpulas: [posición a lo largo (−1…1), radio, alto del tambor]
    for (const [u, rd, dh] of domes) {
      const [da, dc] = P(u * b.ha, 0, 0)
      const yb = ridge - 0.8
      this.p.cylinder(da, dc, rd * 1.15, yb, yb + 0.9, STONE, 12, false)
      this.p.cylinder(da, dc, rd, yb + 0.9, yb + dh, BRICK, 12, false)
      this.p.lathe(da, dc, [[rd + 0.3, yb + dh], [rd + 0.3, yb + dh + 0.3], [rd, yb + dh + 0.3], [rd * 0.92, yb + dh + rd * 0.45], [rd * 0.7, yb + dh + rd * 0.78], [rd * 0.38, yb + dh + rd * 0.96], [0, yb + dh + rd]], TILE, 12)
      this.p.cylinder(da, dc, 0.08, yb + dh + rd, yb + dh + rd + 1.3, WINDOW, 4, true)
    }
    this.boxes.push({ ...b, y0, y1: ridge })
  }

  /** torre cuadrada con tejado de pirámide */
  tower(id: number, h: number, col = STONE): void {
    const r = ringOf(id)
    const [lo, hi] = this.span(r)
    const top = hi + h
    this.walls(r, lo - 1, top, col, hi + h - 3.5)
    this.p.spire(offsetRing(r, 0.4), top, top + 3.2, TILE)
    this.boxes.push({ ...obb(r), y0: lo - 1, y1: top + 3 })
  }

  /** galería de madera volada sobre el lado `edge` de un anillo, a la altura y (suelo de la galería) */
  gallery(r: V2[], edge: number, y: number, t0 = 0.1, t1 = 0.9, depth = 1.6): void {
    const i = edge % r.length
    const j = (i + 1) % r.length
    const [na, nc] = edgeNormal(r, i)
    const A: V2 = [r[i][0] + t0 * (r[j][0] - r[i][0]), r[i][1] + t0 * (r[j][1] - r[i][1])]
    const B: V2 = [r[i][0] + t1 * (r[j][0] - r[i][0]), r[i][1] + t1 * (r[j][1] - r[i][1])]
    const o = (q: V2, d: number, yy: number): [number, number, number] => [q[0] + na * d, q[1] + nc * d, yy]
    const w4 = [WOOD, WOOD, WOOD, WOOD]
    // suelo, frente con barandilla y tablazón, tejadillo
    quadC(this.p, [o(A, 0, y), o(B, 0, y), o(B, depth, y), o(A, depth, y)], w4, [0, 0, -1])
    quadC(this.p, [o(A, 0, y + 0.25), o(B, 0, y + 0.25), o(B, depth, y + 0.25), o(A, depth, y + 0.25)], w4, [0, 0, 1])
    quadC(this.p, [o(A, depth, y), o(B, depth, y), o(B, depth, y + 1.1), o(A, depth, y + 1.1)], w4, [na, nc, 0])
    quadC(this.p, [o(A, depth, y + 1.1), o(B, depth, y + 1.1), o(B, depth, y + 2.6), o(A, depth, y + 2.6)], [WINDOW, WINDOW, WOOD, WOOD], [na, nc, 0])
    for (const q of [A, B]) {
      const s = q === A ? -1 : 1
      const ta = (B[0] - A[0]) * s
      const tc = (B[1] - A[1]) * s
      quadC(this.p, [o(q, 0, y), o(q, depth, y), o(q, depth, y + 2.6), o(q, 0, y + 2.6)], w4, [ta, tc, 0])
    }
    quadC(this.p, [o(A, 0, y + 3.1), o(B, 0, y + 3.1), o(B, depth + 0.4, y + 2.6), o(A, depth + 0.4, y + 2.6)], [TILE, TILE, TILE_DARK, TILE_DARK], [na * 0.3, nc * 0.3, 1])
    // jabalcones
    for (const q of [A, B]) this.p.beam(o(q, 0, y - 1.4), o(q, depth * 0.9, y), 0.2, 0.2, WOOD)
  }

  inside(a: number, c: number, y: number): boolean {
    for (const b of this.boxes) {
      if (y < b.y0 || y > b.y1) continue
      const da = a - b.a
      const dc = c - b.c
      const ua = Math.cos(b.dir)
      const uc = Math.sin(b.dir)
      if (Math.abs(da * ua + dc * uc) <= b.ha && Math.abs(-da * uc + dc * ua) <= b.hc) return true
    }
    return false
  }
}

function circleV(a: number, c: number, r: number, n: number): V2[] {
  const out: V2[] = []
  for (let k = 0; k < n; k++) {
    const t = ((k + 0.5) / n) * Math.PI * 2
    out.push([a + r * Math.cos(t), c + r * Math.sin(t)])
  }
  return out
}

function monasteries(m: Mon): void {
  // GRAN METEORO (Metamorfosis): katholikon con la cúpula alta sobre tambor de doce lados y otra
  // más baja sobre el nártex; el edificio largo de cuatro pisos con galerías al oeste; celdas,
  // refectorio y cocina alrededor del patio; campanario encalado; torre del torno al norte
  m.church(1066256733, 11, [[0.15, 3.1, 6.5], [-0.55, 2.2, 3.2]])
  const gmMain = m.house(1066256734, 8)
  m.gallery(gmMain.r, 2, gmMain.top + 4.5, 0.15, 0.85)
  const gmWest = m.house(1066256735, 13, { depth: 4 })
  m.gallery(gmWest.r, 0, gmWest.top + 9.5, 0.08, 0.92, 1.4)
  m.gallery(gmWest.r, 0, gmWest.top + 6.3, 0.08, 0.92, 1.4)
  m.house(1066256736, 6, { depth: 2.5 })
  m.house(1066256737, 8)
  m.house(1066256738, 6, { depth: 3 })
  m.house(1066256739, 6, { depth: 3.5 })
  m.house(1066256740, 5, { depth: 2 })
  m.house(1066256741, 7, { depth: 3.2 })
  m.house(1066256742, 5, { depth: 2 })
  const gmWinch = m.house(1066256750, 11, { depth: 3.4 })
  m.gallery(gmWinch.r, 1, gmWinch.eave - 3.4, 0.3, 0.8, 1.8)
  m.house(1066256751, 8, { depth: 3.6 })
  m.tower(1066256769, 14, PLASTER)

  // VARLAAM (Todos los Santos): katholikon de dos cúpulas, la capilla de los Tres Jerarcas,
  // el refectorio y las celdas sobre el borde, y la torre del torno con su galería de madera
  m.church(1064680429, 9, [[0.2, 2.6, 4.2], [-0.45, 1.9, 2.6]])
  m.church(1064680432, 5.5, [[0, 1.4, 1.8]], false)
  m.house(1064680430, 8)
  const vMain = m.house(1064680431, 10)
  m.gallery(vMain.r, 2, vMain.top + 6.8, 0.1, 0.6)
  m.house(1064680433, 9)
  const vWinch = m.house(1064680426, 12, { depth: 4 })
  m.gallery(vWinch.r, 0, vWinch.eave - 3.4, 0.2, 0.8, 1.8)
  m.house(1064680434, 5, { depth: 1.8 })

  // ROUSANOU (Santa Bárbara): el edificio de varios pisos que ocupa toda la aguja y la iglesia
  // de la Metamorfosis con su cúpula
  const rMain = m.house(379736574, 13, { drop: 40 })
  m.gallery(rMain.r, 3, rMain.top + 9.6, 0.2, 0.7)
  m.church(1369606372, 9, [[0.1, 2.2, 3]])

  // SAN NICOLÁS ANAPAFSAS: la casa alta de piedra sobre la aguja, con galería de madera
  const nMain = m.house(1066373214, 13, { drop: 30 })
  m.gallery(nMain.r, 0, nMain.top + 9.6, 0.2, 0.75)
  m.house(1066373217, 4, { depth: 1.6 })

  // SANTÍSIMA TRINIDAD: las dependencias alrededor del patio
  m.house(1064663873, 7)
  m.house(756950832, 4, { depth: 2 })
  m.house(1064663870, 5, { depth: 1.7 })
  m.house(1064663871, 6, { depth: 3 })

  // SAN ESTEBAN: el gran edificio de celdas en el borde sobre Kalambaka, la iglesia de San
  // Charalambos con su cúpula sobre tambor, la iglesia vieja y la capilla
  m.house(1064658387, 9)
  m.church(1064658382, 10, [[0.05, 3.2, 5]])
  m.church(1064658383, 6.5, [], false)
  m.house(1064658386, 4, { depth: 2 })
}

/** huellas de OSM de los edificios de los monasterios (a, c desde el origen, antihorario) */
const FOOTPRINTS: Record<number, string> = {
  1066256733: '886.4,-332.0 877.0,-338.6 866.3,-322.9 875.8,-316.4',
  1066256734: '887.3,-285.9 891.8,-294.7 889.1,-303.7 886.9,-305.9 898.0,-322.6 892.5,-327.1 886.4,-332.0 875.8,-316.4 866.3,-322.9 863.8,-324.2 859.2,-317.2 869.3,-309.7 867.6,-305.2 853.5,-294.5 859.9,-283.9 854.1,-279.5 849.2,-289.9 838.9,-284.9 841.6,-274.5 841.2,-270.8 836.1,-272.2 835.3,-266.9 843.9,-265.2 850.3,-269.6 854.5,-272.4 859.6,-266.4 861.4,-267.0 867.8,-265.8 868.6,-266.6 871.6,-269.7 870.8,-271.1 879.4,-278.2 884.2,-278.9 885.0,-278.0 887.2,-275.8 888.4,-274.6 889.5,-273.4 894.4,-278.8',
  1066256735: '841.6,-320.1 836.4,-317.8 837.6,-310.8 838.0,-308.8 845.3,-293.0 852.7,-296.5',
  1066256736: '860.3,-324.7 856.8,-327.4 848.5,-316.3 852.1,-313.7',
  1066256737: '911.1,-345.6 884.9,-336.7 886.4,-332.0 892.5,-327.1 906.0,-331.2 905.0,-334.3 909.8,-335.9 913.8,-337.3',
  1066256738: '886.9,-345.9 881.3,-348.2 878.9,-342.0 884.5,-339.8',
  1066256739: '879.4,-380.6 878.6,-381.1 879.2,-382.0 876.2,-384.0 875.6,-382.9 873.5,-384.3 868.2,-376.0 874.1,-372.2',
  1066256740: '871.3,-359.2 868.4,-357.1 872.3,-351.5 875.2,-353.5',
  1066256741: '927.0,-356.2 913.6,-349.1 916.4,-343.6 929.8,-350.7',
  1066256742: '910.8,-356.8 900.9,-353.8 902.1,-350.1 911.9,-353.1',
  1066256750: '934.9,-235.4 929.3,-239.0 927.7,-236.3 920.1,-224.4 925.6,-220.8',
  1066256751: '925.8,-273.0 923.3,-269.7 912.5,-255.1 918.1,-251.2 923.5,-261.1 930.7,-269.1',
  1066256769: '847.7,-323.0 845.9,-325.1 843.4,-324.7 842.4,-322.2 844.0,-320.3 846.5,-320.3',
  1064680426: '729.8,10.6 726.4,12.0 724.6,7.9 722.3,8.9 722.0,8.0 718.4,9.6 719.1,11.4 716.0,12.7 720.7,23.9 730.1,19.9 732.0,19.1 733.2,18.5',
  1064680428: '703.9,11.5 704.7,11.7 705.5,11.7 706.2,11.3 706.8,10.8 707.2,10.1 707.3,9.3 707.2,8.5 706.8,7.8 706.2,7.3 705.6,7.0 704.8,6.9 704.0,7.1 703.4,7.5 702.9,8.1 702.6,8.8 702.6,9.6 702.8,10.4 703.2,11.0',
  1064680429: '740.9,14.4 738.9,-2.1 732.3,-1.4 734.3,15.2',
  1064680430: '738.9,-2.1 741.0,-2.3 739.6,-15.7 729.9,-14.7 730.1,-12.7 731.3,-1.3 732.3,-1.4',
  1064680431: '756.4,8.8 755.7,8.3 756.2,5.1 752.3,-10.4 747.4,-16.5 739.6,-15.7 741.0,-2.3 743.2,12.4 749.8,11.4 754.6,12.7',
  1064680432: '741.1,-27.5 737.2,-28.5 735.4,-21.9 739.4,-20.8',
  1064680433: '739.4,-20.8 739.1,-19.6 747.4,-16.5 749.3,-21.3 751.9,-28.0 750.7,-28.4 752.0,-32.0 747.3,-34.0 748.6,-37.3 747.3,-37.9 750.0,-45.2 740.6,-49.7 740.8,-51.4 739.7,-51.3 739.8,-52.2 733.8,-51.8 730.5,-54.4 722.5,-39.4 720.8,-39.5 719.4,-38.8 718.6,-37.8 717.9,-35.9 717.8,-34.4 718.2,-32.6 719.1,-31.1 717.2,-13.5 730.1,-12.7 729.9,-14.7 730.7,-29.7 735.4,-40.2 737.3,-38.7 734.6,-31.2 737.2,-28.5 741.1,-27.5',
  1064680434: '708.2,-4.0 715.0,-7.4 713.6,-10.3 706.8,-6.8 707.8,-4.8',
  379736574: '348.4,174.7 352.3,171.1 357.5,175.8 364.8,170.3 362.8,165.7 360.0,167.8 357.5,164.4 349.0,168.7 345.9,171.2 344.2,168.0 335.2,158.4 316.5,181.6 325.5,189.1 331.0,183.2 334.3,185.7 344.5,180.7 349.2,176.5',
  1369606372: '357.5,164.4 360.4,162.7 353.4,148.5 349.9,147.4 346.0,147.5 342.4,150.1 341.7,153.3 349.0,168.7',
  1066373214: '588.0,-470.5 580.7,-453.8 596.1,-446.9 601.6,-448.7 602.2,-450.1 604.9,-448.9 606.0,-451.1 607.0,-453.2 601.1,-456.0 601.9,-458.0 592.2,-462.4 594.5,-467.6',
  1066373217: '617.1,-445.4 614.7,-450.2 611.7,-448.7 614.1,-444.0',
  756950832: '-568.6,461.7 -572.4,463.4 -570.0,468.6 -566.2,466.8',
  1064663870: '-552.8,474.0 -551.1,471.0 -560.1,465.8 -561.8,468.8',
  1064663871: '-541.8,483.5 -545.2,481.6 -544.2,480.0 -549.3,477.1 -553.3,484.2 -544.9,489.0',
  1064663873: '-557.4,493.9 -565.4,497.9 -575.6,478.1 -574.2,477.2 -579.3,467.5 -582.3,469.1 -584.6,470.2 -586.4,471.1 -589.4,465.2 -597.4,468.7 -585.6,493.7 -592.3,498.2 -585.2,511.7 -588.4,513.5 -585.7,519.4 -577.7,514.9 -571.8,511.5 -570.8,513.0 -566.4,510.7 -563.3,509.1 -561.8,508.3 -554.2,504.3 -552.8,503.6',
  1064658382: '-1021.0,712.5 -1029.0,726.9 -1020.8,731.5 -1012.9,717.3',
  1064658383: '-1047.5,750.5 -1051.0,745.8 -1059.8,752.3 -1056.4,757.0',
  1064658386: '-1070.9,748.4 -1074.8,748.3 -1074.9,754.6 -1071.1,754.7',
  1064658387: '-1003.1,756.2 -998.7,750.7 -993.5,716.8 -1002.2,706.3 -1012.6,698.4 -1020.5,696.4 -1029.2,703.6 -1023.0,710.3 -1021.0,712.5 -1012.9,717.3 -1008.1,720.9 -1010.9,742.8 -1006.9,745.6 -1007.3,747.1 -1012.0,753.8 -1024.4,745.9 -1018.6,735.2 -1024.4,732.0 -1026.7,735.3 -1032.5,732.0 -1037.2,740.2 -1032.7,743.5 -1042.7,761.2 -1038.3,763.9 -1035.1,758.1 -1021.1,765.4 -1024.4,771.4 -1014.6,776.9',
}

// ---------------------------------------------------------------------------
// Construcción
// ---------------------------------------------------------------------------

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const rs = rocks()
  // Terrarium en (a, c), en m s. n. m.
  const raw = (a: number, c: number) => (ground(a, c) ?? 0) + G0
  rs.forEach((r, k) => buildRock(p, r, k, raw))
  const m = new Mon(p, (a, c) => corrected(a, c, raw(a, c)) - G0)
  monasteries(m)
  return {
    object: meshOf(p, material),
    inside: (x, y, z) => inRock(-z, x, y) || m.inside(-z, x, y),
  }
}

/**
 * ¿En la franja de una pared (de 9 m fuera a 2,5 m dentro del contorno)? Ahí el relieve es la
 * rampa tapada por la pared: sin árboles (Trees.ts no los pone en la zona del monumento). No cae
 * ningún edificio de OSM que no sea de los monasterios modelados: las rocas con ermitas metidas
 * en la pared (Ypapanti, Badovas, San Antonio…) se dejan sin pared.
 */
function inWallBand(a: number, c: number): boolean {
  const list = near(a, c)
  if (!list) return false
  for (const k of list) {
    const r = rockList![k]
    if (a < r.a0 - 10 || a > r.a1 + 10 || c < r.c0 - 10 || c > r.c1 + 10) continue
    const e = probe(r, a, c)
    const sd = e.inside ? e.d : -e.d
    if (sd > -9 && sd < 2.5) return true
  }
  return false
}

/** ¿dentro (o a menos de 3 m) de la huella de un edificio de los monasterios modelados? */
let footRings: V2[][] | null = null
function inMonastery(a: number, c: number): boolean {
  footRings ??= Object.keys(FOOTPRINTS).map((k) => ringOf(Number(k)))
  for (const r of footRings) {
    let ins = false
    let d = Infinity
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [ai, ci] = r[i]
      const [aj, cj] = r[j]
      if (ci > c !== cj > c && a < ((aj - ai) * (c - ci)) / (cj - ci) + ai) ins = !ins
      const da = ai - aj
      const dc = ci - cj
      const L2 = da * da + dc * dc
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((a - aj) * da + (c - cj) * dc) / L2)) : 0
      d = Math.min(d, Math.hypot(a - aj - t * da, c - cj - t * dc))
    }
    if (ins || d < 3) return true
  }
  return false
}

export const METEORA: LandmarkDef = {
  id: 'meteora',
  lat: LAT0,
  lon: LON0,
  yaw: 0,
  replaces: 0,
  // solo los edificios de OSM de los monasterios modelados
  zone: (lat, lon) => {
    const [a, c] = toLocal(LAT0, LON0, lat, lon)
    return inMonastery(a, c) || inWallBand(a, c)
  },
  extent: 1700,
  patch: meteoraPatch(),
  build,
}

// ---------------------------------------------------------------------------
// Datos de las rocas (generados de OSM y Terrarium): 'subida|a,c,cima,pie a,c,cima,pie …'
// con a = norte y c = este (m desde el origen) y las cotas en m s. n. m.
// ---------------------------------------------------------------------------

// <ROCAS>
const ROCK_DATA: string[] = [
  // vía 629598656 Τοίχος Γάμα (Γ)
  '0|-93,169,487,461 -104,160,494,472 -115,151,498,485 -128,151,499,491 -142,145,502,497 -157,139,503,500 -167,131,505,502 -178,124,507,503 -175,111,509,505 -171,97,509,506 -159,95,509,506 -147,92,509,507 -149,80,509,507 -152,69,509,506 -157,57,508,503 -168,46,508,501 -179,36,507,498 -190,26,506,495 -202,15,505,491 -214,7,504,487 -227,-1,504,486 -239,-9,504,487 -243,-24,501,483 -246,-40,498,478 -247,-57,493,474 -248,-74,489,473 -256,-79,490,474 -264,-85,488,474 -266,-100,483,472 -268,-115,481,469 -283,-124,481,466 -299,-132,479,463 -314,-141,473,460 -330,-150,468,456 -345,-159,465,452 -361,-168,461,449 -376,-176,458,446 -392,-185,453,443 -408,-194,450,440 -420,-193,449,440 -433,-191,447,439 -449,-197,443,439 -465,-202,440,437 -481,-208,437,434 -498,-214,434,430 -514,-219,432,427 -526,-219,430,424 -538,-218,428,421 -552,-211,425,417 -566,-203,424,411 -559,-190,425,412 -553,-176,426,412 -547,-162,427,413 -540,-148,429,414 -530,-134,431,417 -520,-120,432,419 -510,-106,433,422 -500,-92,436,425 -490,-78,440,427 -485,-64,445,428 -479,-51,449,429 -474,-38,452,430 -469,-24,453,431 -464,-9,453,434 -476,3,448,430 -476,12,449,426 -476,22,448,427 -463,31,452,436 -450,40,459,442 -437,50,470,442 -447,56,467,440 -445,71,468,438 -431,81,472,446 -418,90,477,451 -404,99,480,457 -393,100,482,465 -383,101,488,466 -373,111,491,464 -363,122,491,473 -376,120,480,468 -389,117,475,464 -402,115,476,457 -404,126,478,450 -405,137,474,440 -402,149,472,428 -399,162,468,419 -396,175,464,417 -381,184,467,417 -367,194,470,423 -353,204,478,422 -338,213,481,421 -328,221,479,421 -318,230,481,424 -307,238,480,426 -292,242,480,435 -276,247,482,443 -263,255,483,446 -251,262,481,449 -238,270,478,453 -226,278,475,456 -211,285,472,460 -196,292,471,463 -182,299,469,465 -167,305,468,463 -153,312,465,459 -137,315,461,454 -122,319,459,448 -119,306,459,444 -131,294,462,451 -143,281,470,453 -129,278,468,451 -115,275,465,445 -116,266,466,444 -117,257,467,447 -129,247,472,453 -141,238,478,462 -153,228,485,470 -154,218,491,473 -155,209,497,473 -140,214,491,468 -125,219,484,458 -111,225,474,450 -96,230,463,442 -82,235,453,436 -67,240,444,429 -52,246,442,422 -53,228,446,424 -54,210,450,428 -64,199,456,434 -73,188,468,441 -83,178,478,451',
  // vía 629598652 Stylos Stagon (Pillar of Stagi)
  '0|170,-339,326,324 179,-327,329,325 187,-316,332,326 195,-304,334,328 205,-303,332,325 215,-302,331,323 228,-310,329,320 233,-325,327,319 229,-339,326,318 220,-353,325,317 211,-366,323,316 203,-379,323,314 194,-392,321,312 186,-407,319,310 179,-421,317,307 171,-436,314,304 164,-450,312,301 158,-460,310,300 151,-469,308,298 139,-475,308,298 133,-473,307,299 130,-463,308,301 132,-450,310,304 134,-436,313,308 138,-421,316,311 142,-406,319,314 146,-391,322,317 142,-383,328,318 134,-397,327,316 126,-411,325,313 118,-425,322,310 110,-439,319,307 102,-453,316,305 94,-467,313,302 86,-480,310,300 78,-493,307,298 70,-507,304,296 62,-520,302,294 54,-533,299,292 46,-547,297,290 38,-560,295,288 28,-569,293,286 26,-583,289,284 23,-596,286,281 21,-610,284,281 12,-623,282,280 3,-636,280,279 -6,-649,281,279 -15,-662,284,281 -24,-675,288,283 -33,-688,291,286 -42,-701,294,290 -58,-709,296,287 -73,-717,296,284 -83,-716,297,283 -94,-715,297,283 -98,-706,297,286 -103,-696,297,288 -115,-699,298,286 -127,-706,296,282 -140,-712,295,280 -151,-703,295,279 -155,-694,295,280 -159,-685,295,280 -153,-670,296,284 -147,-654,294,289 -141,-638,292,291 -135,-622,292,291 -129,-606,292,291 -123,-591,294,291 -117,-575,296,292 -109,-559,300,294 -102,-543,302,298 -95,-528,305,300 -87,-512,307,303 -80,-497,310,306 -75,-482,314,308 -70,-467,318,312 -65,-452,322,316 -60,-438,330,320 -68,-429,337,323 -76,-419,338,327 -70,-405,340,332 -69,-393,346,336 -68,-381,348,341 -60,-372,350,345 -51,-362,354,348 -42,-352,356,351 -30,-341,359,354 -17,-329,363,357 -5,-317,366,360 11,-312,366,361 27,-307,365,360 43,-301,365,360 53,-296,365,360 62,-291,369,360 61,-279,379,365 60,-266,387,372 58,-254,388,380 71,-251,386,381 84,-249,387,381 96,-236,392,386 108,-224,395,388 120,-211,398,388 132,-199,399,390 144,-186,401,390 156,-174,403,380 169,-175,404,369 174,-186,402,369 178,-198,393,367 183,-209,384,360 192,-222,372,349 209,-225,361,336 220,-233,359,329 218,-245,359,327 216,-257,357,326 204,-267,360,329 192,-278,362,332 183,-292,360,332 173,-305,355,330 169,-318,348,326 165,-331,341,324 161,-344,328,324',
  // vía 379736578
  '0|-316,-111,486,469 -330,-119,475,469 -345,-128,468,466 -359,-137,464,463 -374,-146,461,459 -388,-154,459,456 -402,-163,456,453 -417,-172,452,449 -427,-175,449,447 -437,-179,450,445 -431,-166,450,448 -425,-152,456,448 -433,-150,450,452 -441,-161,447,450 -450,-171,445,447 -458,-182,442,443 -467,-193,439,441 -480,-202,438,439 -489,-197,438,437 -498,-191,437,435 -500,-177,438,430 -502,-162,439,429 -504,-148,439,426 -496,-134,440,429 -488,-120,440,431 -480,-106,442,438 -488,-112,435,438 -496,-118,434,436 -504,-118,435,429 -498,-103,435,426 -492,-89,439,427 -486,-75,443,428 -480,-61,448,430 -474,-46,452,431 -468,-32,454,432 -462,-18,455,433 -461,-7,454,437 -474,3,449,431 -473,13,450,427 -473,22,449,429 -460,30,453,437 -448,38,460,449 -435,47,466,453 -424,57,472,455 -413,67,477,459 -402,78,481,464 -387,88,486,469 -372,97,492,471 -364,111,494,470 -356,125,493,485 -369,126,483,488 -381,127,479,483 -393,128,478,472 -392,142,478,428 -379,148,481,427 -366,153,486,435 -353,159,490,439 -341,167,493,440 -328,175,495,434 -316,183,496,431 -304,191,497,437 -292,199,498,444 -281,208,497,448 -270,216,495,452 -259,225,495,455 -249,234,493,459 -234,240,491,465 -220,247,488,468 -206,253,484,471 -191,259,478,472 -177,265,475,472 -163,271,475,462 -173,263,475,478 -183,254,477,481 -193,245,481,483 -190,231,492,478 -179,233,490,477 -169,235,491,473 -163,221,490,485 -175,212,490,496 -188,203,493,499 -200,193,498,501 -205,181,503,504 -209,169,505,506 -213,156,508,506 -200,160,506,502 -187,164,505,500 -173,168,503,498 -160,171,502,498 -144,180,499,495 -128,188,494,492 -112,196,485,484 -97,204,483,444 -106,191,484,482 -115,178,492,493 -127,168,498,500 -140,157,501,503 -153,146,502,505 -166,136,504,506 -180,127,506,507 -193,118,507,509 -206,108,509,510 -220,99,510,512 -233,90,512,512 -246,81,512,512 -233,77,511,512 -219,73,511,512 -219,63,511,511 -218,53,509,511 -207,52,508,510 -195,51,508,509 -205,39,509,504 -216,27,508,500 -227,15,507,496 -237,3,506,491 -248,-10,505,488 -263,-16,506,491 -279,-23,505,492 -294,-29,503,495 -295,-42,501,498 -296,-54,499,495 -297,-67,494,496 -292,-75,491,492 -291,-86,489,485 -291,-97,487,483 -295,-112,484,475 -307,-118,484,467',
  // vía 118610637
  '0|-642,-355,409,406 -645,-372,409,408 -648,-390,409,412 -652,-407,409,411 -655,-424,409,413 -658,-442,409,408 -662,-459,408,406 -665,-477,408,406 -667,-494,407,405 -669,-511,407,403 -670,-529,405,401 -672,-546,404,398 -674,-563,403,394 -685,-572,399,388 -695,-581,394,397 -706,-590,389,391 -717,-599,385,386 -732,-606,380,380 -748,-612,375,375 -763,-619,370,367 -778,-626,366,329 -790,-617,366,340 -802,-608,364,341 -814,-600,361,342 -826,-591,358,342 -837,-577,355,340 -848,-563,352,337 -859,-549,348,334 -870,-535,345,327 -867,-519,346,326 -865,-503,347,325 -862,-487,347,323 -860,-470,348,320 -858,-454,348,317 -855,-438,348,315 -853,-422,348,314 -850,-406,348,315 -848,-390,348,319 -835,-379,351,332 -823,-367,356,336 -811,-356,360,341 -798,-344,364,345 -786,-333,369,346 -782,-317,369,345 -778,-302,368,345 -774,-286,368,344 -771,-271,368,344 -763,-258,370,346 -755,-245,370,348 -759,-232,366,346 -762,-219,364,341 -757,-205,364,341 -751,-192,364,342 -746,-178,364,342 -740,-165,363,341 -732,-161,365,345 -723,-158,364,349 -714,-167,366,354 -706,-175,370,360 -697,-189,374,366 -689,-203,379,371 -681,-216,384,376 -673,-230,389,381 -665,-243,391,386 -671,-250,391,399 -660,-256,401,401 -647,-257,407,406 -634,-257,408,413 -635,-273,406,415 -646,-282,404,411 -658,-290,400,408 -666,-305,398,406 -673,-321,399,404 -660,-315,408,401 -647,-309,408,411 -645,-324,406,413 -643,-340,408,413',
  // vía 629598669
  '0|-484,1,433,430 -485,-14,433,429 -487,-30,434,429 -496,-44,431,426 -505,-58,428,424 -514,-72,425,422 -523,-86,422,419 -533,-100,420,416 -542,-114,418,414 -551,-128,416,412 -560,-142,414,410 -569,-157,412,408 -578,-171,410,406 -587,-185,409,404 -596,-199,408,403 -606,-213,407,402 -615,-227,407,401 -624,-228,406,397 -634,-229,404,394 -648,-223,399,388 -662,-218,396,382 -670,-204,393,377 -678,-191,388,371 -686,-177,383,366 -694,-164,378,361 -702,-150,373,355 -710,-137,368,349 -718,-123,364,342 -718,-110,362,338 -719,-97,359,332 -722,-82,353,323 -725,-67,348,316 -718,-54,348,314 -712,-41,347,314 -706,-28,346,315 -695,-17,347,319 -684,-6,347,322 -673,5,349,322 -661,15,350,322 -649,26,354,324 -637,36,362,330 -625,47,370,340 -613,57,378,351 -601,67,385,359 -589,78,391,367 -577,88,396,375 -567,92,400,381 -558,97,403,386 -543,97,410,393 -531,100,416,397 -519,104,418,401 -510,95,419,408 -501,85,423,414 -498,69,425,419 -494,52,427,423 -491,35,429,426 -487,18,431,428',
  // vía 629598664 Ambaria
  '0|-722,-1083,282,265 -729,-1095,282,264 -740,-1102,283,265 -751,-1110,285,265 -762,-1118,285,265 -772,-1116,287,268 -782,-1115,287,270 -787,-1103,289,276 -791,-1091,296,281 -799,-1081,313,286 -815,-1081,320,289 -829,-1087,321,289 -844,-1092,326,290 -854,-1107,314,288 -864,-1121,301,283 -874,-1135,293,277 -884,-1149,286,272 -893,-1163,281,267 -910,-1160,281,267 -915,-1143,286,270 -919,-1127,292,274 -924,-1110,298,278 -919,-1093,308,284 -915,-1077,321,291 -910,-1060,321,301 -905,-1043,321,311 -907,-1028,328,312 -908,-1013,330,312 -921,-1003,324,311 -933,-993,320,306 -946,-984,322,298 -959,-974,324,279 -953,-965,323,287 -948,-956,323,301 -936,-949,322,320 -925,-942,324,321 -913,-935,332,322 -903,-922,340,323 -892,-908,347,327 -882,-895,357,335 -879,-880,362,344 -875,-865,359,347 -864,-853,354,338 -854,-841,346,329 -843,-829,337,320 -832,-817,326,314 -821,-805,317,310 -810,-793,314,305 -799,-798,316,300 -799,-812,317,299 -799,-826,322,299 -798,-840,327,300 -798,-853,333,302 -793,-868,336,302 -787,-882,337,302 -780,-897,339,301 -773,-911,334,299 -767,-925,326,297 -760,-940,324,295 -753,-954,322,292 -746,-969,317,288 -739,-983,310,284 -732,-998,302,280 -729,-1012,299,277 -726,-1027,294,274 -722,-1042,290,271 -719,-1057,286,268 -716,-1072,282,265',
  // vía 629598685
  '0|-741,611,507,498 -751,600,503,495 -761,589,500,492 -770,578,498,488 -782,568,495,483 -795,557,491,478 -807,547,488,473 -819,537,485,465 -831,527,482,460 -841,516,478,454 -851,505,474,446 -862,494,471,440 -872,482,466,434 -882,471,459,427 -893,460,451,417 -906,449,443,406 -920,438,431,393 -933,428,422,368 -948,435,422,371 -950,448,424,391 -942,463,434,406 -929,475,446,419 -916,487,457,438 -902,499,464,455 -889,512,471,462 -876,522,475,465 -862,533,478,469 -849,543,482,474 -835,554,486,479 -822,565,489,484 -808,575,492,487 -807,590,501,490 -823,582,500,488 -834,572,498,485 -845,561,495,480 -856,551,494,474 -867,540,492,468 -879,530,489,464 -890,519,487,455 -898,516,488,453 -898,526,487,472 -890,540,490,479 -881,554,493,484 -873,568,495,488 -864,581,497,491 -861,596,505,500 -870,583,504,491 -879,571,500,488 -888,559,497,485 -897,547,495,481 -903,535,491,476 -909,522,487,469 -915,510,482,456 -921,497,474,442 -935,487,462,423 -944,487,466,423 -938,499,467,436 -933,511,485,435 -947,501,466,434 -952,492,455,428 -956,484,448,419 -965,475,442,410 -973,466,436,399 -988,457,426,381 -1003,449,411,366 -1015,448,404,357 -1028,447,391,355 -1039,434,370,344 -1050,421,358,334 -1055,420,364,329 -1057,435,368,336 -1063,449,377,336 -1069,463,380,344 -1064,479,389,351 -1059,494,399,359 -1053,509,411,371 -1048,525,423,385 -1038,539,438,399 -1029,554,451,411 -1019,568,459,428 -1010,582,466,444 -1000,597,471,452 -992,601,474,456 -984,606,476,460 -968,603,485,469 -959,613,494,474 -951,625,498,479 -944,637,501,484 -933,645,505,491 -921,654,509,496 -910,662,515,501 -916,673,516,497 -923,684,515,496 -929,696,515,495 -932,706,515,497 -930,715,516,499 -927,724,518,501 -928,738,520,503 -930,751,522,505 -924,765,525,509 -919,778,528,514 -911,787,531,518 -903,796,530,524 -907,782,530,520 -906,768,527,518 -906,754,523,515 -903,736,520,513 -900,718,518,512 -897,701,516,512 -894,683,516,511 -891,665,516,510 -891,656,512,508 -883,644,512,509 -875,633,511,506 -866,621,507,502 -850,618,504,501 -835,619,503,500 -820,620,503,500 -806,621,502,500 -791,622,502,501 -776,623,502,501 -763,633,507,503 -749,643,510,507 -736,653,514,510 -724,665,517,514 -711,677,521,517 -699,689,525,520 -689,693,524,521 -694,682,524,517 -698,671,522,515 -699,658,518,512 -701,645,516,508 -712,634,514,505 -723,623,511,501 -732,617,509,500',
  // vía 415534149
  '0|404,-941,345,339 396,-951,345,335 388,-961,340,332 385,-977,335,329 382,-993,333,325 372,-1003,330,322 361,-1014,327,320 351,-1024,323,319 340,-1034,320,317 326,-1042,318,315 311,-1050,316,313 296,-1057,315,310 279,-1060,313,307 261,-1064,311,304 250,-1062,310,303 238,-1061,307,302 222,-1067,304,300 210,-1067,304,298 207,-1061,304,298 208,-1050,305,298 208,-1038,305,299 212,-1035,306,299 206,-1023,305,299 200,-1012,304,298 205,-1000,305,298 219,-989,306,299 235,-982,310,302 244,-969,311,303 260,-964,314,308 277,-958,319,311 293,-952,327,316 283,-951,322,313 273,-950,318,311 257,-956,312,307 241,-963,309,303 228,-958,309,299 238,-943,310,301 249,-935,313,304 260,-926,316,307 272,-923,319,311 284,-920,323,314 296,-916,328,318 308,-908,333,321 321,-899,341,325 323,-890,348,327 309,-885,342,320 319,-871,346,322 329,-857,355,324 340,-844,360,326 346,-827,355,326 352,-811,357,326 359,-794,367,327 357,-780,365,326 355,-767,357,322 353,-753,351,315 368,-744,354,321 383,-734,354,324 397,-724,352,325 406,-713,348,325 414,-701,342,324 423,-690,341,324 431,-694,343,328 439,-698,341,332 430,-707,342,333 420,-716,345,334 429,-727,354,338 437,-737,359,344 446,-748,361,347 454,-759,363,349 460,-774,364,351 466,-790,363,352 471,-805,361,352 467,-822,364,354 463,-840,367,355 460,-857,369,356 456,-874,369,358 447,-889,368,357 438,-904,365,353 424,-910,364,349 411,-917,361,346 397,-923,357,341 383,-930,353,337 369,-930,350,335 354,-930,346,332 340,-931,342,329 325,-931,334,325 317,-940,329,323 308,-949,324,325 326,-946,331,324 344,-944,335,329 361,-941,338,333 379,-938,342,336 391,-939,345,338',
  // vía 118610640
  '0|94,-467,313,302 86,-480,310,300 78,-493,307,298 70,-507,304,296 62,-520,302,294 54,-533,299,292 46,-547,297,290 38,-560,295,288 28,-569,293,286 20,-576,292,290 11,-583,291,288 -5,-581,291,286 -16,-569,292,292 -16,-558,293,295 -15,-547,294,298 -5,-542,294,299 6,-536,296,300 8,-523,300,302 9,-510,303,305 6,-493,308,309 3,-477,313,314 0,-460,317,319 1,-446,321,324 1,-432,325,329 5,-418,329,333 8,-404,334,338 11,-391,338,343 15,-377,342,348 21,-362,347,353 26,-347,352,358 32,-331,357,364 38,-316,362,368 43,-301,365,360 53,-296,365,360 62,-291,369,360 61,-279,379,365 60,-266,387,372 58,-254,388,380 71,-251,386,381 84,-249,387,381 96,-236,392,386 108,-224,395,388 120,-211,398,388 132,-199,399,390 144,-186,401,390 156,-174,403,380 169,-175,404,369 174,-186,402,369 178,-198,393,367 183,-209,384,360 192,-222,372,349 209,-225,361,336 220,-233,359,329 218,-245,359,327 216,-257,357,326 204,-267,360,329 192,-278,362,332 183,-292,360,332 173,-305,355,330 169,-318,348,326 165,-331,341,324 161,-344,334,329 152,-359,330,327 144,-374,331,326 136,-390,329,318 128,-405,326,315 119,-421,323,311 111,-436,320,308 103,-451,316,305',
  // vía 1066256764
  '53|910,-306,612,555 918,-320,612,553 926,-334,611,551 938,-346,610,547 950,-359,607,541 962,-372,604,536 974,-384,599,531 983,-397,595,528 992,-410,592,524 1001,-423,588,516 1011,-436,585,502 1020,-449,581,490 1027,-466,575,477 1027,-476,573,466 1025,-488,571,457 1018,-494,572,474 1001,-500,578,492 985,-505,583,502 972,-504,586,511 959,-504,590,518 947,-505,591,522 936,-507,591,522 924,-502,592,517 911,-490,594,516 900,-478,596,516 889,-466,596,515 879,-454,591,520 873,-466,584,515 864,-471,584,507 856,-470,584,497 848,-457,585,490 840,-445,586,486 838,-433,588,487 836,-421,590,492 841,-407,596,497 835,-398,597,496 830,-390,596,500 818,-386,589,494 812,-379,589,482 807,-372,585,488 794,-369,576,476 786,-358,575,466 779,-347,572,466 772,-335,570,466 767,-325,569,476 774,-312,575,487 773,-294,578,494 782,-278,583,505 790,-263,588,514 795,-249,590,519 800,-235,592,524 804,-221,592,523 813,-213,593,525 824,-210,594,528 832,-212,594,532 842,-224,596,537 852,-235,598,542 852,-245,599,542 860,-246,603,544 868,-252,604,546 880,-266,607,549 891,-279,610,553 902,-293,611,555',
  // vía 379737940
  '0|-222,-207,445,441 -225,-191,448,437 -228,-175,454,444 -226,-160,458,450 -224,-144,463,455 -222,-128,467,460 -221,-113,469,465 -219,-97,470,467 -210,-91,469,467 -202,-86,469,466 -192,-87,468,465 -183,-87,467,464 -175,-82,466,464 -167,-77,466,464 -153,-75,465,464 -146,-67,465,464 -138,-59,465,464 -122,-53,465,463 -106,-47,464,463 -90,-41,465,463 -73,-36,466,463 -56,-31,467,463 -39,-26,467,461 -22,-22,464,458 -8,-20,463,449 4,-31,460,436 17,-41,456,423 21,-53,455,420 25,-64,454,426 14,-78,456,443 3,-92,460,447 -9,-106,462,449 -20,-120,463,447 -28,-132,461,444 -36,-145,457,440 -44,-157,451,433 -51,-170,445,427 -60,-179,440,423 -69,-188,436,419 -78,-197,433,414 -88,-197,435,416 -94,-191,432,419 -90,-176,436,426 -82,-162,441,433 -74,-149,450,439 -77,-141,459,441 -92,-147,456,433 -108,-154,453,433 -124,-160,452,434 -140,-166,452,433 -155,-172,452,434 -169,-183,451,432 -182,-193,449,430 -195,-204,446,427 -208,-215,444,422',
  // vía 629598653 Surloti
  '0|-288,-254,431,416 -296,-265,429,412 -304,-277,425,408 -312,-288,421,404 -320,-299,418,400 -328,-313,413,394 -336,-327,408,387 -343,-341,403,379 -351,-354,399,363 -367,-361,399,361 -384,-368,398,362 -394,-378,394,361 -404,-389,389,360 -414,-399,386,359 -424,-410,383,357 -434,-421,380,355 -446,-415,381,362 -453,-405,385,368 -460,-394,391,374 -466,-384,395,380 -466,-374,398,385 -466,-364,405,389 -473,-357,411,394 -480,-349,413,399 -480,-337,416,405 -480,-326,418,410 -473,-319,418,413 -466,-312,420,414 -454,-305,420,416 -441,-298,421,416 -437,-282,427,420 -433,-266,430,425 -428,-250,434,429 -422,-238,436,432 -415,-225,438,435 -404,-216,440,437 -393,-206,443,439 -382,-196,446,442 -371,-187,449,445 -360,-179,451,447 -348,-172,454,450 -337,-165,458,453 -325,-157,460,456 -315,-155,462,458 -306,-152,462,459 -300,-162,463,454 -306,-173,461,449 -311,-185,457,446 -316,-196,448,443 -302,-197,446,442 -287,-197,447,441 -289,-207,448,435 -291,-218,444,432 -290,-230,438,427 -289,-242,434,422',
  // vía 629598654 Τοίχος Βήτα (Β)
  '0|22,106,443,406 15,91,446,412 8,76,449,417 1,61,456,424 -6,46,465,437 -17,36,475,444 -28,26,482,454 -39,16,485,465 -50,6,488,470 -64,-3,490,471 -77,-11,491,471 -91,-20,491,468 -107,-28,489,465 -123,-35,486,464 -139,-43,482,464 -155,-51,478,465 -172,-59,476,465 -188,-67,476,466 -204,-74,477,466 -220,-82,477,468 -230,-67,478,471 -232,-50,483,473 -233,-32,488,480 -222,-20,488,482 -210,-9,491,485 -198,3,493,488 -187,14,496,492 -175,26,500,496 -164,37,503,500 -152,49,506,503 -145,61,509,505 -138,73,509,507 -130,85,509,506 -123,97,508,503 -109,104,506,497 -95,112,502,489 -81,119,496,479 -67,127,489,467 -53,135,479,454 -39,142,468,441 -25,150,459,430 -9,146,453,423 6,142,446,417 12,130,448,413 17,118,446,411',
  // vía 629598686
  '0|-993,717,494,483 -1006,706,491,476 -1018,695,484,467 -1030,684,478,456 -1043,682,471,447 -1050,668,457,442 -1058,654,445,438 -1065,640,439,425 -1073,626,435,411 -1085,618,424,400 -1097,609,408,392 -1108,601,400,384 -1120,592,394,373 -1132,589,390,363 -1144,585,388,351 -1153,600,389,342 -1159,617,390,342 -1157,627,393,348 -1155,637,394,359 -1146,642,396,368 -1137,647,400,378 -1128,649,403,387 -1120,652,417,393 -1117,663,429,385 -1114,674,428,401 -1100,680,442,399 -1117,683,422,400 -1126,696,423,398 -1134,682,407,390 -1142,668,404,379 -1156,670,404,365 -1163,679,403,352 -1170,688,400,343 -1171,705,404,342 -1172,722,404,348 -1161,727,409,370 -1150,732,422,382 -1139,737,426,395 -1130,749,426,395 -1120,760,437,404 -1110,772,450,409 -1100,784,462,423 -1091,795,476,428 -1087,806,471,435 -1094,813,469,417 -1085,816,472,438 -1077,819,472,449 -1066,808,476,463 -1056,797,488,465 -1046,803,498,470 -1035,808,502,482 -1026,809,505,492 -1016,810,508,496 -1003,821,512,503 -985,820,513,508 -968,819,516,512 -961,816,517,513 -955,809,517,513 -949,802,517,513 -953,792,517,509 -961,785,517,506 -968,786,514,505 -974,770,509,502 -979,755,507,497 -988,751,507,493 -997,754,507,491 -1006,768,508,489 -1015,782,506,498 -1015,777,500,500 -1007,764,500,505 -999,751,500,499 -996,734,496,488',
  // vía 118610635
  '0|-796,-1038,317,297 -808,-1048,319,299 -820,-1057,320,299 -832,-1066,318,299 -843,-1076,323,297 -855,-1085,327,296 -867,-1095,327,290 -882,-1096,326,289 -897,-1097,322,288 -894,-1083,324,307 -891,-1070,327,315 -888,-1056,323,320 -886,-1042,326,321 -892,-1028,331,320 -899,-1014,331,318 -901,-1000,332,322 -902,-987,334,323 -904,-973,336,324 -905,-960,336,325 -899,-943,339,328 -894,-927,343,335 -888,-911,349,346 -882,-895,358,335 -879,-880,362,344 -875,-865,359,347 -864,-853,354,338 -854,-841,346,329 -843,-829,337,320 -832,-817,326,314 -821,-805,317,310 -810,-793,314,305 -799,-798,316,300 -799,-812,317,299 -799,-826,322,299 -798,-840,327,300 -798,-853,332,302 -799,-866,337,306 -801,-879,343,307 -802,-892,349,308 -798,-906,347,308 -795,-921,340,307 -792,-935,330,306 -788,-949,326,304 -785,-964,325,302 -787,-979,324,301 -789,-994,321,301 -792,-1008,319,301 -794,-1023,317,300',
  // vía 629598679
  '0|-719,437,414,402 -714,424,407,390 -709,411,405,378 -719,402,403,369 -728,394,391,364 -737,379,377,353 -745,364,367,342 -754,348,358,333 -761,340,352,327 -768,331,348,321 -779,324,346,313 -790,318,342,310 -801,312,339,304 -817,308,338,301 -833,305,336,299 -849,302,332,296 -865,298,327,294 -881,295,323,291 -897,292,318,289 -913,288,313,287 -929,285,309,286 -945,282,306,285 -957,292,309,289 -968,297,311,291 -979,303,310,293 -979,313,307,297 -967,322,310,302 -955,331,318,307 -944,340,326,314 -932,349,334,321 -921,356,342,327 -909,363,350,335 -898,370,360,344 -886,377,369,353 -875,388,379,365 -863,398,386,376 -852,409,395,384 -848,419,405,391 -843,430,409,399 -830,437,410,404 -821,433,410,399 -813,423,404,391 -805,413,395,382 -797,403,383,375 -781,407,383,377 -765,410,387,379 -762,419,399,385 -758,428,403,393 -744,436,407,400 -731,436,410,400',
  // vía 399713350
  '0|10,114,453,413 5,100,456,417 0,86,457,421 -5,72,462,426 -11,59,469,432 -16,45,475,445 -28,34,483,464 -41,23,487,470 -54,12,490,473 -66,1,492,473 -79,-10,492,471 -94,-17,492,471 -109,-24,491,470 -125,-31,488,470 -140,-38,485,470 -155,-45,482,470 -171,-52,480,470 -186,-59,479,471 -201,-66,480,472 -217,-73,478,475 -223,-58,480,484 -230,-43,484,475 -220,-33,483,493 -211,-22,486,495 -201,-11,488,496 -190,-1,491,498 -178,9,494,501 -167,19,498,503 -156,29,502,505 -145,40,505,507 -133,50,507,509 -124,62,507,509 -116,75,506,509 -107,87,505,508 -98,100,502,506 -82,108,497,501 -67,117,489,493 -51,126,480,482 -35,135,468,469 -20,144,461,436 -10,134,462,424 0,124,457,422',
  // vía 118610625
  '0|-385,-358,402,370 -397,-366,400,366 -409,-375,399,367 -419,-374,399,381 -429,-364,402,396 -438,-354,408,402 -447,-344,412,411 -451,-330,416,418 -454,-315,419,424 -448,-307,419,427 -441,-298,422,416 -437,-283,427,420 -433,-268,430,424 -429,-254,433,428 -422,-239,435,431 -415,-225,438,435 -404,-216,440,437 -393,-206,443,439 -382,-196,446,442 -371,-187,449,445 -359,-180,451,447 -346,-174,454,449 -334,-168,458,462 -321,-161,461,466 -307,-161,461,466 -316,-176,460,455 -325,-191,455,450 -333,-206,450,445 -340,-220,445,441 -346,-234,436,440 -335,-234,433,441 -324,-223,438,444 -313,-211,443,448 -302,-200,445,453 -293,-207,446,448 -298,-221,443,440 -302,-236,438,435 -307,-250,434,428 -312,-263,430,419 -323,-276,426,412 -334,-290,422,407 -345,-304,418,401 -357,-318,414,395 -366,-331,410,388 -376,-345,406,381',
  // vía 399713357
  '0|120,-89,405,370 118,-102,409,375 116,-115,414,378 115,-129,417,383 111,-139,421,391 107,-150,424,398 98,-162,429,408 90,-174,435,410 81,-186,437,407 73,-198,432,404 65,-210,424,400 60,-222,416,395 55,-233,410,390 50,-245,406,383 39,-259,401,376 27,-272,394,371 18,-280,391,369 9,-288,389,366 -2,-290,389,366 -13,-291,389,369 -21,-283,394,373 -32,-291,390,371 -37,-286,388,375 -34,-276,388,381 -27,-264,392,384 -19,-252,398,389 -11,-240,405,394 -10,-230,411,400 -8,-221,414,405 -1,-207,419,411 7,-193,425,417 14,-179,436,423 10,-171,440,427 5,-163,444,430 -9,-161,448,430 -14,-153,447,436 -15,-144,449,440 -15,-135,452,443 -11,-120,454,448 0,-108,452,448 11,-96,450,446 21,-84,447,441 32,-72,444,432 43,-60,439,421 54,-54,435,409 66,-57,436,396 67,-67,436,393 63,-82,440,407 56,-95,444,418 48,-109,446,426 41,-122,447,432 33,-132,449,435 25,-142,450,437 17,-153,445,437 25,-161,437,435 30,-159,439,435 39,-147,438,435 48,-134,435,431 58,-121,432,425 67,-108,427,416 78,-97,421,404 90,-85,410,392 101,-74,401,383 112,-73,402,376 117,-77,404,372',
  // vía 1331980143
  '0|1533,71,489,481 1520,73,491,484 1507,74,493,486 1493,76,497,488 1498,64,494,486 1502,52,493,485 1500,36,492,483 1498,20,491,481 1496,4,488,478 1494,-12,487,475 1485,-22,486,473 1476,-31,485,472 1468,-15,486,478 1460,1,490,483 1452,17,493,487 1444,33,495,490 1436,50,496,492 1432,65,498,494 1428,81,499,496 1435,96,500,498 1442,112,500,499 1451,124,500,498 1460,136,501,498 1443,137,505,499 1436,121,504,499 1429,104,503,498 1416,94,503,497 1401,99,503,497 1403,111,503,500 1404,124,504,502 1412,136,505,502 1419,149,505,503 1427,158,505,503 1434,166,505,503 1445,175,505,503 1456,183,505,502 1467,191,504,500 1480,191,503,497 1492,191,502,494 1500,177,501,491 1509,164,498,489 1517,150,496,486 1523,136,495,484 1528,123,493,483 1533,109,492,482 1538,96,490,481 1543,82,489,480',
  // vía 118610627 Dupiani
  '0|411,-725,354,340 418,-737,356,353 425,-750,364,355 432,-762,370,358 438,-775,374,360 443,-788,377,359 448,-801,378,359 447,-815,379,359 446,-830,379,360 446,-844,378,362 445,-858,376,365 439,-873,374,366 432,-887,370,365 425,-902,366,361 415,-910,363,357 404,-917,359,348 394,-924,356,340 378,-925,354,344 362,-926,350,341 346,-927,347,335 343,-918,348,331 340,-908,349,331 340,-891,354,330 340,-875,360,329 344,-857,364,329 348,-840,359,329 352,-823,354,329 357,-805,361,328 361,-788,367,325 366,-775,367,324 372,-762,366,324 377,-749,361,323 389,-741,360,328 400,-733,357,329',
  // vía 415534146
  '0|789,-615,428,406 777,-617,422,396 766,-618,418,385 756,-603,417,374 746,-589,414,370 736,-574,399,379 736,-591,381,372 737,-608,378,371 738,-624,379,370 728,-627,379,364 719,-630,377,358 710,-619,377,354 701,-608,373,351 692,-598,371,349 683,-587,370,347 670,-577,366,346 657,-568,365,345 656,-556,366,348 660,-546,369,351 663,-537,372,355 675,-529,380,360 684,-514,396,368 676,-502,398,370 669,-490,394,374 684,-486,394,381 699,-483,409,387 704,-469,421,393 703,-454,422,398 714,-444,421,408 722,-458,421,409 731,-472,420,410 740,-486,423,411 748,-500,425,413 757,-514,426,413 766,-528,427,414 774,-542,428,416 783,-555,430,418 792,-569,432,421 797,-586,431,421 801,-602,433,421 795,-609,431,413',
  // vía 1067733104
  '0|1171,-54,524,514 1182,-61,521,517 1176,-45,517,514 1170,-29,518,512 1164,-13,519,511 1167,-6,519,509 1174,-10,519,507 1186,-22,518,506 1198,-33,517,506 1208,-31,513,505 1216,-17,508,501 1224,-10,505,498 1226,-1,504,497 1221,-1,505,497 1214,-9,509,499 1205,-24,512,504 1197,-24,511,507 1190,-12,510,506 1185,3,508,504 1180,17,507,504 1180,29,507,503 1179,41,507,503 1172,54,507,504 1166,66,508,505 1152,77,510,506 1138,88,513,508 1134,103,512,509 1140,105,514,507 1149,100,512,506 1158,90,511,505 1168,80,509,504 1177,70,508,503 1187,60,507,501 1197,48,506,500 1207,35,507,498 1217,22,506,497 1227,10,507,495 1237,-3,507,493 1247,-16,506,489 1252,-28,506,486 1256,-40,505,483 1261,-52,504,479 1263,-64,503,475 1265,-76,502,472 1268,-89,500,467 1259,-104,503,464 1251,-119,506,465 1243,-134,507,470 1238,-137,510,469 1239,-151,506,469 1241,-165,504,461 1238,-175,504,459 1234,-186,505,465 1228,-186,500,476 1218,-172,504,490 1214,-158,508,498 1209,-144,510,503 1205,-129,513,507 1197,-115,517,512 1189,-100,519,516 1181,-85,521,518 1173,-70,521,517 1166,-56,522,517',
  // vía 629598673
  '0|-559,451,467,431 -556,443,469,418 -562,434,467,398 -568,425,461,386 -579,418,455,375 -589,410,447,371 -599,403,440,361 -612,402,439,359 -626,401,437,359 -640,399,433,358 -653,398,430,356 -668,405,434,362 -682,411,434,375 -686,421,437,390 -685,435,447,406 -681,444,455,418 -677,452,464,431 -668,462,474,446 -660,472,486,460 -652,482,494,473 -638,490,501,486 -625,498,507,497 -613,502,508,502 -601,506,509,503 -589,510,508,501 -582,522,506,499 -575,534,504,495 -561,542,500,484 -557,549,500,480 -542,544,498,465 -538,535,497,447 -550,525,504,457 -536,518,481,455 -524,522,478,443 -525,505,483,435 -531,494,487,431 -541,481,493,432 -551,469,494,424 -558,464,494,420 -566,459,487,443',
  // vía 1066256765
  '0|895,-218,553,552 887,-221,552,550 889,-233,554,550 892,-245,554,551 884,-246,555,549 873,-232,553,546 863,-218,552,542 853,-204,550,537 849,-189,549,533 851,-174,549,531 854,-158,549,528 856,-142,548,525 859,-126,548,522 863,-119,549,529 859,-117,541,529 854,-130,534,537 850,-142,534,528 844,-153,533,527 837,-164,532,527 830,-175,532,526 816,-178,531,520 808,-175,533,515 808,-171,533,514 800,-161,529,507 801,-154,529,503 808,-145,527,512 798,-147,520,503 795,-142,524,498 796,-127,522,496 797,-113,519,495 803,-97,520,497 805,-83,520,498 806,-68,518,501 800,-71,511,498 798,-68,517,496 803,-59,518,499 807,-49,522,502 808,-38,518,503 809,-27,518,505 804,-16,517,504 804,-1,517,506 812,10,517,510 814,-7,517,510 816,-24,518,510 818,-41,516,509 822,-40,526,509 827,-30,528,511 830,-16,530,513 832,-2,531,515 835,12,532,516 841,19,533,520 847,17,531,524 852,0,533,527 847,-15,531,524 841,-30,529,521 836,-46,522,518 838,-53,525,518 847,-54,537,521 853,-51,536,526 855,-62,532,528 849,-76,529,524 843,-90,525,521 843,-99,525,521 849,-112,537,523 857,-105,546,526 865,-98,547,531 874,-100,547,539 881,-113,549,543 882,-130,549,544 883,-147,549,544 884,-165,550,546 885,-182,550,547 886,-199,551,549 891,-208,553,550',
  // vía 629640309
  '0|-1098,952,442,417 -1099,966,446,401 -1101,980,444,406 -1092,988,447,421 -1083,996,452,428 -1074,1005,457,429 -1067,1018,461,429 -1061,1031,463,432 -1054,1044,464,434 -1048,1058,465,435 -1036,1067,468,440 -1025,1076,472,441 -1013,1085,475,444 -1010,1096,466,444 -1006,1106,464,436 -1000,1113,464,433 -993,1119,465,439 -990,1110,464,449 -997,1099,465,462 -1004,1089,471,451 -992,1098,477,446 -980,1106,477,444 -963,1110,476,446 -952,1117,475,444 -942,1123,474,440 -932,1125,474,439 -922,1126,472,441 -916,1132,469,442 -909,1138,467,434 -893,1141,465,432 -878,1144,463,432 -863,1147,461,432 -848,1150,460,433 -831,1148,460,448 -836,1140,460,453 -841,1131,460,456 -856,1122,462,459 -870,1115,464,461 -884,1109,467,462 -898,1103,470,465 -913,1102,472,466 -924,1098,474,469 -936,1094,475,471 -950,1084,477,477 -965,1074,478,474 -979,1064,478,473 -988,1053,478,473 -997,1041,476,471 -1006,1030,474,468 -1015,1018,472,466 -1026,1011,469,462 -1036,1004,464,459 -1046,991,460,454 -1056,979,455,449 -1066,966,451,443 -1082,959,444,431',
  // vía 118610633
  '0|737,-234,511,504 731,-249,507,497 724,-263,502,489 718,-277,496,481 715,-289,490,475 712,-301,484,468 710,-313,481,460 704,-315,484,453 693,-307,486,455 682,-298,487,448 673,-284,488,439 664,-269,487,432 659,-252,486,433 654,-236,483,433 656,-218,485,444 659,-201,488,451 667,-185,492,455 674,-170,491,459 682,-155,490,466 694,-150,492,471 707,-145,493,474 720,-141,495,477 735,-140,498,481 750,-140,498,485 749,-155,498,489 748,-170,502,493 748,-185,507,498 747,-200,510,503 742,-217,511,506',
  // vía 415534145
  '0|767,178,511,503 772,170,510,507 771,157,511,508 769,145,512,508 764,155,512,506 752,150,509,505 740,145,507,504 732,133,506,504 725,121,505,503 717,109,505,502 706,99,504,500 695,89,503,498 684,79,502,489 674,77,501,480 662,79,499,467 652,88,496,459 643,97,492,450 641,106,492,453 651,120,495,464 661,135,496,468 672,150,498,471 683,158,500,476 695,167,502,479 707,175,504,480 712,189,503,479 716,203,501,474 727,212,502,477 739,222,502,478 750,232,504,479 761,242,506,481 771,254,507,481 781,266,507,485 795,267,510,490 805,273,508,495 808,256,508,501 811,239,511,506 802,229,510,505 793,225,509,502 784,220,507,501 771,211,505,499 759,202,504,497 746,193,502,495 752,179,508,499',
  // vía 503395087 Βράχος Ταξιαρχών
  '0|-257,357,463,440 -258,374,465,429 -255,386,467,436 -243,400,473,448 -232,414,480,455 -220,427,484,462 -209,441,486,472 -198,448,487,480 -188,454,486,482 -180,464,485,482 -173,474,485,482 -168,491,486,482 -163,508,486,482 -159,525,487,484 -149,539,488,486 -137,541,488,485 -124,529,487,482 -119,518,486,478 -113,507,484,475 -113,493,483,472 -112,480,481,469 -111,467,480,466 -118,453,479,465 -124,439,479,464 -132,430,479,464 -139,420,479,464 -154,413,481,467 -168,405,482,468 -182,398,483,469 -196,391,482,470 -209,381,478,466 -221,371,472,460 -233,362,466,454 -246,352,462,448',
  // vía 1067733100
  '0|1106,-224,536,526 1116,-237,532,521 1126,-250,528,515 1136,-263,523,508 1146,-276,519,498 1157,-289,512,485 1161,-298,509,479 1165,-307,505,472 1165,-314,505,460 1157,-321,506,460 1151,-335,503,459 1146,-351,497,456 1141,-367,492,451 1137,-383,487,442 1124,-391,488,447 1114,-391,486,457 1108,-380,488,469 1104,-366,496,478 1100,-352,505,488 1096,-338,513,497 1090,-321,519,508 1083,-304,524,516 1075,-289,528,521 1067,-273,532,525 1059,-258,537,529 1054,-244,542,533 1049,-231,547,537 1045,-217,551,541 1049,-211,550,541 1056,-218,550,537 1055,-232,546,534 1060,-241,542,532 1074,-242,535,530 1086,-236,533,529 1090,-222,537,530 1085,-213,541,532 1080,-204,544,535 1077,-195,547,537 1074,-185,551,540 1076,-182,550,539 1083,-190,548,535 1090,-206,542,531 1095,-211,539,529',
  // vía 415534143
  '0|663,-434,411,397 662,-439,414,393 651,-442,411,389 652,-453,400,386 650,-462,396,381 648,-471,392,377 641,-480,391,370 635,-480,392,366 631,-470,392,370 626,-460,397,373 624,-446,405,377 621,-433,412,381 618,-419,419,383 615,-406,424,383 611,-392,427,382 607,-378,425,380 603,-364,418,377 599,-350,413,373 595,-337,413,380 602,-336,413,404 607,-344,413,407 611,-352,415,408 623,-353,421,412 631,-366,426,416 639,-380,428,432 648,-393,424,433 650,-392,430,420 643,-377,439,412 635,-361,440,409 628,-345,436,406 621,-329,432,397 622,-316,435,412 626,-313,432,414 631,-316,434,416 638,-331,436,421 646,-347,440,430 654,-362,442,446 661,-377,433,442 655,-361,447,423 649,-345,454,419 643,-329,458,418 637,-313,460,416 635,-303,461,415 633,-294,461,416 638,-283,466,422 643,-272,467,431 654,-273,477,439 651,-258,475,430 652,-247,474,432 654,-236,475,458 659,-252,475,482 664,-269,471,483 673,-284,471,484 682,-298,471,483 690,-305,473,481 684,-313,473,454 678,-322,464,449 678,-335,457,445 679,-348,452,441 677,-362,445,434 676,-377,439,428 675,-392,432,421 674,-407,426,414 673,-421,423,405 668,-425,425,401 662,-423,423,401',
  // vía 629598675
  '0|-667,607,511,508 -671,592,509,506 -676,577,507,505 -686,565,505,500 -697,553,503,494 -707,541,499,485 -718,529,494,474 -730,517,486,463 -742,506,477,452 -754,494,467,441 -766,482,455,432 -769,465,445,420 -779,461,446,398 -789,463,445,418 -791,479,457,418 -798,473,446,417 -806,467,443,406 -811,469,447,423 -812,476,444,429 -803,483,450,433 -808,488,458,436 -810,497,459,443 -808,508,463,452 -801,520,469,459 -794,533,476,467 -785,544,482,473 -776,555,489,479 -767,566,493,485 -755,574,496,490 -743,583,499,493 -731,591,501,496 -719,600,504,498 -708,608,506,501 -694,612,509,503 -680,615,510,506',
  // vía 1066256732
  '0|1044,-250,545,532 1047,-266,539,528 1051,-272,537,527 1052,-286,534,524 1053,-300,530,522 1058,-316,526,518 1064,-333,523,512 1069,-349,520,504 1075,-366,518,489 1066,-376,518,484 1054,-376,520,497 1041,-376,521,504 1034,-364,523,515 1027,-351,525,520 1020,-338,529,522 1009,-327,534,525 998,-315,544,533 1002,-326,541,526 1006,-337,537,524 1016,-350,532,522 1027,-364,528,517 1031,-380,528,503 1025,-383,526,510 1015,-382,527,518 1004,-371,530,524 993,-360,535,528 981,-350,539,532 970,-339,544,537 958,-328,548,542 947,-317,551,546 936,-307,554,550 927,-292,556,553 919,-278,557,555 931,-269,556,554 924,-260,558,555 918,-251,558,555 929,-246,558,556 943,-244,558,554 949,-250,558,552 948,-259,557,551 957,-261,555,550 966,-262,554,547 971,-268,554,545 981,-275,550,541 991,-283,546,537 1002,-282,545,534 1002,-292,547,531 1002,-302,544,529 1011,-313,536,527 1028,-312,533,524 1028,-322,534,522 1028,-331,530,521 1039,-342,525,517 1044,-352,524,514 1049,-361,521,511 1057,-358,518,510 1059,-347,521,512 1051,-335,524,517 1049,-321,526,520 1047,-307,529,523 1044,-293,532,525 1042,-278,536,527 1039,-264,541,530 1037,-249,545,534 1036,-235,549,539 1040,-233,549,538',
  // vía 629598674
  '0|-591,587,511,498 -597,574,514,502 -603,561,515,505 -609,548,516,508 -619,536,516,513 -629,523,515,507 -639,510,513,498 -649,497,509,485 -658,492,506,476 -668,488,503,457 -684,490,500,446 -700,491,496,442 -702,500,495,463 -697,510,499,473 -693,520,504,480 -684,535,509,492 -675,550,512,500 -666,565,513,505 -657,580,514,508 -649,596,515,509 -640,611,514,512 -631,626,513,511 -620,636,511,509 -609,646,510,507 -599,648,509,504 -590,650,509,501 -586,639,510,499 -581,627,509,492 -593,617,510,502 -605,607,512,505 -617,597,514,508 -618,588,515,508 -607,595,513,506 -596,601,510,504 -585,607,510,499 -584,600,509,493',
  // vía 1067733102
  '0|1111,-124,544,537 1113,-117,542,537 1125,-117,543,532 1133,-132,540,528 1142,-148,535,526 1154,-149,528,524 1161,-139,528,523 1173,-149,524,522 1171,-141,524,521 1161,-128,530,524 1151,-115,532,527 1140,-101,536,529 1131,-92,540,531 1121,-82,545,536 1121,-79,545,534 1132,-87,541,530 1137,-83,538,527 1145,-88,537,524 1155,-103,533,523 1164,-118,530,522 1174,-133,527,519 1179,-135,525,518 1186,-128,522,517 1181,-115,524,519 1176,-102,525,520 1171,-89,526,520 1166,-76,527,519 1156,-67,529,521 1154,-53,528,519 1160,-57,529,517 1168,-71,527,517 1173,-85,526,518 1179,-100,525,518 1184,-115,524,515 1193,-126,524,511 1201,-138,521,505 1204,-150,520,496 1207,-163,518,486 1205,-172,520,491 1200,-172,517,501 1191,-159,520,521 1185,-145,522,521 1177,-138,528,521 1183,-154,526,511 1189,-170,524,507 1198,-179,520,500 1206,-188,517,491 1211,-205,514,478 1216,-222,508,464 1212,-236,507,460 1208,-251,505,457 1203,-259,505,457 1198,-266,504,464 1189,-266,502,475 1179,-256,506,487 1172,-241,512,498 1164,-227,518,507 1157,-212,522,514 1149,-197,525,519 1141,-182,528,523 1134,-168,531,526 1126,-153,536,529 1119,-138,541,533',
  // vía 629598663
  '0|-947,-780,312,305 -944,-789,313,307 -940,-798,315,309 -941,-815,318,311 -942,-832,321,314 -943,-849,326,317 -943,-866,328,320 -944,-883,326,319 -945,-900,324,318 -955,-915,320,305 -967,-918,313,290 -979,-921,308,278 -988,-915,305,272 -996,-908,300,266 -1001,-893,299,263 -1006,-878,298,261 -1010,-864,295,260 -1010,-850,296,260 -1010,-837,296,261 -1010,-823,296,262 -1010,-809,295,264 -1005,-796,297,270 -999,-783,295,278 -989,-792,293,285 -978,-802,305,291 -968,-795,315,292 -967,-784,312,288 -965,-773,312,296 -956,-777,311,301',
  // vía 399713392
  '0|-601,499,507,514 -589,510,507,501 -582,522,506,499 -575,534,504,495 -561,542,500,484 -557,549,500,480 -542,544,498,465 -538,535,497,447 -550,525,504,457 -536,518,481,455 -524,522,478,443 -525,505,483,435 -531,494,487,431 -541,481,493,432 -551,469,494,424 -558,464,494,420 -566,459,487,442 -561,451,468,433 -556,443,467,418 -562,434,467,398 -568,425,461,385 -579,418,457,375 -589,412,449,371 -599,405,443,361 -607,406,444,364 -619,411,448,379 -625,419,457,393 -632,427,458,430 -629,436,453,469 -624,439,457,473 -620,452,480,485 -617,466,491,497 -611,477,498,505 -606,488,504,510',
  // vía 1064680425
  '59|752,14,566,502 756,5,565,500 752,-10,563,496 747,-17,560,493 752,-28,557,492 752,-32,559,490 747,-34,557,489 750,-45,555,487 740,-52,555,483 734,-52,554,482 729,-59,550,480 720,-60,551,477 712,-52,551,475 696,-53,546,470 685,-42,545,463 676,-29,543,454 667,-15,539,439 667,1,541,442 666,17,548,443 661,25,547,442 660,38,546,453 671,43,544,464 683,39,548,472 695,35,557,479 710,40,566,490 724,45,569,502 736,34,568,504 748,23,568,504',
  // vía 428789813
  '0|-643,1163,445,438 -660,1165,448,440 -660,1154,456,442 -659,1143,457,446 -666,1134,458,450 -674,1125,460,454 -691,1125,461,457 -709,1125,462,459 -720,1116,467,461 -731,1107,472,465 -741,1097,476,469 -752,1088,477,473 -761,1092,476,473 -770,1096,478,471 -763,1109,477,465 -757,1121,473,461 -751,1133,468,457 -740,1147,463,452 -729,1162,459,447 -717,1176,454,441 -706,1190,449,434 -695,1204,441,428 -684,1218,436,413 -674,1212,436,422 -683,1201,439,429 -691,1189,449,434 -680,1192,448,427 -669,1196,446,424 -658,1194,446,424 -647,1193,445,423 -641,1184,446,427 -634,1175,446,430',
  // vía 629598672
  '0|-345,292,412,408 -354,287,410,407 -365,273,409,403 -376,259,410,400 -387,245,410,398 -388,230,427,403 -389,216,423,415 -390,201,418,417 -392,186,423,417 -404,178,426,418 -417,170,430,415 -418,183,431,404 -420,197,421,401 -415,208,418,394 -411,220,423,393 -406,232,426,393 -414,242,409,390 -422,253,402,386 -422,267,398,382 -422,282,396,380 -422,297,395,378 -415,304,396,384 -407,312,399,386 -397,320,403,388 -387,327,406,390 -378,335,406,391 -364,339,407,390 -350,343,406,390 -352,331,406,397 -353,318,407,402 -354,305,409,405 -345,301,412,406 -336,297,412,407',
  // vía 1067733120
  '0|1420,-98,460,444 1416,-87,462,448 1413,-77,469,452 1408,-73,471,453 1402,-62,473,456 1396,-52,475,460 1394,-41,477,464 1392,-30,479,467 1393,-21,482,470 1394,-12,484,472 1399,1,489,476 1395,4,489,476 1389,-5,484,473 1381,-6,486,472 1376,7,487,476 1378,23,489,481 1384,33,490,484 1396,39,492,486 1405,52,495,490 1418,56,495,492 1424,51,495,492 1427,39,493,490 1434,32,493,490 1439,18,492,487 1444,4,490,484 1449,-10,487,481 1455,-24,485,476 1450,-28,485,472 1444,-15,487,478 1439,-2,489,486 1434,12,492,486 1428,25,494,486 1428,14,490,487 1433,-1,487,482 1439,-17,484,478 1444,-33,481,473 1441,-41,480,470 1441,-51,475,466 1441,-62,473,474 1436,-74,469,468 1430,-86,463,463 1424,-98,460,446',
  // vía 629598642
  '0|646,-176,476,443 644,-166,467,450 636,-175,466,444 632,-160,467,423 627,-145,461,419 622,-130,457,414 617,-115,453,410 613,-100,449,404 613,-90,449,404 614,-80,448,408 626,-68,453,423 638,-56,457,431 649,-54,457,441 659,-63,460,450 670,-72,466,458 681,-81,469,465 688,-93,471,468 691,-107,471,469 685,-121,471,467 678,-136,471,465 671,-151,470,464 662,-165,469,461 652,-179,471,456',
  // vía 415534156
  '1|815,-530,472,451 814,-540,467,447 812,-551,467,440 800,-546,473,421 794,-534,474,415 788,-523,474,414 782,-511,474,417 780,-498,477,423 778,-485,481,426 777,-472,483,427 768,-459,479,426 759,-446,473,423 751,-433,469,423 748,-421,470,428 745,-408,470,432 745,-396,471,436 745,-385,470,441 756,-388,468,450 769,-400,471,459 779,-413,473,487 790,-427,480,497 801,-440,486,474 811,-454,490,480 818,-468,491,480 821,-485,489,476 824,-502,485,471 828,-519,484,465',
  // vía 629598677 Φύλακας του μοναστηριού
  '1|-1002,652,469,462 -1004,638,468,458 -1005,623,462,456 -1007,609,460,452 -1016,597,457,446 -1024,585,452,438 -1033,573,445,423 -1042,561,437,408 -1050,550,428,396 -1062,542,416,383 -1075,535,403,368 -1087,528,393,354 -1100,527,385,348 -1113,526,373,344 -1127,525,372,330 -1121,541,375,350 -1111,552,387,360 -1101,563,400,370 -1091,574,412,383 -1082,585,420,394 -1071,589,427,401 -1061,593,441,408 -1052,606,453,418 -1043,618,457,431 -1034,631,461,444 -1025,643,467,449 -1017,656,470,453',
  // vía 1331980141
  '1|1263,-323,442,415 1255,-329,443,417 1237,-327,448,425 1230,-320,451,431 1222,-313,456,438 1219,-304,459,444 1217,-294,462,449 1222,-278,463,452 1228,-262,465,454 1233,-246,467,456 1238,-230,468,458 1244,-214,469,458 1251,-206,467,455 1259,-199,469,451 1268,-203,468,443 1277,-208,464,436 1283,-221,459,430 1289,-234,454,425 1283,-247,455,423 1277,-260,456,422 1271,-273,455,422 1265,-286,454,423 1268,-302,445,418 1271,-317,440,414',
  // vía 1064669110
  '1|112,597,521,515 116,582,518,511 119,568,516,507 114,558,514,503 108,548,512,499 100,540,509,495 92,532,506,491 84,529,504,487 76,525,502,484 60,525,501,481 45,526,499,478 34,532,499,479 30,543,500,483 32,559,503,489 35,567,506,493 39,576,508,497 48,584,511,501 56,593,515,505 65,602,517,509 78,602,517,512 91,601,519,513 105,601,520,515',
  // vía 629598680
  '1|-1051,294,303,291 -1060,286,303,289 -1078,284,304,290 -1095,282,304,292 -1104,290,305,295 -1112,299,306,297 -1121,308,307,297 -1127,319,307,298 -1120,328,310,300 -1132,325,308,297 -1129,341,310,299 -1133,344,309,299 -1145,336,306,295 -1147,346,307,295 -1142,359,309,297 -1136,372,311,300 -1125,379,313,304 -1109,381,314,309 -1108,371,312,308 -1097,361,312,308 -1086,351,312,308 -1074,341,311,308 -1068,331,309,304 -1062,320,308,300 -1061,311,306,297 -1061,302,302,295 -1053,300,301,294',
  // vía 399713398
  '3|-1012,611,461,464 -1020,599,459,459 -1027,586,453,449 -1035,574,445,423 -1043,562,438,408 -1050,550,429,396 -1062,542,418,383 -1075,535,405,368 -1087,528,393,354 -1101,526,381,347 -1114,524,380,336 -1106,538,384,371 -1098,552,399,388 -1089,562,410,400 -1080,573,423,406 -1070,583,435,411 -1061,593,445,408 -1051,607,455,420 -1041,620,459,434 -1032,633,463,447 -1022,641,468,465 -1012,650,468,474 -1009,639,467,473 -1006,628,465,456',
  // vía 629640338
  '2|-250,-239,439,419 -263,-234,440,423 -267,-224,443,428 -272,-214,446,432 -275,-202,450,437 -279,-190,455,442 -282,-178,459,447 -281,-166,462,452 -280,-154,464,457 -266,-144,466,460 -252,-134,471,462 -245,-124,471,465 -242,-139,471,459 -240,-154,466,453 -237,-168,460,447 -235,-183,454,441 -233,-198,447,435 -223,-211,440,429 -214,-225,439,422 -229,-231,440,420 -236,-244,437,412',
  // vía 629640279
  '2|-976,921,508,496 -985,911,506,494 -994,901,505,492 -1006,894,502,488 -1018,888,498,483 -1021,878,495,484 -1023,867,496,486 -1033,854,494,485 -1043,841,490,478 -1046,830,486,474 -1049,819,484,471 -1058,812,488,462 -1066,819,490,449 -1074,827,484,441 -1076,842,482,430 -1068,854,491,436 -1072,862,487,431 -1069,873,488,431 -1065,884,488,437 -1057,890,489,451 -1049,896,490,458 -1037,897,495,468 -1024,898,498,476 -1014,908,501,476 -1004,917,504,479 -993,927,506,483 -983,936,508,485 -978,948,507,486 -969,954,509,491 -960,961,511,494 -954,954,512,499 -963,949,510,496 -972,943,507,494 -972,928,508,496',
  // vía 399713353 Βράχος Αγίου Ευστρατίου
  '1|-82,425,465,450 -88,414,465,448 -94,404,465,448 -90,397,463,445 -98,388,464,446 -106,380,464,447 -113,377,466,449 -112,366,464,447 -122,355,465,449 -132,344,466,451 -146,333,467,456 -158,328,468,460 -170,322,469,463 -182,317,469,466 -192,323,469,464 -190,332,469,464 -180,343,469,466 -170,354,468,465 -159,365,467,463 -149,376,466,462 -139,387,466,461 -124,394,465,457 -122,403,465,458 -114,413,465,458 -106,423,466,458 -99,433,466,458 -90,434,465,455 -81,435,465,452',
  // vía 1066256730
  '3|833,-465,514,492 829,-468,517,484 823,-464,514,469 819,-449,517,472 812,-446,517,473 802,-435,514,463 792,-425,509,454 785,-414,507,449 778,-404,503,448 769,-393,498,445 759,-383,493,442 750,-372,490,442 746,-360,491,448 748,-343,495,458 754,-334,495,467 760,-335,492,472 768,-346,492,474 775,-356,493,476 783,-367,497,478 792,-376,502,483 802,-386,506,489 811,-395,510,494 821,-405,515,499 825,-413,515,501 830,-421,516,503 831,-436,516,500 832,-450,517,496',
  // vía 1067733114
  '2|1302,-32,485,467 1295,-46,487,465 1288,-60,490,464 1278,-68,489,468 1272,-64,486,473 1267,-52,487,478 1262,-40,490,486 1256,-28,492,489 1252,-16,494,490 1249,-3,495,491 1245,9,496,493 1246,23,496,492 1250,29,496,491 1258,34,496,489 1270,25,496,484 1280,13,493,480 1289,2,490,476 1296,-15,488,472',
  // vía 1064680424
  '1|781,48,512,510 774,37,512,508 767,37,512,508 760,31,512,506 751,30,512,504 745,33,512,503 738,43,511,498 731,53,511,499 731,64,511,506 737,76,511,507 744,88,511,507 750,88,510,508 753,85,511,509 756,91,513,508 765,95,513,509 774,99,515,510 780,108,517,511 786,110,517,512 793,110,517,513 796,107,517,514 796,99,517,513 791,87,516,512 787,75,514,511 782,63,512,511',
  // vía 629598698
  '2|-144,808,487,475 -155,820,484,471 -166,833,480,468 -183,825,477,463 -184,837,478,465 -193,831,475,462 -194,841,477,463 -202,847,476,463 -217,847,474,462 -221,861,475,466 -218,878,476,470 -209,887,477,473 -195,884,477,472 -191,875,476,470 -186,865,476,469 -170,870,479,473 -164,854,478,472 -149,851,482,475 -142,841,483,477 -134,831,486,480 -131,821,488,481 -127,811,487,482',
  // vía 629792442 Χάλασμα
  '2|-372,-443,354,333 -378,-454,354,331 -380,-465,348,328 -381,-477,344,325 -384,-486,342,323 -387,-495,340,322 -395,-502,340,322 -404,-503,341,324 -413,-505,341,324 -421,-501,342,327 -425,-496,339,330 -417,-490,339,330 -413,-479,347,331 -427,-480,354,333 -435,-476,357,336 -443,-473,355,339 -440,-462,354,343 -437,-451,357,346 -426,-438,359,350 -413,-439,357,346 -399,-445,351,340 -389,-440,352,341 -378,-435,351,340',
  // vía 399713394
  '2|856,-776,418,412 862,-783,417,410 868,-791,416,408 865,-805,414,403 861,-819,410,399 850,-832,408,395 835,-835,407,393 820,-838,405,391 805,-841,403,389 803,-830,404,391 801,-818,405,393 809,-806,407,397 817,-794,412,400 825,-782,415,404 835,-778,416,408 845,-775,417,411',
  // vía 629598678
  '5|-922,379,370,343 -935,368,366,329 -948,358,355,320 -962,351,347,314 -976,344,338,309 -990,337,333,302 -1006,344,332,307 -1002,356,333,313 -998,368,340,319 -990,377,346,325 -983,385,352,332 -971,391,357,339 -960,396,365,345 -949,401,369,353 -938,393,366,350 -926,385,364,348',
  // vía 738125622
  '3|859,-645,478,454 853,-633,479,441 846,-620,480,436 846,-605,483,439 846,-589,486,443 845,-573,487,458 859,-567,490,469 872,-561,493,479 880,-568,492,482 888,-576,493,484 891,-586,492,482 894,-597,492,479 885,-612,487,474 876,-627,481,468 867,-636,477,464',
  // vía 1331980136
  '3|938,-543,527,510 930,-549,527,502 921,-556,524,495 906,-556,523,492 898,-542,526,490 889,-528,529,489 880,-514,530,489 871,-500,531,492 873,-486,532,506 881,-481,531,514 899,-484,533,522 908,-496,532,521 917,-509,530,519 926,-521,529,517 932,-532,526,514',
  // vía 629640308
  '2|-965,963,504,494 -974,955,502,496 -984,947,500,490 -987,938,500,496 -994,935,501,484 -997,940,498,483 -1005,933,494,481 -1005,926,494,482 -1016,914,494,478 -1027,902,490,477 -1036,903,487,468 -1046,904,484,460 -1053,914,485,438 -1042,920,486,459 -1031,925,489,466 -1026,921,493,469 -1020,937,493,469 -1010,938,495,469 -1013,946,497,464 -1008,952,494,473 -1001,952,498,477 -991,964,500,478 -982,976,503,482 -972,987,504,483 -968,995,504,484 -964,1003,503,486 -954,1011,503,487 -945,1018,503,489 -949,1003,503,492 -952,987,505,494 -955,972,506,495',
  // vía 415534150 Bell
  '3|951,-628,473,451 954,-641,470,443 957,-654,466,435 947,-664,465,432 937,-674,462,432 927,-685,459,431 916,-695,456,431 906,-686,458,437 896,-676,465,442 885,-667,465,448 897,-656,464,453 909,-646,466,456 921,-635,470,459 934,-625,473,462 942,-626,472,457',
  // vía 629649211
  '2|-352,428,400,391 -361,424,396,389 -370,415,393,387 -378,405,391,385 -390,395,391,384 -402,385,393,385 -414,375,392,384 -425,364,388,380 -437,354,388,374 -434,363,387,374 -431,372,389,376 -422,383,392,380 -413,395,393,383 -403,406,391,383 -394,417,390,383 -385,429,392,384 -374,440,396,385 -363,452,401,388 -352,463,404,391 -341,475,405,395 -334,460,405,398 -339,446,403,396 -343,431,401,394',
  // vía 1099703657
  '2|826,342,503,490 822,337,502,488 816,348,502,483 810,358,501,479 809,374,499,476 815,388,499,479 820,402,500,480 826,416,500,482 832,426,500,484 838,435,500,487 847,425,499,491 849,411,500,493 851,397,501,494 853,382,503,496 847,373,502,494 840,363,501,493 830,357,499,490',
  // vía 1066373215
  '28|606,-454,408,372 613,-460,408,371 612,-467,411,368 607,-471,408,364 605,-481,400,361 604,-491,400,357 595,-495,400,353 588,-495,400,351 581,-490,401,350 572,-476,403,350 562,-471,401,347 564,-455,405,348 565,-439,405,353 557,-440,403,351 552,-437,402,347 550,-430,401,342 556,-424,404,351 561,-414,408,357 568,-416,405,364 568,-426,405,362 568,-437,405,360 575,-439,407,361 577,-435,412,362 585,-433,410,369 593,-439,410,372 601,-445,410,373',
  // vía 1066256727
  '3|743,246,490,479 734,240,490,476 727,242,487,473 721,232,486,474 709,223,485,472 696,214,484,469 679,213,481,460 676,218,484,455 682,230,484,453 687,242,483,452 699,251,484,455 711,260,485,457 723,269,488,459 734,283,488,461 747,276,487,470 747,266,487,474 747,256,489,477',
  // vía 1067733099
  '3|1104,-166,549,532 1112,-179,544,529 1120,-193,539,526 1127,-207,536,522 1135,-220,532,519 1147,-234,528,512 1150,-243,527,506 1149,-253,528,496 1143,-255,526,507 1136,-250,527,512 1128,-238,530,518 1120,-226,533,523 1113,-214,536,526 1106,-202,539,529 1100,-190,543,532 1094,-177,548,535 1089,-174,555,539 1092,-188,549,533 1088,-189,549,535 1081,-178,551,538 1074,-168,555,542 1073,-161,554,544 1080,-152,552,544 1087,-144,553,542 1093,-145,556,538 1096,-152,555,536',
  // vía 1064669111
  '2|56,619,523,514 49,611,523,509 41,602,520,504 26,595,517,500 10,588,513,496 -5,581,510,492 -19,582,509,492 -24,587,509,493 -27,598,510,497 -24,610,512,501 -17,622,513,506 -2,621,514,507 13,621,516,508 27,620,519,510 42,620,522,512',
  // vía 629640311
  '3|-798,1061,492,483 -814,1056,492,485 -829,1054,492,484 -843,1053,492,483 -849,1061,495,479 -844,1073,493,473 -839,1085,487,469 -834,1097,484,463 -823,1092,486,466 -816,1083,492,469 -810,1090,485,468 -808,1101,477,465 -818,1099,476,466 -829,1107,473,462 -831,1112,475,460 -815,1113,475,461 -808,1107,477,463 -800,1102,478,465 -801,1092,485,468 -790,1089,486,470 -778,1102,484,467 -782,1085,485,473 -791,1073,488,477',
  // vía 629598683
  '8|-985,416,389,351 -997,403,373,338 -1003,390,360,330 -1009,377,349,321 -1014,364,346,314 -1023,367,348,315 -1031,377,352,318 -1038,387,355,322 -1038,396,358,326 -1038,406,360,330 -1029,414,365,338 -1021,423,369,346 -1007,421,376,350 -996,434,398,361 -985,447,402,379 -982,438,406,372 -979,429,400,365',
  // vía 415534152
  '4|955,-652,467,437 945,-662,467,433 935,-672,464,433 926,-682,461,433 916,-692,458,432 907,-683,460,438 898,-675,466,448 889,-667,465,454 900,-657,463,460 911,-647,466,455 922,-638,469,458 934,-628,472,460 948,-631,472,469 951,-642,470,454',
  // vía 629640310
  '2|-1006,1023,486,464 -993,1034,488,469 -985,1048,489,470 -976,1062,489,464 -964,1070,489,466 -952,1078,487,463 -940,1086,485,466 -928,1089,484,469 -921,1078,485,473 -930,1074,485,476 -939,1070,486,478 -949,1059,489,480 -960,1048,489,481 -970,1037,490,481 -981,1026,489,479 -991,1015,487,476 -995,1000,487,476 -999,986,487,476 -1006,985,488,471 -1011,999,486,462 -1008,1011,486,463',
  // vía 1066256724
  '3|709,274,466,456 697,263,465,454 686,260,462,451 676,257,462,447 671,261,466,444 672,275,464,442 672,289,461,442 678,304,460,443 684,320,459,444 690,323,456,446 699,312,458,448 709,301,465,451 715,298,468,453 721,290,469,457 721,286,467,458',
  // vía 415534147
  '3|818,-719,442,409 822,-702,445,413 827,-693,446,425 841,-688,447,435 849,-694,446,436 857,-700,445,436 865,-693,450,439 872,-686,449,442 882,-694,449,437 886,-703,449,433 880,-712,447,429 875,-721,446,427 865,-726,445,427 849,-723,446,425 840,-725,444,423 831,-727,442,419',
  // vía 1099703656
  '2|826,433,490,484 814,420,487,480 808,410,486,478 801,409,487,475 798,413,489,473 795,420,487,471 797,432,488,472 799,443,490,473 793,455,487,471 800,460,486,474 817,458,491,480 826,460,495,482 822,476,495,480 826,479,494,482 834,479,494,485 842,474,497,488 851,470,498,491 842,459,496,489 839,446,494,488',
  // vía 415534142
  '2|754,-900,385,371 757,-890,384,374 760,-880,389,376 749,-879,388,374 737,-870,388,374 738,-859,387,376 751,-851,389,380 765,-843,392,383 778,-835,394,388 789,-841,394,388 791,-853,395,386 781,-861,392,383 782,-873,389,381 776,-883,388,378 765,-892,385,375',
  // vía 629640313
  '4|-1013,974,489,468 -1005,982,491,473 -996,980,492,478 -1005,972,490,475 -1015,963,488,471 -1025,954,483,469 -1019,952,487,470 -1019,947,484,471 -1030,944,483,466 -1040,941,479,459 -1051,942,473,453 -1054,931,472,453 -1056,920,471,453 -1069,916,468,441 -1075,923,462,437 -1084,912,456,432 -1096,909,456,412 -1088,919,456,418 -1081,928,460,430 -1071,933,465,438 -1061,930,473,436 -1065,935,471,426 -1059,944,471,436 -1054,953,474,447 -1048,956,474,453 -1041,947,478,458 -1037,948,483,450 -1042,957,483,445 -1042,967,477,444 -1037,975,479,453 -1031,982,481,453 -1028,993,482,453 -1025,1003,482,462 -1016,996,482,468 -1016,984,482,469 -1026,973,480,465 -1036,961,478,464 -1021,966,487,466',
  // vía 629640327
  '5|-411,732,480,452 -420,722,480,448 -429,713,478,448 -437,698,476,444 -448,697,476,453 -445,707,477,457 -443,717,479,460 -437,727,480,462 -432,736,481,464 -425,742,484,463 -437,755,497,471 -446,757,497,477 -443,769,496,482 -433,779,497,482 -423,789,499,482 -419,779,500,475 -415,769,496,469 -415,758,494,464 -415,747,486,460',
  // vía 428789814
  '2|-750,1163,460,448 -757,1151,463,453 -764,1140,467,457 -767,1131,469,459 -769,1122,470,463 -781,1116,471,465 -794,1110,471,465 -805,1114,470,462 -817,1119,471,460 -809,1128,472,458 -801,1137,470,456 -792,1147,469,449 -780,1154,467,444 -767,1162,463,441 -754,1170,461,438',
  // vía 1331980140
  '5|1179,-361,462,441 1180,-350,464,447 1185,-341,465,448 1191,-331,466,449 1203,-328,462,443 1216,-325,459,437 1224,-330,461,429 1226,-347,459,423 1220,-357,459,421 1215,-366,457,421 1199,-370,463,425 1183,-374,463,432',
  // vía 1331980135
  '5|940,-602,507,470 932,-597,507,477 932,-582,511,490 932,-567,518,497 936,-554,520,504 945,-551,520,508 954,-547,520,506 964,-547,523,499 965,-560,522,488 966,-574,515,478 966,-587,511,460 957,-596,509,456 948,-606,506,460',
  // vía 629640264
  '4|-1064,396,342,320 -1055,403,340,327 -1048,396,342,325 -1043,380,335,320 -1039,363,329,314 -1035,347,321,309 -1030,342,319,307 -1029,327,313,302 -1020,314,309,298 -1021,302,310,292 -1036,309,310,294 -1048,319,313,299 -1047,333,316,304 -1046,346,322,308 -1052,357,328,311 -1058,368,333,313 -1064,379,336,315',
  // vía 399713378 Ftelias (Elm)
  '3|1482,-133,451,434 1471,-142,449,430 1461,-151,444,426 1451,-159,443,422 1443,-145,444,428 1444,-135,447,432 1446,-124,450,437 1452,-114,453,441 1457,-105,454,446 1471,-104,454,448 1485,-104,456,447 1483,-118,455,440',
  // vía 1331982916
  '4|1418,-130,450,432 1423,-116,453,439 1427,-103,459,444 1431,-90,465,463 1438,-75,470,469 1444,-60,477,475 1451,-45,479,470 1462,-47,479,470 1464,-61,478,464 1460,-76,473,457 1456,-92,468,450 1447,-99,465,446 1439,-106,460,443 1434,-117,454,438 1430,-129,450,432',
  // vía 1331980131
  '7|1013,-624,462,423 1005,-614,458,434 1009,-601,460,438 1013,-588,464,442 1016,-575,467,446 1025,-572,465,442 1033,-568,466,435 1040,-574,465,427 1047,-581,462,419 1046,-593,461,414 1045,-605,457,408 1034,-611,460,415 1024,-618,461,418',
  // vía 415534155
  '2|863,-757,429,417 871,-747,430,422 878,-737,431,425 886,-727,432,427 903,-730,432,424 910,-746,431,415 905,-755,431,413 901,-764,429,411 892,-769,429,410 884,-774,429,410 870,-774,428,412 867,-765,429,414',
  // vía 1331980142
  '5|1313,-193,454,423 1306,-205,456,423 1299,-217,455,424 1290,-217,452,429 1282,-205,455,436 1274,-193,462,444 1270,-179,465,450 1276,-166,466,450 1288,-166,466,442 1302,-175,460,433 1307,-184,456,428',
  // vía 629598688
  '6|-604,342,367,329 -613,356,380,333 -623,350,371,335 -633,344,370,328 -633,358,370,344 -633,371,379,355 -629,377,380,361 -619,381,379,365 -609,385,382,368 -593,380,382,361 -591,363,373,346 -588,347,366,336',
  // a mano Rousanou
  '29|324,191,479,445 336,187,478,440 348,182,473,434 360,178,470,428 368,171,471,422 361,158,471,418 355,146,468,411 346,145,468,411 342,147,467,417 333,159,473,426 323,171,478,432 314,183,480,438',
  // vía 629640276
  '4|-747,270,311,291 -755,261,304,287 -758,248,297,284 -761,236,294,280 -770,231,293,277 -782,234,293,276 -788,242,294,279 -784,250,294,283 -773,247,293,283 -763,245,295,286 -769,254,302,284 -775,263,304,288 -768,279,310,296 -761,295,315,305 -747,296,314,306 -743,288,314,300 -740,279,313,296',
  // vía 738125623 Grail
  '4|828,-737,428,417 831,-754,428,412 819,-758,427,407 808,-763,422,404 796,-767,419,399 785,-759,419,395 785,-746,421,390 786,-733,421,393 800,-727,423,405 811,-730,425,411 822,-733,428,416',
  // vía 1337233360
  '7|1000,-591,491,435 992,-597,493,446 988,-585,496,458 981,-578,506,466 975,-571,509,477 975,-559,513,487 975,-546,516,495 981,-535,516,495 992,-535,513,487 1003,-535,514,475 1006,-551,514,453 1001,-564,510,449 1001,-577,500,446',
  // vía 118610632
  '5|769,-279,516,500 766,-289,514,494 763,-299,510,488 757,-306,506,481 751,-314,505,473 741,-312,507,462 731,-300,507,470 728,-283,508,480 740,-270,512,491 749,-269,514,495 758,-268,517,499 767,-272,516,502',
  // vía 415534144
  '6|844,-659,462,447 834,-674,458,435 826,-679,453,428 818,-685,451,421 802,-682,450,401 807,-673,448,406 812,-665,460,404 803,-657,449,412 794,-649,448,390 804,-645,449,415 815,-640,453,425 826,-644,457,435 837,-648,461,445',
  // vía 629649227
  '5|-192,510,489,476 -203,498,487,472 -213,486,486,468 -224,473,483,463 -231,461,480,461 -238,449,476,458 -248,436,471,451 -259,423,465,444 -266,422,466,432 -260,435,468,429 -254,447,473,432 -248,460,476,435 -242,469,479,440 -236,478,481,445 -224,489,485,453 -213,501,487,460 -202,512,488,467 -191,524,489,475',
  // vía 415534157
  '3|743,-781,389,381 751,-795,390,385 739,-806,388,381 728,-818,387,377 714,-811,387,370 710,-795,387,366 712,-786,387,365 714,-776,387,366 724,-772,387,370 736,-774,388,376',
  // vía 629649212
  '3|-451,358,381,371 -455,349,377,369 -460,340,377,366 -471,343,378,358 -473,354,378,358 -474,365,378,360 -459,371,383,369 -453,386,389,375 -448,401,390,381 -437,399,390,383 -426,397,390,383 -425,392,390,382 -433,380,390,377 -442,369,386,374',
]
// </ROCAS>
