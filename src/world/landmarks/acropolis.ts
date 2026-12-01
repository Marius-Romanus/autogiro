// Acrópolis de Atenas: el Partenón, el Erecteion, los Propileos, el templo de Atenea Niké y el
// pedestal de Agripa, en su estado de ruina actual, sobre la meseta amurallada de la roca.
//
// OpenStreetMap: Partenón vía 910010406 (la huella es el escalón de abajo de la crepidoma,
// 72,6 × 33,7 m, eje a 77,1° —ENE—); Erecteion vía 910010334 (eje a ~86°); Propileos relación
// 12352555 (vía exterior 910010390 y columnas 910010395–402, eje a 76,6°); templo de Atenea Niké
// relación 12352554 (eje a 94,8°); monumento de Agripa vía 426887028; murallas relación 12352553
// (vías 910010382, 910010327, 910010328 y las del acceso del oeste, 910010377/378/252 de la
// relación 4423249, «Ακρόπολη», ele=156). En las teselas el Partenón trae decenas de building:part
// (columnas, escalones, entablamento, grúas) que el juego dibujaba como cajas blancas: se quitan los
// edificios de OSM de estos cinco monumentos (`zone`) y nada más.
//
// Medidas (de.wikipedia «Parthenon»; en.wikipedia «Parthenon», «Erechtheion», «Propylaea»; plano
// «Athens Propylaia plan.jpg» de Commons):
// - Partenón: estilóbato de 30,86 × 69,51 m, tres escalones (~0,55 m de alto); 8 × 17 columnas
//   dóricas de 1,90 m de diámetro (las de esquina 4,3 cm más) y 10,43 m de alto; intercolumnio de
//   4,30 m con las esquinas contraídas (3,68 m); entablamento con la cornisa de 3,29 m (13,72 m
//   sobre el estilóbato): arquitrabe y friso de triglifos y metopas de ~1,35 m, geison; frontones
//   de 28,35 m de ancho, 3,46 m de alto y 0,91 m de fondo. Naos de ~21,7 m de ancho con muros de
//   ~1,2 m: cella de 29,80 × 19,20 m y la sala del oeste de 13,36 m de fondo; puerta de 4,92 m;
//   pórticos próstilos de 6 columnas (~1,7 m, ~9,9 m) a cada extremo sobre dos escalones.
// - Erecteion: cuerpo de ~23,5 × 11,6 m; pórtico este de 6 columnas jónicas de 6,58 m; pórtico
//   norte (4 + 2 columnas de 7,63 m) 3 m más abajo, con su techo y frontón; pórtico de las
//   Cariátides (6 estatuas de ~2,3 m sobre un podio de 1,8 m) al oeste del muro sur.
// - Propileos (plano de Commons, a escala con la vía de OSM): cuerpo central de 21,8 × 24 m;
//   pórtico oeste de 6 columnas dóricas (8,81 m, 1,56 m de diámetro) con el paso central ancho
//   (5,4 m entre ejes, 3,6 m los otros), sala con 3 + 3 columnas jónicas, muro de las cinco
//   puertas y pórtico este (~1,4 m más arriba); Pinacoteca al norte (pórtico de 3 columnas dóricas
//   y sala) y el ala sur, más pequeña.
// - Atenea Niké: anfipróstilo de 8,3 × 5,6 m con 4 columnas jónicas de 4,07 m en cada frente.
// - Agripa: pedestal de ~8,9 m de mármol gris del Himeto con hiladas amarillentas.
// Estado actual (fotos de Commons: «The Parthenon on March 26, 2022», «Acropolis From the top»,
// «The south side of the Parthenon on July 29, 2022», «Porch of the Caryatids … From Southeast»,
// «Athen, Akropolis, Erechtheion Nordosten 2015-09», «The Doric columns of the Propylaea…»):
// sin tejados; la columnata norte entera con su entablamento; en la sur, 8 columnas enteras al
// oeste y 5 al este con su entablamento y en medio cuatro a medio levantar (8–11 contando desde el
// oeste) sin él; frontones muy rotos (el del oeste con más tímpano, el del este con el centro
// perdido) y del geison inclinado solo las esquinas (la del sureste, la más larga); de la naos, el muro del oeste con su puerta, los muros de la sala
// del oeste en escalera y poco más; el pórtico del oeste entero y del este solo tambores. Las grúas
// y andamios de la restauración se omiten.
//
// El relieve: Terrarium (SRTM) no tiene la meseta. En el centro del Partenón da 146,35 m y la roca
// es una loma suave que baja 22 m hasta los Propileos y se queda ~7 m por debajo de la cima real
// (156 m). El parche (`patch`) levanta, dentro del recinto de las murallas, una meseta a ~150 m
// junto al Partenón (estilóbato a 152,1 m), con la terraza norte del Erecteion 3 m más abajo, la
// subida hacia los Propileos (pórtico oeste a 144,6 m, el este 1,4 m más arriba) y la rampa del
// acceso hasta la puerta Beulé; las murallas se dibujan como un muro grueso que baja hasta el suelo
// de Terrarium de fuera. El modelo se asienta en ese suelo corregido (el de Terrarium del centro
// es G0, el mismo que mide Landmarks.ts).

import { Color, type Material } from 'three'
import type { TerrainPatch } from '../Runways.ts'
import { meshOf, Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** centro de la huella del Partenón (vía 910010406): origen del modelo */
const LAT0 = 37.9715034
const LON0 = 23.7266177
/** suelo de Terrarium (nivel 15) en el centro: el que pone Landmarks.ts como y = 0 */
const G0 = 146.35

// (el sol del juego satura los tonos cálidos: colores de partida apagados)
const MARBLE = rgb(0xe3ded4) // mármol del Pentélico con pátina clara
const GOLD = rgb(0xdcd3c1) // pátina dorada (cara sur, piezas viejas)
const NEW = rgb(0xe9e7e1) // piezas nuevas de la restauración
const SHADOWED = rgb(0xc6bcaa) // triglifos, fondos
const POROS = rgb(0xc4baa6) // cimientos de caliza
const WALL = rgb(0xcbc4b5) // murallas
const WALL_TOP = rgb(0xd3cdc0)
const ROCK = rgb(0xc2baa9) // la roca bajo las murallas
const CARYATID = rgb(0xe6e1d6)
const GREY = rgb(0xb7b6b0) // mármol del Himeto (Agripa)
const YELLOWISH = rgb(0xc9c1aa)
const DARK = rgb(0x5d5548) // huecos de puertas y ventanas

type V2 = [number, number]

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

function interp(t: Array<[number, number]>, x: number): number {
  if (x <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) {
      const [x0, y0] = t[i - 1]
      const [x1, y1] = t[i]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
  }
  return t[t.length - 1][1]
}

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

function inPoly(poly: V2[], a: number, c: number): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ai, ci] = poly[i]
    const [aj, cj] = poly[j]
    if (ci > c !== cj > c && a < ((aj - ai) * (c - ci)) / (cj - ci) + ai) inside = !inside
  }
  return inside
}

function distPoly(poly: V2[], a: number, c: number): number {
  let d = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a0, c0] = poly[j]
    const [a1, c1] = poly[i]
    const da = a1 - a0
    const dc = c1 - c0
    const L2 = da * da + dc * dc
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((a - a0) * da + (c - c0) * dc) / L2)) : 0
    d = Math.min(d, Math.hypot(a - a0 - t * da, c - c0 - t * dc))
  }
  return d
}

// ---------------------------------------------------------------------------
// Meseta
// ---------------------------------------------------------------------------

/**
 * Recinto de las murallas (cara de dentro), con el acceso del oeste hasta la puerta Beulé:
 * (a, c) desde el centro del Partenón, simplificado a 0,6 m.
 */
const PLATEAU: V2[] = [
  [6.0, -155.8], [-3.3, -156.6], [-4.9, -137.5], [-6.2, -137.2], [-6.1, -134.3], [-33.8, -53.7], [-42.1, -27.5],
  [-44.3, -17.6], [-45.0, -9.0], [-44.2, -8.6], [-40.4, 28.8], [-38.5, 38.4], [-27.1, 132.7], [-23.1, 150.2],
  [36.5, 122.7], [38.5, 126.9], [41.9, 125.2], [40.0, 121.1], [42.2, 120.0], [40.7, 116.7], [43.7, 112.8],
  [47.1, 91.9], [55.0, 80.5], [60.9, 75.6], [60.5, 62.3], [62.9, 52.3], [71.5, 40.8], [73.9, 34.0], [86.0, 25.7],
  [85.0, 8.5], [85.0, 4.3], [82.9, -0.8], [80.2, -13.5], [89.8, -23.8], [84.3, -60.8], [83.0, -89.6], [74.8, -91.0],
  [70.0, -100.2], [64.9, -117.2], [61.4, -126.2], [58.6, -130.0], [52.5, -148.6], [47.7, -147.6], [46.7, -152.1],
  [44.5, -151.6], [42.2, -165.6], [29.2, -163.0], [25.0, -178.0], [24.3, -184.0], [8.8, -182.0], [1.7, -179.3],
]
/** el parche llega justo hasta la cara de dentro (el escalón del relieve queda bajo el muro) */
const PAD = 0.3
/** la muralla dibujada: hacia fuera de la línea y el adarve hacia dentro (tapa la bajada del relieve) */
const WALL_T = 4.0
const WALL_IN = 3.9
/** talud de roca por fuera del muro */
const SKIRT = 8

/** ¿en el bastión de Atenea Niké? (al sur de la línea de su muro norte, del acceso) */
function onBastion(a: number, c: number): boolean {
  return c > -158 && c < -136 && a < 6 + ((c + 156) * 4) / 18
}

/** Altura (m sobre el mar, la de Terrarium) de la meseta en (a, c). */
function plateauLevel(a: number, c: number): number {
  // de oeste a este: rampa del acceso, Propileos, subida y la meseta del Partenón
  let h = interp(
    [[-184, 131], [-165, 136.4], [-142.5, 143.0], [-138, 143.6], [-117, 145.0], [-100, 145.6], [-50, 150.0], [60, 150.4], [150, 149.8]],
    c,
  )
  if (onBastion(a, c)) h = 143.2
  // terraza norte (Erecteion y Pandroseion) 3 m más abajo
  if (c < 4) {
    const ad = c >= -24 ? 71.5 : c >= -32 ? 71.5 + ((c + 24) / 8) * 13.5 : 58
    const t = smooth(ad - 1.5, ad + 1.5, a) * (1 - smooth(0, 4, c))
    h -= t * Math.max(0, h - 146.8)
  }
  // la cara sur cae algo hacia la muralla
  return h - 0.03 * Math.max(0, -a - 15)
}

function inPlateau(a: number, c: number, pad = PAD): boolean {
  return inPoly(PLATEAU, a, c) || distPoly(PLATEAU, a, c) < pad
}

const M_LAT = 110574
const M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)

function acropolisPatch(): TerrainPatch {
  let a0 = Infinity
  let a1 = -Infinity
  let c0 = Infinity
  let c1 = -Infinity
  for (const [a, c] of PLATEAU) {
    a0 = Math.min(a0, a)
    a1 = Math.max(a1, a)
    c0 = Math.min(c0, c)
    c1 = Math.max(c1, c)
  }
  const m = PAD + 1
  return {
    key: 'landmark:acropolis:meseta',
    south: LAT0 + (a0 - m) / M_LAT,
    north: LAT0 + (a1 + m) / M_LAT,
    west: LON0 + (c0 - m) / M_LON,
    east: LON0 + (c1 + m) / M_LON,
    apply(lat: number, lon: number, h: number): number {
      const a = (lat - LAT0) * M_LAT
      const c = (lon - LON0) * M_LON
      return inPlateau(a, c) ? Math.max(h, plateauLevel(a, c)) : h
    },
  }
}

// ---------------------------------------------------------------------------
// Marcos y piezas
// ---------------------------------------------------------------------------

/** marco de un edificio: origen (a, c), u a lo largo del eje (rumbo b), v a su izquierda */
interface Frame {
  o: V2
  b: number
  U: V2
  V: V2
}

function frame(oa: number, oc: number, bearingDeg: number): Frame {
  const b = (bearingDeg * Math.PI) / 180
  return { o: [oa, oc], b, U: [Math.cos(b), Math.sin(b)], V: [Math.sin(b), -Math.cos(b)] }
}

function at(F: Frame, u: number, v: number): V2 {
  return [F.o[0] + u * F.U[0] + v * F.V[0], F.o[1] + u * F.U[1] + v * F.V[1]]
}

class Ctx {
  readonly p = new Painter()
  readonly s = new Solids()
  /** suelo con la meseta (el del parche) */
  readonly gnd: (a: number, c: number) => number
  /** suelo de Terrarium sin el parche: la rejilla del relieve lo interpola con el de la meseta en los bordes */
  readonly raw: (a: number, c: number) => number
  constructor(gnd: (a: number, c: number) => number, raw: (a: number, c: number) => number) {
    this.gnd = gnd
    this.raw = raw
  }

  /**
   * Hasta dónde bajan los cimientos bajo un rectángulo del marco: el suelo más bajo sin el parche
   * (el relieve dibujado puede quedar por debajo de la meseta cerca de sus bordes).
   */
  minGround(F: Frame, u0: number, u1: number, v0: number, v1: number): number {
    let g = Infinity
    const nu = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 6))
    const nv = Math.max(1, Math.ceil(Math.abs(v1 - v0) / 6))
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) g = Math.min(g, this.raw(...at(F, u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv)))
    return g
  }

  /** caja del marco; `solid`: también para los choques */
  box(F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, col: Color, o: { top?: boolean; bottom?: boolean; solid?: boolean } = {}): void {
    if (y1 - y0 < 1e-3) return
    this.p.prism([at(F, u0, v0), at(F, u1, v0), at(F, u1, v1), at(F, u0, v1)], y0, y1, col, o.top ?? true, o.bottom ?? false)
    if (o.solid) this.solid(F, u0, u1, v0, v1, y0, y1)
  }

  solid(F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number): void {
    const [a, c] = at(F, (u0 + u1) / 2, (v0 + v1) / 2)
    this.s.obox(a, c, F.b, Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, y0, y1)
  }

  /** muro de sillares: hiladas de ~0,55 m con el tono algo cambiado (de cerca no es una caja lisa) */
  coursed(F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, col: Color, seed: number, course = 0.55): void {
    const n = Math.max(1, Math.round((y1 - y0) / course))
    for (let i = 0; i < n; i++) {
      const ya = y0 + ((y1 - y0) * i) / n
      const yb = y0 + ((y1 - y0) * (i + 1)) / n
      this.box(F, u0, u1, v0, v1, ya, yb, shade(col, hash(seed + i * 1.37) * 0.9 - 0.45 + (i % 2 ? 0.12 : -0.12)), { top: i === n - 1 })
    }
    this.solid(F, u0, u1, v0, v1, y0, y1)
  }

  /** muro en escalera (ruina): de u0 a u1 en tramos de `step` m, cada uno con su altura */
  ruinWall(F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, tops: (u: number) => number, step: number, col: Color, seed: number): void {
    const n = Math.max(1, Math.round(Math.abs(u1 - u0) / step))
    for (let i = 0; i < n; i++) {
      const ua = u0 + ((u1 - u0) * i) / n
      const ub = u0 + ((u1 - u0) * (i + 1)) / n
      const top = tops((ua + ub) / 2)
      if (top <= y0 + 0.05) continue
      this.box(F, ua, ub, v0, v1, y0, top, shade(col, hash(seed + i) * 1.6 - 0.8), { solid: true })
    }
  }

  /**
   * Sólido de revolución sin tapas intermedias: perfil [radio, y] con un color por tramo; solo la
   * tapa de arriba (lo de abajo apoya siempre en algo).
   */
  turn(a: number, c: number, prof: Array<[number, number]>, cols: Color[], n: number): void {
    const P = this.p.P
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, y0] = prof[k]
      const [r1, y1] = prof[k + 1]
      const inside = P(a, c, (y0 + y1) / 2)
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * Math.PI * 2
        const t1 = ((i + 1) / n) * Math.PI * 2
        const q = (r: number, t: number, y: number) => P(a + r * Math.cos(t), c + r * Math.sin(t), y)
        this.p.quad(q(r0, t0, y0), q(r0, t1, y0), q(r1, t1, y1), q(r1, t0, y1), cols[Math.min(k, cols.length - 1)], inside)
      }
    }
    const [rt, yt] = prof[prof.length - 1]
    if (rt > 1e-6) {
      const top: Array<[number, number]> = []
      for (let i = 0; i < n; i++) top.push([a + rt * Math.cos((i / n) * Math.PI * 2), c + rt * Math.sin((i / n) * Math.PI * 2)])
      this.p.cap(top, yt, cols[cols.length - 1], true)
    }
  }

  /**
   * Columna dórica en (u, v) desde y0: fuste de tambores con éntasis, equino y ábaco (orientado con
   * el marco). `stand`: lo que queda en pie (sin capitel si no llega arriba).
   */
  doric(F: Frame, u: number, v: number, y0: number, H: number, r0: number, col: Color, seed: number, stand = H, n = 14): void {
    const [a, c] = at(F, u, v)
    const capH = 0.085 * H
    const shaftH = H - capH
    const r1 = r0 * 0.78
    const h = Math.min(stand, shaftH)
    const drums = Math.max(1, Math.round(h / 2.6))
    const rAt = (t: number) => r0 + (r1 - r0) * t + 0.015 * r0 * Math.sin(Math.PI * t)
    const prof: Array<[number, number]> = []
    const cols: Color[] = []
    for (let i = 0; i <= drums; i++) {
      const y = (h * i) / drums
      prof.push([rAt(y / shaftH), y0 + y])
      const k = hash(seed * 7.1 + i)
      cols.push(k > 0.88 ? NEW : shade(col, k * 1.4 - 0.7))
    }
    const full = stand >= H - 0.01
    // equino
    const ys = y0 + shaftH
    const e = capH * 0.62
    if (full) {
      prof.push([r1 * 1.04, ys + e * 0.25], [r0 * 1.06, ys + e])
      cols.push(shade(col, -0.2), shade(col, -0.2))
    }
    this.turn(a, c, prof, cols, n)
    this.s.cyl(a, c, r0, y0, y0 + Math.min(stand, H))
    if (!full) return
    const ab = r0 * 1.08
    this.box(F, u - ab, u + ab, v - ab, v + ab, ys + e, y0 + H, col)
  }

  /** Columna jónica: basa, fuste y capitel de volutas alargado a lo largo de u (`alongU`) o de v. */
  ionic(F: Frame, u: number, v: number, y0: number, H: number, r0: number, col: Color, seed: number, alongU: boolean, stand = H, n = 12): void {
    const [a, c] = at(F, u, v)
    const baseH = 0.55 * r0 * 2
    const capH = 0.7 * r0 * 2
    const r1 = r0 * 0.84
    this.p.lathe(a, c, [[r0 * 1.35, y0], [r0 * 1.35, y0 + baseH * 0.3], [r0 * 1.12, y0 + baseH * 0.55], [r0 * 1.22, y0 + baseH * 0.75], [r0, y0 + baseH]], shade(col, -0.3), n)
    const shaftTop = Math.min(y0 + stand, y0 + H - capH)
    const tone = hash(seed) > 0.8 ? NEW : shade(col, hash(seed + 3) * 1.2 - 0.6)
    const ym = (y0 + baseH + shaftTop) / 2
    const t = (ym - y0) / H
    this.p.lathe(a, c, [[r0, y0 + baseH], [r0 + (r1 - r0) * t, ym], [r0 + (r1 - r0) * ((shaftTop - y0) / H), shaftTop]], tone, n)
    this.s.cyl(a, c, r0, y0, y0 + Math.min(stand, H))
    if (stand < H - 0.01) return
    // equino y volutas (el bloque ancho), ábaco fino
    const yv = y0 + H - capH
    this.p.lathe(a, c, [[r1, yv], [r1 * 1.15, yv + capH * 0.3]], col, n)
    const wl = r0 * 1.55
    const wt = r0 * 1.0
    const [hu, hv] = alongU ? [wl, wt] : [wt, wl]
    this.box(F, u - hu, u + hu, v - hv, v + hv, yv + capH * 0.25, yv + capH * 0.82, col, { bottom: true })
    const ab = r0 * 1.15
    this.box(F, u - ab, u + ab, v - ab, v + ab, yv + capH * 0.82, y0 + H, shade(col, 0.3))
  }

  /** Cariátide: figura de túnica larga con el capitel de cesta (polos), sobre y0; 2,3 m + ábaco */
  caryatid(F: Frame, u: number, v: number, y0: number, col: Color): void {
    const [a, c] = at(F, u, v)
    const prof: Array<[number, number]> = [
      [0.31, 0], [0.31, 0.1], [0.29, 0.55], [0.26, 0.95], [0.25, 1.15], [0.21, 1.33], [0.24, 1.52], [0.25, 1.68],
      [0.2, 1.76], [0.1, 1.8], [0.1, 1.88], [0.13, 1.95], [0.14, 2.06], [0.15, 2.14], [0.2, 2.2], [0.27, 2.32],
    ]
    this.p.lathe(a, c, prof.map(([r, y]) => [r, y0 + y] as [number, number]), col, 10)
    this.box(F, u - 0.34, u + 0.34, v - 0.34, v + 0.34, y0 + 2.32, y0 + 2.45, shade(col, -0.2))
    this.s.cyl(a, c, 0.3, y0, y0 + 2.45)
  }

  /**
   * Pieza plana en el plano u = cte (a lo ancho, v) con silueta y huecos [v, y], de u0 hacia +u
   * con grueso t (negativo: hacia −u).
   */
  slabV(F: Frame, u0: number, outline: V2[], holes: V2[][], t: number, col: Color): void {
    const [a, c] = at(F, u0, 0)
    this.p.slab(a, c, F.b - Math.PI / 2, outline, holes, Math.min(0, t), Math.max(0, t), col)
  }

  /** Lo mismo en el plano v = cte (a lo largo, u), de v0 hacia −v con grueso t (negativo: hacia +v). */
  slabU(F: Frame, v0: number, outline: V2[], holes: V2[][], t: number, col: Color): void {
    const [a, c] = at(F, 0, v0)
    this.p.slab(a, c, F.b, outline, holes, Math.min(0, t), Math.max(0, t), col)
  }

  /** viga entre dos puntos del marco (u, v, y) */
  beam(F: Frame, p: [number, number, number], q: [number, number, number], w: number, h: number, col: Color): void {
    const [a0, c0] = at(F, p[0], p[1])
    const [a1, c1] = at(F, q[0], q[1])
    this.p.beam([a0, c0, p[2]], [a1, c1, q[2]], w, h, col)
  }

  /** cuadrilátero suelto (puntos del marco), con la cara hacia fuera de `inside` */
  quad(F: Frame, pts: Array<[number, number, number]>, inside: [number, number, number], col: Color): void {
    const P = (q: [number, number, number]) => {
      const [a, c] = at(F, q[0], q[1])
      return this.p.P(a, c, q[2])
    }
    this.p.quad(P(pts[0]), P(pts[1]), P(pts[2]), P(pts[3]), col, P(inside))
  }
}

/** escalones alrededor de un rectángulo: del más bajo (ext = n·dep) al de arriba (top) */
function steps(x: Ctx, F: Frame, u0: number, u1: number, v0: number, v1: number, top: number, n: number, rise: number, dep: number, col: Color, seed: number, toe = 0.12): void {
  const eb = (n - 1) * dep + toe
  footing(x, F, u0 - eb, u1 + eb, v0 - eb, v1 + eb, top - n * rise)
  for (let i = n - 1; i >= 0; i--) {
    const e = i * dep
    x.box(F, u0 - e, u1 + e, v0 - e, v1 + e, top - (i + 1) * rise, top - i * rise, shade(col, hash(seed + i) * 0.8 - 0.4), { solid: i === n - 1 })
  }
}

/** cimiento (caliza) bajo un rectángulo, del suelo más bajo a y1 */
function footing(x: Ctx, F: Frame, u0: number, u1: number, v0: number, v1: number, y1: number, col = POROS): void {
  const g = x.minGround(F, u0, u1, v0, v1)
  if (g < y1) x.box(F, u0, u1, v0, v1, g - 1.2, y1, col, { solid: true })
}

// ---------------------------------------------------------------------------
// Partenón
// ---------------------------------------------------------------------------

function parthenon(x: Ctx): void {
  const F = frame(0, 0, 77.11)
  const Y = 152.1 - G0 // estilóbato
  const UL = 34.755 // semilargo del estilóbato
  const VL = 15.43 // semiancho
  const UC = 33.75 // ejes de las columnas de esquina
  const VC = 14.42
  const R = 0.95
  const H = 10.43
  const ARC = Y + H // arquitrabe
  const FRZ = ARC + 1.35 // friso
  const GEI = FRZ + 1.35 // geison
  const TOP = Y + 13.72

  // crepidoma de tres escalones de 0,55 × 0,70 y el cimiento de caliza
  steps(x, F, -UL, UL, -VL, VL, Y, 3, 0.55, 0.7, GOLD, 11, 0.15)

  // columnas: posiciones con las esquinas contraídas
  const flank: number[] = []
  for (let k = 0; k <= 16; k++) flank.push(k === 0 ? -UC : k === 16 ? UC : -UC + 3.68 + (k - 1) * 4.296)
  const front: number[] = []
  for (let k = 0; k <= 7; k++) front.push(k === 0 ? -VC : k === 7 ? VC : -VC + 3.68 + (k - 1) * 4.296)
  // lado sur (v < 0), contando desde la esquina oeste: 8–11 a medio levantar (8 enteras al oeste, 5 al este)
  const southStand = (k: number) => [H, H, H, H, H, H, H, H, 8.8, 6.6, H, 7.5, H, H, H, H, H][k]
  let seed = 100
  for (let k = 0; k <= 16; k++) {
    const u = flank[k]
    const corner = k === 0 || k === 16
    const r = corner ? R + 0.022 : R
    x.doric(F, u, VC, Y, H, r, MARBLE, seed++)
    x.doric(F, u, -VC, Y, H, r, GOLD, seed++, southStand(k))
  }
  for (let k = 1; k <= 6; k++) {
    x.doric(F, -UC, front[k], Y, H, R, GOLD, seed++)
    x.doric(F, UC, front[k], Y, H, R, MARBLE, seed++)
  }

  // entablamento: arquitrabe, friso con triglifos y geison, por tramos (falta en el centro del sur)
  const AW = 0.86 // semiancho del arquitrabe
  const southGap = (u: number) => u > flank[7] + 0.9 && u < flank[12] - 0.9 // tramos de las columnas 8–11
  const entab = (side: 1 | -1) => {
    const v = side * VC
    const col = side > 0 ? MARBLE : GOLD
    for (let k = 0; k < 16; k++) {
      const ua = k === 0 ? -UC + AW : flank[k]
      const ub = k === 15 ? UC - AW : flank[k + 1]
      const um = (ua + ub) / 2
      if (side < 0 && southGap(um)) continue
      // en el sur, los tramos que lindan con el hueco acaban a media columna
      let u0 = ua
      let u1 = ub
      if (side < 0 && southGap(ub + 1)) u1 = ub + AW
      if (side < 0 && southGap(ua - 1)) u0 = ua - AW
      const tone = shade(col, hash(k * 3.3 + side) * 1.2 - 0.6)
      x.box(F, u0, u1, v - AW, v + AW, ARC, FRZ, tone, { bottom: true, solid: true })
      // friso (metopas algo metidas) y geison volado; en el norte faltan algunos bloques de cornisa
      x.box(F, u0, u1, side > 0 ? v - AW : v - AW + 0.08, side > 0 ? v + AW - 0.08 : v + AW, FRZ, GEI, shade(tone, -0.4))
      const geisonLost = side > 0 ? hash(k + 50) < 0.3 : hash(k + 70) < 0.45
      const gin = side * (VC - AW)
      const gout = side * (VC + AW + 0.55)
      if (!geisonLost) x.box(F, u0, u1, Math.min(gin, gout), Math.max(gin, gout), GEI, TOP, tone, { bottom: true })
    }
    // triglifos: sobre cada columna y en medio de cada tramo (los de las esquinas, en la esquina)
    for (let k = 0; k <= 32; k++) {
      const u = k % 2 === 0 ? flank[k / 2] : (flank[(k - 1) / 2] + flank[(k + 1) / 2]) / 2
      const uu = k === 0 ? -UC - AW + 0.43 : k === 32 ? UC + AW - 0.43 : u
      if (side < 0 && southGap(uu)) continue
      const face = side * (VC + AW)
      const [f0, f1] = side > 0 ? [face - 0.1, face + 0.04] : [face - 0.04, face + 0.1]
      x.box(F, uu - 0.42, uu + 0.42, f0, f1, FRZ, GEI - 0.02, SHADOWED)
    }
  }
  entab(1)
  entab(-1)

  // frentes este y oeste: entablamento entero, tímpano roto y solo las esquinas del geison inclinado
  for (const end of [-1, 1] as const) {
    const u = end * UC
    const col = end < 0 ? GOLD : MARBLE
    x.box(F, u - AW, u + AW, -VC - AW, VC + AW, ARC, FRZ, col, { bottom: true, solid: true })
    x.box(F, end < 0 ? u - AW + 0.08 : u - AW, end < 0 ? u + AW : u + AW - 0.08, -VC - AW, VC + AW, FRZ, GEI, shade(col, -0.4))
    const go = 0.55 // vuelo del geison
    x.box(F, end < 0 ? u - AW - go : u - AW, end < 0 ? u + AW : u + AW + go, -VC - AW - 0.55, VC + AW + 0.55, GEI, TOP, col, { bottom: true, solid: true })
    for (let k = 0; k <= 14; k++) {
      const v = k % 2 === 0 ? front[k / 2] : (front[(k - 1) / 2] + front[(k + 1) / 2]) / 2
      const vv = k === 0 ? -VC - AW + 0.43 : k === 14 ? VC + AW - 0.43 : v
      const face = u + end * AW
      x.box(F, end < 0 ? face - 0.1 : face - 0.04, end < 0 ? face + 0.04 : face + 0.1, vv - 0.42, vv + 0.42, FRZ, GEI - 0.02, SHADOWED)
    }
    // tímpano: silueta de bloques de 1,3 m con la parte de arriba perdida
    const half = 14.17
    const rise = 3.46
    const tri = (v: number) => rise * Math.max(0, 1 - Math.abs(v) / half)
    const outline: V2[] = [[-half, TOP]]
    const nb = 22
    for (let i = 0; i < nb; i++) {
      const v0 = -half + (2 * half * i) / nb
      const v1 = -half + (2 * half * (i + 1)) / nb
      const vm = (v0 + v1) / 2
      let hgt = Math.min(tri(v0), tri(v1))
      if (end < 0) hgt -= Math.abs(vm) < 2 ? 1.0 : hash(i + 7) * 0.7 // oeste: casi entero, sin la clave
      else hgt = Math.abs(vm) < 7 ? Math.min(hgt, 0.5 + hash(i + 9) * 0.5) : hgt * (0.55 + hash(i + 3) * 0.3) // este: el centro perdido
      hgt = Math.max(0.25, hgt)
      outline.push([v0, TOP + hgt], [v1, TOP + hgt])
    }
    outline.push([half, TOP])
    const face = u + end * (AW - 0.06)
    x.slabV(F, face, outline, [], -end * 0.91, shade(col, -0.15))
    // geison inclinado: solo los tramos de las esquinas
    const keep = end < 0 ? [2.6, 3.0] : [4.6, 2.2]
    for (const sv of [-1, 1] as const) {
      const len = sv < 0 ? keep[0] : keep[1]
      const v0 = sv * (half + 0.9)
      const v1 = sv * (half + 0.9 - len)
      const y0 = TOP + 0.3
      const y1 = TOP + 0.3 + (rise * len) / half
      x.beam(F, [u + end * 0.1, v0, y0], [u + end * 0.1, v1, y1], 2 * AW + 0.9, 0.62, col)
    }
    x.solid(F, u - AW, u + AW, -half, half, TOP, TOP + rise * 0.6)
  }

  // naos: plataforma de dos escalones, pórticos próstilos y muros
  const NU = 23.38 // semilargo de los muros
  const NV = 10.86 // semiancho
  const WT = 1.2 // grueso
  const NY = Y + 0.7 // suelo de la naos
  steps(x, F, -28.6, 28.6, -NV - 0.4, NV + 0.4, NY, 2, 0.35, 0.5, MARBLE, 31)
  const porch = [-10, -6, -2, 2, 6, 10]
  const PH = 9.9
  for (let i = 0; i < 6; i++) {
    // oeste: entero; este: solo tambores
    x.doric(F, -27.6, porch[i], NY, PH, 0.85, MARBLE, 400 + i)
    x.doric(F, 27.6, porch[i], NY, PH, 0.85, GOLD, 410 + i, [3.2, 5.6, 2.1, 6.4, 4.1, 2.6][i])
  }
  // entablamento del pórtico oeste (arquitrabe y el friso de las Panateneas) con sus vueltas a las antas
  x.box(F, -28.45, -26.75, -NV, NV, NY + PH, NY + PH + 1.05, MARBLE, { bottom: true, solid: true })
  x.box(F, -28.4, -26.8, -NV, NV, NY + PH + 1.05, NY + PH + 2.0, shade(MARBLE, -0.3))
  for (const s of [-1, 1]) x.box(F, -26.75, -NU, s > 0 ? NV - WT : -NV, s > 0 ? NV : -NV + WT, NY + PH, NY + PH + 2.0, MARBLE, { bottom: true })
  // muro del oeste entero, con la puerta
  const wallTop = NY + PH + 2.0
  x.slabV(F, -NU, [[-NV, NY], [-2.2, NY], [-2.2, NY + 9.2], [2.2, NY + 9.2], [2.2, NY], [NV, NY], [NV, wallTop], [-NV, wallTop]], [], WT, shade(MARBLE, -0.2))
  x.solid(F, -NU, -NU + WT, -NV, -2.2, NY, wallTop)
  x.solid(F, -NU, -NU + WT, 2.2, NV, NY, wallTop)
  // antas del oeste y muros de la sala del oeste, en escalera hacia el este
  const roomEnd = -NU + WT + 13.36
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? NV - WT : -NV
    const v1 = s > 0 ? NV : -NV + WT
    x.box(F, -24.9, -NU, v0, v1, NY, wallTop, MARBLE, { solid: true })
    x.ruinWall(F, -NU + WT, roomEnd + 1.2, v0, v1, NY, (u) => NY + Math.max(1.0, (PH + 1.8) * (1 - (u + NU) / 15) + (s > 0 ? 1.2 : 0)) - hash(u * 3 + s) * 1.2, 1.6, GOLD, 600 + s * 20)
  }
  // muro de en medio, muros de la cella y del este: arranques bajos con huecos
  x.ruinWall(F, roomEnd, roomEnd + WT, -NV + WT, NV - WT, NY, (u) => NY + 0.6 + hash(u) * 0.8, 3, POROS, 700)
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? NV - WT : -NV
    const v1 = s > 0 ? NV : -NV + WT
    x.ruinWall(F, roomEnd + 1.2, NU, v0, v1, NY, (u) => (hash(u * 1.7 + s) < 0.25 ? NY : NY + 0.7 + hash(u * 5.1 + s) * (s < 0 ? 2.6 : 1.4)), 2.4, GOLD, 720 + s * 30)
    x.box(F, NU, 24.9, v0, v1, NY, NY + 3.2 + s, GOLD, { solid: true })
  }
  x.ruinWall(F, NU - WT, NU, -NV + WT, NV - WT, NY, (u) => NY + 1.0, 20, GOLD, 760)
  // pedestal de la estatua de Atenea (la base oscura), dentro de la cella
  x.box(F, 9.8, 13.9, -2.0, 2.0, NY, NY + 0.4, POROS)
}

// ---------------------------------------------------------------------------
// Erecteion
// ---------------------------------------------------------------------------

function erechtheion(x: Ctx): void {
  const F = frame(65.5, -0.5, 86)
  const ES = 151.05 - G0 // estilóbato del pórtico este y suelo de la cella del este
  const WEST_FLOOR = 148.0 - G0 // la parte oeste, 3 m más abajo
  const NS = 148.0 - G0 // pórtico norte
  const WT = ES + 8.3 // coronación de los muros
  const u0 = -23.0
  const u1 = -3.4
  const vS = -5.6
  const vN = 6.2
  const t = 0.75
  // basamento y gradas del este
  const gBase = x.minGround(F, u0, u1, vS, vN)
  x.box(F, u0 + t, u1 - t, vS + t, vN - t, gBase - 1, WEST_FLOOR, POROS)
  steps(x, F, u1, -0.2, vS, vN, ES, 3, 0.3, 0.45, MARBLE, 801)
  // muro sur entero, con su banda de friso arriba
  x.box(F, u0, u1, vS, vS + t, gBase - 1, ES - 0.6, POROS)
  x.coursed(F, u0, u1, vS, vS + t, ES - 0.6, WT - 1.5, GOLD, 810)
  x.box(F, u0 - 0.1, u1, vS - 0.1, vS + t, WT - 1.5, WT, MARBLE)
  // muro norte en escalera: entero al este, bajando hacia el pórtico norte
  x.box(F, u0, u1, vN - t, vN, gBase - 1, NS - 0.6, POROS)
  x.coursed(F, u0, u1, vN - t, vN, NS - 0.6, ES + 3.5, GOLD, 815)
  x.ruinWall(F, u1, u0, vN - t, vN, ES + 3.5, (u) => (u > -6.5 ? WT : WT - 1.0 - Math.min(3.0, (-6.5 - u) * 0.35) - hash(u * 2) * 0.5), 1.3, MARBLE, 820)
  // muro oeste con cuatro semicolumnas y tres ventanas arriba
  const winY0 = WT - 5.2
  const winY1 = WT - 2.1
  const wins: V2[][] = [-2.15, 0.15, 2.45].map((v) => [[v - 0.55, winY0], [v + 0.55, winY0], [v + 0.55, winY1], [v - 0.55, winY1]])
  x.slabV(F, u0, [[vS, gBase - 1], [vN, gBase - 1], [vN, WT - 1.6], [vS, WT - 1.6]], wins, t, MARBLE)
  x.solid(F, u0, u0 + t, vS, vN, gBase - 1, WT)
  for (const v of [-3.3, -1.0, 1.3, 3.6]) {
    const [a, c] = at(F, u0 - 0.05, v)
    x.p.cylinder(a, c, 0.3, winY0 - 1.4, WT - 1.6, MARBLE, 10)
  }
  x.box(F, u0 - 0.35, u0 + t, vS, vN, WT - 1.6, WT, shade(MARBLE, 0.2))
  // muro del este (tras el pórtico) con la puerta y dos ventanas
  x.slabV(
    F,
    u1,
    [[vS, ES], [-0.9, ES], [-0.9, ES + 4.9], [1.5, ES + 4.9], [1.5, ES], [vN, ES], [vN, WT], [vS, WT]],
    [
      [[-4.0, ES + 3.2], [-2.8, ES + 3.2], [-2.8, ES + 5.2], [-4.0, ES + 5.2]],
      [[3.4, ES + 3.2], [4.6, ES + 3.2], [4.6, ES + 5.2], [3.4, ES + 5.2]],
    ],
    -t,
    MARBLE,
  )
  // suelos de dentro (la parte oeste más abajo)
  x.box(F, -11, u1 - t, vS + t, vN - t, WEST_FLOOR, ES - 0.02, POROS)
  // pórtico este: seis columnas jónicas y el arquitrabe
  const CH = 6.58
  for (let i = 0; i < 6; i++) x.ionic(F, -1.0, -5.0 + i * 2.12, ES, CH, 0.35, MARBLE, 830 + i, false)
  x.box(F, -1.5, -0.5, vS + 0.1, vN - 0.1, ES + CH, ES + CH + 0.75, MARBLE, { bottom: true, solid: true })
  x.box(F, -1.45, -0.55, vS + 0.1, vN - 0.1, ES + CH + 0.75, WT - 0.35, shade(MARBLE, -0.25))
  for (const [va, vb] of [[vS, vS + t], [vN - t, vN]]) x.box(F, u1, -0.5, va, vb, ES + CH, WT - 0.35, MARBLE, { bottom: true })

  // pórtico norte: 4 + 2 columnas, entablamento, techo a dos aguas con frontón al norte
  const nu0 = -27.3
  const nu1 = -14.8
  const nv1 = 13.7
  steps(x, F, nu0 + 0.9, nu1 - 0.9, vN, nv1 - 0.9, NS, 3, 0.3, 0.3, MARBLE, 840)
  const NH = 7.63
  const nCols: V2[] = [[-26.2, 12.6], [-22.7, 12.6], [-19.2, 12.6], [-15.9, 12.6], [-26.2, 9.4], [-15.9, 9.4]]
  nCols.forEach(([u, v], i) => x.ionic(F, u, v, NS, NH, 0.41, MARBLE, 850 + i, true))
  const ne = NS + NH
  const nTop = ne + 1.75
  x.box(F, nu0 + 0.4, nu1 - 0.4, 11.9, 13.3, ne, ne + 0.8, MARBLE, { bottom: true, solid: true })
  for (const u of [nu0 + 0.4, nu1 - 1.8]) x.box(F, u, u + 1.4, vN, 13.3, ne, ne + 0.8, MARBLE, { bottom: true })
  x.box(F, nu0 + 0.2, nu1 - 0.2, vN, 13.5, ne + 0.8, nTop, shade(MARBLE, -0.2), { bottom: true, solid: true })
  // tejado a dos aguas (cumbrera de norte a sur) y frontón
  const um = (nu0 + nu1) / 2
  const half = (nu1 - nu0) / 2 - 0.1
  const ridge = nTop + 1.7
  const inside: [number, number, number] = [um, (vN + nv1) / 2, nTop]
  x.quad(F, [[um - half, vN, nTop], [um - half, 13.6, nTop], [um, 13.6, ridge], [um, vN, ridge]], inside, shade(MARBLE, -0.1))
  x.quad(F, [[um + half, vN, nTop], [um + half, 13.6, nTop], [um, 13.6, ridge], [um, vN, ridge]], inside, shade(MARBLE, -0.1))
  x.quad(F, [[um - half, 13.6, nTop], [um + half, 13.6, nTop], [um, 13.6, ridge], [um, 13.6, ridge]], inside, MARBLE)
  x.solid(F, nu0, nu1, vN, 13.6, nTop, ridge)

  // pórtico de las Cariátides: podio, seis estatuas, arquitrabe y losa
  const cu0 = -23.2
  const cu1 = -16.6
  const cv0 = -9.6
  const cF = 151.95 - G0
  const gC = x.minGround(F, cu0, cu1, cv0, vS)
  x.box(F, cu0, cu1, cv0, vS, gC - 1, cF - 0.2, MARBLE, { solid: true })
  x.box(F, cu0 - 0.12, cu1 + 0.12, cv0 - 0.12, vS, cF - 0.2, cF, shade(MARBLE, 0.3))
  const cars: V2[] = [[-22.4, -9.0], [-20.65, -9.0], [-18.9, -9.0], [-17.15, -9.0], [-22.4, -7.0], [-17.15, -7.0]]
  for (const [u, v] of cars) x.caryatid(F, u, v, cF, CARYATID)
  const cA = cF + 2.45
  x.box(F, cu0, cu1, cv0, vS, cA, cA + 0.55, MARBLE, { bottom: true, solid: true })
  x.box(F, cu0 - 0.2, cu1 + 0.2, cv0 - 0.2, vS, cA + 0.55, cA + 1.05, shade(MARBLE, 0.2), { bottom: true })
  x.box(F, cu0 - 0.1, cu1 + 0.1, cv0 - 0.1, vS, cA + 1.05, cA + 1.3, shade(MARBLE, -0.1))
}

// ---------------------------------------------------------------------------
// Propileos
// ---------------------------------------------------------------------------

function propylaea(x: Ctx): void {
  const F = frame(21.55, -138.35, 76.6)
  const PW = 144.6 - G0 // pórtico oeste, sala y alas
  const PE = 146.0 - G0 // pórtico este
  const V0 = 10.9 // semiancho del cuerpo central
  const WT = 1.7 // grueso de los muros de la sala
  const cv = [-9.9, -6.5, -2.9, 2.9, 6.5, 9.9]
  // basamento: sala del oeste y pórtico este más alto
  steps(x, F, -0.2, 14.6, -V0, V0, PW, 4, 0.26, 0.3, MARBLE, 901)
  steps(x, F, 14.6, 23.8, -V0, V0, PE, 3, 0.3, 0.3, MARBLE, 905)
  // escalinata romana del acceso, bajando hacia la puerta Beulé
  // (peldaños de 0,34 × 1,25 m; donde la rampa del relieve queda más alta, pegados a ella)
  let prev = PW - 4 * 0.26
  for (let k = 1; k <= 18; k++) {
    const ua = -1.1 - k * 1.25
    const ub = ua + 1.25
    let gmax = -Infinity
    for (const [u, v] of [[ua, -9.5], [ub, -9.5], [ua, 9.5], [ub, 9.5], [(ua + ub) / 2, 0]]) gmax = Math.max(gmax, x.gnd(...at(F, u, v)))
    const yk = Math.min(prev - 0.05, Math.max(PW - 4 * 0.26 - k * 0.34, gmax + 0.12))
    prev = yk
    x.box(F, ua, ub, -9.5, 9.5, x.minGround(F, ua, ub, -9.5, 9.5) - 1, yk, shade(POROS, hash(k + 1200) * 0.8 - 0.2))
  }

  // pórtico oeste: seis columnas, arquitrabe entero, friso y geison a trozos, sin frontón
  const DH = 8.81
  cv.forEach((v, i) => x.doric(F, 0, v, PW, DH, 0.78, GOLD, 910 + i))
  const ar = PW + DH
  x.box(F, -0.68, 0.68, -V0, V0, ar, ar + 1.2, MARBLE, { bottom: true, solid: true })
  for (let i = 0; i < 5; i++) {
    const va = i === 0 ? -V0 : cv[i]
    const vb = i === 4 ? V0 : cv[i + 1]
    if (i === 2) continue
    x.box(F, -0.64, 0.64, va, vb, ar + 1.2, ar + 2.35, shade(MARBLE, -0.3))
    if (i !== 1) x.box(F, -1.1, 0.68, va, vb, ar + 2.35, ar + 2.8, MARBLE, { bottom: true })
  }
  // muros de la sala (con antas delante de las columnas de esquina), en pie a casi toda altura
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? V0 - WT : -V0
    const v1 = s > 0 ? V0 : -V0 + WT
    x.ruinWall(F, 0.9, 15.8, v0, v1, PW, (u) => PW + 9.6 - (u > 8 && u < 13 ? hash(u + s) * 2.5 : 0), 2.2, MARBLE, 920 + s * 10)
  }
  // columnas jónicas de la sala (algunas incompletas)
  const IH = 10.25
  const iu = [3.8, 7.7, 11.5]
  const stand = [IH, IH, 6.8, IH, 4.9, IH]
  for (let i = 0; i < 3; i++) {
    x.ionic(F, iu[i], -2.9, PW, IH, 0.52, MARBLE, 940 + i, true, stand[i])
    x.ionic(F, iu[i], 2.9, PW, IH, 0.52, MARBLE, 950 + i, true, stand[i + 3])
  }
  // muro de las cinco puertas
  const gy0 = PW
  const gy1 = PE + 9.6
  const doors: Array<[number, number, number]> = [[0, 4.2, 7.3], [-4.6, 3.0, 5.8], [4.6, 3.0, 5.8], [-7.7, 1.5, 3.8], [7.7, 1.5, 3.8]]
  x.slabV(
    F,
    14.6,
    [[-V0 + WT, gy0], [-2.1, gy0], [-2.1, PE + 7.3], [2.1, PE + 7.3], [2.1, gy0], [V0 - WT, gy0], [V0 - WT, gy1], [-V0 + WT, gy1]],
    doors.filter(([v]) => v !== 0).map(([v, w, h]) => [[v - w / 2, PE], [v + w / 2, PE], [v + w / 2, PE + h], [v - w / 2, PE + h]] as V2[]),
    1.2,
    shade(MARBLE, -0.1),
  )
  for (const [v, w] of doors) {
    if (v === 0) continue
    x.solid(F, 14.6, 15.8, v - w / 2 - 0.6, v - w / 2, gy0, gy1)
  }
  // pórtico este: columnas, muros laterales y entablamento entero
  const EH = 8.53
  cv.forEach((v, i) => x.doric(F, 22.9, v, PE, EH, 0.78, MARBLE, 960 + i))
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? V0 - WT : -V0
    const v1 = s > 0 ? V0 : -V0 + WT
    x.box(F, 15.8, 22.0, v0, v1, PE, PE + EH + 1.15, MARBLE, { solid: true })
  }
  const ea = PE + EH
  x.box(F, 22.22, 23.58, -V0, V0, ea, ea + 1.15, MARBLE, { bottom: true, solid: true })
  x.box(F, 22.26, 23.54, -V0, V0, ea + 1.15, ea + 2.3, shade(MARBLE, -0.3))
  x.box(F, 22.22, 24.0, -V0 - 0.3, V0 + 0.3, ea + 2.3, ea + 2.75, MARBLE, { bottom: true })
  // vigas del techo del pórtico este (restauradas)
  for (let k = 0; k < 4; k++) x.box(F, 16.0, 22.3, -8.2 + k * 5.47 - 0.35, -8.2 + k * 5.47 + 0.35, ea + 0.75, ea + 1.15, MARBLE, { bottom: true })

  // Pinacoteca (ala norte): pórtico de tres columnas dóricas y la sala de muros enteros
  const pv0 = 11.8
  const pv1 = 28.9
  const pu0 = -8.2
  const pu1 = 4.7
  steps(x, F, pu0, pu1, pv0 + 0.6, pv1, PW, 2, 0.3, 0.3, MARBLE, 970)
  const WH = 5.85
  for (const [i, u] of [-5.2, -2.5, 0.15].entries()) x.doric(F, u, 13.0, PW, WH, 0.52, GOLD, 975 + i)
  const pa = PW + WH
  x.box(F, pu0 + 0.4, pu1 - 0.6, 12.45, 13.55, pa, pa + 0.7, MARBLE, { bottom: true, solid: true })
  x.box(F, pu0 + 0.4, pu1 - 0.6, 12.5, 13.5, pa + 0.7, pa + 1.4, shade(MARBLE, -0.3))
  for (let k = 0; k < 8; k++) {
    const u = pu0 + 0.9 + k * 1.55
    x.box(F, u - 0.25, u + 0.25, 12.42, 12.52, pa + 0.7, pa + 1.38, SHADOWED)
  }
  const room0 = 18.2
  const RH = PW + 8.2
  x.box(F, pu0, pu0 + 0.9, pv0 + 0.6, room0, PW, pa + 1.4, MARBLE, { solid: true }) // anta oeste
  x.slabU(
    F,
    room0 + 0.9,
    [[pu0, PW], [-2.6, PW], [-2.6, PW + 4.0], [-1.0, PW + 4.0], [-1.0, PW], [pu1 - 0.6, PW], [pu1 - 0.6, RH], [pu0, RH]],
    [
      [[-6.4, PW + 1.2], [-5.0, PW + 1.2], [-5.0, PW + 3.4], [-6.4, PW + 3.4]],
      [[1.2, PW + 1.2], [2.6, PW + 1.2], [2.6, PW + 3.4], [1.2, PW + 3.4]],
    ],
    0.9,
    MARBLE,
  )
  x.solid(F, pu0, pu1 - 0.6, room0, room0 + 0.9, PW, RH)
  x.coursed(F, pu0, pu0 + 0.9, room0 + 0.9, pv1 - 0.9, PW, RH, GOLD, 1100)
  x.coursed(F, pu1 - 1.5, pu1 - 0.6, room0 + 0.9, pv1 - 0.9, PW, RH, GOLD, 1110)
  x.coursed(F, pu0, pu1 - 0.6, pv1 - 0.9, pv1, PW, RH, GOLD, 1120)

  // ala sur: tres columnas con su arquitrabe, anta y el muro del fondo
  const su0 = -6.0
  const su1 = 4.2
  steps(x, F, su0, su1, -19.6, -12.2, PW, 2, 0.3, 0.3, MARBLE, 980)
  for (const [i, u] of [-5.2, -2.5, 0.15].entries()) x.doric(F, u, -12.9, PW, WH, 0.52, GOLD, 985 + i)
  x.box(F, su0 + 0.3, su1 - 0.4, -13.45, -12.35, pa, pa + 0.7, MARBLE, { bottom: true, solid: true })
  x.box(F, su1 - 1.0, su1, -19.6, -12.3, PW, pa + 0.7, MARBLE, { solid: true })
  x.ruinWall(F, su0 + 1.6, su1 - 1.0, -19.6, -18.7, PW, (u) => PW + 5.5 + hash(u) * 1.5, 2.0, GOLD, 990)
}

// ---------------------------------------------------------------------------
// Atenea Niké y Agripa
// ---------------------------------------------------------------------------

/** el bastión de Niké (dentro de las murallas, al sur del acceso) */
const BASTION: V2[] = [[6.0, -155.8], [-3.3, -156.6], [-4.9, -137.5], [10.0, -138.0], [9.0, -141.0], [6.0, -154.0]]

function nike(x: Ctx): void {
  // el bastión, macizo hasta su enlosado (es pequeño para la rejilla del relieve, que lo deja más bajo)
  let low = Infinity
  for (const [a, c] of BASTION) low = Math.min(low, x.raw(a, c))
  x.p.prism(BASTION, low - 1, 143.2 - G0 + 0.06, POROS)
  const F = frame(2.85, -151.8, 94.8)
  const S = 143.95 - G0
  steps(x, F, -4.0, 4.0, -2.7, 2.7, S, 3, 0.25, 0.25, MARBLE, 1001)
  const H = 4.07
  for (const u of [-3.55, 3.55]) for (const [i, v] of [-2.25, -0.75, 0.75, 2.25].entries()) x.ionic(F, u, v, S, H, 0.27, MARBLE, 1010 + i + (u > 0 ? 5 : 0), false)
  // cella: muros con el frente este abierto entre dos pilares
  const wy = S + H
  x.box(F, -2.1, 2.1, 1.35, 1.85, S, wy, MARBLE, { solid: true })
  x.box(F, -2.1, 2.1, -1.85, -1.35, S, wy, MARBLE, { solid: true })
  x.box(F, -2.1, -1.6, -1.35, 1.35, S, wy, MARBLE, { solid: true })
  for (const v of [-0.9, 0.9]) x.box(F, 1.7, 2.1, v - 0.2, v + 0.2, S, wy, MARBLE)
  // entablamento corrido (arquitrabe, friso y cornisa), sin frontones ni tejado
  const ring = (y0: number, y1: number, e: number, col: Color) => {
    x.box(F, -3.85 - e, 3.85 + e, 2.25 - 0.3, 2.25 + 0.3 + e, y0, y1, col, { bottom: true })
    x.box(F, -3.85 - e, 3.85 + e, -2.25 - 0.3 - e, -2.25 + 0.3, y0, y1, col, { bottom: true })
    for (const u of [-3.55, 3.55]) x.box(F, u - 0.3 - (u < 0 ? e : 0), u + 0.3 + (u > 0 ? e : 0), -1.95, 1.95, y0, y1, col, { bottom: true })
  }
  ring(wy, wy + 0.45, 0, MARBLE)
  ring(wy + 0.45, wy + 0.9, 0, shade(MARBLE, -0.25))
  ring(wy + 0.9, wy + 1.2, 0.18, MARBLE)
  x.solid(F, -3.9, 3.9, -2.6, 2.6, wy, wy + 1.2)
}

function agrippa(x: Ctx): void {
  const F = frame(30.4, -155.9, 82)
  const g = x.minGround(F, -2.9, 2.9, -2.5, 2.5)
  let gh = -Infinity
  for (const [u, v] of [[-2.9, -2.5], [2.9, -2.5], [2.9, 2.5], [-2.9, 2.5]]) gh = Math.max(gh, x.gnd(...at(F, u, v)) - 0.3)
  x.box(F, -2.9, 2.9, -2.5, 2.5, g - 1, gh + 0.5, GREY, { solid: true })
  x.box(F, -2.5, 2.5, -2.1, 2.1, gh + 0.5, gh + 1.2, YELLOWISH)
  // fuste de hiladas grises y amarillentas
  let y = gh + 1.2
  for (let k = 0; y < gh + 9.4; k++) {
    const hgt = k % 2 ? 0.55 : 1.05
    x.box(F, -1.9, 1.9, -1.55, 1.55, y, y + hgt, k % 2 ? YELLOWISH : GREY)
    y += hgt
  }
  x.solid(F, -1.9, 1.9, -1.55, 1.55, gh + 1.2, y)
  x.box(F, -2.15, 2.15, -1.8, 1.8, y, y + 0.55, shade(GREY, 0.3), { bottom: true })
}

// ---------------------------------------------------------------------------
// Murallas
// ---------------------------------------------------------------------------

/** Muro grueso por fuera del recinto: de la meseta (con un pretil) al suelo de Terrarium de fuera. */
function walls(x: Ctx, raw: (a: number, c: number) => number, skip: (a: number, c: number) => boolean): void {
  const n = PLATEAU.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [a0, c0] = PLATEAU[i]
    const [a1, c1] = PLATEAU[(i + 1) % n]
    area += a0 * c1 - a1 * c0
  }
  // normal hacia fuera de cada lado (según el sentido de giro del anillo)
  const sgn = area > 0 ? 1 : -1
  const normal = (i: number): V2 => {
    const [a0, c0] = PLATEAU[i]
    const [a1, c1] = PLATEAU[(i + 1) % n]
    const L = Math.hypot(a1 - a0, c1 - c0)
    return [(sgn * (c1 - c0)) / L, (-sgn * (a1 - a0)) / L]
  }
  // inglete en cada vértice (limitado en los muy agudos)
  const miter: V2[] = []
  for (let i = 0; i < n; i++) {
    const na = normal((i + n - 1) % n)
    const nb = normal(i)
    const m: V2 = [na[0] + nb[0], na[1] + nb[1]]
    const L = Math.hypot(m[0], m[1])
    const d = Math.max(0.5, (m[0] * nb[0] + m[1] * nb[1]) / L)
    const k = Math.min(1.8, 1 / d)
    miter.push([(m[0] / L) * k, (m[1] / L) * k])
  }
  const P = (a: number, c: number, y: number) => x.p.P(a, c, y)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [a0, c0] = PLATEAU[i]
    const [a1, c1] = PLATEAU[j]
    const L = Math.hypot(a1 - a0, c1 - c0)
    const steps = Math.max(1, Math.ceil(L / 5))
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps
      const t1 = (s + 1) / steps
      const ia: V2 = [a0 + (a1 - a0) * t0, c0 + (c1 - c0) * t0]
      const ib: V2 = [a0 + (a1 - a0) * t1, c0 + (c1 - c0) * t1]
      const ma: V2 = [miter[i][0] + (miter[j][0] - miter[i][0]) * t0, miter[i][1] + (miter[j][1] - miter[i][1]) * t0]
      const mb: V2 = [miter[i][0] + (miter[j][0] - miter[i][0]) * t1, miter[i][1] + (miter[j][1] - miter[i][1]) * t1]
      const off = (p: V2, m: V2, d: number): V2 => [p[0] + m[0] * d, p[1] + m[1] * d]
      const mid: V2 = [(ia[0] + ib[0]) / 2, (ia[1] + ib[1]) / 2]
      if (skip(mid[0], mid[1])) continue
      // de dentro afuera: adarve (a ras de la meseta), pretil y la cara de fuera hasta el suelo
      const na = off(ia, ma, -WALL_IN)
      const nb = off(ib, mb, -WALL_IN)
      const pa = off(ia, ma, WALL_T - 0.8)
      const pb = off(ib, mb, WALL_T - 0.8)
      const oa = off(ia, ma, WALL_T)
      const ob = off(ib, mb, WALL_T)
      const wa = plateauLevel(...ia) - G0 + 0.15
      const wb = plateauLevel(...ib) - G0 + 0.15
      const ta = wa + 0.85
      const tb = wb + 0.85
      const ba = Math.min(raw(...oa), raw(...ia), wa - 1.5) - 2
      const bb = Math.min(raw(...ob), raw(...ib), wb - 1.5) - 2
      const col = shade(WALL, hash(i * 13.1 + s) * 1.4 - 0.7)
      const ctr = P(mid[0], mid[1], Math.min(ba, bb) - 5)
      const up = P(mid[0], mid[1], -1e4)
      // cara de fuera: unos metros de sillería y debajo un talud de roca hasta el suelo de fuera
      // (tapa el escalón que hace la rejilla del relieve entre un texel subido y el de fuera)
      const sa = off(ia, ma, WALL_T + SKIRT)
      const sb = off(ib, mb, WALL_T + SKIRT)
      const ka = ta - Math.max(0.5, Math.min(3.5, 0.4 * (ta - raw(...sa))))
      const kb = tb - Math.max(0.5, Math.min(3.5, 0.4 * (tb - raw(...sb))))
      const fa = Math.min(raw(...sa) - 1.5, ka - 0.3)
      const fb = Math.min(raw(...sb) - 1.5, kb - 0.3)
      x.p.quad(P(oa[0], oa[1], ka), P(ob[0], ob[1], kb), P(ob[0], ob[1], tb), P(oa[0], oa[1], ta), col, ctr)
      x.p.quad(P(oa[0], oa[1], ka), P(ob[0], ob[1], kb), P(sb[0], sb[1], fb), P(sa[0], sa[1], fa), shade(ROCK, hash(i * 7.7 + s) * 1.6 - 0.8), ctr)
      x.p.quad(P(pa[0], pa[1], ta), P(pb[0], pb[1], tb), P(ob[0], ob[1], tb), P(oa[0], oa[1], ta), WALL_TOP, up)
      x.p.quad(P(pa[0], pa[1], wa), P(pb[0], pb[1], wb), P(pb[0], pb[1], tb), P(pa[0], pa[1], ta), col, P(...off(mid, ma, WALL_T), wa))
      x.p.quad(P(na[0], na[1], wa), P(nb[0], nb[1], wb), P(pb[0], pb[1], wb), P(pa[0], pa[1], wa), WALL_TOP, up)
      x.p.quad(P(na[0], na[1], ba), P(nb[0], nb[1], bb), P(nb[0], nb[1], wb), P(na[0], na[1], wa), col, P(...off(mid, ma, 0), wa))
      const dir = Math.atan2(ib[1] - ia[1], ib[0] - ia[0])
      const cm = off(mid, ma, (WALL_T - WALL_IN) / 2)
      x.s.obox(cm[0], cm[1], dir, L / steps / 2, (WALL_T + WALL_IN) / 2, Math.min(ba, bb), Math.max(ta, tb))
    }
  }
  // (los extremos de los tramos que se saltan quedan abiertos: pegan a los edificios del oeste)
}

// ---------------------------------------------------------------------------

/** huellas de OSM de los edificios que se quitan, (a, c) desde el centro */
const PARTHENON_FP: V2[] = [[24.5, 31.6], [8.3, -39.2], [-24.5, -31.6], [-8.3, 39.2]]
const ERECHTHEION_FP: V2[] = [
  [71.6, -0.9], [72.3, -0.6], [72.0, -4.4], [72.7, -4.5], [72.2, -12.0], [71.3, -15.7], [78.2, -15.8], [77.2, -28.7],
  [67.8, -28.0], [68.0, -24.3], [57.2, -23.2], [54.0, -23.2], [54.5, -16.9], [58.1, -16.7], [59.3, 0.1],
]
const PROPYLAEA_FP: V2[] = [
  [12.1, -132.6], [11.2, -136.8], [12.6, -137.1], [15.9, -122.3], [24.7, -128.0], [32.6, -129.7], [30.1, -141.0],
  [31.5, -141.4], [32.5, -137.1], [34.0, -137.4], [31.5, -148.7], [46.7, -152.1], [49.3, -140.0], [32.1, -136.2],
  [35.1, -124.3], [37.6, -117.8], [16.3, -113.7], [12.9, -132.0], [4.0, -130.0], [1.9, -139.7], [8.6, -141.2],
]
const NIKE_FP: V2[] = [[5.3, -147.3], [-0.3, -147.8], [0.4, -156.2], [6.0, -155.8]]
const AGRIPPA_FP: V2[] = [[32.5, -159.1], [33.3, -153.4], [28.3, -152.7], [27.5, -158.4]]
/** puerta Beulé (vía 910010374): su muro lo pone la muralla del acceso */
const BEULE: V2 = [12.5, -176.2]

function replaced(a: number, c: number): boolean {
  if (a < -30 || a > 85 || c < -190 || c > 45) return false
  return (
    Math.hypot(a - BEULE[0], c - BEULE[1]) < 9 ||
    inPoly(PARTHENON_FP, a, c) || distPoly(PARTHENON_FP, a, c) < 3 ||
    inPoly(ERECHTHEION_FP, a, c) || distPoly(ERECHTHEION_FP, a, c) < 2 ||
    inPoly(PROPYLAEA_FP, a, c) || distPoly(PROPYLAEA_FP, a, c) < 2.5 ||
    inPoly(NIKE_FP, a, c) || distPoly(NIKE_FP, a, c) < 1.5 ||
    inPoly(AGRIPPA_FP, a, c) || distPoly(AGRIPPA_FP, a, c) < 1.5
  )
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const raw = (a: number, c: number) => ground(a, c) ?? (inPlateau(a, c) ? plateauLevel(a, c) - G0 : 0)
  // suelo con la meseta (el mismo que dibuja el parche)
  const gnd = (a: number, c: number) => (inPlateau(a, c) ? Math.max(raw(a, c), plateauLevel(a, c) - G0) : raw(a, c))
  const x = new Ctx(gnd, raw)
  parthenon(x)
  erechtheion(x)
  propylaea(x)
  nike(x)
  agrippa(x)
  // sin muralla donde la sustituyen los edificios del oeste (Pinacoteca, bastión de Niké)
  walls(x, raw, (a, c) => inPoly(PROPYLAEA_FP, a, c) || distPoly(PROPYLAEA_FP, a, c) < 3 || distPoly(NIKE_FP, a, c) < 1)
  return { object: meshOf(x.p, material), inside: (px, py, pz) => x.s.inside(px, py, pz) }
}

export const ACROPOLIS: LandmarkDef = {
  id: 'acropolis',
  lat: LAT0,
  lon: LON0,
  yaw: 0,
  replaces: 0,
  zone: (lat, lon) => {
    const [a, c] = toLocal(LAT0, LON0, lat, lon)
    return replaced(a, c)
  },
  extent: 195,
  patch: acropolisPatch(),
  build,
}
