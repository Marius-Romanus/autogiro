// Zanjas del MDT bajo autovías, carreteras principales y vías de tren.
//
// El MDT05 del IGN es de suelo desnudo: donde una vía pasa por encima de un camino, un arroyo o
// una calle por un paso inferior o una obra de drenaje, quita el terraplén y deja la zanja de
// debajo de lado a lado de la calzada. Si OSM marca ese tramo como puente, Bridges.ts lo
// levanta; si no (la mayoría de los pasos pequeños), la autovía se hunde varios metros en una
// zanja con paredes casi a plomo y se dibuja como escalones (en Fuenlabrada, 40,3343 −3,8486,
// 6 m de hondo y unos 40 m de largo en la A-42).
//
// Una vía así no puede tener esa pendiente: a lo largo de cada una, el perfil del terreno se
// rellena hasta lo que permite su pendiente máxima por los dos lados (como llenar los hoyos de
// un perfil sin que la rasante pase de esa pendiente), y donde queda un hoyo de verdad (hondo,
// corto y con borde a los dos lados) se levanta un terraplén con la calzada, su arcén y taludes.
// Solo sube el terreno.
//
// Sin three.js ni DOM (lo usa Bridges.ts, y podría usarlo una herramienta de Node).

import type { HeightSource } from './HeightSource.ts'
import { unitToGeo, type GroundWay } from './bridgeNet.ts'
import type { TerrainPatch } from './Runways.ts'

const DEG = Math.PI / 180
/** pendiente máxima por clase de vía (m/m); las que no están no se tocan */
const GRADE: Record<string, number> = { motorway: 0.08, trunk: 0.08, primary: 0.1, rail: 0.04 }
/** separación de las muestras a lo largo de la vía (m) */
const STEP = 2
/** hondo mínimo (m) de un hoyo para rellenarlo, y máximo: más es otra cosa (un dato raro, un valle) */
const MIN_DEPTH = 1.5
const MAX_DEPTH = 15
/**
 * largo máximo (m) de un hoyo, con sus bordes: un paso inferior o una obra de drenaje dejan
 * 20–60 m (44–52 en Fuenlabrada); más largos eran ramales que la línea de OSM lleva por la ladera
 * de un terraplén vecino (98 m junto a Fuenlabrada, 40,3502 −3,8611)
 */
const MAX_LEN = 70
/** a partir de esta diferencia (m) entre el relleno y el terreno se cuenta como parte del hoyo */
const EDGE = 0.25
/** hasta dónde (m) se busca hacia fuera el borde de verdad, redondeado en el MDT */
const RIM = 24
/** un hoyo con algún puente de OSM a menos de esto (m) de sus bordes o de su fondo no se toca */
const BRIDGE_CLEAR = 30
/** arcén a cada lado de la calzada en lo alto del terraplén (m) y talud (m en horizontal por m de alto) */
const SHOULDER = 1.5
const SLOPE = 1.5

export interface DipPatch extends TerrainPatch {
  depth: number
  length: number
  /** bordes del hoyo [lat, lon, lat, lon] (para depurar) */
  ends: [number, number, number, number]
}

/**
 * Terraplenes que tapan las zanjas del MDT a lo largo de las vías de la tesela (ver arriba).
 * `tile` solo da nombre a las claves.
 */
export async function roadDipPatches(ways: GroundWay[], heights: HeightSource, tile: string, nearBridge: (lat: number, lon: number, r: number) => boolean): Promise<DipPatch[]> {
  const out: DipPatch[] = []
  for (let wi = 0; wi < ways.length; wi++) {
    const way = ways[wi]
    const grade = GRADE[way.cls]
    if (grade === undefined || way.gx.length < 2) continue
    // polilínea en lat/lon y en metros (plano local)
    const la: number[] = []
    const lo: number[] = []
    for (let k = 0; k < way.gx.length; k++) {
      const [a, b] = unitToGeo(way.gx[k], way.gy[k])
      la.push(a)
      lo.push(b)
    }
    const lat0 = la[0]
    const lon0 = lo[0]
    const mLat = 111132.92 - 559.82 * Math.cos(2 * lat0 * DEG)
    const mLon = 111412.84 * Math.cos(lat0 * DEG)
    // muestras cada STEP m
    const pe: number[] = []
    const pn: number[] = []
    const ps: number[] = []
    let acc = 0
    for (let k = 1; k < la.length; k++) {
      const e0 = (lo[k - 1] - lon0) * mLon
      const n0 = (la[k - 1] - lat0) * mLat
      const e1 = (lo[k] - lon0) * mLon
      const n1 = (la[k] - lat0) * mLat
      const L = Math.hypot(e1 - e0, n1 - n0)
      if (L < 1e-3) continue
      const sub = Math.max(1, Math.ceil(L / STEP))
      for (let j = pe.length === 0 ? 0 : 1; j <= sub; j++) {
        pe.push(e0 + ((e1 - e0) * j) / sub)
        pn.push(n0 + ((n1 - n0) * j) / sub)
        ps.push(acc + (L * j) / sub)
      }
      acc += L
    }
    const n = pe.length
    if (n < 5 || acc < 3 * STEP) continue
    let s0 = Infinity, w0 = Infinity, n1 = -Infinity, e1 = -Infinity
    for (let i = 0; i < n; i++) {
      const a = lat0 + pn[i] / mLat
      const b = lon0 + pe[i] / mLon
      s0 = Math.min(s0, a)
      n1 = Math.max(n1, a)
      w0 = Math.min(w0, b)
      e1 = Math.max(e1, b)
    }
    const pad = 0.0002
    await heights.ensure(s0 - pad, w0 - pad, n1 + pad, e1 + pad)
    const h = new Float64Array(n)
    let known = true
    for (let i = 0; i < n && known; i++) {
      const v = heights.sample(lat0 + pn[i] / mLat, lon0 + pe[i] / mLon)
      if (v === null) known = false
      else h[i] = v
    }
    if (!known) continue
    // relleno con la pendiente máxima por cada lado; vale el menor (un hoyo tiene borde a los dos)
    const fwd = new Float64Array(n)
    const bwd = new Float64Array(n)
    fwd[0] = h[0]
    for (let i = 1; i < n; i++) fwd[i] = Math.max(h[i], fwd[i - 1] - grade * (ps[i] - ps[i - 1]))
    bwd[n - 1] = h[n - 1]
    for (let i = n - 2; i >= 0; i--) bwd[i] = Math.max(h[i], bwd[i + 1] - grade * (ps[i + 1] - ps[i]))
    const fill = new Float64Array(n)
    for (let i = 0; i < n; i++) fill[i] = Math.min(fwd[i], bwd[i])
    // hoyos: tramos seguidos con relleno; con borde a los dos lados (no en un extremo de la vía)
    for (let i = 0; i < n; ) {
      if (fill[i] - h[i] <= EDGE) {
        i++
        continue
      }
      let j = i
      let depth = 0
      while (j < n && fill[j] - h[j] > EDGE) {
        depth = Math.max(depth, fill[j] - h[j])
        j++
      }
      let a = Math.max(0, i - 1)
      let b = Math.min(n - 1, j)
      // el MDT redondea los bordes de la zanja: el relleno con la pendiente máxima la empieza ya en
      // la caída (1–1,5 m por debajo del borde de verdad). Cada borde se lleva hacia fuera
      // mientras el terreno siga subiendo, hasta RIM m.
      while (a > 0 && ps[i] - ps[a - 1] <= RIM && h[a - 1] - h[a] > 0.01 * (ps[a] - ps[a - 1])) a--
      while (b < n - 1 && ps[b + 1] - ps[j - 1] <= RIM && h[b + 1] - h[b] > 0.01 * (ps[b + 1] - ps[b])) b++
      const length = ps[b] - ps[a]
      // Bajo un paso superior (un puente de OSM que cruza por encima) los «bordes» son los
      // terraplenes de los estribos de ese puente, que la línea de la vía roza (la simplificación
      // de las teselas la aparta unos metros): no es una zanja de la vía. Junto a Fuenlabrada
      // (40,3502 −3,8611) levantaba un terraplén de 7 m entre las dos calzadas de una autovía.
      let lowest = i
      for (let k = i; k < j; k++) if (h[k] < h[lowest]) lowest = k
      const at = (k: number): [number, number] => [lat0 + pn[k] / mLat, lon0 + pe[k] / mLon]
      const underBridge = [a, lowest, b].some((k) => nearBridge(...at(k), BRIDGE_CLEAR))
      if (i > 0 && j < n && depth >= MIN_DEPTH && depth <= MAX_DEPTH && length <= MAX_LEN && !underBridge) {
        // la rasante va en recta de borde a borde (el relleno con la pendiente máxima es solo el
        // mínimo: en una zanja de 40 m aún dejaba 1,5 m de hondo en el centro)
        const top: number[] = []
        for (let k = a; k <= b; k++) top.push(Math.max(fill[k], h[a] + ((h[b] - h[a]) * (ps[k] - ps[a])) / length))
        out.push(dipPatch(`roaddip:${tile}:${wi}:${a}`, way.hw, pe.slice(a, b + 1), pn.slice(a, b + 1), top, depth, length, lat0, lon0, mLat, mLon))
      }
      i = j
    }
  }
  return out
}

function dipPatch(key: string, hw: number, pe: number[], pn: number[], top: number[], depth: number, length: number, lat0: number, lon0: number, mLat: number, mLon: number): DipPatch {
  const flat = hw + SHOULDER
  const reach = flat + SLOPE * depth
  let s = Infinity, w = Infinity, nn = -Infinity, e = -Infinity
  for (let i = 0; i < pe.length; i++) {
    s = Math.min(s, pn[i])
    nn = Math.max(nn, pn[i])
    w = Math.min(w, pe[i])
    e = Math.max(e, pe[i])
  }
  const m = pe.length
  return {
    key,
    south: lat0 + (s - reach) / mLat,
    north: lat0 + (nn + reach) / mLat,
    west: lon0 + (w - reach) / mLon,
    east: lon0 + (e + reach) / mLon,
    depth,
    length,
    ends: [lat0 + pn[0] / mLat, lon0 + pe[0] / mLon, lat0 + pn[m - 1] / mLat, lon0 + pe[m - 1] / mLon],
    apply(lat: number, lon: number, hh: number): number {
      const px = (lon - lon0) * mLon
      const py = (lat - lat0) * mLat
      // tramo más cercano de la vía dentro del hoyo
      let best = Infinity
      let val = -Infinity
      for (let i = 0; i + 1 < m; i++) {
        const dx = pe[i + 1] - pe[i]
        const dy = pn[i + 1] - pn[i]
        const l2 = dx * dx + dy * dy
        if (l2 < 1e-9) continue
        const t = Math.min(1, Math.max(0, ((px - pe[i]) * dx + (py - pn[i]) * dy) / l2))
        const d = Math.hypot(px - pe[i] - dx * t, py - pn[i] - dy * t)
        if (d < best) {
          best = d
          // (más allá de los extremos del hoyo la distancia ya cuenta desde el extremo: el talud
          // también baja hacia fuera, donde el relleno ya casi no sube nada)
          val = top[i] + (top[i + 1] - top[i]) * t - Math.max(0, d - flat) / SLOPE
        }
      }
      return val > hh ? val : hh
    },
  }
}
