// Dos Cristos sobre un cerro, con un generador común de estatua de figura humana estilizada
// (`figure`, exportado para otras estatuas): túnica de secciones horizontales (con pliegues),
// mangas colgantes, brazos y manos como miembros a lo largo de su eje, cuello y cabeza inclinable
// con melena y barba.
//
// CRISTO REDENTOR (Río de Janeiro), en la cima del Corcovado. OSM: nodo 4919986733
// (man_made=monument, −22.9519173, −43.2104585); capilla de Nossa Senhora Aparecida dentro del
// pedestal (vía 105667349, ~8,5 m de lado) y mirador alrededor (relación 16147269, vía exterior
// 141708228). Medidas (Wikipedia en portugués e inglés): estatua de 30 m sin el pedestal de 8 m
// (38 m en total), brazos de 28 m de punta a punta, hormigón armado revestido de teselas de
// esteatita (pedra-sabão), 1145 t; «a frente voltada para a Baía de Guanabara e as costas para a
// Floresta da Tijuca» (en.wikipedia: «faces east»). Rumbo: comprobado con fotos de Commons
// («Christ on Corcovado mountain.JPG», desde detrás con el Pan de Azúcar a la izquierda, y
// «Christ the Redeemer-(Corcovado) front view.jpg», con el restaurante de las sombrillas a su
// derecha y el ascensor justo detrás): mira a ~95° (este, algo al sur), no al sureste.
// Cabeza de 3,75 m, manos de 3,2 m; cabeza algo inclinada hacia delante; túnica recta con la
// falda de pliegues verticales por debajo del borde de la sobretúnica; pedestal oscuro.
// El relieve mundial (Terrarium, SRTM) no tiene la aguja del Corcovado: en el nodo da ~533 m y
// su cumbre (~649 m) cae 130 m al oeste, cuando la cima real está a 710 m. Un parche de relieve
// (`patch`) levanta el cerro en el sitio de la estatua hasta ~700 m (la cota de los edificios de
// data.rio de alrededor: 654–688 m), y el modelo se asienta en ese suelo corregido.
//
// CRISTO DEL OTERO (Palencia), en el cerro del Otero. OSM: nodo 979039517 (tourism=artwork,
// 42.0283122, −4.5294070, est_height=21, material=concrete, artista Victorio Macho, 1931);
// ermita de Santa María del Otero y museo excavados a sus pies (vía 161194940, building=civic);
// muros de contención en anillo (vías 1176927906, 1176927910). Medidas (es.wikipedia): 21 m,
// hormigón armado, próximo al art déco y al cubismo: cuerpo geométrico con túnica de pliegues
// verticales profundos, brazos, pies y cabeza más naturalistas, «actitud bendiciente». Las fotos
// de Commons («Cristo del Otero (Palencia).jpg», «Cristo y Cerro.JPG», «Cristodelotero001.JPG»)
// enseñan las dos manos alzadas a la altura de la barba, abiertas con la palma hacia delante,
// los antebrazos saliendo de unas mangas anchas y angulosas que cuelgan hasta la cadera; la
// cara, la melena y las manos en un tono ocre más oscuro que el gris claro de la túnica. Mira
// hacia la ciudad (~190°). La estatua se alza sobre la cúpula de roca de la cima.

import { Color, Vector3, type Material } from 'three'
import type { TerrainPatch } from '../Runways.ts'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

// ---------------------------------------------------------------------------
// Generador de estatua de figura humana
// ---------------------------------------------------------------------------

/** punto de la figura: x a su derecha, y hacia arriba desde los pies, z hacia delante (m) */
export type FV = [number, number, number]

/** sección horizontal (túnica, manga colgante, melena): centro en (x, y, z) */
export interface Ring {
  y: number
  /** semiancho hacia los lados */
  w: number
  /** hasta dónde llega por delante (f) y por detrás (b) del centro */
  f: number
  b: number
  x?: number
  z?: number
  /** sin pliegues aunque caiga en una franja plisada (bordes de la sobretúnica) */
  plain?: boolean
}

/** sección de un miembro (brazo, antebrazo, mano) a lo largo de su eje */
export interface Joint {
  p: FV
  /** semigrosor hacia «arriba» (hacia delante si el miembro va casi vertical: `ref: 'fwd'`) y hacia «abajo» */
  up: number
  down: number
  /** semiancho de lado */
  side: number
}

/** franja de pliegues verticales de la túnica */
export interface Pleats {
  y0: number
  y1: number
  /** pliegues en toda la vuelta (frecuencia); con `spread`, solo los del sector de delante */
  count: number
  /** profundidad (m) */
  depth: number
  /** medio ángulo del sector plisado, desde el frente (rad); sin él, toda la vuelta */
  spread?: number
}

export interface Limb {
  joints: Joint[]
  /** referencia de la sección: 'up' (brazos más bien horizontales) o 'fwd' (antebrazos y manos alzados) */
  ref?: 'up' | 'fwd'
  square?: number
  /** también el del lado izquierdo (x → −x) */
  mirror?: boolean
  part?: 'robe' | 'skin' | 'hair'
  sides?: number
}

export interface Drape {
  rings: Ring[]
  mirror?: boolean
  square?: number
  part?: 'robe' | 'skin' | 'hair'
}

export interface FigureSpec {
  /** túnica de abajo arriba hasta la base del cuello */
  body: Ring[]
  /** exponente de la supereelipse de las secciones (2 = elipse; más, más cuadrada) */
  square?: number
  sides?: number
  pleats?: Pleats[]
  /** cuello: de y0 a y1, semiancho y semifondo */
  neck: { y0: number; y1: number; w: number; d: number; z?: number }
  /** cabeza: barbilla, coronilla, semiancho, semifondo, inclinación hacia delante (rad), barba (m bajo la barbilla) */
  head: { chin: number; top: number; w: number; d: number; z?: number; tilt?: number; beard?: number }
  /** melena (secciones en coordenadas de la figura; se inclinan con la cabeza) */
  hair?: Ring[]
  drapes?: Drape[]
  limbs?: Limb[]
  colors: { robe: Color; skin: Color; hair: Color }
}

export interface FigurePlace {
  a: number
  c: number
  /** altura de los pies (m, modelo) */
  y: number
  /** hacia dónde mira (rad desde el norte hacia el este) */
  facing: number
  scale?: number
}

/** cara triangular orientada hacia `out` (vector de Three) */
function face(p: Painter, A: Vector3, B: Vector3, C: Vector3, out: Vector3, col: Color): void {
  const n = new Vector3().subVectors(B, A).cross(new Vector3().subVectors(C, A))
  if (n.lengthSq() < 1e-14) return
  if (n.dot(out) < 0) p.tri(A, C, B, col)
  else p.tri(A, B, C, col)
}

function sgnPow(v: number, e: number): number {
  return Math.sign(v) * Math.abs(v) ** e
}

/**
 * Estatua de figura humana estilizada, como sólidos de secciones (una sola malla con el resto
 * del monumento). Devuelve la altura de lo más alto (modelo).
 */
export function figure(p: Painter, solids: Solids | null, at: FigurePlace, s: FigureSpec): number {
  const k = at.scale ?? 1
  const cf = Math.cos(at.facing)
  const sf = Math.sin(at.facing)
  // figura → modelo → Three
  const W = (v: FV) => {
    const [x, y, z] = v
    return p.P(at.a + (z * cf - x * sf) * k, at.c + (z * sf + x * cf) * k, at.y + y * k)
  }
  const colOf = (part: 'robe' | 'skin' | 'hair' = 'robe') => s.colors[part]

  /** une anillos sucesivos (mismo número de puntos), con tapas opcionales */
  const loft = (rings: FV[][], col: Color | ((k: number) => Color), capStart: boolean, capEnd: boolean) => {
    const R = rings.map((r) => r.map(W))
    const C = R.map((r) => r.reduce((acc, v) => acc.add(v), new Vector3()).multiplyScalar(1 / r.length))
    const axis = new Vector3().subVectors(C[C.length - 1], C[0]).normalize()
    for (let j = 0; j + 1 < R.length; j++) {
      const a = R[j]
      const b = R[j + 1]
      const ca = C[j]
      const cb = C[j + 1]
      const seg = new Vector3().subVectors(cb, ca)
      const flat = seg.length() < 0.02 * k
      const m = new Vector3().addVectors(ca, cb).multiplyScalar(0.5)
      const colr = typeof col === 'function' ? col(j) : col
      const n = a.length
      for (let i = 0; i < n; i++) {
        const i1 = (i + 1) % n
        const q = new Vector3().add(a[i]).add(a[i1]).add(b[i]).add(b[i1]).multiplyScalar(0.25)
        let out: Vector3
        if (flat) {
          // escalón (borde de una prenda): hacia abajo si se ensancha, hacia arriba si se estrecha
          const ra = a[i].distanceTo(ca) + a[i1].distanceTo(ca)
          const rb = b[i].distanceTo(cb) + b[i1].distanceTo(cb)
          out = axis.clone().multiplyScalar(rb > ra ? -1 : 1)
        } else {
          out = new Vector3().subVectors(q, m)
          const dir = seg.clone().normalize()
          out.addScaledVector(dir, -out.dot(dir))
        }
        face(p, a[i], a[i1], b[i1], out, colr)
        face(p, a[i], b[i1], b[i], out, colr)
      }
    }
    const cap = (r: Vector3[], c: Vector3, out: Vector3, colr: Color) => {
      for (let i = 0; i < r.length; i++) face(p, c, r[i], r[(i + 1) % r.length], out, colr)
    }
    const c0 = typeof col === 'function' ? col(0) : col
    const c1 = typeof col === 'function' ? col(R.length - 2) : col
    if (capStart) cap(R[0], C[0], axis.clone().negate(), c0)
    if (capEnd) cap(R[R.length - 1], C[C.length - 1], axis, c1)
  }

  /** anillo horizontal con supereelipse y pliegues */
  const ringPts = (r: Ring, n: number, sq: number, pl: Pleats[] | undefined, mirror = false): FV[] => {
    const e = 2 / sq
    const out: FV[] = []
    const cx = (r.x ?? 0) * (mirror ? -1 : 1)
    const cz = r.z ?? 0
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 // desde el frente hacia la derecha
      const ux = sgnPow(Math.sin(t), e)
      const uz = sgnPow(Math.cos(t), e)
      let dx = ux * r.w
      let dz = uz * (uz >= 0 ? r.f : r.b)
      if (pl && !r.plain) {
        for (const P of pl) {
          if (r.y < P.y0 - 1e-6 || r.y > P.y1 + 1e-6) continue
          const tw = t > Math.PI ? t - Math.PI * 2 : t
          let wgt = 1
          if (P.spread !== undefined) {
            const off = Math.abs(tw)
            wgt = off >= P.spread ? 0 : Math.min(1, (P.spread - off) / 0.25)
          }
          if (wgt <= 0) continue
          const u = (t * P.count) / (Math.PI * 2)
          const tri = 1 - Math.abs(2 * (u - Math.floor(u)) - 1) // 0 en la cresta, 1 en el fondo
          const len = Math.hypot(dx, dz)
          if (len > 1e-6) {
            const g = 1 - (P.depth * wgt * tri) / len
            dx *= g
            dz *= g
          }
        }
      }
      out.push([cx + dx, r.y, cz + dz])
    }
    return out
  }

  /** anillos de un miembro a lo largo de su eje */
  const limbRings = (L: Limb, n: number, mirror: boolean): FV[][] => {
    const J = L.joints.map((j) => ({ ...j, p: [mirror ? -j.p[0] : j.p[0], j.p[1], j.p[2]] as FV }))
    const sq = L.square ?? 2.4
    const e = 2 / sq
    const ref = L.ref === 'fwd' ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
    const rings: FV[][] = []
    for (let q = 0; q < J.length; q++) {
      const A = J[Math.max(0, q - 1)].p
      const B = J[Math.min(J.length - 1, q + 1)].p
      const dir = new Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize()
      const eu = ref.clone().addScaledVector(dir, -ref.dot(dir)).normalize()
      const es = new Vector3().crossVectors(dir, eu).normalize()
      const j = J[q]
      const ring: FV[] = []
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2
        const cu = sgnPow(Math.cos(t), e)
        const sv = sgnPow(Math.sin(t), e)
        const hu = cu >= 0 ? j.up : j.down
        ring.push([j.p[0] + eu.x * hu * cu + es.x * j.side * sv, j.p[1] + eu.y * hu * cu + es.y * j.side * sv, j.p[2] + eu.z * hu * cu + es.z * j.side * sv])
      }
      rings.push(ring)
    }
    return rings
  }

  const sq = s.square ?? 2.2
  const nb = s.sides ?? 48

  // túnica
  loft(s.body.map((r) => ringPts(r, nb, sq, s.pleats)), colOf('robe'), true, true)

  // mangas y paños colgantes
  for (const D of s.drapes ?? []) {
    for (const mir of D.mirror ? [false, true] : [false]) {
      loft(D.rings.map((r) => ringPts(r, 16, D.square ?? 3, undefined, mir)), colOf(D.part), true, true)
    }
  }

  // brazos, antebrazos, manos
  for (const L of s.limbs ?? []) {
    for (const mir of L.mirror ? [false, true] : [false]) loft(limbRings(L, L.sides ?? 12, mir), colOf(L.part ?? 'robe'), true, true)
  }

  // cuello
  const nk = s.neck
  loft(
    [
      ringPts({ y: nk.y0, w: nk.w, f: nk.d, b: nk.d, z: nk.z }, 16, 2, undefined),
      ringPts({ y: nk.y1, w: nk.w, f: nk.d, b: nk.d, z: nk.z }, 16, 2, undefined),
    ],
    colOf('skin'),
    false,
    false,
  )

  // cabeza (y melena), inclinada alrededor de la base del cuello
  const H = s.head
  const hz = H.z ?? 0
  const tilt = H.tilt ?? 0
  const pivotY = nk.y0
  const pivotZ = nk.z ?? 0
  const rot = (v: FV): FV => {
    const dy = v[1] - pivotY
    const dz = v[2] - pivotZ
    return [v[0], pivotY + dy * Math.cos(tilt) - dz * Math.sin(tilt), pivotZ + dy * Math.sin(tilt) + dz * Math.cos(tilt)]
  }
  const hh = H.top - H.chin
  const beard = H.beard ?? 0
  // perfil de la cabeza: [fracción de la altura barbilla→coronilla, ancho, delante, detrás, adelanto]
  const prof: Array<[number, number, number, number, number]> = [
    [0, 0.42, 0.55, 0.3, 0.3],
    [0.12, 0.72, 0.85, 0.65, 0.12],
    [0.33, 0.86, 0.98, 0.85, 0.04],
    [0.55, 0.94, 1.0, 0.98, 0],
    [0.75, 0.93, 0.95, 1.0, -0.02],
    [0.9, 0.74, 0.72, 0.84, -0.04],
    [1, 0.22, 0.2, 0.3, -0.04],
  ]
  const headRings: FV[][] = []
  if (beard > 0) {
    // barba: punta estrecha bajo la barbilla
    headRings.push(ringPts({ y: H.chin - beard, w: H.w * 0.22, f: H.d * 0.25, b: H.d * 0.12, z: hz + H.d * 0.45 }, 20, 2.4, undefined).map(rot))
    headRings.push(ringPts({ y: H.chin - beard * 0.45, w: H.w * 0.5, f: H.d * 0.45, b: H.d * 0.3, z: hz + H.d * 0.35 }, 20, 2.4, undefined).map(rot))
  }
  for (const [fy, fw, ff, fb, fz] of prof) {
    headRings.push(ringPts({ y: H.chin + fy * hh, w: H.w * fw, f: H.d * ff, b: H.d * fb, z: hz + H.d * fz }, 20, 2.2, undefined).map(rot))
  }
  loft(headRings, colOf('skin'), true, true)
  if (s.hair?.length) loft(s.hair.map((r) => ringPts(r, 20, 2.3, undefined).map(rot)), colOf('hair'), true, true)
  // nariz: una cuña en la cara
  const nose: FV[][] = [
    ringPts({ y: H.chin + 0.42 * hh, w: H.w * 0.16, f: H.d * 0.16, b: H.d * 0.1, z: hz + H.d * 0.98 }, 8, 2, undefined).map(rot),
    ringPts({ y: H.chin + 0.62 * hh, w: H.w * 0.08, f: H.d * 0.06, b: H.d * 0.1, z: hz + H.d * 0.95 }, 8, 2, undefined).map(rot),
  ]
  loft(nose, colOf('skin'), true, true)

  // choques: el cuerpo como cilindros y los miembros como cajas de su envolvente
  if (solids) {
    const toM = (x: number, z: number): [number, number] => [at.a + (z * cf - x * sf) * k, at.c + (z * sf + x * cf) * k]
    for (let j = 0; j + 1 < s.body.length; j++) {
      const r = s.body[j]
      const [ma, mc] = toM(r.x ?? 0, r.z ?? 0)
      solids.cyl(ma, mc, Math.max(r.w, (r.f + r.b) / 2) * k * 0.92, at.y + r.y * k, at.y + s.body[j + 1].y * k)
    }
    const [ha, hc] = toM(0, hz)
    solids.cyl(ha, hc, Math.max(H.w, H.d) * k, at.y + (H.chin - beard) * k, at.y + H.top * k)
    for (const L of s.limbs ?? []) {
      for (const mir of L.mirror ? [false, true] : [false]) {
        for (let q = 0; q + 1 < L.joints.length; q++) {
          const A = L.joints[q]
          const B = L.joints[q + 1]
          const ax = mir ? -A.p[0] : A.p[0]
          const bx = mir ? -B.p[0] : B.p[0]
          const [a0, c0] = toM(ax, A.p[2])
          const [a1, c1] = toM(bx, B.p[2])
          const len = Math.hypot(a1 - a0, c1 - c0)
          const th = Math.max(A.side, B.side, A.up, B.up) * k
          const dir = len > 0.05 ? Math.atan2(c1 - c0, a1 - a0) : at.facing
          solids.obox((a0 + a1) / 2, (c0 + c1) / 2, dir, len / 2 + th, th, at.y + Math.min(A.p[1] - A.down, B.p[1] - B.down) * k, at.y + Math.max(A.p[1] + A.up, B.p[1] + B.up) * k)
        }
      }
    }
  }
  return at.y + H.top * k
}

// ---------------------------------------------------------------------------
// útiles
// ---------------------------------------------------------------------------

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

/** muro a lo largo de una línea quebrada (a, c), sobre el suelo de cada tramo */
function wallAlong(p: Painter, solids: Solids, pts: Array<[number, number]>, G: (a: number, c: number) => number, above: number, thick: number, col: Color): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a0, c0] = pts[i]
    const [a1, c1] = pts[i + 1]
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 0.1) continue
    const steps = Math.max(1, Math.ceil(len / 4))
    for (let k = 0; k < steps; k++) {
      const t0 = k / steps
      const t1 = (k + 1) / steps
      const sa = a0 + (a1 - a0) * t0
      const sc = c0 + (c1 - c0) * t0
      const ea = a0 + (a1 - a0) * t1
      const ec = c0 + (c1 - c0) * t1
      const g = Math.max(G(sa, sc), G(ea, ec))
      const gl = Math.min(G(sa, sc), G(ea, ec))
      const ma = (sa + ea) / 2
      const mc = (sc + ec) / 2
      const dir = Math.atan2(ec - sc, ea - sa)
      p.obox(ma, mc, dir, (len / steps) / 2 + thick / 2, thick / 2, gl - 0.8, g + above, shade(col, hash(i * 7 + k) * 2 - 1))
      solids.obox(ma, mc, dir, (len / steps) / 2, thick / 2, gl - 0.8, g + above)
    }
  }
}

// ---------------------------------------------------------------------------
// Cristo Redentor
// ---------------------------------------------------------------------------

const REDENTOR_LAT = -22.9519173
const REDENTOR_LON = -43.2104585
/** hacia dónde mira (grados desde el norte) */
const REDENTOR_FACING = 95

/**
 * Parche del relieve: la aguja del Corcovado que falta en el relieve mundial. Dentro, el suelo
 * sube (nunca baja) hasta un cono de cima plana a CORE_ABS m con laderas de 0,8 (las cotas de
 * data.rio: 688 m a 30 m de la estatua, 667 m a 50 m, 654 m en el aparcamiento a 100 m) y se
 * funde con el relieve de Terrarium entre RIO_FULL y RIO_R.
 */
const CORE_ABS = 698 // roca bajo el mirador (m)
/** altura de Terrarium (nivel 15, el de Landmarks) en el nodo de la estatua: el suelo del centro del modelo */
const RAW0 = 528.2
const RIO_FULL = 60
const RIO_R = 180

function rioCone(r: number): number {
  return CORE_ABS - 0.8 * Math.max(0, r - 12)
}

function rioWeight(r: number): number {
  if (r <= RIO_FULL) return 1
  if (r >= RIO_R) return 0
  const t = (RIO_R - r) / (RIO_R - RIO_FULL)
  return t * t * (3 - 2 * t)
}

/** suelo corregido a partir del de Terrarium (los dos en m sobre el mar) */
function rioLift(r: number, h: number): number {
  const w = rioWeight(r)
  return w > 0 ? h + w * Math.max(0, rioCone(r) - h) : h
}

function rioPatch(): TerrainPatch {
  const mLat = 110574
  const mLon = 111320 * Math.cos((REDENTOR_LAT * Math.PI) / 180)
  const R = RIO_R + 2
  return {
    key: 'landmark:cristo-redentor:corcovado',
    south: REDENTOR_LAT - R / mLat,
    north: REDENTOR_LAT + R / mLat,
    west: REDENTOR_LON - R / mLon,
    east: REDENTOR_LON + R / mLon,
    apply(lat: number, lon: number, h: number): number {
      const n = (lat - REDENTOR_LAT) * mLat
      const e = (lon - REDENTOR_LON) * mLon
      return rioLift(Math.hypot(n, e), h)
    },
  }
}

/** mirador alrededor del pedestal (vía 141708228 sin la pasarela del este), (a, c) desde la estatua */
const RIO_TERRACE: Array<[number, number]> = [
  [9.0, -7.2], [1.8, -12.1], [-0.1, -12.7], [-2.0, -12.8], [-4.0, -12.1], [-5.7, -10.9], [-10.6, -4.2], [-10.5, 0.5],
  [-11.9, 0.6], [-13.0, 0.6], [-12.9, 1.9], [-11.9, 3.7], [-9.6, 6.1], [-4.9, 9.4], [-2.6, 11.0], [-0.8, 12.7],
  [-0.1, 14.0], [0.3, 15.3], [4.6, 14.0], [6.5, 13.8], [8.1, 11.4], [12.1, 5.5], [12.2, -1.5], [11.9, -4.1],
  [10.7, -4.0], [9.5, -4.0],
]
/** pasarela que baja al este hasta el balcón semicircular (vía 1447517217 y el saliente de la 141708228) */
const RIO_WALK: Array<[number, number]> = [[3.0, 14.6], [4.4, 23.7], [5.8, 34.8], [7.4, 47.0]]

/** edificios de data.rio en la cima (quitados de OSM: el juego los ponía sobre el relieve sin la aguja) */
const RIO_BUILDINGS: Array<{ h: number; ring: Array<[number, number]>; col: number }> = [
  // restaurante de las sombrillas
  { h: 2.9, col: 0xd8d2c4, ring: [[-13.5, -27.8], [-16.9, -31.3], [-22.0, -26.3], [-18.6, -22.8]] },
  // tiendas
  { h: 5.3, col: 0xd9d4c8, ring: [[0.8, -27.3], [-1.6, -33.3], [-4.2, -32.5], [-4.7, -27.4]] },
  { h: 5.8, col: 0xd9d4c8, ring: [[4.5, -94.9], [-1.5, -96.7], [-2.3, -92.6], [-1.6, -84.6], [3.6, -84.2]] },
  // edificio de los ascensores (24 m desde la cota del aparcamiento)
  { h: 24.3, col: 0xc9c6bc, ring: [[4.0, -49.3], [2.8, -56.9], [-0.7, -56.4], [-1.1, -58.5], [-7.6, -57.5], [-5.7, -45.6], [0.8, -46.7], [0.5, -48.7]] },
  { h: 11.5, col: 0xc9c6bc, ring: [[-2.6, -42.3], [-3.3, -45.7], [-3.9, -45.1], [-6.6, -42.5], [-5.9, -39.1]] },
  { h: 4.4, col: 0xd5cfc2, ring: [[37.4, -2.6], [28.5, -22.8], [23.5, -20.7], [25.8, -13.2], [28.7, -8.3], [32.3, -0.3]] },
  { h: 5.0, col: 0xd5cfc2, ring: [[27.3, -22.3], [25.2, -27.5], [19.3, -25.0], [21.3, -20.4], [23.5, -20.7]] },
  { h: 7.8, col: 0xd5cfc2, ring: [[34.3, 14.7], [33.1, 0.4], [25.9, 1.0], [27.3, 18.3], [33.2, 17.8]] },
  { h: 6.3, col: 0xd5cfc2, ring: [[15.2, -96.6], [11.4, -97.2], [9.3, -84.5], [13.1, -83.9]] },
  { h: 3.6, col: 0xd5cfc2, ring: [[23.6, -40.4], [21.5, -50.7], [15.3, -49.4], [17.4, -39.1]] },
  { h: 4.4, col: 0xd5cfc2, ring: [[-34.9, -66.1], [-37.9, -66.6], [-38.9, -60.6], [-36.0, -60.1]] },
  { h: 3.8, col: 0xd5cfc2, ring: [[25.7, -28.7], [24.6, -32.7], [19.9, -31.5], [21.0, -27.5]] },
  // aparcamiento
  { h: 8.3, col: 0xbdb9b0, ring: [[1.3, -108.5], [-3.2, -92.0], [-10.8, -92.5], [-22.8, -93.3], [-17.7, -113.5]] },
  { h: 3.0, col: 0xd5cfc2, ring: [[-25.3, -21.5], [-22.4, -24.6], [-20.6, -22.9], [-23.5, -19.8]] },
]

const SOAPSTONE = rgb(0xc8ccc2)
const SOAPSTONE_SHADE = rgb(0xbcc1b6)
const PEDESTAL = rgb(0x4a4b4c)
const TERRACE = rgb(0xcfc9bc)
const BALUSTRADE = rgb(0xe0dcd2)
const CLIFF = rgb(0x6f6a60)

/** El Cristo Redentor: 30 m, brazos de 28 m, sobre su altura de pies = 0 */
export const REDENTOR_FIGURE: FigureSpec = {
  square: 2.1,
  sides: 64,
  body: [
    // falda de pliegues verticales bajo la sobretúnica
    { y: 0, w: 2.75, f: 1.95, b: 1.95 },
    { y: 0.35, w: 2.8, f: 2.0, b: 2.0 },
    { y: 4.0, w: 2.72, f: 1.92, b: 1.95 },
    { y: 7.9, w: 2.62, f: 1.85, b: 1.9 },
    // borde de la sobretúnica
    { y: 7.9, w: 3.2, f: 2.25, b: 2.3, plain: true },
    { y: 8.4, w: 3.28, f: 2.32, b: 2.35 },
    { y: 13.0, w: 3.32, f: 2.25, b: 2.35 },
    { y: 18.0, w: 3.5, f: 2.15, b: 2.25 },
    { y: 21.5, w: 3.65, f: 2.0, b: 2.15 },
    { y: 23.4, w: 3.55, f: 1.8, b: 1.95 },
    { y: 24.4, w: 2.9, f: 1.45, b: 1.6 },
    { y: 25.0, w: 1.6, f: 1.0, b: 1.1 },
    { y: 25.35, w: 0.95, f: 0.8, b: 0.8 },
  ],
  pleats: [
    { y0: 0, y1: 7.9, count: 22, depth: 0.16 },
    { y0: 8.4, y1: 21.5, count: 6, depth: 0.1, spread: 1.2 },
  ],
  neck: { y0: 25.2, y1: 26.5, w: 0.85, d: 0.8, z: 0.05 },
  head: { chin: 26.2, top: 30.0, w: 1.22, d: 1.42, z: 0.12, tilt: 0.2 },
  hair: [
    { y: 24.9, w: 1.05, f: 0.1, b: 0.9, z: -0.55 },
    { y: 25.9, w: 1.3, f: 0.35, b: 1.25, z: -0.35 },
    { y: 27.6, w: 1.32, f: 0.35, b: 1.32, z: -0.2 },
    { y: 28.9, w: 1.18, f: 0.25, b: 1.2, z: -0.2 },
    { y: 29.5, w: 0.8, f: 0.1, b: 0.85, z: -0.25 },
  ],
  limbs: [
    {
      // brazo con la manga colgando por debajo hasta el costado
      mirror: true,
      sides: 14,
      square: 2.6,
      joints: [
        { p: [2.6, 23.4, 0.1], up: 1.15, down: 3.4, side: 1.35 },
        { p: [5.0, 23.65, 0.15], up: 1.0, down: 2.6, side: 1.15 },
        { p: [7.8, 23.75, 0.2], up: 0.85, down: 1.65, side: 0.95 },
        { p: [10.1, 23.8, 0.2], up: 0.75, down: 1.05, side: 0.8 },
        { p: [10.15, 23.8, 0.2], up: 0.48, down: 0.48, side: 0.48 },
        { p: [11.1, 23.8, 0.2], up: 0.42, down: 0.42, side: 0.42 },
      ],
    },
    {
      // mano abierta, la palma hacia delante y abajo, los dedos algo caídos
      mirror: true,
      part: 'skin',
      sides: 10,
      square: 2.4,
      joints: [
        { p: [11.0, 23.8, 0.2], up: 0.42, down: 0.45, side: 0.38 },
        { p: [11.9, 23.75, 0.22], up: 0.55, down: 0.7, side: 0.3 },
        { p: [12.9, 23.6, 0.25], up: 0.5, down: 0.68, side: 0.24 },
        { p: [13.6, 23.42, 0.25], up: 0.35, down: 0.45, side: 0.16 },
        { p: [14.0, 23.3, 0.25], up: 0.12, down: 0.18, side: 0.08 },
      ],
    },
  ],
  colors: { robe: SOAPSTONE, skin: rgb(0xccd0c6), hair: SOAPSTONE_SHADE },
}

function buildRedentor(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const f = (REDENTOR_FACING * Math.PI) / 180
  // suelo con la aguja (el mismo parche que el relieve)
  const G = (a: number, c: number) => rioLift(Math.hypot(a, c), RAW0 + (ground(a, c) ?? 0)) - RAW0

  // mirador: cota algo por encima de lo más alto del suelo bajo él
  let gMax = -Infinity
  let gMin = Infinity
  for (const [a, c] of RIO_TERRACE) {
    gMax = Math.max(gMax, G(a, c))
    gMin = Math.min(gMin, G(a, c))
  }
  for (let a = -10; a <= 10; a += 2.5) for (let c = -10; c <= 12; c += 2.5) gMax = Math.max(gMax, G(a, c))
  const level = gMax + 0.4
  // muro de contención del mirador (roca y mampostería) hasta el suelo
  p.prism(RIO_TERRACE, gMin - 3, level - 0.25, CLIFF, false)
  p.prism(RIO_TERRACE, level - 0.25, level, TERRACE)
  solids.cyl(0, 0, 11, gMin - 3, level)
  // balaustrada
  for (let i = 0; i < RIO_TERRACE.length; i++) {
    const [a0, c0] = RIO_TERRACE[i]
    const [a1, c1] = RIO_TERRACE[(i + 1) % RIO_TERRACE.length]
    const len = Math.hypot(a1 - a0, c1 - c0)
    if (len < 0.2) continue
    // el arranque de la pasarela queda abierto
    if (Math.abs(a0 - 0.3) < 0.01 && Math.abs(c0 - 15.3) < 0.01) continue
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const ma = (a0 + a1) / 2
    const mc = (c0 + c1) / 2
    // un poco hacia dentro para que no asome por la cara del muro
    const ia = ma - ma * 0.012
    const ic = mc - mc * 0.012
    p.obox(ia, ic, dir, len / 2 + 0.12, 0.14, level, level + 1.05, BALUSTRADE)
    p.obox(ia, ic, dir, len / 2 + 0.16, 0.2, level + 1.05, level + 1.18, BALUSTRADE)
  }
  // pasarela que baja hacia el este, con su barandilla, y el balcón del final
  {
    let top = level
    for (let i = 0; i + 1 < RIO_WALK.length; i++) {
      const [a0, c0] = RIO_WALK[i]
      const [a1, c1] = RIO_WALK[i + 1]
      const len = Math.hypot(a1 - a0, c1 - c0)
      const dir = Math.atan2(c1 - c0, a1 - a0)
      const steps = Math.ceil(len / 2)
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps
        const a = a0 + (a1 - a0) * t
        const c = c0 + (c1 - c0) * t
        const g = Math.max(G(a, c), G(a + 1.5 * Math.sin(dir), c - 1.5 * Math.cos(dir)), G(a - 1.5 * Math.sin(dir), c + 1.5 * Math.cos(dir)))
        // baja en escalones sin meterse en el suelo
        top = Math.max(g + 0.4, Math.min(top, level - 0.35 * (i * 4 + k)))
        const lo = Math.min(G(a, c), top) - 4
        p.obox(a, c, dir, len / steps / 2 + 0.05, 1.6, lo, top, CLIFF, false)
        p.obox(a, c, dir, len / steps / 2 + 0.05, 1.6, top - 0.2, top, TERRACE)
        for (const side of [-1, 1]) {
          const sa = a + side * 1.5 * -Math.sin(dir)
          const sc = c + side * 1.5 * Math.cos(dir)
          p.obox(sa, sc, dir, len / steps / 2 + 0.05, 0.12, top, top + 1.05, BALUSTRADE)
        }
        solids.obox(a, c, dir, len / steps / 2, 1.6, lo, top + 1.05)
      }
    }
    const [ea, ec] = RIO_WALK[RIO_WALK.length - 1]
    const ge = Math.max(G(ea, ec), G(ea, ec + 2.5)) + 0.4
    const be = Math.max(top, ge)
    p.cylinder(ea, ec + 1.2, 2.6, Math.min(G(ea, ec), be) - 4, be - 0.2, CLIFF, 16, false)
    p.cylinder(ea, ec + 1.2, 2.6, be - 0.2, be, TERRACE, 16)
    for (let k = 0; k < 12; k++) {
      const t = ((k + 0.5) / 12) * Math.PI * 2
      if (Math.sin(t) < -0.85) continue // por donde llega la pasarela (del oeste)
      p.obox(ea + 2.45 * Math.cos(t), ec + 1.2 + 2.45 * Math.sin(t), t + Math.PI / 2, 0.68, 0.12, be, be + 1.1, BALUSTRADE)
    }
  }

  // pedestal (con la capilla dentro): 8 m, cuadrado de ~9 m, girado como la estatua
  const P0 = level
  p.obox(0, 0, f, 5.0, 5.0, P0 - 0.3, P0 + 0.7, PEDESTAL)
  p.obox(0, 0, f, 4.5, 4.5, P0 + 0.7, P0 + 7.3, PEDESTAL)
  p.obox(0, 0, f, 4.85, 4.85, P0 + 7.3, P0 + 8.0, shade(PEDESTAL, 0.4))
  // puerta de la capilla, detrás (hacia la Tijuca)
  const back = f + Math.PI
  p.obox(4.52 * Math.cos(back), 4.52 * Math.sin(back), f, 0.08, 1.2, P0 + 0.7, P0 + 4.2, rgb(0x6d5b40))
  // ventanas estrechas a los lados
  for (const side of [-1, 1]) {
    const d = f + (side * Math.PI) / 2
    p.obox(4.52 * Math.cos(d), 4.52 * Math.sin(d), d, 0.06, 0.45, P0 + 2.0, P0 + 5.0, rgb(0x2c2d2f))
  }
  solids.obox(0, 0, f, 5.0, 5.0, P0 - 0.3, P0 + 8)

  // la estatua
  figure(p, solids, { a: 0, c: 0, y: P0 + 8.0, facing: f }, REDENTOR_FIGURE)

  // torre del ascensor panorámico (al noroeste, detrás)
  {
    const ta = 8.5
    const tc = -15.5
    const g = G(ta, tc)
    p.obox(ta, tc, f, 1.8, 1.8, Math.min(g, level) - 2, level + 3.4, rgb(0x2f6b55))
    p.obox(ta, tc, f, 2.0, 2.0, level + 3.4, level + 3.8, rgb(0x6f8a80))
    solids.obox(ta, tc, f, 1.8, 1.8, Math.min(g, level) - 2, level + 3.8)
  }

  // edificios de la cima, sobre el suelo con la aguja
  RIO_BUILDINGS.forEach((b, i) => {
    let lo = Infinity
    let hi = -Infinity
    for (const [a, c] of b.ring) {
      const g = G(a, c)
      lo = Math.min(lo, g)
      hi = Math.max(hi, g)
    }
    // sin pasar del mirador
    const top = Math.min(lo + b.h, hi + 3, level - 1.5)
    if (top <= hi + 0.8) return
    const col = shade(rgb(b.col), hash(i) - 0.5)
    p.prism(b.ring, lo - 1.5, top, col)
    p.prism(b.ring, top, top + 0.35, shade(col, -1))
    const ca = b.ring.reduce((s, q) => s + q[0], 0) / b.ring.length
    const cc = b.ring.reduce((s, q) => s + q[1], 0) / b.ring.length
    const r = Math.max(...b.ring.map(([a, c]) => Math.hypot(a - ca, c - cc)))
    solids.cyl(ca, cc, r * 0.8, lo - 1.5, top)
  })

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const CRISTO_REDENTOR: LandmarkDef = {
  id: 'cristo-redentor',
  lat: REDENTOR_LAT,
  lon: REDENTOR_LON,
  yaw: 0,
  // los edificios de data.rio de la cima (se rehacen sobre el suelo corregido)
  replaces: 125,
  extent: 170,
  patch: rioPatch(),
  build: buildRedentor,
}

// ---------------------------------------------------------------------------
// Cristo del Otero
// ---------------------------------------------------------------------------

const OTERO_LAT = 42.0283122
const OTERO_LON = -4.529407
const OTERO_FACING = 190

/** ermita y museo a los pies (vía 161194940), (a, c) desde la estatua */
const OTERO_ERMITA: Array<[number, number]> = [
  [-6.7, -20.4], [-6.5, -18.6], [-6.3, -16.4], [-12.3, -13.7], [-15.2, -1.0], [-14.8, 0.7], [-13.8, 4.6], [-10.2, 9.8],
  [-4.4, 15.2], [-8.6, 21.9], [-9.7, 21.2], [-9.2, 20.2], [-13.6, 15.4], [-14.3, 15.8], [-14.9, 15.0], [-14.2, 14.6],
  [-16.7, 9.5], [-18.6, 4.3], [-20.7, -1.6], [-19.4, -6.7], [-18.8, -10.4], [-17.9, -15.4], [-13.9, -18.8], [-13.9, -19.9],
  [-12.8, -20.1], [-12.4, -18.9], [-8.7, -20.0], [-9.0, -21.2], [-7.8, -21.3], [-7.6, -20.1],
]
/** muro de contención en anillo alrededor de la cúpula de roca (vía 1176927910) */
const OTERO_RING: Array<[number, number]> = [
  [-4.4, 15.2], [0.7, 17.6], [6.1, 17.2], [10.6, 15.1], [17.2, 7.0], [18.0, 4.2], [17.8, 1.6], [12.0, -7.9],
  [7.1, -13.0], [4.4, -15.0], [2.1, -16.2], [-6.5, -18.6],
]
/** muro exterior (vía 1176927906) */
const OTERO_OUTER: Array<[number, number]> = [
  [10.1, 35.9], [20.4, 23.5], [31.9, 8.0], [33.6, 1.0], [29.9, -6.0], [13.4, -21.0], [5.7, -25.8], [-4.7, -25.9],
  [-13.9, -24.6], [-19.1, -20.7], [-22.7, -15.6], [-26.0, -16.4], [-27.5, -8.2], [-24.6, -7.5], [-24.3, -0.9], [-26.4, -0.2],
  [-15.7, 27.6],
]

const OTERO_STONE = rgb(0xd6d0c2)
const OTERO_SKIN = rgb(0xb4a389)
const OTERO_HAIR = rgb(0x948066)
const LIMESTONE = rgb(0xc2baa8)
const WALL = rgb(0xc4bba6)
const TILE = rgb(0x93604c)

/** El Cristo del Otero: 21 m, art déco, manos alzadas con la palma hacia delante */
export const OTERO_FIGURE: FigureSpec = {
  square: 3.6,
  sides: 72,
  body: [
    { y: 0, w: 1.72, f: 1.58, b: 1.6 },
    { y: 3.0, w: 1.68, f: 1.55, b: 1.58 },
    { y: 9.0, w: 1.72, f: 1.5, b: 1.55 },
    { y: 13.6, w: 1.86, f: 1.44, b: 1.5 },
    { y: 14.6, w: 1.92, f: 1.4, b: 1.46, plain: true },
    { y: 16.0, w: 2.02, f: 1.34, b: 1.4 },
    { y: 16.8, w: 1.96, f: 1.2, b: 1.25 },
    { y: 17.3, w: 1.3, f: 0.85, b: 0.9 },
    { y: 17.6, w: 0.62, f: 0.55, b: 0.55 },
  ],
  pleats: [{ y0: 0, y1: 13.6, count: 18, depth: 0.2, spread: 1.3 }],
  neck: { y0: 17.4, y1: 18.3, w: 0.5, d: 0.5, z: 0.1 },
  head: { chin: 18.25, top: 21.0, w: 0.74, d: 0.95, z: 0.12, tilt: 0.05, beard: 0.45 },
  hair: [
    { y: 17.1, w: 0.95, f: 0.15, b: 0.7, z: -0.25 },
    { y: 18.4, w: 0.98, f: 0.32, b: 0.95, z: -0.12 },
    { y: 20.0, w: 0.9, f: 0.3, b: 1.0, z: -0.05 },
    { y: 20.75, w: 0.62, f: 0.12, b: 0.72, z: -0.08 },
  ],
  drapes: [
    {
      // mangas anchas y angulosas que cuelgan hasta la cadera
      mirror: true,
      square: 4,
      rings: [
        { y: 10.4, x: 2.55, w: 0.8, f: 1.0, b: 0.72, z: 0.3 },
        { y: 12.6, x: 2.45, w: 0.7, f: 1.1, b: 0.72, z: 0.32 },
        { y: 14.9, x: 2.3, w: 0.6, f: 1.15, b: 0.72, z: 0.32 },
        { y: 16.4, x: 2.08, w: 0.55, f: 0.98, b: 0.8, z: 0.1 },
        { y: 17.05, x: 1.7, w: 0.45, f: 0.7, b: 0.75, z: 0.0 },
      ],
    },
  ],
  limbs: [
    {
      // antebrazo: sale de la boca de la manga y sube hacia delante
      mirror: true,
      ref: 'fwd',
      part: 'skin',
      joints: [
        { p: [2.4, 14.5, 1.0], up: 0.38, down: 0.38, side: 0.38 },
        { p: [2.6, 15.7, 1.4], up: 0.34, down: 0.34, side: 0.36 },
        { p: [2.8, 16.9, 1.6], up: 0.28, down: 0.28, side: 0.33 },
      ],
    },
    {
      // mano alzada, la palma hacia delante
      mirror: true,
      ref: 'fwd',
      part: 'skin',
      square: 3,
      joints: [
        { p: [2.8, 16.85, 1.6], up: 0.2, down: 0.2, side: 0.36 },
        { p: [2.84, 17.5, 1.66], up: 0.24, down: 0.2, side: 0.56 },
        { p: [2.88, 18.3, 1.7], up: 0.2, down: 0.16, side: 0.54 },
        { p: [2.92, 19.0, 1.72], up: 0.1, down: 0.1, side: 0.4 },
      ],
    },
    {
      // pulgar hacia fuera
      mirror: true,
      ref: 'fwd',
      part: 'skin',
      joints: [
        { p: [3.1, 17.1, 1.65], up: 0.13, down: 0.13, side: 0.14 },
        { p: [3.5, 17.75, 1.68], up: 0.1, down: 0.1, side: 0.11 },
      ],
    },
  ],
  colors: { robe: OTERO_STONE, skin: OTERO_SKIN, hair: OTERO_HAIR },
}

function buildOtero(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const G = (a: number, c: number) => ground(a, c) ?? 0
  const f = (OTERO_FACING * Math.PI) / 180

  // cúpula de roca de la cima (más marcada que en el relieve de 5 m)
  const R = 12.5
  const H0 = 6.0
  const lift = (r: number) => H0 * Math.max(0, 1 - (r / R) ** 2) ** 0.75 - 0.5 * (r / R) ** 6
  const NR = 9
  const NS = 36
  const pt = (i: number, j: number) => {
    const r = (R * i) / NR
    const t = (j / NS) * Math.PI * 2
    const a = r * Math.cos(t)
    const c = r * Math.sin(t)
    return p.P(a, c, G(a, c) + lift(r))
  }
  const up = new Vector3(0, 1, 0)
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < NS; j++) {
      const col = shade(LIMESTONE, (hash(i * 131 + j) * 2 - 1) * 1.6)
      const A = pt(i, j)
      const B = pt(i, j + 1)
      const C = pt(i + 1, j + 1)
      const D = pt(i + 1, j)
      face(p, A, C, B, up, col)
      face(p, A, D, C, up, col)
    }
  }
  const top = G(0, 0) + H0
  solids.cyl(0, 0, R * 0.6, G(0, 0) - 2, top)

  // peana de roca labrada
  const oct = (r: number) => Array.from({ length: 8 }, (_, k) => [r * Math.cos(f + (k * Math.PI) / 4 + Math.PI / 8), r * Math.sin(f + (k * Math.PI) / 4 + Math.PI / 8)] as [number, number])
  p.frustum(oct(2.9), oct(2.45), top - 1.0, top + 0.9, shade(LIMESTONE, -0.6))
  solids.cyl(0, 0, 2.7, top - 1, top + 0.9)

  // la estatua
  figure(p, solids, { a: 0, c: 0, y: top + 0.9, facing: f }, OTERO_FIGURE)

  // ermita y museo a los pies: muros de piedra y tejado de teja
  {
    let lo = Infinity
    for (const [a, c] of OTERO_ERMITA) lo = Math.min(lo, G(a, c))
    const roof = lo + 4.6
    p.prism(OTERO_ERMITA, lo - 1.5, roof - 0.5, WALL)
    p.prism(OTERO_ERMITA, roof - 0.5, roof, TILE)
    // portadas en arco hacia la ciudad: huecos oscuros en la fachada exterior
    for (const [a, c] of [[-20.0, -1.6], [-18.9, -8.5], [-17.5, 7.0]] as Array<[number, number]>) {
      const dir = Math.atan2(c, a)
      p.obox(a - 0.12 * Math.cos(dir), c - 0.12 * Math.sin(dir), dir, 0.2, 1.0, lo, lo + 2.8, rgb(0x3b3027))
    }
    solids.cyl(-14, 0, 6, lo - 1.5, roof)
    solids.cyl(-11, 13, 4, lo - 1.5, roof)
    solids.cyl(-11, -15, 4, lo - 1.5, roof)
  }
  // muros en anillo
  wallAlong(p, solids, OTERO_RING, G, 1.3, 0.7, WALL)
  wallAlong(p, solids, OTERO_OUTER, G, 0.9, 0.6, WALL)

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const CRISTO_OTERO: LandmarkDef = {
  id: 'cristo-otero',
  lat: OTERO_LAT,
  lon: OTERO_LON,
  yaw: 0,
  // la ermita y el museo (el centro de la vía 161194940 está a ~13 m)
  replaces: 18,
  extent: 45,
  build: buildOtero,
}

