// Torre de Pisa: el campanile de la catedral en la Piazza dei Miracoli (1173–1372). Un cilindro de
// mármol blanco algo grisáceo: abajo, la arquería ciega de columnas adosadas con rombos en los
// lunetos; encima, seis pisos de logias (galerías abiertas de arcos sobre columnas finas alrededor
// de un núcleo macizo) con su cornisa en cada piso; arriba, la celda de campanas, más estrecha, con
// sus arcos de dovelas blancas y grises, la terraza con barandilla y el asta de la bandera. Inclinada
// hacia el sur.
//
// En OpenStreetMap es la relación 12982355 («Torre di Pisa», building=yes, man_made=tower,
// height=56) con la vía 35667218 de contorno (y building:part de 0,1 m): un círculo de ~16,4 m que
// el juego dibujaba como un cilindro blanco recto. Se quita (`replaces`, 9 m del centro: el Duomo,
// a ~45 m, y el Baptisterio, a ~170 m, se quedan como los dibuja el juego). Centro del modelo: el
// centroide de la vía 35667218, que se toma como el centro de la base.
//
// Medidas (it.wikipedia.org/wiki/Torre_di_Pisa, sección «Misure»; en.wikipedia.org/wiki/
// Leaning_Tower_of_Pisa):
// - altura sobre el terreno: 55,86 m del lado bajo (sur) y 56,70 m del lado alto (norte); 58,36 m
//   desde el plano de cimentación;
// - diámetro exterior en la base: 15,484 m; interior 7,368 m; muro de 2,44 m en la base;
// - cada loggiato (piso de logias): 5,82 m de alto (2 pertiche, 10 braccia pisane);
// - inclinación: 3,97° desde la estabilización de 2001–2008 (5,5° en 1990), unos 3,9 m de desplome
//   en lo alto; hacia el sur (los trabajos de subexcavación se hicieron en el lado norte; ninguna
//   fuente da un rumbo distinto de «sur»);
// - arcos (italia.it, designingbuildings.co.uk): 15 arcos ciegos en la planta baja, 30 en cada uno
//   de los seis pisos de logias, 16 en la celda de campanas; siete campanas (la mayor, «L'Assunta»,
//   de 1654).
// Lo que no dan las fuentes (alto de la planta baja y de la celda, diámetro de la celda, ancho de
// la galería) sale de las fotos de Wikimedia Commons («The Leaning Tower of Pisa SB.jpeg», «Italy -
// Pisa - Leaning Tower of Pisa.jpg», «Piazza dei Miracoli - Aerial picture 1/2.jpg»), a escala con
// los 5,82 m de cada logia: planta baja ~12,6 m, celda ~3/4 del diámetro del fuste y ~8 m de alto.

import { Matrix4, ShapeUtils, Vector2, Vector3, type Color, type Material } from 'three'
import { archCurve, circle, meshOf, Painter, rgb, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** centro de la base (centroide de la vía 35667218 de OSM) */
const LAT = 43.7230034
const LON = 10.3966327

const LEAN = (3.97 * Math.PI) / 180
const LEAN_AZ = Math.PI // hacia el sur

const R_WALL = 7.74 // muro de la planta baja (Ø 15,484 m)
const BASE_TOP = 12.6 // de la planta baja al suelo de la primera logia
const LOGGIA_H = 5.82
const N_LOGGIA = 6
const BELL0 = BASE_TOP + N_LOGGIA * LOGGIA_H // suelo de la terraza de la celda (~47,5 m)
const SLAB_R = 7.98 // cornisa / suelo de cada galería
const SLAB_H = 0.42
const CORE_R = 6.45 // núcleo macizo detrás de las logias
const COL_R = 7.45 // círculo de las columnas de las logias
const BELL_R = 5.75 // celda de campanas (vértices del polígono de 16)
const BELL_TOP = 54.3 // remate de la celda (cornisa encima)

// mármol de San Giuliano: blanco algo gris; el juego ya pone la luz y las sombras
const MARBLE = rgb(0xe2e0da)
const MARBLE_LIGHT = rgb(0xeeede8)
const MARBLE_SHADOW = rgb(0xd6d3cc) // núcleo de las galerías (siempre en penumbra)
const GREY = rgb(0x8f8c86) // dovelas grises
const LOZENGE = rgb(0xaeaba4) // rombos de la planta baja
const FLOOR = rgb(0xecdcc4) // suelo de las galerías (algo cálido: en sombra lo azulea el cielo)
const PAVING = rgb(0xc4bfb5)
const DARK = rgb(0x2c2a28) // interior de la celda
const BRONZE = rgb(0x5a5240)
const IRON = rgb(0x3a3a3a)
const WOOD = rgb(0x4a3b2e)
const RED = rgb(0xa02420)

type Pt = [number, number]

/** punto (a, c) a radio r y ángulo φ (radianes desde el norte hacia el este) */
const pol = (r: number, phi: number): Pt => [r * Math.cos(phi), r * Math.sin(phi)]

/**
 * Pieza plana con silueta y huecos (como Painter.slab) pero con los cantos orientados por el sentido
 * de giro de cada contorno: sirve para siluetas cóncavas (arcos que muerden la pieza por debajo),
 * donde el centro de la silueta no está «dentro» de cada canto.
 */
function slab(p: Painter, a: number, c: number, dir: number, outline: Pt[], holes: Pt[][], t0: number, t1: number, col: Color): void {
  const ua = Math.cos(dir)
  const uc = Math.sin(dir)
  const ta = -uc
  const tc = ua
  const W = (u: number, y: number, t: number) => p.P(a + u * ua + t * ta, c + u * uc + t * tc, y)
  const tris = ShapeUtils.triangulateShape(
    outline.map(([u, y]) => new Vector2(u, y)),
    holes.map((h) => h.map(([u, y]) => new Vector2(u, y))),
  )
  const all = [...outline, ...holes.flat()]
  for (const [t, ref] of [[t0, t1], [t1, t0]] as const) {
    for (const [i, j, k] of tris) {
      const A = W(all[i][0], all[i][1], t)
      p.quad(A, W(all[j][0], all[j][1], t), W(all[k][0], all[k][1], t), W(all[k][0], all[k][1], t), col, W(all[i][0], all[i][1], ref))
    }
  }
  const tm = (t0 + t1) / 2
  const edges = (ring: Pt[], hole: boolean) => {
    let area = 0
    for (let i = 0; i < ring.length; i++) {
      const [u0, y0] = ring[i]
      const [u1, y1] = ring[(i + 1) % ring.length]
      area += u0 * y1 - u1 * y0
    }
    const s = (area > 0 ? 1 : -1) * (hole ? -1 : 1)
    for (let i = 0; i < ring.length; i++) {
      const [u0, y0] = ring[i]
      const [u1, y1] = ring[(i + 1) % ring.length]
      const L = Math.hypot(u1 - u0, y1 - y0)
      if (L < 1e-6) continue
      // normal hacia fuera de la pieza: a la derecha del canto en un contorno antihorario
      const nu = (s * (y1 - y0)) / L
      const ny = (s * -(u1 - u0)) / L
      const ref = W((u0 + u1) / 2 - nu * 0.05, (y0 + y1) / 2 - ny * 0.05, tm)
      p.quad(W(u0, y0, t0), W(u1, y1, t0), W(u1, y1, t1), W(u0, y0, t1), col, ref)
    }
  }
  edges(outline, false)
  for (const h of holes) edges(h, true)
}

/**
 * Arquería alrededor del eje: tramos planos de un vértice (columna) al siguiente del polígono de
 * `n` lados de radio `R`, con el arco mordiendo la pieza desde `spring` y la pieza hasta `top`.
 * `t0`/`t1`: grosor (negativo hacia fuera, positivo hacia el eje). `pier`: semiancho del apoyo.
 */
function arcade(p: Painter, n: number, phi0: number, R: number, spring: number, top: number, pier: number, t0: number, t1: number, col: Color, seg = 8, stilt = 0, volt?: { w: number; out: number; col: Color }): void {
  for (let k = 0; k < n; k++) {
    const f0 = phi0 + (k / n) * Math.PI * 2
    const f1 = phi0 + ((k + 1) / n) * Math.PI * 2
    const [a0, c0] = pol(R, f0)
    const [a1, c1] = pol(R, f1)
    const L = Math.hypot(a1 - a0, c1 - c0)
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const r = L / 2 - pier
    const e = 0.05 // solape en los vértices (sin rendijas entre tramos)
    // (la silueta: arriba de derecha a izquierda, baja, el arco y vuelve a subir)
    const u0 = L / 2 - r
    const u1 = L / 2 + r
    const s2 = spring + stilt // (arco peraltado: tramo recto antes de la curva)
    const curve = archCurve(u0, r, s2, r, seg)
    const outline: Pt[] = [[L + e, top], [-e, top], [-e, spring], ...(stilt > 0 ? [[u0, spring] as Pt] : []), ...curve, ...(stilt > 0 ? [[u1, spring] as Pt] : []), [L + e, spring]]
    slab(p, a0, c0, dir, outline, [], t0, t1, col)
    if (volt) {
      // archivolta: moldura en herradura alrededor del arco, algo saliente
      const w = volt.w
      const outer = archCurve(u0 - w, r + w, s2, r + w, seg)
      const ring: Pt[] = [[u0 - w, spring], ...outer, [u1 + w, spring], [u1, spring], ...curve.slice().reverse(), [u0, spring]]
      slab(p, a0, c0, dir, ring, [], t0 - volt.out, t0 + 0.1, volt.col)
    }
  }
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()

  // --- planta baja: zócalo, muro, 15 columnas adosadas, arquería ciega con rombos ---------------
  p.prism(circle(0, 0, 8.15, 60), -1.6, 0.55, MARBLE, true, false)
  p.prism(circle(0, 0, 7.95, 60), 0.55, 0.75, MARBLE_LIGHT, true, false)
  p.prism(circle(0, 0, R_WALL, 60), 0.75, BASE_TOP, MARBLE, false, false)
  const GF = 15
  const gPhi = Math.PI - Math.PI / GF // un tramo centrado al sur (la puerta)
  for (let k = 0; k < GF; k++) {
    const f = gPhi + (k / GF) * Math.PI * 2
    const [a, c] = pol(7.82, f)
    p.cylinder(a, c, 0.5, 0.75, 1.15, MARBLE_LIGHT, 10) // basa
    p.cylinder(a, c, 0.4, 1.15, 8.85, MARBLE_LIGHT, 10, false)
    const [ka, kc] = pol(7.9, f)
    p.obox(ka, kc, f + Math.PI / 2, 0.6, 0.52, 8.85, 9.4, MARBLE_LIGHT) // capitel
  }
  arcade(p, GF, gPhi, 8.05, 9.4, BASE_TOP, 0.5, -0.24, 0.5, MARBLE, 12, 0.95, { w: 0.26, out: 0.08, col: MARBLE_LIGHT })
  // rombos en los lunetos (marco gris y rombo blanco dentro) y la puerta al sur
  for (let k = 0; k < GF; k++) {
    const f0 = gPhi + (k / GF) * Math.PI * 2
    const f1 = gPhi + ((k + 1) / GF) * Math.PI * 2
    const [a0, c0] = pol(8.05, f0)
    const [a1, c1] = pol(8.05, f1)
    const L = Math.hypot(a1 - a0, c1 - c0)
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const m = L / 2
    const rh = (hw: number, hh: number, y: number): Pt[] => [[m - hw, y], [m, y - hh], [m + hw, y], [m, y + hh]]
    slab(p, a0, c0, dir, rh(0.88, 0.78, 10.45), [], 0.04, 0.4, LOZENGE)
    slab(p, a0, c0, dir, rh(0.6, 0.53, 10.45), [], 0.0, 0.4, MARBLE_LIGHT)
    slab(p, a0, c0, dir, rh(0.3, 0.27, 10.45), [], -0.03, 0.4, LOZENGE)
    if (k === 0) {
      // (el tramo 0 está centrado al sur)
      const door: Pt[] = [[m - 0.8, 0.75], [m + 0.8, 0.75], [m + 0.8, 3.4], [m - 0.8, 3.4]]
      slab(p, a0, c0, dir, door, [], 0.06, 0.4, WOOD)
      const arch: Pt[] = [[m - 1.15, 3.4], [m + 1.15, 3.4], ...archCurve(m - 1.15, 1.15, 3.4, 1.15, 10).reverse().slice(1, -1)]
      slab(p, a0, c0, dir, arch, [], 0.04, 0.4, MARBLE_LIGHT)
    }
  }

  // --- seis pisos de logias -------------------------------------------------------------------
  p.prism(circle(0, 0, CORE_R, 30), BASE_TOP, BELL0, MARBLE_SHADOW, false, false)
  const LF = 30
  for (let f = 0; f < N_LOGGIA; f++) {
    const y0 = BASE_TOP + f * LOGGIA_H
    // cornisa y suelo de la galería (su cara de abajo es el techo de la galería de debajo)
    p.prism(circle(0, 0, SLAB_R, 60), y0, y0 + SLAB_H, MARBLE, true, true)
    p.prism(circle(0, 0, SLAB_R - 0.12, 60), y0 + SLAB_H, y0 + SLAB_H + 0.12, FLOOR, true, false)
    const ys = y0 + 4.5 // arranque de los arcos
    for (let k = 0; k < LF; k++) {
      const fk = (k / LF) * Math.PI * 2
      const [a, c] = pol(COL_R, fk)
      p.obox(a, c, fk + Math.PI / 2, 0.25, 0.25, y0 + SLAB_H, y0 + SLAB_H + 0.25, MARBLE_LIGHT) // basa
      p.cylinder(a, c, 0.19, y0 + SLAB_H + 0.25, ys - 0.3, MARBLE_LIGHT, 8, false)
      p.frustum(
        [[a, c], [a, c], [a, c], [a, c]].map(([qa, qc], i) => {
          const [da, dc] = pol(0.2, fk + Math.PI / 4 + (i * Math.PI) / 2)
          return [qa + da, qc + dc] as Pt
        }),
        [[a, c], [a, c], [a, c], [a, c]].map(([qa, qc], i) => {
          const [da, dc] = pol(0.36, fk + Math.PI / 4 + (i * Math.PI) / 2)
          return [qa + da, qc + dc] as Pt
        }),
        ys - 0.3,
        ys,
        MARBLE_LIGHT,
      ) // capitel
    }
    arcade(p, LF, 0, COL_R, ys, y0 + LOGGIA_H, 0.25, -0.27, 0.18, MARBLE, 8)
  }

  // --- celda de campanas ----------------------------------------------------------------------
  const bTerr = BELL0 + SLAB_H
  p.prism(circle(0, 0, SLAB_R, 60), BELL0, bTerr, MARBLE, true, true)
  p.prism(circle(0, 0, SLAB_R - 0.12, 60), bTerr, bTerr + 0.06, FLOOR, true, false)
  p.prism(circle(0, 0, 3.9, 16), bTerr, BELL_TOP, DARK, false, false)
  const BF = 16
  const bPhi = Math.PI / BF
  const bSpring = 52.3
  const bOpen = 0.62
  for (let k = 0; k < BF; k++) {
    const f0 = bPhi + (k / BF) * Math.PI * 2
    const f1 = bPhi + ((k + 1) / BF) * Math.PI * 2
    const [a0, c0] = pol(BELL_R, f0)
    const [a1, c1] = pol(BELL_R, f1)
    const L = Math.hypot(a1 - a0, c1 - c0)
    const dir = Math.atan2(c1 - c0, a1 - a0)
    const m = L / 2
    const e = 0.06
    const hole: Pt[] = [[m - bOpen, 48.6], [m + bOpen, 48.6], ...archCurve(m - bOpen, bOpen, bSpring, bOpen, 10).reverse()]
    const outline: Pt[] = [[-e, bTerr], [L + e, bTerr], [L + e, BELL_TOP], [-e, BELL_TOP]]
    slab(p, a0, c0, dir, outline, [hole], -0.2, 0.55, MARBLE)
    // dovelas alternas blancas y grises alrededor del arco
    const NV = 9
    for (let v = 0; v < NV; v++) {
      const t0 = Math.PI - (v / NV) * Math.PI
      const t1 = Math.PI - ((v + 1) / NV) * Math.PI
      const ri = bOpen
      const ro = bOpen + 0.32
      const q: Pt[] = [
        [m + ri * Math.cos(t0), bSpring + ri * Math.sin(t0)],
        [m + ro * Math.cos(t0), bSpring + ro * Math.sin(t0)],
        [m + ro * Math.cos(t1), bSpring + ro * Math.sin(t1)],
        [m + ri * Math.cos(t1), bSpring + ri * Math.sin(t1)],
      ]
      slab(p, a0, c0, dir, q, [], -0.27, 0.1, v % 2 ? GREY : MARBLE_LIGHT)
    }
    // columnas adosadas entre los arcos
    const [ca, cc] = pol(BELL_R + 0.12, f0)
    p.cylinder(ca, cc, 0.2, bTerr, bSpring - 0.3, MARBLE_LIGHT, 8, false)
    p.obox(ca, cc, f0 + Math.PI / 2, 0.3, 0.3, bSpring - 0.3, bSpring, MARBLE_LIGHT)
  }
  // campanas (siete, en arcos alternos)
  const bells: Array<[number, number]> = [[0, 0.55], [2, 0.5], [4, 0.45], [7, 0.55], [9, 0.38], [11, 0.48], [13, 0.42]]
  for (const [k, br] of bells) {
    const f = bPhi + ((k + 0.5) / BF) * Math.PI * 2
    const [a, c] = pol(4.5, f)
    const yb = 51.95 - br * 1.9
    p.lathe(a, c, [[br, yb], [br * 0.82, yb + br * 0.5], [br * 0.6, yb + br * 1.4], [br * 0.3, yb + br * 1.8], [0, yb + br * 1.9]], BRONZE, 10)
    p.beam([a, c, yb + br * 1.85], [a, c, 52.4], 0.08, 0.08, IRON)
  }
  // remate: cornisa, terraza de arriba, barandillas y asta
  p.prism(circle(0, 0, 6.0, 32), 53.45, 53.65, MARBLE_LIGHT, true, true) // imposta bajo el friso
  p.prism(circle(0, 0, 6.12, 32), BELL_TOP, BELL_TOP + 0.5, MARBLE, true, true)
  p.prism(circle(0, 0, 5.95, 32), BELL_TOP + 0.5, BELL_TOP + 0.8, MARBLE_LIGHT, true, false)
  const roof = BELL_TOP + 0.8
  railing(p, 7.85, bTerr, 1.1, 48)
  railing(p, 5.9, roof, 1.0, 32)
  p.beam([0, 0, roof], [0, 0, roof + 6.2], 0.09, 0.09, IRON)
  slab(p, 0, 0.05, Math.PI / 2, [[0, roof + 4.9], [1.3, roof + 4.9], [1.3, roof + 6.0], [0, roof + 6.0]], [], -0.02, 0.02, RED)

  // --- inclinación: todo lo de la torre gira alrededor del centro de la base --------------------
  const towerVerts = p.pos.length
  const lean = new Vector3(Math.sin(LEAN_AZ), 0, -Math.cos(LEAN_AZ)) // (Three: x = este, −z = norte)
  const axis = new Vector3(0, 1, 0).cross(lean).normalize()
  const M = new Matrix4().makeRotationAxis(axis, LEAN)
  const v = new Vector3()
  for (let i = 0; i < towerVerts; i += 3) {
    v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]).applyMatrix4(M)
    p.pos[i] = v.x
    p.pos[i + 1] = v.y
    p.pos[i + 2] = v.z
  }

  // --- el anillo enlosado alrededor de la base (no se inclina) ----------------------------------
  const g = (a: number, c: number) => ground(a, c) ?? 0
  let gMin = 0
  for (let k = 0; k < 12; k++) gMin = Math.min(gMin, g(...pol(11, (k / 12) * Math.PI * 2)))
  p.prism(circle(0, 0, 10.6, 48), gMin - 0.6, 0.06, PAVING, true, false)
  for (let k = 0; k < 48; k++) {
    const f = ((k + 0.5) / 48) * Math.PI * 2
    const [a, c] = pol(10.75, f)
    p.obox(a, c, f + Math.PI / 2, 0.73, 0.22, gMin - 0.3, 0.42, MARBLE)
  }
  // rombos grises en el enlosado
  for (let k = 0; k < 20; k++) {
    const f = ((k + 0.5) / 20) * Math.PI * 2
    const [a, c] = pol(9.45, f)
    const ring: Pt[] = [0, 1, 2, 3].map((i) => {
      const [da, dc] = pol(i % 2 ? 0.55 : 0.85, f + (i * Math.PI) / 2)
      return [a + da, c + dc] as Pt
    })
    p.prism(ring, 0.06, 0.08, GREY, true, false)
  }

  // --- choques: cilindros escalonados a lo largo del eje inclinado -------------------------------
  const off = (h: number): Pt => pol(h * Math.sin(LEAN), LEAN_AZ)
  for (let h = 0; h < BELL0; h += 4) {
    const [a, c] = off(h + 2)
    solids.cyl(a, c, SLAB_R, h, Math.min(BELL0 + SLAB_H, h + 4))
  }
  for (let h = BELL0; h < roof + 1; h += 3) {
    const [a, c] = off(h + 1.5)
    solids.cyl(a, c, 6.1, h, h + 3)
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/** barandilla de hierro en un anillo: postes y pasamanos */
function railing(p: Painter, r: number, y: number, h: number, n: number): void {
  for (let k = 0; k < n; k++) {
    const f0 = (k / n) * Math.PI * 2
    const f1 = ((k + 1) / n) * Math.PI * 2
    const [a0, c0] = pol(r, f0)
    const [a1, c1] = pol(r, f1)
    p.beam([a0, c0, y], [a0, c0, y + h], 0.05, 0.05, IRON)
    p.beam([a0, c0, y + h], [a1, c1, y + h], 0.06, 0.05, IRON)
    p.beam([a0, c0, y + h * 0.5], [a1, c1, y + h * 0.5], 0.03, 0.03, IRON)
  }
}

export const PISA_TOWER: LandmarkDef = {
  id: 'torre-pisa',
  lat: LAT,
  lon: LON,
  yaw: 0,
  replaces: 9,
  extent: 16,
  build,
}
