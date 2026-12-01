// Útiles comunes para los monumentos modelados aparte (Landmarks.ts): geometría con color por
// vértice, volúmenes de choque sencillos y el tipo de cada monumento.
//
// Coordenadas del modelo: a = hacia el norte (m), c = hacia el este (m), y = altura sobre el suelo
// del centro del monumento. Three: P(a, c, y) = (c, y, −a). Landmarks.ts gira el modelo `yaw`
// grados (alrededor de la vertical) y lo pone sobre el suelo del centro.

import { BufferAttribute, BufferGeometry, Color, Group, Mesh, ShapeUtils, Vector2, Vector3, type Material } from 'three'
import type { TerrainPatch } from '../Runways.ts'

/** Color sRGB en hexadecimal → lineal (los materiales con color por vértice trabajan en lineal). */
export function rgb(hex: number): Color {
  return new Color(hex).convertSRGBToLinear()
}

/** Variación de un color (−1..1 → más oscuro o más claro), para que la piedra no salga plana. */
export function shade(c: Color, k: number): Color {
  return c.clone().multiplyScalar(1 + 0.12 * k)
}

/** Geometría con color por vértice, en coordenadas del modelo. */
export class Painter {
  pos: number[] = []
  col: number[] = []
  P = (a: number, c: number, y: number) => new Vector3(c, y, -a)

  tri(p: Vector3, q: Vector3, r: Vector3, col: Color): void {
    for (const v of [p, q, r]) {
      this.pos.push(v.x, v.y, v.z)
      this.col.push(col.r, col.g, col.b)
    }
  }

  /** cuadrilátero con la cara hacia fuera de `inside` */
  quad(p: Vector3, q: Vector3, r: Vector3, s: Vector3, col: Color, inside: Vector3): void {
    const n = new Vector3().subVectors(q, p).cross(new Vector3().subVectors(s, p))
    if (n.lengthSq() < 1e-12) n.subVectors(q, p).cross(new Vector3().subVectors(r, p))
    if (n.dot(new Vector3().subVectors(p, inside)) < 0) {
      this.tri(p, s, r, col)
      this.tri(p, r, q, col)
    } else {
      this.tri(p, q, r, col)
      this.tri(p, r, s, col)
    }
  }

  /** prisma vertical de planta poligonal (a, c) convexa o estrellada entre dos alturas */
  prism(ring: Array<[number, number]>, y0: number, y1: number, col: Color, top = true, bottom = false): void {
    this.frustum(ring, ring, y0, y1, col, top, bottom)
  }

  /** tronco: planta `lo` abajo y `hi` arriba (mismo número de vértices) */
  frustum(lo: Array<[number, number]>, hi: Array<[number, number]>, y0: number, y1: number, col: Color, top = true, bottom = false): void {
    const ca = lo.reduce((s, p) => s + p[0], 0) / lo.length
    const cc = lo.reduce((s, p) => s + p[1], 0) / lo.length
    const inside = this.P(ca, cc, (y0 + y1) / 2)
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      this.quad(this.P(lo[i][0], lo[i][1], y0), this.P(lo[j][0], lo[j][1], y0), this.P(hi[j][0], hi[j][1], y1), this.P(hi[i][0], hi[i][1], y1), col, inside)
    }
    if (top) this.cap(hi, y1, col, true)
    if (bottom) this.cap(lo, y0, col, false)
  }

  /** tapa horizontal de un polígono cualquiera (triangulada), mirando arriba o abajo */
  cap(ring: Array<[number, number]>, y: number, col: Color, up: boolean): void {
    const tris = ShapeUtils.triangulateShape(ring.map(([a, c]) => new Vector2(a, c)), [])
    const ca = ring.reduce((s, p) => s + p[0], 0) / ring.length
    const cc = ring.reduce((s, p) => s + p[1], 0) / ring.length
    const ref = this.P(ca, cc, up ? y - 1 : y + 1)
    for (const [i, j, k] of tris) {
      const A = this.P(ring[i][0], ring[i][1], y)
      this.quad(A, this.P(ring[j][0], ring[j][1], y), this.P(ring[k][0], ring[k][1], y), this.P(ring[k][0], ring[k][1], y), col, ref)
    }
  }

  box(a0: number, a1: number, c0: number, c1: number, y0: number, y1: number, col: Color, top = true): void {
    this.prism([[a0, c0], [a1, c0], [a1, c1], [a0, c1]], y0, y1, col, top)
  }

  /** caja girada: centro (a, c), semilados `ha` a lo largo de la dirección `dir` (radianes desde el norte hacia el este) y `hc` a lo ancho */
  obox(a: number, c: number, dir: number, ha: number, hc: number, y0: number, y1: number, col: Color, top = true): void {
    this.prism(orect(a, c, dir, ha, hc), y0, y1, col, top)
  }

  /** pirámide (o tejado a cuatro aguas si la cumbrera tiene largo) sobre un rectángulo */
  hip(a0: number, a1: number, c0: number, c1: number, y0: number, y1: number, ridgeC: number, col: Color): void {
    const am = (a0 + a1) / 2
    const cm = (c0 + c1) / 2
    const r0 = this.P(am, cm - ridgeC, y1)
    const r1 = this.P(am, cm + ridgeC, y1)
    const inside = this.P(am, cm, y0)
    const A = this.P(a0, c0, y0)
    const B = this.P(a1, c0, y0)
    const C = this.P(a1, c1, y0)
    const D = this.P(a0, c1, y0)
    this.quad(A, B, r0, r0, col, inside)
    this.quad(C, D, r1, r1, col, inside)
    this.quad(B, C, r1, r0, col, inside)
    this.quad(D, A, r0, r1, col, inside)
  }

  /** pirámide sobre un polígono cualquiera (convexo) con la punta en (a, c, tip) */
  spire(ring: Array<[number, number]>, y0: number, tip: number, col: Color, apexA?: number, apexC?: number): void {
    const ca = apexA ?? ring.reduce((s, p) => s + p[0], 0) / ring.length
    const cc = apexC ?? ring.reduce((s, p) => s + p[1], 0) / ring.length
    const apex = this.P(ca, cc, tip)
    const inside = this.P(ca, cc, y0)
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      this.quad(this.P(ring[i][0], ring[i][1], y0), this.P(ring[j][0], ring[j][1], y0), apex, apex, col, inside)
    }
  }

  /** cilindro de `n` lados */
  cylinder(a: number, c: number, r: number, y0: number, y1: number, col: Color, n = 16, top = true): void {
    this.prism(circle(a, c, r, n), y0, y1, col, top)
  }

  /**
   * Sólido de revolución: perfil [radio, altura] de abajo arriba, `n` lados. Para cúpulas, bulbos,
   * linternas, columnas, estatuas sencillas… Un radio 0 al final cierra la punta.
   */
  lathe(a: number, c: number, profile: Array<[number, number]>, col: Color, n = 20): void {
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, y0] = profile[k]
      const [r1, y1] = profile[k + 1]
      const inside = this.P(a, c, (y0 + y1) / 2)
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * Math.PI * 2
        const t1 = ((i + 1) / n) * Math.PI * 2
        const q = (r: number, t: number, y: number) => this.P(a + r * Math.cos(t), c + r * Math.sin(t), y)
        // (la cara hacia fuera: el punto de referencia en el eje; en un escalón horizontal, debajo
        // si se estrecha hacia arriba —repisa— y encima si se ensancha —vuelo—)
        const flat = Math.abs(y1 - y0) < 1e-6
        const ref = flat ? this.P(a, c, y0 + (r1 < r0 ? -1 : 1)) : inside
        this.quad(q(r0, t0, y0), q(r0, t1, y0), q(r1, t1, y1), q(r1, t0, y1), col, ref)
      }
    }
    const [rb, yb] = profile[0]
    if (rb > 1e-6) this.cap(circle(a, c, rb, n), yb, col, false)
    const [rt, yt] = profile[profile.length - 1]
    if (rt > 1e-6) this.cap(circle(a, c, rt, n), yt, col, true)
  }

  /**
   * Pieza plana de silueta cualquiera (con huecos: arcos, ventanas) en un plano vertical,
   * extruida de `t0` a `t1` a lo ancho. El plano lo definen el origen (a, c), la dirección `dir`
   * (radianes desde el norte hacia el este) a lo largo de la que va `u` y la altura `y`; el
   * grosor va en perpendicular (hacia la derecha de `dir`). Silueta y huecos: puntos [u, y].
   */
  slab(a: number, c: number, dir: number, outline: Array<[number, number]>, holes: Array<Array<[number, number]>>, t0: number, t1: number, col: Color): void {
    const ua = Math.cos(dir)
    const uc = Math.sin(dir)
    const ta = -uc
    const tc = ua
    const W = (u: number, y: number, t: number) => this.P(a + u * ua + t * ta, c + u * uc + t * tc, y)
    const shape = outline.map(([u, y]) => new Vector2(u, y))
    const hv = holes.map((h) => h.map(([u, y]) => new Vector2(u, y)))
    const tris = ShapeUtils.triangulateShape(shape, hv)
    const all = [...outline, ...holes.flat()]
    const mu = outline.reduce((s, p) => s + p[0], 0) / outline.length
    const my = outline.reduce((s, p) => s + p[1], 0) / outline.length
    for (const [t, ref] of [[t0, t1], [t1, t0]] as const) {
      const inside = W(mu, my, ref)
      for (const [i, j, k] of tris) this.quad(W(all[i][0], all[i][1], t), W(all[j][0], all[j][1], t), W(all[k][0], all[k][1], t), W(all[k][0], all[k][1], t), col, inside)
    }
    // cantos: de la silueta hacia fuera, de los huecos hacia dentro del hueco. La referencia se pone
    // junto a cada canto, del lado de la pieza, según el sentido de giro del anillo (con el centro de
    // la silueta, en una cóncava —un arco que la muerde por abajo— algunos salían del revés)
    const edges = (ring: Array<[number, number]>, out: boolean) => {
      let area = 0
      for (let i = 0; i < ring.length; i++) {
        const [u0, y0] = ring[i]
        const [u1, y1] = ring[(i + 1) % ring.length]
        area += u0 * y1 - u1 * y0
      }
      const ccw = area > 0
      for (let i = 0; i < ring.length; i++) {
        const [u0, y0] = ring[i]
        const [u1, y1] = ring[(i + 1) % ring.length]
        const len = Math.hypot(u1 - u0, y1 - y0)
        if (len < 1e-6) continue
        // normal hacia fuera del anillo (a la derecha si es antihorario)
        let nu = (y1 - y0) / len
        let ny = -(u1 - u0) / len
        if (!ccw) {
          nu = -nu
          ny = -ny
        }
        // la pieza queda dentro de la silueta y fuera de los huecos
        const s = out ? -0.05 : 0.05
        const ref = W((u0 + u1) / 2 + s * nu, (y0 + y1) / 2 + s * ny, (t0 + t1) / 2)
        this.quad(W(u0, y0, t0), W(u1, y1, t0), W(u1, y1, t1), W(u0, y0, t1), col, ref)
      }
    }
    edges(outline, true)
    for (const h of holes) edges(h, false)
  }

  /** barra de sección rectangular entre dos puntos (a, c, y) */
  beam(p: [number, number, number], q: [number, number, number], w: number, h: number, col: Color): void {
    const A = this.P(...p)
    const B = this.P(...q)
    const dir = new Vector3().subVectors(B, A)
    const len = dir.length()
    if (len < 1e-4) return
    dir.divideScalar(len)
    const side = new Vector3(dir.z, 0, -dir.x)
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
    side.normalize()
    const up = new Vector3().crossVectors(side, dir).normalize()
    const k = (v: Vector3, s: number, u: number) => v.clone().addScaledVector(side, (s * w) / 2).addScaledVector(up, (u * h) / 2)
    const inside = new Vector3().addVectors(A, B).multiplyScalar(0.5)
    const ring: Array<[number, number]> = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
    for (let i = 0; i < 4; i++) {
      const [s0, u0] = ring[i]
      const [s1, u1] = ring[(i + 1) % 4]
      this.quad(k(A, s0, u0), k(A, s1, u1), k(B, s1, u1), k(B, s0, u0), col, inside)
    }
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

/** Polígono regular (planta circular aproximada) */
export function circle(a: number, c: number, r: number, n = 16): Array<[number, number]> {
  const out: Array<[number, number]> = []
  for (let k = 0; k < n; k++) {
    const t = ((k + 0.5) / n) * Math.PI * 2
    out.push([a + r * Math.cos(t), c + r * Math.sin(t)])
  }
  return out
}

/** Rectángulo girado: centro (a, c), dirección `dir` (radianes desde el norte hacia el este), semilados ha (a lo largo) y hc */
export function orect(a: number, c: number, dir: number, ha: number, hc: number): Array<[number, number]> {
  const ua = Math.cos(dir)
  const uc = Math.sin(dir)
  const ta = -uc
  const tc = ua
  return [
    [a - ha * ua - hc * ta, c - ha * uc - hc * tc],
    [a + ha * ua - hc * ta, c + ha * uc - hc * tc],
    [a + ha * ua + hc * ta, c + ha * uc + hc * tc],
    [a - ha * ua + hc * ta, c - ha * uc + hc * tc],
  ]
}

/** Arco de medio punto (o rebajado/peraltado con `rise`) de luz 2·r: puntos [u, y] del intradós de un arranque al otro */
export function archCurve(u0: number, r: number, spring: number, rise = r, n = 12): Array<[number, number]> {
  const out: Array<[number, number]> = []
  for (let k = 0; k <= n; k++) {
    const t = Math.PI - (k / n) * Math.PI
    out.push([u0 + r + r * Math.cos(t), spring + rise * Math.sin(t)])
  }
  return out
}

/** Volúmenes de choque: cajas giradas y cilindros verticales, en coordenadas del modelo. */
export class Solids {
  private boxes: Array<{ a: number; c: number; ua: number; uc: number; ha: number; hc: number; y0: number; y1: number }> = []
  private cyls: Array<{ a: number; c: number; r: number; y0: number; y1: number }> = []
  /** hasta dónde llega el modelo desde el centro (m) */
  extent = 0

  box(a0: number, a1: number, c0: number, c1: number, y0: number, y1: number): void {
    this.obox((a0 + a1) / 2, (c0 + c1) / 2, 0, Math.abs(a1 - a0) / 2, Math.abs(c1 - c0) / 2, y0, y1)
  }

  obox(a: number, c: number, dir: number, ha: number, hc: number, y0: number, y1: number): void {
    this.boxes.push({ a, c, ua: Math.cos(dir), uc: Math.sin(dir), ha, hc, y0, y1 })
    this.extent = Math.max(this.extent, Math.hypot(a, c) + Math.hypot(ha, hc))
  }

  cyl(a: number, c: number, r: number, y0: number, y1: number): void {
    this.cyls.push({ a, c, r, y0, y1 })
    this.extent = Math.max(this.extent, Math.hypot(a, c) + r)
  }

  /** ¿(x, y, z) de Three (modelo) dentro de algo? */
  inside(x: number, y: number, z: number): boolean {
    const a = -z
    const c = x
    for (const b of this.boxes) {
      if (y < b.y0 || y > b.y1) continue
      const da = a - b.a
      const dc = c - b.c
      if (Math.abs(da * b.ua + dc * b.uc) <= b.ha && Math.abs(-da * b.uc + dc * b.ua) <= b.hc) return true
    }
    for (const k of this.cyls) if (y >= k.y0 && y <= k.y1 && (a - k.a) ** 2 + (c - k.c) ** 2 <= k.r * k.r) return true
    return false
  }
}

/** Lo que devuelve la construcción de un monumento */
export interface LandmarkModel {
  object: Group
  inside(x: number, y: number, z: number): boolean
  deckAt?(x: number, z: number): number | null
}

/** Suelo del terreno bajo (a, c) del modelo, en m respecto al suelo del centro (null si no hay datos). */
export type GroundFn = (a: number, c: number) => number | null

/** Un monumento modelado aparte (se registra en landmarks/index.ts). */
export interface LandmarkDef {
  id: string
  lat: number
  lon: number
  /** giro del modelo alrededor de la vertical (grados; 0 = a hacia el norte) */
  yaw: number
  /** radio (m) en el que se quitan los edificios de OSM que lo representan */
  replaces: number
  /** o una zona de forma cualquiera (además del radio) */
  zone?: (lat: number, lon: number) => boolean
  /** hasta dónde llega el modelo desde su centro (m); también lo que se carga del relieve alrededor */
  extent?: number
  /** en su `zone`, Bridges.ts no dibuja la estructura genérica (pilas, arcos, cables): la pone el modelo */
  replacesBridge?: boolean
  patch?: TerrainPatch
  build(material: Material, ground: GroundFn): LandmarkModel
}

/** Malla única con el material de color por vértice */
export function meshOf(p: Painter, material: Material): Group {
  const g = new Group()
  g.add(new Mesh(p.geometry(), material))
  return g
}

/** Metros (norte, este) de (lat, lon) respecto a (lat0, lon0) */
export function toLocal(lat0: number, lon0: number, lat: number, lon: number): [number, number] {
  return [(lat - lat0) * 110574, (lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180)]
}

/** Zona a menos de `d` m de una línea quebrada (lat, lon), para `zone` */
export function nearPolyline(pts: Array<[number, number]>, d: number): (lat: number, lon: number) => boolean {
  const lat0 = pts[0][0]
  const lon0 = pts[0][1]
  const loc = pts.map(([la, lo]) => toLocal(lat0, lon0, la, lo))
  return (lat, lon) => {
    const [n, e] = toLocal(lat0, lon0, lat, lon)
    for (let i = 0; i + 1 < loc.length; i++) {
      const [n0, e0] = loc[i]
      const [n1, e1] = loc[i + 1]
      const dn = n1 - n0
      const de = e1 - e0
      const L2 = dn * dn + de * de
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((n - n0) * dn + (e - e0) * de) / L2)) : 0
      if (Math.hypot(n - n0 - t * dn, e - e0 - t * de) <= d) return true
    }
    return false
  }
}
