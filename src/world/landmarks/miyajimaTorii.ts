// Gran torii de Itsukushima (Miyajima): el torii de madera pintada de bermellón que se alza en el
// mar frente al santuario, a 196 m de su fachada. En OSM es un edificio (vía 555763409,
// building=religious, ceremonial_gate=torii, height=16.591) que el juego dibujaba como un bloque
// rojo; aquí se quita y se pone el torii.
//
// Planta (OSM, vía 555763409, que perfila el kasagi y los cuatro pilares auxiliares): los centros
// de los pilares auxiliares, de dos en dos a cada lado de cada pilar principal, dan el eje del
// travesaño a ~42,6° (de suroeste a noreste) y el paso del torii hacia el santuario (sureste).
// Medidas (ja.wikipedia «厳島神社大鳥居», del expediente de la restauración): altura 16,591 m;
// 桁行 10,939 m entre los ejes de los pilares principales a ras de suelo; 梁間 9,394 m entre los
// ejes de los pilares auxiliares (袖柱); kasagi (笠木) de 24,242 m; unas 60 t. Estilo ryōbu:
// cada pilar principal con dos pilares auxiliares, delante y detrás, unidos a él por dos
// travesaños (差貫) arriba y abajo. Pilares principales de alcanforero natural (~10 m de
// perímetro en la base, más delgados arriba), auxiliares de cedro. Kasagi y shimaki (島木) en
// caja, curvados hacia arriba en los extremos, con tejadillo de corteza de ciprés (檜皮葺) y
// remates de cobre (verdes); todo pintado de bermellón salvo las testas (木口), en ocre amarillo.
// Placa (扁額) de 2,73 × 1,83 m entre el nuki y el shimaki, negra con letras y marco dorados.
// Alturas de cada pieza: medidas en «Itsukushima Floating Torii Gate, Southeast view 20190417
// 2.jpg» (de frente), escaladas con la altura total: nuki de 10,45 a 11,65 m y ~18,7 m de largo;
// capitel (台輪) sobre los pilares hasta 12,9 m; shimaki y kasagi hasta ~14,25 m; tejadillo hasta
// 15,45 m en el centro y 16,59 m en las puntas; pilares auxiliares de ~8,4 m con tejadillo propio,
// travesaños a ~3,2 y ~6,8 m («Itsukushima-jinja torii (Miyajima) - DSC02164.JPG»).
// El pie de los pilares, mojado por la marea, sale gris pardo oscuro hasta ~1,2 m.

import { Color, type Material } from 'three'
import { circle, meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** centro del torii (entre los cuatro pilares auxiliares, de la vía de OSM) */
const CENTRE: [number, number] = [34.2972961, 132.3181354]
/** rumbo del travesaño (de suroeste a noreste) */
const AXIS = 42.6

// En el modelo: a = a lo largo del travesaño (noreste), c = hacia el santuario (sureste).
const MAIN_A = 10.939 / 2
/** los pilares principales se inclinan hacia dentro (転び): ~10,1 m entre ejes arriba (fotos de frente) */
const MAIN_A_TOP = 10.14 / 2
const AUX_C = 9.394 / 2

// alturas (m sobre el agua)
const NUKI_Y0 = 10.45
const NUKI_Y1 = 11.65
const NUKI_L = 9.35
const DAIWA_Y0 = 12.35
const SHIMAKI_Y0 = 12.9
const KASAGI_Y0 = 13.6
const ROOF_Y0 = 14.25
const ROOF_EAVE = 14.95
const ROOF_RIDGE = 15.45
const ROOF_L = 24.242 / 2
/** subida de las puntas del kasagi */
const RISE = 16.591 - ROOF_RIDGE
const AUX_TOP = 7.45
const FOOT = -2.5 // los pies, bajo el fondo del mar

// (colores mucho más pálidos que en las fotos: la luz del juego satura mucho; el 0xd2552f de las
// fotos y hasta un 0xf38d62 salían rojo puro, sin nada de verde)
const VERMILION = rgb(0xf0b49c)
const VERMILION_DARK = rgb(0xdca48e)
const WET = rgb(0xa29d96)
const OCHRE = rgb(0xe8d8b8)
const BARK = rgb(0x6e6862)
const ROOF_TOP = rgb(0x9aa29e)
const COPPER = rgb(0xa8b8b0)
const BLACK = rgb(0x2a2928)
const GOLD = rgb(0xe0d2b0)

/** subida de la curva del kasagi a una distancia u del centro */
function rise(u: number): number {
  return RISE * Math.pow(Math.min(1, Math.abs(u) / ROOF_L), 2.2)
}

/**
 * Viga a lo largo de a (de −L0 a L0 abajo y de −L1 a L1 arriba, testas inclinadas si difieren),
 * entre y0 e y1 sobre la curva `curve`, con fondo de −d a d en c; testas en ocre.
 */
function curvedBeam(p: Painter, L0: number, L1: number, y0: number, y1: number, d: number, curve: (u: number) => number, col: Color, n = 16): void {
  const pts: Array<[number, number, number]> = [] // u abajo, u arriba, fracción
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push([-L0 + 2 * L0 * t, -L1 + 2 * L1 * t, t])
  }
  const inside = (y: number) => p.P(0, 0, y)
  for (let i = 0; i < n; i++) {
    const [b0, t0] = pts[i]
    const [b1, t1] = pts[i + 1]
    const yb0 = y0 + curve(b0)
    const yb1 = y0 + curve(b1)
    const yt0 = y1 + curve(t0)
    const yt1 = y1 + curve(t1)
    const mid = p.P((b0 + b1) / 2, 0, (yb0 + yt0) / 2)
    for (const s of [-d, d]) p.quad(p.P(b0, s, yb0), p.P(b1, s, yb1), p.P(t1, s, yt1), p.P(t0, s, yt0), col, mid)
    p.quad(p.P(t0, -d, yt0), p.P(t1, -d, yt1), p.P(t1, d, yt1), p.P(t0, d, yt0), col, mid)
    p.quad(p.P(b0, -d, yb0), p.P(b1, -d, yb1), p.P(b1, d, yb1), p.P(b0, d, yb0), col, mid)
  }
  // testas
  for (const sg of [-1, 1]) {
    const b = sg * L0
    const t = sg * L1
    const yb = y0 + curve(b)
    const yt = y1 + curve(t)
    p.quad(p.P(b, -d, yb), p.P(t, -d, yt), p.P(t, d, yt), p.P(b, d, yb), OCHRE, inside((yb + yt) / 2))
  }
}

/** tejadillo del kasagi: alero de corteza oscura y dos faldones hasta la cumbrera, curvado */
function roof(p: Painter, d: number, n = 24): void {
  for (let i = 0; i < n; i++) {
    const u0 = -ROOF_L + (2 * ROOF_L * i) / n
    const u1 = -ROOF_L + (2 * ROOF_L * (i + 1)) / n
    const r0 = rise(u0)
    const r1 = rise(u1)
    const mid = p.P((u0 + u1) / 2, 0, ROOF_Y0 + (r0 + r1) / 2 + 0.3)
    // alero (frentes de corteza)
    for (const s of [-d, d]) {
      p.quad(p.P(u0, s, ROOF_Y0 + r0), p.P(u1, s, ROOF_Y0 + r1), p.P(u1, s, ROOF_EAVE + r1 - 0.12), p.P(u0, s, ROOF_EAVE + r0 - 0.12), BARK, mid)
      // canto de cobre arriba del alero
      p.quad(p.P(u0, s, ROOF_EAVE + r0 - 0.12), p.P(u1, s, ROOF_EAVE + r1 - 0.12), p.P(u1, s, ROOF_EAVE + r1), p.P(u0, s, ROOF_EAVE + r0), COPPER, mid)
    }
    // sofito
    p.quad(p.P(u0, -d, ROOF_Y0 + r0), p.P(u1, -d, ROOF_Y0 + r1), p.P(u1, d, ROOF_Y0 + r1), p.P(u0, d, ROOF_Y0 + r0), shade(BARK, -0.6), p.P((u0 + u1) / 2, 0, ROOF_Y0 + r0 + 1))
    // faldones: franja de cobre junto al alero y el resto gris verdoso
    for (const s of [-1, 1]) {
      const e0 = ROOF_EAVE + r0
      const e1 = ROOF_EAVE + r1
      const k0 = ROOF_RIDGE + r0
      const k1 = ROOF_RIDGE + r1
      const f = 0.22
      const m0 = e0 + (k0 - e0) * f
      const m1 = e1 + (k1 - e1) * f
      const below = p.P((u0 + u1) / 2, 0, ROOF_Y0 + (r0 + r1) / 2)
      p.quad(p.P(u0, s * d, e0), p.P(u1, s * d, e1), p.P(u1, s * d * (1 - f), m1), p.P(u0, s * d * (1 - f), m0), COPPER, below)
      p.quad(p.P(u0, s * d * (1 - f), m0), p.P(u1, s * d * (1 - f), m1), p.P(u1, 0, k1), p.P(u0, 0, k0), ROOF_TOP, below)
    }
  }
  // testeros del tejadillo
  for (const sg of [-1, 1]) {
    const u = sg * ROOF_L
    const r = rise(u)
    const inside = p.P(0, 0, ROOF_Y0 + r + 0.3)
    p.quad(p.P(u, -d, ROOF_Y0 + r), p.P(u, d, ROOF_Y0 + r), p.P(u, d, ROOF_EAVE + r), p.P(u, -d, ROOF_EAVE + r), BARK, inside)
    p.quad(p.P(u, -d, ROOF_EAVE + r), p.P(u, d, ROOF_EAVE + r), p.P(u, 0, ROOF_RIDGE + r), p.P(u, 0, ROOF_RIDGE + r), COPPER, inside)
  }
}

/** eje de un pilar (principal o auxiliar) inclinado hacia dentro: su a a la altura y */
function leanA(sa: number, y: number): number {
  return sa * (MAIN_A + ((MAIN_A_TOP - MAIN_A) * Math.max(0, y)) / DAIWA_Y0)
}

/** pilar redondo con perfil [radio, altura] e inclinado (eje en leanA), con el pie mojado hasta `wet` */
function pillar(p: Painter, sa: number, c: number, prof: Array<[number, number]>, wet: number, n: number): void {
  const lo: Array<[number, number]> = []
  const hi: Array<[number, number]> = []
  for (const q of prof) (q[1] <= wet ? lo : hi).push(q)
  // el corte en `wet`
  const k = prof.findIndex((q) => q[1] > wet)
  if (k > 0) {
    const [r0, y0] = prof[k - 1]
    const [r1, y1] = prof[k]
    const r = r0 + ((r1 - r0) * (wet - y0)) / (y1 - y0)
    lo.push([r, wet])
    hi.unshift([r, wet])
  }
  for (const [part, col] of [[lo, WET], [hi, VERMILION]] as const) {
    for (let i = 0; i + 1 < part.length; i++) {
      const [r0, y0] = part[i]
      const [r1, y1] = part[i + 1]
      p.frustum(circle(leanA(sa, y0), c, r0, n), circle(leanA(sa, y1), c, r1, n), y0, y1, col, false)
    }
  }
  const [rt, yt] = hi[hi.length - 1]
  p.cap(circle(leanA(sa, yt), c, rt, n), yt, VERMILION, true)
}

function build(material: Material, _ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  // el torii se asienta en el fondo de la bahía: el centro ya está al nivel del agua

  // pilares principales: troncos de alcanforero, más gruesos abajo
  const mainProf: Array<[number, number]> = [
    [1.45, FOOT],
    [1.45, 0.3],
    [1.27, 1.2],
    [1.06, 3],
    [0.93, 6],
    [0.8, 9],
    [0.7, DAIWA_Y0 + 0.02],
  ]
  for (const sa of [-1, 1]) {
    const a = sa * MAIN_A
    pillar(p, sa, 0, mainProf, 0.9, 18)
    // capitel (台輪) bajo el shimaki
    p.lathe(leanA(sa, DAIWA_Y0), 0, [[0.78, DAIWA_Y0], [0.86, DAIWA_Y0 + 0.12], [0.86, SHIMAKI_Y0 - 0.08], [0.8, SHIMAKI_Y0 + 0.02]], VERMILION_DARK, 16)
    solids.cyl(a, 0, 1.2, FOOT, DAIWA_Y0)

    // pilares auxiliares (袖柱) delante y detrás, con su tejadillo
    for (const sc of [-1, 1]) {
      const c = sc * AUX_C
      pillar(p, sa, c, [[0.6, FOOT], [0.6, 0.4], [0.55, 1.2], [0.52, AUX_TOP]], 0.8, 14)
      const at = leanA(sa, AUX_TOP)
      p.box(at - 0.64, at + 0.64, c - 0.64, c + 0.64, AUX_TOP, AUX_TOP + 0.5, VERMILION)
      p.box(at - 0.82, at + 0.82, c - 0.82, c + 0.82, AUX_TOP + 0.5, AUX_TOP + 0.62, BARK)
      p.spire([[at - 0.82, c - 0.82], [at + 0.82, c - 0.82], [at + 0.82, c + 0.82], [at - 0.82, c + 0.82]], AUX_TOP + 0.62, AUX_TOP + 1.0, ROOF_TOP)
      solids.cyl(a, c, 0.6, FOOT, AUX_TOP + 1.0)
    }
    // travesaños (差貫) de los auxiliares al principal, que asoman por fuera
    for (const [y0, y1] of [[3.0, 3.5], [6.55, 7.05]]) {
      const a = leanA(sa, (y0 + y1) / 2)
      const L = AUX_C + 0.75
      p.box(a - 0.24, a + 0.24, -L, L, y0, y1, VERMILION)
      for (const sc of [-1, 1]) p.box(a - 0.24, a + 0.24, sc > 0 ? L : -L - 0.02, sc > 0 ? L + 0.02 : -L, y0, y1, OCHRE)
      solids.box(a - 0.24, a + 0.24, -L, L, y0, y1)
    }
    // cuñas sobre el nuki a los lados del pilar
    for (const sd of [-1, 1]) {
      const u = leanA(sa, NUKI_Y1) + sd * 1.05
      p.box(u - 0.28, u + 0.28, -0.32, 0.32, NUKI_Y1, NUKI_Y1 + 0.3, VERMILION_DARK)
    }
  }

  // nuki: travesaño recto de abajo
  p.box(-NUKI_L, NUKI_L, -0.42, 0.42, NUKI_Y0, NUKI_Y1, VERMILION)
  p.box(-NUKI_L - 0.02, -NUKI_L, -0.42, 0.42, NUKI_Y0, NUKI_Y1, OCHRE)
  p.box(NUKI_L, NUKI_L + 0.02, -0.42, 0.42, NUKI_Y0, NUKI_Y1, OCHRE)
  solids.box(-NUKI_L, NUKI_L, -0.42, 0.42, NUKI_Y0, NUKI_Y1)

  // poste central (額束) y placa por las dos caras
  p.box(-0.45, 0.45, -0.34, 0.34, NUKI_Y1, SHIMAKI_Y0 + 0.02, VERMILION)
  for (const sc of [-1, 1]) {
    const c0 = sc * 0.43
    const c1 = sc * 0.55
    const c2 = sc * 0.6
    p.box(-0.95, 0.95, Math.min(c0, c1), Math.max(c0, c1), 10.85, 13.3, GOLD)
    p.box(-0.8, 0.8, Math.min(c1, c2), Math.max(c1, c2), 11.0, 13.15, BLACK)
  }

  // shimaki y kasagi, curvados como el tejadillo
  curvedBeam(p, 9.35, 10.0, SHIMAKI_Y0, KASAGI_Y0, 0.5, rise, VERMILION)
  curvedBeam(p, 10.2, 10.9, KASAGI_Y0, ROOF_Y0, 0.62, rise, VERMILION)
  roof(p, 1.2)
  solids.box(-ROOF_L, ROOF_L, -1.2, 1.2, SHIMAKI_Y0, ROOF_RIDGE + RISE)

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const MIYAJIMA_TORII: LandmarkDef = {
  id: 'torii-itsukushima',
  lat: CENTRE[0],
  lon: CENTRE[1],
  // a = a lo largo del travesaño, rumbo 42,6°
  yaw: -AXIS,
  replaces: 14,
  extent: 16,
  build,
}
