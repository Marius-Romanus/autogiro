// Acueducto de Segovia (siglos I–II): la arquería de sillares de granito sin argamasa que cruza la
// vaguada del Azoguejo. En OpenStreetMap es un edificio estrecho y largo (vía 503134835) que el
// juego dibujaba como un muro macizo con ventanas.
//
// Trazado: el canal que va por encima (vía 1366085092, «Acequia del Acueducto de Segovia»,
// layer=2), de su llegada por el sureste (Avenida de Padre Claret) a la peña de la ciudad.
// Medidas (folleto de la Junta de Castilla y León y Wikipedia): 167 arcos, 44 de ellos dobles
// (dos órdenes) en lo más alto; 28,10 m sobre la plaza del Azoguejo; luz de 4,50 m; pilares de
// 2,40 × 3,00 m en la base y 1,80 × 2,50 m en lo alto, retranqueados cada ~3,6 m; coronación con
// el canal (specus). El agua baja hacia la ciudad con muy poca pendiente: la coronación va casi a
// nivel y la altura de cada pilar la pone el relieve de debajo (en la plaza, ~28 m).

import { Color, type Material } from 'three'
import { archCurve, meshOf, nearPolyline, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** canal sobre la arquería, del sureste (inicio) al noroeste (la peña) */
const PATH: Array<[number, number]> = [
  [40.9444307, -4.1104147],
  [40.9454186, -4.111396],
  [40.9454647, -4.1114746],
  [40.9457961, -4.1120673],
  [40.9462723, -4.113529],
  [40.9464721, -4.1166551],
  [40.9479988, -4.1179118],
  [40.9485251, -4.1183079],
  [40.9488486, -4.1185871],
  [40.9487071, -4.1190656],
]
/** centro del modelo: la plaza del Azoguejo, donde es más alto */
const CENTRE = PATH[6]

const PITCH = 7.0 // de pilar a pilar
const R = 2.25 // radio de los arcos (luz 4,50 m)
const ATTIC = 1.9 // coronación sobre la clave (cajero del canal)
const UPPER = 9.6 // orden superior completo (pilares, arcos y coronación)
const DOUBLE_FROM = 15 // altura a partir de la que hay dos órdenes
const WALL_BELOW = 3 // por debajo, muro sin arcos
const TOP_W = 2.4 // ancho a lo alto
const SLOPE = 0.0018 // pendiente del canal hacia la ciudad

// granito de Guadarrama: gris claro algo dorado a la luz del día
const GRANITE = rgb(0xa9a397)
const GRANITE_LIGHT = rgb(0xbbb5a8)
const GRANITE_DARK = rgb(0x8b867b)

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  // trazado en metros (a = norte, c = este) desde el centro
  const pts = PATH.map(([la, lo]) => toLocal(CENTRE[0], CENTRE[1], la, lo))
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = cum[cum.length - 1]
  const at = (s: number): [number, number] => {
    let i = 0
    while (i + 2 < cum.length && cum[i + 1] < s) i++
    const t = Math.max(0, Math.min(1, (s - cum[i]) / (cum[i + 1] - cum[i])))
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]
  }
  const gAt = (a: number, c: number) => ground(a, c) ?? 0
  const topAt = (s: number) => gAt(...pts[0]) + 1 - SLOPE * s

  // pilares a lo largo del trazado
  const n = Math.floor(total / PITCH)
  const s0 = (total - n * PITCH) / 2
  const pil: Array<{ a: number; c: number; g: number; top: number }> = []
  for (let k = 0; k <= n; k++) {
    const s = s0 + k * PITCH
    const [a, c] = at(s)
    pil.push({ a, c, g: gAt(a, c), top: topAt(s) })
  }

  // tramos de un pilar al siguiente
  for (let k = 0; k + 1 < pil.length; k++) {
    const A = pil[k]
    const B = pil[k + 1]
    const L = Math.hypot(B.a - A.a, B.c - A.c)
    const dir = Math.atan2(B.c - A.c, B.a - A.a)
    const top = (A.top + B.top) / 2
    const g = Math.min(A.g, B.g)
    const H = top - Math.max(A.g, B.g)
    const tone = shade(GRANITE, hash(k) * 2 - 1)
    const ma = (A.a + B.a) / 2
    const mc = (A.c + B.c) / 2
    if (H < WALL_BELOW) {
      // tramo bajo: muro corrido
      p.obox(ma, mc, dir, L / 2 + 0.05, TOP_W / 2, g - 1.5, top, tone)
      solids.obox(ma, mc, dir, L / 2, TOP_W / 2, g - 1.5, top)
      continue
    }
    const double = H >= DOUBLE_FROM
    const mid = top - UPPER
    // orden de arriba (o único)
    const springU = top - ATTIC - R
    archSpan(p, A.a, A.c, dir, L, springU, top, TOP_W, tone)
    solids.obox(ma, mc, dir, L / 2, TOP_W / 2, springU + R * 0.7, top)
    if (double) {
      // imposta entre los dos órdenes y arcos de abajo
      const springL = mid - 0.7 - R
      archSpan(p, A.a, A.c, dir, L, springL, mid, TOP_W + 0.3, tone)
      p.obox(ma, mc, dir, L / 2 + 0.02, TOP_W / 2 + 0.3, mid, mid + 0.55, GRANITE_LIGHT)
      solids.obox(ma, mc, dir, L / 2, TOP_W / 2 + 0.3, springL + R * 0.7, mid + 0.55)
    }
    // remate del canal: losas algo más oscuras
    p.obox(ma, mc, dir, L / 2 + 0.02, TOP_W / 2 + 0.08, top - 0.35, top, GRANITE_DARK)
  }

  // pilares, retranqueados cada ~3,6 m
  for (let k = 0; k < pil.length; k++) {
    const P = pil[k]
    const prev = pil[Math.max(0, k - 1)]
    const next = pil[Math.min(pil.length - 1, k + 1)]
    const dir = Math.atan2(next.c - prev.c, next.a - prev.a)
    const H = P.top - P.g
    if (H < WALL_BELOW) continue
    const tone = shade(GRANITE, hash(k + 0.5) * 2 - 1)
    const springU = P.top - ATTIC - R
    const halfAlong = (PITCH - 2 * R) / 2
    if (H >= DOUBLE_FROM) {
      const mid = P.top - UPPER
      pillar(p, P.a, P.c, dir, mid + 0.55, springU, halfAlong, TOP_W / 2, 0, tone)
      const springL = mid - 0.7 - R
      pillar(p, P.a, P.c, dir, P.g - 1.5, springL, halfAlong, TOP_W / 2 + 0.15, 0.45, tone)
      solids.obox(P.a, P.c, dir, halfAlong + 0.3, TOP_W / 2 + 0.45, P.g - 1.5, springL)
      solids.obox(P.a, P.c, dir, halfAlong, TOP_W / 2, mid, springU)
    } else {
      pillar(p, P.a, P.c, dir, P.g - 1.5, springU, halfAlong, TOP_W / 2, 0.25, tone)
      solids.obox(P.a, P.c, dir, halfAlong + 0.25, TOP_W / 2 + 0.25, P.g - 1.5, springU)
    }
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/**
 * Lo que va sobre los arranques entre dos pilares: el arco de medio punto con sus dovelas y el
 * relleno de las enjutas hasta `yTop`, de un centro de pilar al siguiente.
 */
function archSpan(p: Painter, a: number, c: number, dir: number, L: number, spring: number, yTop: number, width: number, col: Color): void {
  const r = Math.min(R, L / 2 - 0.6)
  const u0 = L / 2 - r
  const curve = archCurve(u0, r, spring, r, 12)
  const outline: Array<[number, number]> = [[0, yTop], [0, spring], ...curve, [L, spring], [L, yTop]]
  p.slab(a, c, dir, outline, [], -width / 2, width / 2, col)
}

/** Pilar de sillares: más ancho abajo, en escalones de ~3,6 m (`grow`: lo que gana a cada lado hasta la base) */
function pillar(p: Painter, a: number, c: number, dir: number, y0: number, y1: number, ha: number, hc: number, grow: number, col: Color): void {
  const h = y1 - y0
  if (h <= 0.1) return
  const steps = Math.max(1, Math.round(h / 3.6))
  for (let i = 0; i < steps; i++) {
    const ya = y0 + (h * i) / steps
    const yb = y0 + (h * (i + 1)) / steps
    const g = grow * (1 - i / steps)
    p.obox(a, c, dir, ha + g, hc + g, ya, yb, i % 2 ? col : shade(col, -0.4), i === steps - 1)
  }
}

export const SEGOVIA_AQUEDUCT: LandmarkDef = {
  id: 'acueducto-segovia',
  lat: CENTRE[0],
  lon: CENTRE[1],
  yaw: 0,
  replaces: 0,
  // la huella de OSM y lo que la tape: a menos de 4 m del canal
  zone: nearPolyline(PATH, 4),
  extent: 760,
  build,
}
