// Molinos de viento de Campo de Criptana: la Sierra de los Molinos (Cerro de la Paz) sobre el
// pueblo, con sus diez molinos en pie. En OpenStreetMap cada uno es un edificio redondo
// (man_made=windmill) que el juego dibujaba como una cajita blanca casi invisible.
//
// Posiciones: el centro de la huella de OSM de cada molino (vías 1111060244–1111060252 y
// 1499575786, API de OSM, mapa de la sierra). Hacia dónde miran las aspas y dónde apoya el palo de
// gobierno: medido en la ortofoto PNOA del IGN (nivel 19, ~0,23 m/píxel): en casi todos las aspas
// dan al oeste–suroeste (el viento dominante) y el timón baja hacia el este; el Infanto mira al
// noreste.
//
// Medidas (Wikipedia, «Molinos de Campo de Criptana», con los datos de la asociación de molineros):
// torre cilíndrica encalada de 5,20–6,25 m de diámetro exterior y 7,54–8,07 m de muro; caperuza
// cónica de madera de unos 3,30 m (alto total 10,84–11,47 m); Burleta 11,47 m y 5,86 m de diámetro,
// Infanto 10,84 m y 6,10 m, Sardinero 11,24 m y 6,20 m (los tres con la maquinaria original); eje
// de unos 7,50 m inclinado unos 10°; cuatro aspas de 8,50 × 2 m; palo de gobierno de unos 16 m;
// doce ventanillos no equidistantes; hitos del borriquillo alrededor, donde se ata el palo.
// Colores y detalles (zócalo, aro de la caperuza, entramado de las aspas, puertas): fotos de
// Wikimedia Commons («Campo de Criptana Molinos de Viento 1.jpg», «Campo de Criptana Spain
// Windmill.jpg», «Campo de Criptana, Molino.jpg», «Campo de Criptana - Sierra de los Molinos 01.jpg»).
//
// `manchegoWindmill` construye un molino manchego cualquiera (sirve para Consuegra, Mota del
// Cuervo, Alcázar…): se le da dónde está, hacia dónde dan las aspas y, si se quiere, sus medidas.

import { BufferAttribute, Color, Group, Mesh, type BufferGeometry, type Material } from 'three'
import { Painter, rgb, shade, Solids, toLocal, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** Un molino manchego: posición en el modelo y, si se quiere, sus medidas y colores. */
export interface ManchegoWindmill {
  /** centro de la torre en el modelo (a = norte, c = este, m) */
  a: number
  c: number
  /** rumbo (grados desde el norte hacia el este) hacia el que dan las aspas (el viento les viene de ahí) */
  face: number
  /** diámetro exterior de la torre abajo (m); 6 si no se dice */
  diameter?: number
  /** alto del muro desde el suelo del centro (m); 7,9 si no se dice */
  wall?: number
  /** giro de las aspas (grados; 45 = en aspa de San Andrés, como se dejan paradas) */
  sails?: number
  /** dónde apoya el palo de gobierno, medido desde el eje de la torre (m); 11 si no se dice */
  tail?: number
  /** rumbo de la puerta (la otra va enfrente) */
  door?: number
  /** color de la caperuza (madera oscura) */
  cap?: Color
  /** semilla para las pequeñas diferencias (ventanucos, tablas) */
  seed?: number
}

// encalado (algo apagado: el sol de mediodía ya lo hace brillar), zócalo y piedras
const WHITE = rgb(0xeeebe4)
const PLINTH = rgb(0xc9c5bc)
const STONE = rgb(0xe4e1d9)
// madera: caperuza, aro, aspas, palo, puertas y huecos
const CAP_DEFAULT = rgb(0x46423e)
const CAP_RING = rgb(0x2c2925)
const SAIL_WOOD = rgb(0x2a2622)
const POLE_WOOD = rgb(0x3b3129)
const DOOR = rgb(0x3e3024)
const HOLE = rgb(0x1e1b18)

const TILT = (10 * Math.PI) / 180 // inclinación del eje (la punta, más alta)
const SAIL_LEN = 8.5 // de la maza a la punta del aspa
const LAT_FROM = 1.6 // el entramado empieza a esta distancia de la maza
const LAT_LEAD = -0.5 // del palo del aspa hacia delante (al sentido de giro)
const LAT_TRAIL = 1.5 // y hacia atrás (2 m de ancho)
const CAP_H = 3.4 // de la coronación del muro a la punta del cono
const SIDES = 28 // lados de la torre

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

type V = [number, number, number]
const add = (p: V, q: V, k = 1): V => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k]
const mul = (p: V, k: number): V => [p[0] * k, p[1] * k, p[2] * k]

/**
 * Construye un molino manchego en el `Painter` (y sus choques en `solids`): torre encalada algo
 * ataludada con zócalo, ventanucos y dos puertas; caperuza cónica de tablas con su aro; eje
 * inclinado con la maza y cuatro aspas de entramado; palo de gobierno con sus tornapuntas hasta el
 * suelo, el borriquillo y los hitos alrededor. `ground` da el suelo de cada punto (como el de
 * LandmarkDef.build).
 */
export function manchegoWindmill(p: Painter, solids: Solids, ground: GroundFn, m: ManchegoWindmill): void {
  const { a, c } = m
  const seed = m.seed ?? Math.abs(a * 7.31 + c * 3.17)
  const R0 = (m.diameter ?? 6) / 2
  const RT = R0 - 0.28 // ataluzado: algo más estrecha arriba
  const gAt = (pa: number, pc: number) => ground(pa, pc) ?? 0
  const g = gAt(a, c)
  let gmin = g
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * Math.PI * 2
    gmin = Math.min(gmin, gAt(a + (R0 + 0.3) * Math.cos(t), c + (R0 + 0.3) * Math.sin(t)))
  }
  const y0 = gmin - 0.6
  const top = g + (m.wall ?? 7.9)
  const rAt = (y: number) => R0 + ((RT - R0) * (y - g)) / (top - g)
  const f = ((m.face ?? 270) * Math.PI) / 180
  const fa = Math.cos(f)
  const fc = Math.sin(f)
  // punto a `along` m hacia las aspas, `lat` m a la derecha (mirando hacia ellas) y a la altura y
  const pt = (along: number, lat: number, y: number): V => [a + along * fa - lat * fc, c + along * fc + lat * fa, y]

  // --- torre: zócalo y muro encalado ---
  p.lathe(a, c, [[R0 + 0.04, y0], [R0 + 0.04 + (RT - R0) * 0.05, g + 0.4]], PLINTH, SIDES)
  p.lathe(a, c, [[R0, g + 0.3], [RT, top]], WHITE, SIDES)
  solids.cyl(a, c, R0 + 0.05, y0, top)

  // huecos en el muro, cada uno en el centro de una cara del polígono (para que asiente plano)
  const opening = (brg: number, yA: number, yB: number, w: number, col: Color, out = 0.025) => {
    const i = Math.round(brg / ((2 * Math.PI) / SIDES) - 0.5)
    const t = ((i + 0.5) / SIDES) * 2 * Math.PI
    const apo = Math.max(rAt(yA), rAt(yB)) * Math.cos(Math.PI / SIDES)
    p.obox(a + (apo - 0.06 + out / 2) * Math.cos(t), c + (apo - 0.06 + out / 2) * Math.sin(t), t, 0.06 + out / 2, w / 2, yA, yB, col)
  }
  // doce ventanucos bajo la caperuza, no equidistantes
  for (let k = 0; k < 12; k++) {
    const brg = ((k + 0.5) / 12) * 2 * Math.PI + (hash(seed + k) - 0.5) * 0.3
    opening(brg, top - 1.12, top - 0.62, 0.36, HOLE)
  }
  // dos puertas enfrentadas (en el zócalo sobresalen algo más) y un par de ventanas de la escalera
  const door = (((m.door ?? (m.face ?? 270) + 90) * Math.PI) / 180) % (2 * Math.PI)
  for (const brg of [door, door + Math.PI]) {
    const gd = gAt(a + R0 * Math.cos(brg), c + R0 * Math.sin(brg))
    opening(brg, Math.min(gd, g + 0.3) - 0.2, Math.max(gd, g) + 1.95, 1.0, DOOR, 0.08)
    // dintel encalado algo más saliente
    opening(brg, Math.max(gd, g) + 1.95, Math.max(gd, g) + 2.12, 1.25, WHITE, 0.06)
  }
  opening(door + 1.9, g + 3.3, g + 3.8, 0.34, HOLE)
  opening(door - 1.4, g + 4.6, g + 5.1, 0.34, HOLE)

  // --- caperuza ---
  const capCol = m.cap ?? CAP_DEFAULT
  // aro de madera (solera) que vuela sobre el muro
  p.lathe(a, c, [[RT - 0.05, top - 0.02], [RT + 0.3, top + 0.08], [RT + 0.34, top + 0.42]], CAP_RING, 32)
  // cono de tablas (cada cara con su tono)
  const NC = 32
  const rb = RT + 0.3
  const yb = top + 0.4
  const yt = top + CAP_H
  const inside = p.P(a, c, (yb + yt) / 2)
  for (let i = 0; i < NC; i++) {
    const t0 = (i / NC) * Math.PI * 2
    const t1 = ((i + 1) / NC) * Math.PI * 2
    const col = shade(capCol, (hash(seed * 3 + i) - 0.5) * 1.6)
    const q = (r: number, t: number, y: number) => p.P(a + r * Math.cos(t), c + r * Math.sin(t), y)
    p.quad(q(rb, t0, yb), q(rb, t1, yb), q(0.14, t1, yt - 0.08), q(0.14, t0, yt - 0.08), col, inside)
  }
  // fraile (la cumbrera) asomando por la punta
  p.lathe(a, c, [[0.16, yt - 0.2], [0.16, yt + 0.1], [0.04, yt + 0.22]], CAP_RING, 8)
  solids.cyl(a, c, RT + 0.35, top, top + 1.5)
  solids.cyl(a, c, 1.5, top + 1.5, top + 2.6)

  // --- eje, maza y aspas ---
  const D = RT + 1.6 // de la torre a la maza, en horizontal
  const yh = top + 1.0
  const hub = pt(D, 0, yh)
  const n: V = [fa * Math.cos(TILT), fc * Math.cos(TILT), Math.sin(TILT)] // hacia delante (eje)
  const e1: V = [-fc, fa, 0] // a lo ancho
  const e2: V = [-fa * Math.sin(TILT), -fc * Math.sin(TILT), Math.cos(TILT)] // arriba, algo hacia la torre
  const B = (q: V, w: number, h: number, col: Color, r: V) => p.beam(q, r, w, h, col)
  // tejadillo de la caperuza sobre el eje y el eje (de dentro de la caperuza a la maza)
  B(pt(0.9, 0, yh - 0.05), 1.05, 0.95, capCol, pt(RT + 0.75, 0, yh + 0.05))
  B(add(hub, n, -(D + 0.6)), 0.46, 0.46, SAIL_WOOD, add(hub, n, 0.45))
  B(add(hub, n, -0.3), 0.8, 0.8, SAIL_WOOD, add(hub, n, 0.28)) // maza
  const th0 = ((m.sails ?? 45) * Math.PI) / 180
  for (let k = 0; k < 4; k++) {
    const th = th0 + (k * Math.PI) / 2
    const d = add(mul(e1, Math.cos(th)), e2, Math.sin(th))
    const w = add(mul(e1, -Math.sin(th)), e2, Math.cos(th))
    // palo del aspa
    B(add(hub, d, -0.3), 0.32, 0.28, SAIL_WOOD, add(hub, d, SAIL_LEN))
    // entramado, algo delante del palo
    const o = add(hub, n, 0.22)
    const at = (L: number, u: number): V => add(add(o, d, L), w, u)
    for (const u of [LAT_LEAD, 0.5, 1.0, LAT_TRAIL]) {
      const edge = u === LAT_LEAD || u === LAT_TRAIL
      B(at(LAT_FROM - 0.05, u), edge ? 0.13 : 0.085, edge ? 0.13 : 0.085, SAIL_WOOD, at(SAIL_LEN - 0.05, u))
    }
    const rows = 14
    for (let r = 0; r <= rows; r++) {
      const L = LAT_FROM + ((SAIL_LEN - 0.1 - LAT_FROM) * r) / rows
      B(at(L, LAT_LEAD - 0.06), 0.08, 0.08, SAIL_WOOD, at(L, LAT_TRAIL + 0.06))
    }
    // choques: unos tramos a lo largo del aspa
    for (let s = 0; s < 4; s++) {
      const mid = add(at((SAIL_LEN * (s + 0.5)) / 4, 0.5), n, -0.1)
      const half = SAIL_LEN / 8
      const hd = Math.hypot(d[0], d[1]) * half
      const vd = Math.abs(d[2]) * half
      solids.obox(mid[0], mid[1], f + Math.PI / 2, hd + 1.0, 0.7, mid[2] - vd - 1.0, mid[2] + vd + 1.0)
    }
  }

  // --- palo de gobierno, tornapuntas, borriquillo e hitos ---
  const R = m.tail ?? 11
  const foot = pt(-R, 0, 0)
  const gf = gAt(foot[0], foot[1])
  foot[2] = gf + 0.3
  const head = pt(-(RT + 0.2), 0, top + 0.3)
  B(head, 0.3, 0.3, POLE_WOOD, foot)
  const knee = add(head, add(foot, head, -1), 0.32)
  for (const s of [-1, 1]) {
    const brg = f + Math.PI + s * 0.95
    B(knee, 0.14, 0.14, POLE_WOOD, [a + (RT + 0.25) * Math.cos(brg), c + (RT + 0.25) * Math.sin(brg), top + 0.15])
  }
  // borriquillo (el torno con que se arrima el palo a los hitos)
  p.obox(foot[0], foot[1], f, 0.16, 0.42, gf - 0.2, gf + 0.45, POLE_WOOD)
  for (let s = 0; s < 3; s++) {
    const q0 = add(head, add(foot, head, -1), s / 3)
    const q1 = add(head, add(foot, head, -1), (s + 1) / 3)
    solids.obox((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, f, Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 2 + 0.2, 0.3, Math.min(q0[2], q1[2]) - 0.2, Math.max(q0[2], q1[2]) + 0.2)
  }
  // hitos de piedra encalada en corro, donde se ata el palo según el viento
  for (let k = 0; k < 10; k++) {
    const brg = f + Math.PI + ((k + 0.5) / 10) * 2 * Math.PI
    const ha = a + (R + 0.4) * Math.cos(brg)
    const hc = c + (R + 0.4) * Math.sin(brg)
    const gh = gAt(ha, hc)
    p.obox(ha, hc, brg, 0.17, 0.2, gh - 0.3, gh + 0.5, shade(STONE, hash(seed + 40 + k) - 0.5))
  }
}

// ---------------------------------------------------------------------------
// La Sierra de los Molinos
// ---------------------------------------------------------------------------

/** madera vieja de los tres históricos (más parda) y la de los molinos-museo (gris oscura) */
const CAP_OLD = rgb(0x3d352e)
const CAP_MUSEUM = rgb(0x48494b)

interface Mill {
  name: string
  lat: number
  lon: number
  /** rumbo hacia el que dan las aspas (ortofoto PNOA) */
  face: number
  /** distancia del eje al pie del palo de gobierno (ortofoto) */
  tail: number
  diameter?: number
  wall?: number
  old?: boolean
}

const MILLS: Mill[] = [
  { name: 'Sardinero', lat: 39.4078837, lon: -3.1239356, face: 244, tail: 9.8, diameter: 6.2, wall: 7.94, old: true },
  { name: 'Infanto', lat: 39.4086684, lon: -3.1240822, face: 40, tail: 11.4, diameter: 6.1, wall: 7.54, old: true },
  { name: 'Burleta', lat: 39.4093328, lon: -3.1237224, face: 227, tail: 9.6, diameter: 5.86, wall: 8.17, old: true },
  { name: 'Poyatos', lat: 39.4086907, lon: -3.1237728, face: 249, tail: 11 },
  { name: 'Culebro (Museo Sara Montiel)', lat: 39.4095214, lon: -3.1243742, face: 272, tail: 10 },
  { name: 'Pilón', lat: 39.4096112, lon: -3.1232052, face: 281, tail: 10.2 },
  { name: 'Quimera', lat: 39.4094111, lon: -3.1225679, face: 266, tail: 11.5 },
  { name: 'Cariari', lat: 39.4098136, lon: -3.122217, face: 248, tail: 12.3 },
  { name: 'Inca Garcilaso', lat: 39.4095722, lon: -3.1213694, face: 246, tail: 12.3 },
  { name: 'Lagarto', lat: 39.4101128, lon: -3.124446, face: 279, tail: 9.6 },
]

/** centro del modelo: en medio de la sierra */
const CENTRE: [number, number] = [39.409, -3.1229]

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  MILLS.forEach((mill, i) => {
    const [a, c] = toLocal(CENTRE[0], CENTRE[1], mill.lat, mill.lon)
    manchegoWindmill(p, solids, ground, {
      a,
      c,
      face: mill.face,
      diameter: mill.diameter ?? 5.9,
      wall: mill.wall ?? 7.9,
      sails: 45 + (hash(i * 5.1) - 0.5) * 24,
      tail: mill.tail,
      door: mill.face + 75 + hash(i * 2.3) * 30,
      cap: mill.old ? CAP_OLD : CAP_MUSEUM,
      seed: i * 17 + 3,
    })
  })
  // una sola malla; la torre y la caperuza, redondas (sin las aristas de cada cara)
  const object = new Group()
  object.add(new Mesh(smoothCreases(p.geometry(), 25), material))
  return { object, inside: (x, y, z) => solids.inside(x, y, z) }
}

/**
 * Normales suavizadas entre caras que se tocan con menos de `deg` grados de quiebro (las del
 * Painter salen planas, cara a cara): el cilindro y el cono se ven redondos y las cajas y barras
 * siguen con sus aristas.
 */
export function smoothCreases(g: BufferGeometry, deg: number): BufferGeometry {
  const pos = g.getAttribute('position')
  const nrm = g.getAttribute('normal')
  const cos = Math.cos((deg * Math.PI) / 180)
  const groups = new Map<string, number[]>()
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`
    const l = groups.get(k)
    if (l) l.push(i)
    else groups.set(k, [i])
  }
  const out = new Float32Array(pos.count * 3)
  for (const l of groups.values()) {
    for (const i of l) {
      const ix = nrm.getX(i)
      const iy = nrm.getY(i)
      const iz = nrm.getZ(i)
      let x = 0
      let y = 0
      let z = 0
      for (const j of l) {
        const jx = nrm.getX(j)
        const jy = nrm.getY(j)
        const jz = nrm.getZ(j)
        if (ix * jx + iy * jy + iz * jz < cos) continue
        x += jx
        y += jy
        z += jz
      }
      const L = Math.hypot(x, y, z) || 1
      out[i * 3] = x / L
      out[i * 3 + 1] = y / L
      out[i * 3 + 2] = z / L
    }
  }
  g.setAttribute('normal', new BufferAttribute(out, 3))
  return g
}

/** los edificios de OSM de cada molino: a menos de 5 m de su centro */
const LOCAL = MILLS.map((m) => toLocal(CENTRE[0], CENTRE[1], m.lat, m.lon))
function inMill(lat: number, lon: number): boolean {
  const [a, c] = toLocal(CENTRE[0], CENTRE[1], lat, lon)
  return LOCAL.some(([ma, mc]) => Math.hypot(a - ma, c - mc) < 5)
}

export const CRIPTANA_WINDMILLS: LandmarkDef = {
  id: 'molinos-campo-de-criptana',
  lat: CENTRE[0],
  lon: CENTRE[1],
  yaw: 0,
  replaces: 0,
  zone: inMill,
  extent: 200,
  build,
}
