// Ciudad de las Artes y las Ciencias (Valencia, Santiago Calatrava y Félix Candela, 1998–2009) en
// el antiguo cauce del Turia: l'Hemisfèric (el «ojo»), el Palau de les Arts Reina Sofía (la concha
// con la pluma), el Museu de les Ciències (el esqueleto de ballena), l'Umbracle (el paseo de arcos
// blancos sobre el aparcamiento) y l'Àgora (la cubierta azul), con los grandes estanques entre
// ellos. En OpenStreetMap son edificios sueltos que el juego dibujaba como bloques (l'Àgora, un
// cilindro de ladrillo de 86 m).
//
// Planta y orientación (OpenStreetMap): los edificios se alinean con el cauce, a rumbo 131,5°
// (hacia el mar). El modelo se dibuja en un marco u (a lo largo del cauce, hacia el sureste) y v (a
// su derecha, hacia el suroeste), con origen en 39.4560, −0.3530 (el centro del conjunto):
//  - l'Hemisfèric: vía 23433774, 100 × 47 m;
//  - el Palau de les Arts: vía 23433773, 176 × 88 m;
//  - el Museu de les Ciències: relación 14693200 (vías 23433775 y 1103649055) y la cubierta norte
//    (vía 1103800106); las bases de los «árboles» de la fachada sur van cada 20 m;
//  - l'Umbracle: vías 23433784 y 1103809345, 270 × 50 m;
//  - l'Àgora: vía 37523471, 102 × 67 m, con el eje largo atravesado al cauce;
//  - estanques (natural=water): vías 635457983–635457986 (Palau y Hemisfèric), 23433772 (Museu),
//    186360895 y 186360898 (Àgora).
// Medidas (Wikipedia en inglés, «City of Arts and Sciences»): Hemisfèric de 110 × 55,5 m y
// 13 000 m²; Museu de 220 × 80 m, 55 m de alto en su remate; Umbracle de 320 × 60 m con 55 arcos
// fijos y 54 flotantes de 18 m; Palau con una cubierta (la pluma) de 230 m de largo y 70 m de alto y
// dos conchas de acero de 163 m; pilono del puente de l'Assut de l'Or de 125 m (no se modela: lo
// dibuja Bridges.ts).
// Proporciones y alzados de fotos de Wikimedia Commons («El Palau de les Arts Reina Sofía, Valencia
// - Jan 2007», «Palau de les Arts Reina Sofía 24022010», «Museo de las Ciencias Príncipe Felipe
// Valencia 2019 2», «L'Hemisfèric… November 2024», «Hemispheric Twilight - Valencia», «Ciudad
// Ciencias y las artes en Valencia», «Valencia, Ciudad de las Ciencias y de las Artes», «Ágora…
// 2014-06-29 DD 44», «L'Umbracle, Valencia, Spain - Jan 2007»).

import { Color, Vector3, type Material } from 'three'
import { meshOf, Painter, rgb, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

const LAT0 = 39.456
const LON0 = -0.353
const AXIS = 131.5
const B = (AXIS * Math.PI) / 180
const COSLAT = Math.cos((LAT0 * Math.PI) / 180)

function uvOf(lat: number, lon: number): [number, number] {
  const n = (lat - LAT0) * 110574
  const e = (lon - LON0) * 111320 * COSLAT
  return [n * Math.cos(B) + e * Math.sin(B), -n * Math.sin(B) + e * Math.cos(B)]
}

// trencadís blanco (algo apagado: la luz del juego lo quema), vidrios, agua, azul de l'Àgora
const WHITE = rgb(0xe8e8e4)
const WHITE2 = rgb(0xdcdcd8)
const GREYTOP = rgb(0x9a9790)
const GLASS = rgb(0x8aa1a8)
const HEMI_GLASS = rgb(0xb2c3c4)
const GLASS_D = rgb(0x46585f)
const WATER = rgb(0x9cc6c8)
const AGORA_BLUE = rgb(0x2c3d8f)
const AGORA_BLUE2 = rgb(0x3a4fa6)
const AGORA_TOP = rgb(0x6f9c8c)
const TERRACE = rgb(0xd5d3cc)
const GREEN = rgb(0x5f7d4a)

/** huellas de OSM de lo que se modela (u, v), para quitar los edificios de OSM */
const FOOTPRINTS: Array<Array<[number, number]>> = [
  // Hemisfèric
  [[-156.8, -5.4], [-149.5, -1.2], [-145.2, 5.9], [-142.7, 7.8], [-123.2, 15.7], [-106.2, 17.3], [-89.7, 15.3], [-81.5, 12.3], [-73.9, 7.2], [-67.8, 4.9], [-63.9, -2.7], [-56.4, -6.9], [-64.2, -11.8], [-68.2, -18.7], [-70.9, -20.4], [-81.8, -25.5], [-95.4, -29.4], [-111.3, -30.0], [-128.8, -26.3], [-143.1, -19.3], [-145.6, -17.5], [-149.8, -9.9]],
  // Palau de les Arts
  [[-249.4, -5.7], [-274.6, -24.8], [-295.0, -35.4], [-321.3, -44.8], [-340.2, -47.2], [-365.1, -40.4], [-387.3, -29.8], [-407.9, -16.3], [-425.4, -0.8], [-406.2, 14.6], [-379.6, 29.4], [-354.6, 38.1], [-338.3, 41.0], [-321.7, 38.0], [-294.9, 27.4], [-273.1, 14.2]],
  // Umbracle (paseo y aparcamiento)
  [[135.1, 113.9], [-133.9, 119.3], [-135.0, 75.2], [134.3, 69.8]],
  // Àgora
  [[338.0, 14.3], [330.6, -3.2], [329.4, -20.2], [330.5, -27.6], [337.8, -45.5], [342.3, -51.5], [358.9, -65.4], [377.3, -53.7], [388.8, -39.1], [395.0, -20.3], [395.6, -10.8], [394.1, 0.4], [391.3, 8.3], [383.8, 21.3], [378.5, 27.6], [366.2, 37.5], [351.9, 29.5]],
  // Museu (cuerpo, con los «árboles» del sur) y su cubierta norte
  [[203.5, -12], [202.1, -106.9], [0.3, -103.1], [2.2, -12]],
  [[0.9, -83.2], [-19.8, -83.4], [-20.0, -119.4], [222.9, -123.8], [223.3, -87.9], [202.4, -84.7]],
]
/** estanques (OSM) */
const POOLS: Array<Array<[number, number]>> = [
  [[-218.8, 60.5], [-216.9, 39.4], [-217.4, 3.0], [-260.5, 4.8], [-273.1, 14.2], [-294.9, 27.4], [-313.6, 35.3], [-334.2, 40.8], [-350.2, 39.3], [-364.1, 35.4], [-379.6, 29.4], [-396.0, 20.9], [-400.4, 23.5], [-402.9, 28.6], [-364.4, 43.0], [-314.0, 55.3], [-290.1, 58.5], [-241.3, 61.2]],
  [[-209.1, 61.2], [-7.0, 57.3], [-7.2, 0.8], [-63.2, 2.6], [-74.4, 13.0], [-83.2, 17.8], [-92.8, 21.3], [-102.9, 22.8], [-113.1, 22.6], [-123.5, 20.7], [-132.6, 17.3], [-138.5, 14.0], [-149.3, 3.3], [-207.4, 4.1], [-206.5, 17.3]],
  [[-218.7, -13.5], [-221.4, -36.7], [-229.9, -70.6], [-285.2, -65.5], [-330.9, -56.6], [-369.7, -44.6], [-404.1, -30.2], [-400.3, -24.7], [-396.2, -24.5], [-378.4, -34.5], [-365.1, -40.4], [-351.7, -45.0], [-335.1, -47.1], [-321.3, -44.8], [-295.0, -35.4], [-274.6, -24.8], [-257.6, -12.7]],
  [[-218.7, -71.6], [-20.8, -73.3], [-19.0, -59.5], [-17.0, -53.4], [-13.0, -45.4], [-6.7, -37.2], [-6.5, -17.1], [-64.4, -16.2], [-74.0, -25.6], [-81.7, -30.1], [-95.7, -34.2], [-107.1, -35.0], [-119.7, -33.5], [-130.7, -29.7], [-141.2, -22.9], [-148.5, -14.4], [-207.1, -13.3], [-209.7, -34.9]],
  [[5.2, 57.2], [202.7, 53.6], [202.5, 40.1], [195.9, 38.1], [192.8, 31.8], [193.0, 28.2], [203.9, 28.1], [203.3, -3.0], [3.0, 0.7], [3.7, 32.3], [14.1, 32.0], [13.1, 39.9], [10.3, 42.7], [4.9, 43.7]],
  [[331.7, -80.6], [383.8, -81.3], [398.1, -32.0], [392.2, -31.4], [386.3, -43.4], [377.3, -53.7], [372.0, -58.1], [358.9, -65.4], [347.7, -57.2], [342.3, -51.5], [337.8, -45.5], [331.7, -31.6], [324.9, -31.2]],
  [[331.5, 0.8], [320.8, 1.1], [311.5, 76.0], [339.3, 77.4], [370.9, 75.1], [403.7, 69.1], [424.7, 62.6], [407.4, 0.1], [394.1, 0.4], [391.3, 8.3], [383.8, 21.3], [378.5, 27.6], [366.2, 37.5], [358.2, 33.7], [346.5, 24.9], [338.0, 14.3]],
]

function inPoly(ring: Array<[number, number]>, u: number, v: number): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ui, vi] = ring[i]
    const [uj, vj] = ring[j]
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) inside = !inside
  }
  return inside
}
function distPoly(ring: Array<[number, number]>, u: number, v: number): number {
  let d = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [u0, v0] = ring[i]
    const [u1, v1] = ring[(i + 1) % ring.length]
    const du = u1 - u0
    const dv = v1 - v0
    const L2 = du * du + dv * dv
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / L2)) : 0
    d = Math.min(d, Math.hypot(u - u0 - t * du, v - v0 - t * dv))
  }
  return d
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const g = (u: number, v: number) => ground(u, v) ?? 0
  const P = (u: number, v: number, y: number) => p.P(u, v, y)

  /**
   * Superficie de rejilla (i, j) → punto (u, v, y), con un color por celda (null: hueco). Las caras
   * miran en contra de `inside`; con `both`, también por dentro (con `inner` de color).
   */
  const surface = (ni: number, nj: number, at: (i: number, j: number) => [number, number, number], col: (i: number, j: number) => Color | null, inside: Vector3, both = false, inner?: Color) => {
    const pts: Vector3[][] = []
    for (let i = 0; i <= ni; i++) {
      const row: Vector3[] = []
      for (let j = 0; j <= nj; j++) row.push(P(...at(i, j)))
      pts.push(row)
    }
    for (let i = 0; i < ni; i++) {
      for (let j = 0; j < nj; j++) {
        const c = col(i, j)
        if (!c) continue
        const a = pts[i][j]
        const b = pts[i + 1][j]
        const cc = pts[i + 1][j + 1]
        const d = pts[i][j + 1]
        p.quad(a, b, cc, d, c, inside)
        if (both) {
          const m = new Vector3().addVectors(a, cc).multiplyScalar(0.5)
          const out = m.clone().multiplyScalar(2).sub(inside)
          p.quad(a, b, cc, d, inner ?? c, out)
        }
      }
    }
  }

  /** barra curva por una lista de puntos (u, v, y) */
  const rib = (pts: Array<[number, number, number]>, w: number, h: number, col: Color) => {
    for (let k = 0; k + 1 < pts.length; k++) p.beam(pts[k], pts[k + 1], w, h, col)
  }

  /** lámina de agua (polígono a ras del suelo del estanque) */
  const pool = (ring: Array<[number, number]>) => {
    const ys = ring.map(([u, v]) => g(u, v)).sort((x, y) => x - y)
    const y = ys[Math.floor(ys.length / 2)] + 0.12
    p.prism(ring, y - 0.4, y, WATER, true)
  }

  for (const ring of POOLS) pool(ring)

  // ================================================================ L'Hemisfèric
  {
    const uc = -106.5
    const vc = -6.4
    const y0 = g(uc, vc) + 0.4
    const HL = 50.5 // medio largo
    const HW = 23.5 // medio ancho
    const H = 24 // alto
    const ni = 32
    const nj = 18
    const inside = P(uc, vc, y0 + 6)
    const at = (i: number, j: number): [number, number, number] => {
      const s = -1 + (2 * i) / ni
      const r = Math.max(0, 1 - s * s)
      const w = HW * r ** 0.62
      const h = H * r ** 0.38
      const phi = (j / nj) * Math.PI
      return [uc + s * HL, vc + w * Math.cos(phi), y0 + h * Math.sin(phi) ** 0.75]
    }
    // cubierta (el párpado cerrado) gris arriba; vidrio con montantes blancos a los lados
    surface(ni, nj, at, (i, j) => {
      // la cubierta (el párpado cerrado), con su canto blanco
      if (j >= 4 && j < 14) return j === 4 || j === 13 ? WHITE : GREYTOP
      // el párpado de lamas de vidrio y, debajo, el vidrio con montantes blancos
      if (j === 2 || j === 3 || j === 14 || j === 15) return i % 2 ? HEMI_GLASS : WHITE2
      return i % 3 === 0 ? WHITE2 : HEMI_GLASS
    }, inside)
    // zócalo blanco y las puntas del ojo (el marco que sale por los extremos)
    const base: Array<[number, number]> = []
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * Math.PI * 2
      const s = Math.cos(t)
      const r = Math.max(0, 1 - s * s)
      base.push([uc + s * (HL + 9), vc + Math.sin(t) * (HW + 1.2) * r ** 0.62])
    }
    p.prism(base, y0 - 1.2, y0, WHITE, true)
    // marcos blancos en las dos bocas: arco del ojo y su celosía
    for (const sg of [-1, 1]) {
      const pts: Array<[number, number, number]> = []
      for (let k = 0; k <= 10; k++) {
        const phi = (k / 10) * Math.PI
        const s = sg * 0.86
        const r = 1 - s * s
        pts.push([uc + s * HL, vc + HW * r ** 0.62 * Math.cos(phi), y0 + H * r ** 0.5 * Math.sin(phi)])
      }
      rib(pts, 1.4, 1.4, WHITE)
      // la punta: dos piezas que bajan de la boca a la punta del zócalo
      const tip: [number, number, number] = [uc + sg * (HL + 9), vc, y0]
      p.beam(pts[0], tip, 1.6, 1.0, WHITE)
      p.beam(pts[10], tip, 1.6, 1.0, WHITE)
      p.beam(pts[5], tip, 1.2, 1.0, WHITE)
    }
    solids.obox(uc, vc, 0, HL * 0.8, HW * 0.8, y0, y0 + H * 0.8)
  }

  // ================================================================ Palau de les Arts
  {
    const uc = -337
    const vc = -3
    const y0 = g(uc, vc)
    // podio y cuerpo: volúmenes elípticos escalonados
    const ell = (a: number, b: number, n = 28): Array<[number, number]> => {
      const out: Array<[number, number]> = []
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * Math.PI * 2
        out.push([uc + a * Math.cos(t), vc + b * Math.sin(t)])
      }
      return out
    }
    p.prism(ell(70, 38), y0, y0 + 4, WHITE2)
    p.prism(ell(58, 31), y0 + 4, y0 + 17, WHITE)
    p.prism(ell(56, 29.5), y0 + 17, y0 + 21, GLASS)
    p.prism(ell(59, 31.5), y0 + 21, y0 + 22.5, WHITE)
    p.prism(ell(50, 26), y0 + 22.5, y0 + 33, WHITE)
    p.prism(ell(46, 23), y0 + 33, y0 + 34.5, GLASS)
    p.prism(ell(44, 22), y0 + 34.5, y0 + 38, GREEN)
    p.prism(ell(36, 17), y0 + 38, y0 + 47, WHITE2)
    p.prism(ell(28, 13), y0 + 47, y0 + 50, GLASS)
    p.prism(ell(30, 14), y0 + 50, y0 + 52, WHITE)
    solids.obox(uc, vc, 0, 55, 29, y0, y0 + 40)
    // las dos conchas: medio elipsoide apuntado a cada lado, con el gran hueco del «ojo»
    const A = 82 // medio largo
    const Bw = 45 // medio ancho
    const yc = y0 + 31 // altura del eje
    const C = 31 // medio alto
    // el ojo: hueco apuntado, algo adelantado hacia el Hemisfèric (φ en grados, de −90 abajo a 78 arriba)
    const hole = (sv: number): [number, number] | null => {
      const e = (sv - 0.03) / 0.56
      if (Math.abs(e) >= 1) return null
      const hw = 47 * (1 - e * e) ** 0.7
      return [4 - hw, 4 + hw]
    }
    for (const sg of [-1, 1]) {
      const ni = 48
      const nj = 24
      // tres bandas de filas en cada columna: bajo el hueco, el hueco y sobre él (donde no hay
      // hueco, la del medio se cierra en una línea): el borde del ojo sigue la rejilla y sale liso
      const band = nj / 3
      const at = (i: number, j: number): [number, number, number] => {
        const s = -1 + (2 * i) / ni
        const r = Math.max(0, 1 - s * s)
        const [lo, hi] = hole(s) ?? [4, 4]
        const deg = j <= band ? -90 + ((lo + 90) * j) / band : j <= 2 * band ? lo + ((hi - lo) * (j - band)) / band : hi + ((78 - hi) * (j - 2 * band)) / band
        const phi = (deg * Math.PI) / 180
        return [uc + s * A, vc + sg * Bw * r ** 0.9 * Math.cos(phi), yc + C * r ** 0.95 * Math.sin(phi)]
      }
      surface(ni, nj, at, (_i, j) => (j >= band && j < 2 * band ? null : WHITE), P(uc, vc, yc), true, WHITE2)
    }
    // la pluma: hoja curva por encima, del extremo de poniente al de levante
    {
      const n = 26
      const pts: Array<[number, number, number, number]> = []
      for (let k = 0; k <= n; k++) {
        const t = k / n
        // Bézier cuadrática: (−455, 26) → control → (−222, 6), con el alto en ~74 m
        const u = (1 - t) ** 2 * -455 + 2 * t * (1 - t) * -330 + t * t * -222
        const y = (1 - t) ** 2 * 28 + 2 * t * (1 - t) * 130 + t * t * 6
        const w = 2.5 + 12 * Math.sin(Math.PI * t) ** 0.7
        pts.push([u, vc, y0 + y, w])
      }
      for (let k = 0; k < n; k++) {
        const [u0, v0, a0, w0] = pts[k]
        const [u1, v1, a1, w1] = pts[k + 1]
        // tablero de la pluma (dos caras) y su canto
        const q = [P(u0, v0 - w0, a0), P(u1, v1 - w1, a1), P(u1, v1 + w1, a1), P(u0, v0 + w0, a0)]
        const below = (y: number) => P((u0 + u1) / 2, (v0 + v1) / 2, y)
        p.quad(q[0], q[1], q[2], q[3], WHITE, below((a0 + a1) / 2 - 5))
        const qd = q.map((x) => x.clone().add(new Vector3(0, -1.6, 0)))
        p.quad(qd[0], qd[1], qd[2], qd[3], WHITE2, below((a0 + a1) / 2 + 5))
        for (const [i0, i1] of [[0, 1], [3, 2]]) {
          const mid = new Vector3().addVectors(q[i0], q[i1]).multiplyScalar(0.5)
          const ref = new Vector3(mid.x, mid.y, mid.z).lerp(P((u0 + u1) / 2, vc, (a0 + a1) / 2), 2)
          p.quad(q[i0], q[i1], qd[i1], qd[i0], WHITE2, ref)
        }
        // costillas por debajo
        if (k % 2 === 0) p.beam([u0, v0 - w0 * 0.9, a0 - 1.6], [u0, v0 + w0 * 0.9, a0 - 1.6], 0.5, 1.4, WHITE2)
      }
    }
  }

  // ================================================================ Museu de les Ciències
  {
    const u0 = 1
    const u1 = 204
    const vN = -110 // fachada norte (vidrio con aletas)
    const vS = -36 // fachada sur (vidrio, detrás de los árboles)
    const y0 = g(100, -70)
    const HN = 38 // alto de la fachada norte
    // cuerpo: vidrio a los dos lados, forjados blancos
    p.box(u0, u1, vN, vS, y0, y0 + 10, WHITE2)
    p.box(u0 + 0.5, u1 - 0.5, vN + 0.5, vS - 0.5, y0 + 10, y0 + HN, GLASS, false)
    for (const y of [10, 19, 28]) p.box(u0, u1, vN - 0.8, vS + 1.5, y0 + y, y0 + y + 1.2, WHITE)
    // cubierta: costillas transversales cada 10 m, del norte (38 m) a la punta sur (34 m) pasando por 45 m
    const roofY = (v: number) => {
      const t = (v - vN) / (vS + 8 - vN) // 0 al norte, 1 en la punta
      return HN + 9 * Math.sin(Math.PI * Math.min(1, t) * 0.85) - 4 * t ** 3
    }
    const nb = 20
    const bay = (u1 - u0) / nb
    for (let k = 0; k <= nb; k++) {
      const u = u0 + k * bay
      // costilla: de la fachada norte a la punta (diente) que vuela sobre la fachada sur
      const prof: Array<[number, number, number]> = []
      for (let j = 0; j <= 10; j++) {
        const v = vN + (j / 10) * (vS + 8 - vN)
        prof.push([u, v, y0 + roofY(v)])
      }
      rib(prof, 1.3, 2.4, WHITE)
      // diente sur: triángulo que baja de la punta a la fachada
      const tip = prof[10]
      p.beam(tip, [u, vS, y0 + HN - 8], 1.1, 1.1, WHITE)
      // aletas de la fachada norte (pareadas por crujía)
      p.beam([u, vN - 1.2, y0], [u, vN - 1.2, y0 + roofY(vN)], 0.9, 2.2, WHITE)
      if (k < nb) p.beam([u + bay / 2, vN - 0.9, y0 + 2], [u + bay / 2, vN - 0.9, y0 + roofY(vN) - 1], 0.6, 1.6, WHITE)
    }
    // cubierta: una bóveda de cañón por crujía (de norte a sur), que acaba al sur en un «dedo»
    // redondeado sobre la punta de las costillas
    const VA = 5.5 // flecha de cada bóveda
    const vt = vS + 8
    const seg = 6
    surface(nb * seg, 10, (i, j) => {
      const u = u0 + (i / seg) * bay
      const t = (i % seg) / seg
      const v = vN + (j / 10) * (vt - vN)
      return [u, v, y0 + roofY(v) + VA * Math.sin(Math.PI * t) - 0.4]
    }, (i, j) => (j === 2 && i % seg > 0 && i % seg < seg - 1 ? GLASS : WHITE2), P(100, -70, y0))
    for (let k = 0; k < nb; k++) {
      const ua = u0 + k * bay
      // el dedo: cara del extremo sur de la bóveda
      const ring: Array<[number, number, number]> = [[ua, vt, y0 + roofY(vt) - 3]]
      for (let i = 0; i <= seg; i++) ring.push([ua + (i / seg) * bay, vt, y0 + roofY(vt) + VA * Math.sin((Math.PI * i) / seg) - 0.4])
      ring.push([ua + bay, vt, y0 + roofY(vt) - 3])
      const c0 = P(...ring[0])
      for (let i = 1; i + 1 < ring.length; i++) p.quad(c0, P(...ring[i]), P(...ring[i + 1]), P(...ring[i + 1]), WHITE, P(ua + bay / 2, vt - 5, y0 + roofY(vt)))
      // y por debajo, del dedo a lo alto de la fachada sur
      p.quad(P(ua, vt, y0 + roofY(vt) - 3), P(ua + bay, vt, y0 + roofY(vt) - 3), P(ua + bay, vS, y0 + HN - 6), P(ua, vS, y0 + HN - 6), WHITE2, P(ua + bay / 2, -90, y0 + 50))
    }
    for (const [u, s] of [[u0, -1], [u1, 1]] as Array<[number, number]>) {
      const ring: Array<[number, number, number]> = [[u, vN, y0], [u, vS, y0]]
      for (let j = 10; j >= 0; j--) {
        const v = vN + (j / 10) * (vS - vN)
        ring.push([u, v, y0 + roofY(v)])
      }
      const ref = P(u - s, -70, y0 + 15)
      const c0 = P(...ring[0])
      for (let i = 1; i + 1 < ring.length; i++) p.quad(c0, P(...ring[i]), P(...ring[i + 1]), P(...ring[i + 1]), GLASS, ref)
    }
    // fachada sur: los «árboles» de hormigón blanco, cada 20 m, que se abren en ramas hasta la cubierta
    for (let k = 0; k <= 10; k++) {
      const u = u0 + 1 + k * 20.2
      const vb = -27
      const base: [number, number, number] = [u, vb, y0]
      const knee: [number, number, number] = [u, vb - 3, y0 + 12]
      p.beam(base, knee, 2.2, 2.6, WHITE)
      for (const du of [-7, 0, 7]) p.beam(knee, [u + du, vS + 6, y0 + HN - 6], 1.2, 1.4, WHITE)
      for (const du of [-10, 10]) p.beam([u, vb - 1.5, y0 + 6], [u + du, vS + 2, y0 + 22], 1.0, 1.2, WHITE)
      solids.cyl(u, vb, 2, y0, y0 + 12)
    }
    // pasarela larga inclinada por delante de la fachada sur
    p.beam([u0 + 20, -24, y0 + 1], [u0 + 120, -30, y0 + 19], 4, 0.9, WHITE)
    // remate de levante: abanico alto de pilares inclinados (55 m)
    for (let k = 0; k < 6; k++) {
      const v = vN + 8 + k * ((vS - vN - 16) / 5)
      p.beam([u1 + 9, v, y0], [u1 - 1, v + (k - 2.5) * 1.5, y0 + 50 + 5 * Math.sin((k / 5) * Math.PI)], 1.6, 1.6, WHITE)
    }
    p.beam([u1 - 1, vN + 6, y0 + 50], [u1 - 1, vS - 6, y0 + 50], 2.0, 2.0, WHITE)
    // cubierta baja del norte
    p.box(-20, 222, -123, vN, y0 + 7, y0 + 8.2, WHITE)
    for (let u = -18; u <= 220; u += 20) p.cylinder(u, -121.5, 0.6, y0, y0 + 7, WHITE, 6, false)
    solids.obox((u0 + u1) / 2, (vN + vS) / 2, 0, (u1 - u0) / 2, (vS - vN) / 2, y0, y0 + HN + 6)
  }

  // ================================================================ L'Umbracle
  {
    const uA = -133
    const uB = 133
    const vF = 72 // fachada al estanque (arcos en Y del aparcamiento)
    const vBack = 118
    const deck = g(0, 100) - g(0, 40) > 3 ? g(0, 100) - 0.3 : g(0, 40) + 7.5
    const yb = g(0, 40)
    // fachada del aparcamiento: arcos en Y cada 8 m
    p.box(uA, uB, vF, vF + 2, deck - 1.2, deck + 0.6, WHITE)
    for (let u = uA; u <= uB + 0.1; u += 8.2) {
      const top: [number, number, number] = [u, vF + 1, deck - 1]
      const knee: [number, number, number] = [u, vF + 1, yb + 3]
      p.beam([u, vF + 1, yb], knee, 0.9, 1.4, WHITE)
      p.beam(knee, [u - 3.4, vF + 1, deck - 1.1], 0.7, 1.2, WHITE)
      p.beam(knee, [u + 3.4, vF + 1, deck - 1.1], 0.7, 1.2, WHITE)
      void top
    }
    // losa del paseo (jardín)
    p.box(uA, uB, vF + 2, vBack, deck - 1.2, deck, TERRACE)
    // los arcos: 55 fijos (gruesos) y 54 flotantes (delgados, más altos) de 18 m
    const vc = 98
    const half = 15
    const H = 18
    const arch = (u: number, h: number, hw: number, w: number, col: Color) => {
      const pts: Array<[number, number, number]> = []
      for (let k = 0; k <= 10; k++) {
        const t = -1 + (2 * k) / 10
        pts.push([u, vc + t * hw, deck + h * (1 - t * t)])
      }
      rib(pts, w, w, col)
    }
    const n = 55
    for (let k = 0; k < n; k++) {
      const u = uA + 2 + ((uB - uA - 4) * k) / (n - 1)
      arch(u, H, half, 0.8, WHITE)
      if (k + 1 < n) arch(u + (uB - uA - 4) / (n - 1) / 2, H + 1.5, half - 2.5, 0.35, WHITE2)
    }
    // largueros que atan los arcos por arriba
    for (const t of [-0.75, -0.4, 0, 0.4, 0.75]) p.beam([uA + 2, vc + t * half, deck + H * (1 - t * t) + 0.3], [uB - 2, vc + t * half, deck + H * (1 - t * t) + 0.3], 0.3, 0.3, WHITE2)
    solids.box(uA, uB, vF, vBack, yb, deck)
  }

  // ================================================================ L'Àgora
  {
    const uc = 362.5
    const vc = -14
    const y0 = g(uc, vc)
    const HL = 51 // medio largo (a lo largo de v)
    const HW = 33 // medio ancho (a lo largo de u)
    const H = 70
    const ni = 26
    const nj = 16
    const at = (i: number, j: number): [number, number, number] => {
      const s = -1 + (2 * i) / ni
      const r = Math.max(0, 1 - s * s)
      const w = HW * r ** 0.55
      // sección apuntada: paredes que se cierran hacia arriba como una tienda
      const x = -1 + (2 * j) / nj
      const y = (1 - Math.abs(x)) ** 0.62
      return [uc + w * x, vc + s * HL, y0 + H * r ** 0.32 * y]
    }
    surface(ni, nj, at, (i, j) => {
      // arriba, los paños de vidrio verdoso con sus cantos blancos; abajo, el trencadís azul
      if (j === 4 || j === 11) return WHITE
      if (j > 4 && j < 11) return i % 2 ? AGORA_TOP : WHITE2
      return i % 2 ? AGORA_BLUE : AGORA_BLUE2
    }, P(uc, vc, y0 + 20))
    // costillas blancas de la cumbrera y de las dos puntas
    const ridge: Array<[number, number, number]> = []
    for (let i = 0; i <= ni; i++) {
      const [u, v, y] = at(i, nj / 2)
      ridge.push([u, v, y + 0.8])
    }
    rib(ridge, 1.6, 1.6, WHITE)
    p.prism([[uc - HW - 1, vc - HL], [uc + HW + 1, vc - HL], [uc + HW + 1, vc + HL], [uc - HW - 1, vc + HL]].map(([u, v]) => [u, v] as [number, number]), y0 - 0.5, y0 + 0.4, WHITE2)
    solids.obox(uc, vc, 0, HW * 0.75, HL * 0.75, y0, y0 + H * 0.8)
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const VALENCIA_CAC: LandmarkDef = {
  id: 'ciudad-artes-ciencias',
  lat: LAT0,
  lon: LON0,
  // el eje a del modelo a lo largo del cauce (rumbo 131,5°)
  yaw: -AXIS,
  replaces: 0,
  // las huellas de OSM de las piezas modeladas, con 4 m de margen
  zone: (lat, lon) => {
    const [u, v] = uvOf(lat, lon)
    if (u < -440 || u > 440 || v < -135 || v > 130) return false
    for (const ring of FOOTPRINTS) if (inPoly(ring, u, v) || distPoly(ring, u, v) < 4) return true
    return false
  },
  extent: 470,
  build,
}
