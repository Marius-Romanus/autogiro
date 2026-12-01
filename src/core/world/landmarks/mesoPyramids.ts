// Pirámides mesoamericanas escalonadas: El Castillo (Templo de Kukulkán) de Chichén Itzá y las
// pirámides del Sol y de la Luna de Teotihuacán, con un generador común de pirámide escalonada
// (`stepPyramid`: cuerpos en talud con su faja o tablero, esquinas redondeadas, base que sigue el
// terreno; `stairway`: escalinatas de uno o varios tramos con alfardas; `upperTemple`: templo
// superior con sus puertas, cornisas y cuarto oscuro dentro) que se exporta para reutilizarlo.
//
// EL CASTILLO, CHICHÉN ITZÁ. En OpenStreetMap es la relación 3370923 («Templo de Kukulkán»,
// building=pyramid, height=30) con 75 vías de contorno, más unas 40 building:part de las alfardas,
// escalones y cuerpos que el juego dibujaba como muros sueltos y bloques: se quitan todas (`replaces`
// 45 m; lo más cercano que no es suyo, la plataforma de Venus, está a ~110 m). Planta: el cuadrado
// del contorno, de 55,4 × 56,3 m, girado 24,07° al este del norte (las caras miran al NNE, ESE, SSO y
// ONO), con las cuatro escalinatas que salen 8 m (de 9,8 m de ancho) y, al pie de la del norte, los
// dos salientes de las cabezas de serpiente. Medidas (es.wikipedia «Templo de Kukulkán»,
// en.wikipedia «El Castillo, Chichen Itza»): 55,3 m de base, 24 m hasta la plataforma y 30 m con el
// templo (6 m); nueve cuerpos; cuatro escalinatas de 91 peldaños (364 + la plataforma = 365); dos
// cabezas de serpiente emplumada al pie de la escalera NNE; en cada cuerpo, a cada lado de la
// escalera, tres tableros rehundidos (dos en el de arriba: 26 por lado, 52 por fachada); caliza.
// Lo que no dan (plataforma alta de ~19,6 m, templo de ~13,2 m, perfil de cada cuerpo, puertas)
// sale de las fotos de Commons «Chichen Itza 3.jpg» (desde el noroeste), «Chichen-Itza-Castillo-Seen-
// From-East.JPG» y «El Castillo Stitch 2008 Edit 2.jpg» a escala con la base: cuerpos de talud muy
// tendido (~70°) con una moldura arriba y esquinas redondeadas, templo de muros lisos con moldura
// media y cornisa, la puerta norte de tres vanos con dos columnas de serpiente, una puerta en cada
// una de las otras caras.
//
// PIRÁMIDE DEL SOL, TEOTIHUACÁN. Relación 3373254 («Pirámide del Sol», building=pyramid) de OSM:
// planta de 220,6 × 224,9 m girada 15,53° al este del norte (la orientación de Teotihuacán), con la
// escalinata y la plataforma adosada en la cara oeste, frente a la Calzada de los Muertos. Medidas
// (es.wikipedia «Pirámide del Sol»: 225 m de lado, 65 m de alto, cinco gradas; en.wikipedia: 71 m con
// el templo desaparecido, lados con un talud medio de 32,5°; núcleo de tierra forrado de piedra
// volcánica en tonos grises, pardos y rojizos, sin el estuco pintado de origen). Alturas de las
// terrazas medidas en «Pyramid of the Sun from Pyramid of the Moon, Teotihuacan.jpg» (Commons, casi
// de frente y a distancia): 12, 33, 49 y 54 m y la cima redondeada y gastada a 65 m; los anchos, en
// la misma foto y en «Pirámide del sol, vista aérea.jpg»; la escalinata y la plataforma adosada
// (cinco cuerpos, unos 18 m) en esa y en «Teotihuacan Pyramid of the sun from the front.jpg». Los
// building:part de OSM (4, 8, 12, 17, 33, 49, 61 y 65 m) se quitan con `zone`.
//
// PIRÁMIDE DE LA LUNA, TEOTIHUACÁN. Vía 148480246 de OSM (building=pyramid): el cuerpo principal de
// ~117 × 122 m, el primer cuerpo ensanchado por delante a 145 m (el «edificio 6» de en.wikipedia
// «Pyramid of the Moon»: 144 m este–oeste) y la plataforma adosada al sur, de 55 × 40 m, frente a la
// Plaza de la Luna, al final de la Calzada. 43 m de alto (en.wikipedia). Cuerpos y adosada (talud-
// tablero, cinco cuerpos de ~3 m) medidos en «Pyramid of the Moon from Pyramid of the Sun,
// Teotihuacan.jpg» (Commons).
//
// El relieve mundial (Terrarium, ~30 m) trae la pirámide del Sol como un bulto de 48 m y la de la
// Luna como uno de 25 m, y bajo El Castillo un hoyo de ~8 m entre la arboleda (la plaza es llana):
// los parches (`patch`) aplanan el suelo alrededor de cada una a un plano ajustado al relieve de
// alrededor (mínimos cuadrados en un anillo, con el mismo muestreo bilineal que HeightSource), y el
// modelo calcula con ese plano dónde queda el suelo respecto al del centro que le da Landmarks.ts.

import { Color, type Material } from 'three'
import { meshOf, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'
import type { TerrainPatch } from '../Runways.ts'

// ---------------------------------------------------------------------------
// Generador común
// ---------------------------------------------------------------------------

type Ring = Array<[number, number]>

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

/**
 * Rectángulo de esquinas redondeadas (radio r) centrado en (ca, cc), semilados ha (a lo largo de a)
 * y hc: `seg` tramos en cada lado recto y `cseg` en cada esquina. Siempre el mismo número de
 * vértices para los mismos seg/cseg (para unir plantas de distinto tamaño con caras).
 */
function roundRect(ca: number, cc: number, ha: number, hc: number, r: number, seg: number, cseg: number): Ring {
  r = Math.max(0.02, Math.min(r, ha - 0.05, hc - 0.05))
  const out: Ring = []
  // esquinas: NE, SE, SO, NO (ángulo desde +a hacia +c)
  const corners: Array<[number, number, number]> = [
    [ha - r, hc - r, 0],
    [-(ha - r), hc - r, Math.PI / 2],
    [-(ha - r), -(hc - r), Math.PI],
    [ha - r, -(hc - r), (3 * Math.PI) / 2],
  ]
  for (let q = 0; q < 4; q++) {
    const [qa, qc, t0] = corners[q]
    for (let k = 0; k <= cseg; k++) {
      const t = t0 + ((k / cseg) * Math.PI) / 2
      out.push([ca + qa + r * Math.cos(t), cc + qc + r * Math.sin(t)])
    }
    // lado recto hasta la esquina siguiente
    const [na, nc, nt] = corners[(q + 1) % 4]
    const ea = ca + qa + r * Math.cos(t0 + Math.PI / 2)
    const ec = cc + qc + r * Math.sin(t0 + Math.PI / 2)
    const sa = ca + na + r * Math.cos(nt)
    const sc = cc + nc + r * Math.sin(nt)
    for (let k = 1; k < seg; k++) out.push([ea + ((sa - ea) * k) / seg, ec + ((sc - ec) * k) / seg])
  }
  return out
}

/** Un cuerpo de la pirámide: talud (cara inclinada) y, si se dice, una faja vertical (tablero o moldura) encima. */
export interface PyramidBody {
  /** alturas de la base y de lo alto del cuerpo (m sobre la base de la pirámide) */
  y0: number
  y1: number
  /** semilados en la base del cuerpo (a lo largo de a y de c) */
  ha: number
  hc: number
  /** lo que entra la cara inclinada de abajo arriba (m, en cada lado) */
  talud: number
  /** faja vertical en lo alto (m de alto) y lo que vuela sobre lo alto del talud (m) */
  band?: number
  bandOut?: number
  /** radio de las esquinas (por defecto el de la pirámide) */
  round?: number
}

export interface PyramidOpts {
  /** centro (a, c) en el modelo */
  a: number
  c: number
  /** altura (modelo) de la base de la pirámide: las `y` de los cuerpos van sobre ella */
  base: number
  bodies: PyramidBody[]
  /** piedra de los taludes, de las fajas y de las terrazas */
  stone: Color
  band?: Color
  tread?: Color
  /** tramos por lado recto (manchas de color y desgaste), tramos por esquina, radio de las esquinas */
  seg?: number
  cseg?: number
  round?: number
  /** cuánto varía el tono de un tramo a otro (−1..1 × esto) y la probabilidad de una mancha oscura */
  mottle?: number
  stains?: number
  /** desgaste: lo que se mueve al azar cada vértice de las plantas (m) */
  rough?: number
  seed?: number
  /** suelo (altura del modelo) bajo (a, c): el primer cuerpo baja siguiendo su talud hasta él */
  foot: (a: number, c: number) => number
}

/** Lo que el generador sabe de la pirámide hecha (para escaleras, tableros y choques). */
export interface PyramidInfo {
  opts: PyramidOpts
  /** distancia del centro a la cara del lado `dir` (0 = +a, π/2 = +c, π = −a, −π/2 = −c) a la altura y (modelo), sin redondeo */
  faceAt(dir: number, y: number): number
}

function sideHalf(b: { ha: number; hc: number }, dir: number): number {
  return Math.abs(Math.cos(dir)) > 0.5 ? b.ha : b.hc
}

/**
 * Pirámide escalonada: cada cuerpo, un talud de planta redondeada que entra `talud` m, con su faja
 * vertical encima (que puede volar `bandOut`) y la terraza arriba. El primer cuerpo baja por su talud
 * hasta el suelo de cada vértice (la base sigue el terreno). Choques: dos cajas por cuerpo.
 */
export function stepPyramid(p: Painter, solids: Solids, o: PyramidOpts): PyramidInfo {
  const seg = o.seg ?? 8
  const cseg = o.cseg ?? 2
  const mottle = o.mottle ?? 0.6
  const stains = o.stains ?? 0.12
  const seed = o.seed ?? 1
  const band = o.band ?? shade(o.stone, -0.4)
  const tread = o.tread ?? shade(o.stone, 0.4)
  const rough = o.rough ?? 0
  const per = 4 * (cseg + seg) // vértices por planta
  const tone = (col: Color, i: number, k: number): Color => {
    const h = hash(seed * 131 + k * 17.3 + Math.floor(i / 2) * 3.7)
    const dark = hash(seed * 71 + k * 5.1 + i * 1.3) < stains ? -2.2 : 0
    return shade(col, (h * 2 - 1) * mottle * 1.6 + dark)
  }
  const ringOf = (ha: number, hc: number, r: number, k: number): Ring => {
    const R = roundRect(o.a, o.c, ha, hc, r, seg, cseg)
    if (rough <= 0) return R
    return R.map(([a, c], i) => {
      const da = a - o.a
      const dc = c - o.c
      const d = Math.hypot(da, dc)
      const j = (hash(seed * 997 + k * 31.7 + i * 7.1) * 2 - 1) * rough
      return [a + (da / d) * j, c + (dc / d) * j] as [number, number]
    })
  }
  const P = p.P
  for (let k = 0; k < o.bodies.length; k++) {
    const b = o.bodies[k]
    const r = b.round ?? o.round ?? 1
    const y0 = o.base + b.y0
    const y1 = o.base + b.y1
    const yt = y1 - (b.band ?? 0)
    const R0 = ringOf(b.ha, b.hc, r, k * 2)
    const R1 = ringOf(b.ha - b.talud, b.hc - b.talud, Math.max(0.05, r - b.talud * 0.3), k * 2 + 1)
    const mid = P(o.a, o.c, (y0 + yt) / 2)
    // talud
    for (let i = 0; i < per; i++) {
      const j = (i + 1) % per
      p.quad(P(R0[i][0], R0[i][1], y0), P(R0[j][0], R0[j][1], y0), P(R1[j][0], R1[j][1], yt), P(R1[i][0], R1[i][1], yt), tone(o.stone, i, k), mid)
    }
    // el primer cuerpo baja por su talud hasta el suelo de cada vértice
    if (k === 0) {
      const F: Array<[number, number, number]> = R0.map(([a, c], i) => {
        const g = Math.min(o.foot(a, c), y0) - 0.8
        const s = (y0 - g) / Math.max(0.1, yt - y0)
        return [a + (a - R1[i][0]) * s, c + (c - R1[i][1]) * s, g]
      })
      const low = P(o.a, o.c, y0 - 5)
      for (let i = 0; i < per; i++) {
        const j = (i + 1) % per
        p.quad(P(F[i][0], F[i][1], F[i][2]), P(F[j][0], F[j][1], F[j][2]), P(R0[j][0], R0[j][1], y0), P(R0[i][0], R0[i][1], y0), tone(o.stone, i, k), low)
      }
    }
    // faja vertical (tablero o moldura) y terraza
    let top = R1
    if ((b.band ?? 0) > 0) {
      const out = b.bandOut ?? 0
      const RB = out !== 0 ? ringOf(b.ha - b.talud + out, b.hc - b.talud + out, Math.max(0.05, r - b.talud * 0.3 + out), k * 2 + 1) : R1
      if (out !== 0) {
        // vuelo: cara de abajo (o de arriba si se mete)
        const ref = P(o.a, o.c, out > 0 ? yt + 1 : yt - 1)
        for (let i = 0; i < per; i++) {
          const j = (i + 1) % per
          p.quad(P(R1[i][0], R1[i][1], yt), P(R1[j][0], R1[j][1], yt), P(RB[j][0], RB[j][1], yt), P(RB[i][0], RB[i][1], yt), band, ref)
        }
      }
      const mb = P(o.a, o.c, (yt + y1) / 2)
      for (let i = 0; i < per; i++) {
        const j = (i + 1) % per
        p.quad(P(RB[i][0], RB[i][1], yt), P(RB[j][0], RB[j][1], yt), P(RB[j][0], RB[j][1], y1), P(RB[i][0], RB[i][1], y1), tone(band, i, k + 50), mb)
      }
      top = RB
    }
    p.cap(top, y1, tread, true)
    // choques: dos cajas por cuerpo (mitad baja y alta del talud)
    for (const f of [0.25, 0.75]) {
      const ya = y0 + (f - 0.25) * (y1 - y0)
      const yb = y0 + (f + 0.25) * (y1 - y0)
      const shrink = b.talud * Math.min(1, f * ((y1 - y0) / Math.max(0.1, yt - y0)))
      solids.obox(o.a, o.c, 0, b.ha - shrink, b.hc - shrink, k === 0 && f === 0.25 ? ya - 30 : ya, yb)
    }
  }
  return {
    opts: o,
    faceAt(dir, y) {
      const yy = y - o.base
      let last = sideHalf(o.bodies[0], dir)
      for (const b of o.bodies) {
        if (yy < b.y0) return last
        const yt = b.y1 - (b.band ?? 0)
        const h0 = sideHalf(b, dir)
        if (yy <= yt) return h0 - (b.talud * (yy - b.y0)) / Math.max(0.1, yt - b.y0)
        if (yy <= b.y1) return h0 - b.talud + (b.bandOut ?? 0)
        last = h0 - b.talud + (b.bandOut ?? 0)
      }
      return last
    },
  }
}

/** Un tramo de escalera: del pie (u0, y0) a la llegada (u1, y1); u = distancia al centro de la pirámide hacia fuera. */
export interface Flight {
  u0: number
  y0: number
  u1: number
  y1: number
  steps: number
}

export interface StairOpts {
  /** centro de la pirámide (a, c) y dirección hacia fuera (radianes desde +a hacia +c) */
  a: number
  c: number
  dir: number
  /** desplazamiento del eje de la escalera a lo ancho (a la derecha de dir) */
  off?: number
  /** ancho total (con las alfardas) y ancho de cada alfarda (0: sin alfardas) */
  width: number
  alfarda: number
  /** lo que sobresale la alfarda sobre la línea de los peldaños (m, en vertical) */
  alfardaH: number
  /** tramos de abajo arriba (entre uno y el siguiente, un descansillo a nivel) */
  flights: Flight[]
  /** hasta dónde llega el macizo por dentro (u) y por debajo (y): oculto dentro de la pirámide */
  back: number
  bottom: number
  stone: Color
  side?: Color
}

/**
 * Escalinata con alfardas: los peldaños, una pieza plana extruida a lo ancho (perfil en diente de
 * sierra), y a cada lado la alfarda (balaustrada lisa paralela a la pendiente). Devuelve el perfil
 * para poner remates (cabezas de serpiente, columnas).
 */
export function stairway(p: Painter, solids: Solids, s: StairOpts): void {
  const off = s.off ?? 0
  const ta = -Math.sin(s.dir)
  const tc = Math.cos(s.dir)
  const oa = s.a + off * ta
  const oc = s.c + off * tc
  const inner = s.width / 2 - s.alfarda
  // Los peldaños no van en diente de sierra: con la sombra del sol (mapa de sombras) tan menudos
  // salían negros y con aguas. Macizo con la rampa de la línea de los peldaños (10 cm por debajo)
  // y, encima, la rampa en franjas: huella clara y tabica algo más oscura, una por peldaño.
  const DROP = 0.1
  const outline: Array<[number, number]> = [[s.back, s.bottom]]
  const f0 = s.flights[0]
  outline.push([f0.u0, s.bottom])
  for (const f of s.flights) {
    outline.push([f.u0, f.y0 - DROP])
    outline.push([f.u1, f.y1 - DROP])
  }
  const fl = s.flights[s.flights.length - 1]
  outline.push([s.back, fl.y1 - DROP])
  // (quita puntos repetidos: un descansillo de largo cero)
  const clean = outline.filter((q, i) => i === 0 || Math.hypot(q[0] - outline[i - 1][0], q[1] - outline[i - 1][1]) > 1e-4)
  p.slab(oa, oc, s.dir, clean, [], -inner, inner, shade(s.stone, -0.8))
  const ua = Math.cos(s.dir)
  const uc = Math.sin(s.dir)
  const W = (u: number, y: number, t: number) => p.P(oa + u * ua + t * ta, oc + u * uc + t * tc, y)
  const tread = shade(s.stone, 0.5)
  const riser = shade(s.stone, -0.9)
  const strip = (uA: number, yA: number, uB: number, yB: number, col: Color) => {
    p.quad(W(uA, yA, -inner), W(uA, yA, inner), W(uB, yB, inner), W(uB, yB, -inner), col, W((uA + uB) / 2, (yA + yB) / 2 - 1, 0))
  }
  for (let fi = 0; fi < s.flights.length; fi++) {
    const f = s.flights[fi]
    for (let k = 0; k < f.steps; k++) {
      const at = (x: number): [number, number] => [f.u0 + (f.u1 - f.u0) * x, f.y0 + (f.y1 - f.y0) * x]
      const [ua0, ya0] = at(k / f.steps)
      const [ua1, ya1] = at((k + 0.45) / f.steps)
      const [ua2, ya2] = at((k + 1) / f.steps)
      strip(ua0, ya0, ua1, ya1, riser)
      strip(ua1, ya1, ua2, ya2, tread)
    }
    // descansillo hasta el tramo siguiente
    const nx = s.flights[fi + 1]
    if (nx && f.u1 - nx.u0 > 0.05) strip(f.u1, f.y1, nx.u0, nx.y0, tread)
  }
  // alfardas
  if (s.alfarda > 0) {
    const al: Array<[number, number]> = [[s.back, s.bottom], [f0.u0, s.bottom]]
    for (const f of s.flights) {
      const rise = (f.y1 - f.y0) / f.steps
      // la línea de las narices de los peldaños, subida alfardaH
      al.push([f.u0, f.y0 + rise + s.alfardaH])
      al.push([f.u1, f.y1 + s.alfardaH])
    }
    al.push([s.back, fl.y1 + s.alfardaH])
    const alc = al.filter((q, i) => i === 0 || Math.hypot(q[0] - al[i - 1][0], q[1] - al[i - 1][1]) > 1e-4)
    const col = s.side ?? shade(s.stone, 0.5)
    p.slab(oa, oc, s.dir, alc, [], inner, s.width / 2, col)
    p.slab(oa, oc, s.dir, alc, [], -s.width / 2, -inner, col)
  }
  // choques: una caja por tramo (en escalones de la mitad)
  for (const f of s.flights) {
    for (const t of [0.25, 0.75]) {
      const u = f.u0 + (f.u1 - f.u0) * t
      const y = f.y0 + (f.y1 - f.y0) * t
      const ua = (u + s.back) / 2
      solids.obox(oa + ua * Math.cos(s.dir), oc + ua * Math.sin(s.dir), s.dir, (u - s.back) / 2, s.width / 2, s.bottom, y)
    }
  }
}

/** Tramos de escalera que suben pegados a los cuerpos de una pirámide, saliendo `proj` m de cada cara (con descansillo en cada terraza). */
export function flightsOver(info: PyramidInfo, dir: number, from: number, proj: number, riser: number): Flight[] {
  const o = info.opts
  const out: Flight[] = []
  for (const b of o.bodies) {
    if (b.y1 <= from + 0.01) continue
    const y0 = o.base + Math.max(b.y0, from)
    const y1 = o.base + b.y1
    const u0 = info.faceAt(dir, y0) + proj
    const u1 = sideHalf(b, dir) - b.talud + (b.bandOut ?? 0) + proj
    out.push({ u0, y0, u1, y1, steps: Math.max(1, Math.round((y1 - y0) / riser)) })
  }
  return out
}

export interface TempleDoor {
  /** cara (0 = +a, 1 = +c, 2 = −a, 3 = −c), ancho y alto del vano */
  side: number
  w: number
  h: number
  /** columnas dentro del vano (anchas `colW`), repartidas a partes iguales */
  cols?: number
  colW?: number
}

export interface TempleOpts {
  a: number
  c: number
  y: number
  ha: number
  hc: number
  /** zócalo, muro (hasta la moldura media), moldura media, friso y cornisa (alturas, m) */
  plinth: number
  wall: number
  medial: number
  frieze: number
  cornice: number
  /** vuelo de las molduras y grueso de los muros */
  out: number
  thick: number
  doors: TempleDoor[]
  stone: Color
  trim?: Color
  dark: Color
}

/** Templo superior: zócalo, muros con puertas (y el cuarto oscuro dentro), moldura media, friso y cornisa. */
export function upperTemple(p: Painter, solids: Solids, t: TempleOpts): void {
  const trim = t.trim ?? shade(t.stone, 0.5)
  const P = p.P
  const ya = t.y + t.plinth
  const yw = ya + t.wall
  // zócalo
  p.box(t.a - t.ha - t.out * 0.6, t.a + t.ha + t.out * 0.6, t.c - t.hc - t.out * 0.6, t.c + t.hc + t.out * 0.6, t.y - 0.3, ya, trim)
  // muros: cuatro piezas con los vanos de las puertas (las de ±a de punta a punta, las de ±c entre ellas)
  const sides: Array<{ a: number; c: number; dir: number; len: number; skip: number }> = [
    { a: t.a + t.ha, c: t.c - t.hc, dir: Math.PI / 2, len: 2 * t.hc, skip: 0 },
    { a: t.a + t.ha - t.thick, c: t.c + t.hc, dir: Math.PI, len: 2 * t.ha - 2 * t.thick, skip: 0 },
    { a: t.a - t.ha, c: t.c + t.hc, dir: -Math.PI / 2, len: 2 * t.hc, skip: 0 },
    { a: t.a - t.ha + t.thick, c: t.c - t.hc, dir: 0, len: 2 * t.ha - 2 * t.thick, skip: 0 },
  ]
  for (let s = 0; s < 4; s++) {
    const w = sides[s]
    const holes: Array<Array<[number, number]>> = []
    const cols: Array<[number, number]> = []
    for (const d of t.doors.filter((d) => d.side === s)) {
      const u0 = w.len / 2 - d.w / 2
      const u1 = w.len / 2 + d.w / 2
      holes.push([[u0, ya], [u1, ya], [u1, ya + d.h], [u0, ya + d.h]])
      const n = d.cols ?? 0
      for (let k = 1; k <= n; k++) cols.push([u0 + (d.w * k) / (n + 1), d.colW ?? 0.8])
    }
    p.slab(w.a, w.c, w.dir, [[0, ya], [w.len, ya], [w.len, yw], [0, yw]], holes, 0, t.thick, t.stone)
    // columnas de los vanos
    const ua = Math.cos(w.dir)
    const uc = Math.sin(w.dir)
    const na = -uc
    const nc = ua
    for (const [u, cw] of cols) {
      const ca = w.a + u * ua + (t.thick / 2) * na
      const cc = w.c + u * uc + (t.thick / 2) * nc
      p.obox(ca, cc, w.dir, cw / 2, t.thick / 2 - 0.05, ya, yw, t.stone, false)
      // basa: la cabeza de serpiente que asoma por delante
      p.obox(ca - 0.45 * na, cc - 0.45 * nc, w.dir, cw / 2 + 0.05, 0.55, ya, ya + 0.55, trim)
    }
  }
  // cuarto oscuro: caras hacia dentro algo delante de las de los muros, suelo y techo
  const ia = t.ha - t.thick - 0.02
  const ic = t.hc - t.thick - 0.02
  const far = (a: number, c: number) => P(t.a + a * 50, t.c + c * 50, (ya + yw) / 2)
  const C = (sa: number, sc: number, y: number) => P(t.a + sa * ia, t.c + sc * ic, y)
  const walls: Array<[number, number, number, number, number, number]> = [
    [1, -1, 1, 1, 1, 0],
    [1, 1, -1, 1, 0, 1],
    [-1, 1, -1, -1, -1, 0],
    [-1, -1, 1, -1, 0, -1],
  ]
  for (const [a0, c0, a1, c1, fa, fc] of walls) p.quad(C(a0, c0, ya + 0.01), C(a1, c1, ya + 0.01), C(a1, c1, yw - 0.01), C(a0, c0, yw - 0.01), t.dark, far(fa, fc))
  p.quad(C(1, 1, ya + 0.01), C(1, -1, ya + 0.01), C(-1, -1, ya + 0.01), C(-1, 1, ya + 0.01), t.dark, P(t.a, t.c, ya - 1))
  p.quad(C(1, 1, yw - 0.01), C(1, -1, yw - 0.01), C(-1, -1, yw - 0.01), C(-1, 1, yw - 0.01), shade(t.dark, -0.5), P(t.a, t.c, yw + 1))
  // moldura media (tres piezas: banda, saliente, banda), friso y cornisa
  const ring = (o: number) => [t.a - t.ha - o, t.a + t.ha + o, t.c - t.hc - o, t.c + t.hc + o] as const
  const bx = (o: number, y0: number, y1: number, col: Color) => {
    const [a0, a1, c0, c1] = ring(o)
    p.box(a0, a1, c0, c1, y0, y1, col)
    // por debajo, la cara que mira al suelo (se ve desde la escalera)
    p.quad(P(a0, c0, y0), P(a1, c0, y0), P(a1, c1, y0), P(a0, c1, y0), shade(col, -0.6), P((a0 + a1) / 2, (c0 + c1) / 2, y0 + 1))
  }
  const m3 = t.medial / 3
  bx(t.out * 0.5, yw, yw + m3, trim)
  bx(t.out, yw + m3, yw + 2 * m3, trim)
  bx(t.out * 0.5, yw + 2 * m3, yw + t.medial, trim)
  const yf = yw + t.medial
  p.box(t.a - t.ha, t.a + t.ha, t.c - t.hc, t.c + t.hc, yf, yf + t.frieze, t.stone)
  const c3 = t.cornice / 3
  bx(t.out * 0.5, yf + t.frieze, yf + t.frieze + c3, trim)
  bx(t.out, yf + t.frieze + c3, yf + t.frieze + t.cornice, trim)
  solids.obox(t.a, t.c, 0, t.ha + t.out, t.hc + t.out, t.y, yf + t.frieze + t.cornice)
}

// ---------------------------------------------------------------------------
// Parches del relieve: plano ajustado alrededor, en ejes girados
// ---------------------------------------------------------------------------

interface FloorPlane {
  lat: number
  lon: number
  /** giro de los ejes (grados al este del norte) */
  rot: number
  /** h = h0 + ga·a + gc·c (a, c en los ejes girados) */
  h0: number
  ga: number
  gc: number
}

const M_LAT = 110574
const mLon = (lat: number) => 111320 * Math.cos((lat * Math.PI) / 180)

/** (lat, lon) → (a, c) en los ejes girados del plano */
function rotLocal(f: FloorPlane, lat: number, lon: number): [number, number] {
  const n = (lat - f.lat) * M_LAT
  const e = (lon - f.lon) * mLon(f.lat)
  const k = (f.rot * Math.PI) / 180
  return [n * Math.cos(k) + e * Math.sin(k), -n * Math.sin(k) + e * Math.cos(k)]
}

const planeAt = (f: FloorPlane, a: number, c: number) => f.h0 + f.ga * a + f.gc * c

/**
 * Aplana el relieve a `f` (solo baja; o también sube si `fill`) dentro de la caja girada
 * [a0, a1] × [c0, c1], con un fundido de `fade` m por fuera.
 */
function floorPatch(key: string, f: FloorPlane, box: [number, number, number, number], fade: number, fill: boolean): TerrainPatch {
  const [a0, a1, c0, c1] = box
  const R = Math.max(Math.abs(a0), Math.abs(a1), Math.abs(c0), Math.abs(c1)) * 1.42 + fade + 5
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return {
    key,
    south: f.lat - R / M_LAT,
    north: f.lat + R / M_LAT,
    west: f.lon - R / mLon(f.lat),
    east: f.lon + R / mLon(f.lat),
    maxCell: 40,
    apply(lat: number, lon: number, h: number): number {
      const [a, c] = rotLocal(f, lat, lon)
      const d = Math.max(a0 - a, a - a1, c0 - c, c - c1, 0)
      if (d >= fade) return h
      const fl = planeAt(f, a, c)
      if (!fill && h <= fl) return h
      const w = smooth(1 - d / fade)
      return h - w * (h - fl)
    },
  }
}

/**
 * Altura del plano en el modelo (respecto al suelo del centro que da Landmarks.ts): el suelo del
 * centro, en absoluto, sale de comparar el plano con el relieve en el mismo anillo con el que se
 * ajustó (el residuo medio del ajuste es cero).
 */
function planeInModel(f: FloorPlane, ground: GroundFn, D: number): (a: number, c: number) => number {
  let sum = 0
  let n = 0
  const N = 10
  for (let s = -N; s < N; s++) {
    const t = (D * s) / N
    for (const [a, c] of [[D, t], [-D, -t], [-t, D], [t, -D]] as Array<[number, number]>) {
      const g = ground(a, c)
      if (g === null) continue
      sum += planeAt(f, a, c) - g
      n++
    }
  }
  const g0 = n > 0 ? sum / n : planeAt(f, 0, 0)
  return (a, c) => planeAt(f, a, c) - g0
}

// ---------------------------------------------------------------------------
// El Castillo (Templo de Kukulkán), Chichén Itzá
// ---------------------------------------------------------------------------

/** centro del contorno de la relación 3370923 */
const K_LAT = 20.6829897
const K_LON = -88.5686415
/** giro de las caras: 24,07° al este del norte (lados del contorno de OSM) */
const K_ROT = 24.07

const K_BASE = 27.7 // semilado de la base (55,4 m)
const K_TOP = 9.9 // semilado de la plataforma alta (19,8 m)
const K_H = 24 // hasta la plataforma
const K_N = 9 // cuerpos
const K_STAIR_W = 11.2 // ancho de cada escalinata con las alfardas (OSM 9,8; Stephens, 1843: 13,7 la norte y 11,3 la oeste)
const K_ALF = 1.25 // ancho de cada alfarda
const K_STAIR_FOOT = 35.7 // pie de las escalinatas (u desde el centro)

// caliza gris clara, blanquecina al sol, con manchas oscuras de líquenes y humedad
const K_STONE = rgb(0xcfcec8)
const K_BAND = rgb(0xdcdbd5)
const K_TREAD = rgb(0xc6c4bc)
const K_STEPS = rgb(0xc4c3bc)
const K_ALFC = rgb(0xe0dfd8)
const K_TEMPLE = rgb(0xd2cec2)
const K_DARK = rgb(0x1d1b18)

/** plano del suelo de la plaza: el del centro (el hoyo que trae el relieve se rellena… hacia abajo: se baja lo de alrededor) */
const K_FLOOR: FloorPlane = { lat: K_LAT, lon: K_LON, rot: K_ROT, h0: 30.26, ga: 0, gc: 0 }

function buildCastillo(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  // el parche deja la plaza a la cota del centro: el suelo no pasa de 0 alrededor
  const foot = (a: number, c: number) => Math.min(ground(a, c) ?? 0, 0)
  // entrada de cada cuerpo: la del último, con su talud (0,58) y su moldura (vuela 0,12), deja la plataforma en K_TOP
  const step = (K_BASE - K_TOP + 0.12) / (K_N - 1 + 0.58)
  const bh = K_H / K_N
  const bodies: PyramidBody[] = []
  for (let k = 0; k < K_N; k++) {
    const h = K_BASE - k * step
    bodies.push({ y0: k * bh, y1: (k + 1) * bh, ha: h, hc: h, talud: step * 0.58, band: 0.42, bandOut: 0.12, round: 0.6 })
  }
  const info = stepPyramid(p, solids, {
    a: 0,
    c: 0,
    base: 0,
    bodies,
    stone: K_STONE,
    band: K_BAND,
    tread: K_TREAD,
    seg: 12,
    cseg: 3,
    mottle: 0.8,
    stains: 0.26,
    seed: 3,
    foot,
  })
  // tableros rehundidos: a cada lado de cada escalera, tres por cuerpo (dos en el de arriba)
  const P = p.P
  for (let k = 0; k < K_N; k++) {
    const b = bodies[k]
    const yt = b.y1 - (b.band ?? 0)
    const n = k === K_N - 1 ? 2 : 3
    for (let s = 0; s < 4; s++) {
      const dir = (s * Math.PI) / 2
      const ua = Math.cos(dir)
      const uc = Math.sin(dir)
      const ta = -uc
      const tc = ua
      const ya = b.y0 + (yt - b.y0) * 0.2
      const yb = b.y0 + (yt - b.y0) * 0.86
      const d = (y: number) => info.faceAt(dir, y) + 0.05
      const t0 = K_STAIR_W / 2 + 0.55
      const t1 = b.ha - (b.round ?? 1) - 0.25 - b.talud
      const gap = 0.5
      const w = (t1 - t0 - gap * (n - 1)) / n
      for (const side of [-1, 1]) {
        for (let q = 0; q < n; q++) {
          const s0 = side * (t0 + q * (w + gap))
          const s1 = side * (t0 + q * (w + gap) + w)
          const V = (t: number, y: number) => P(d(y) * ua + t * ta, d(y) * uc + t * tc, y)
          // rehundido: algo más oscuro que la piedra (la sombra del borde de arriba)
          const col = shade(K_STONE, -2.3 + (hash(k * 13 + s * 5 + q * 2 + side) * 2 - 1) * 0.7)
          p.quad(V(s0, ya), V(s1, ya), V(s1, yb), V(s0, yb), col, P(0, 0, (ya + yb) / 2))
        }
      }
    }
  }
  // las cuatro escalinatas de 91 peldaños
  for (let s = 0; s < 4; s++) {
    const dir = (s * Math.PI) / 2
    stairway(p, solids, {
      a: 0,
      c: 0,
      dir,
      width: K_STAIR_W,
      alfarda: K_ALF,
      alfardaH: 0.75,
      flights: [{ u0: K_STAIR_FOOT, y0: 0, u1: info.faceAt(dir, K_H), y1: K_H, steps: 91 }],
      back: info.faceAt(dir, K_H) - 0.6,
      bottom: Math.min(foot(K_STAIR_FOOT * Math.cos(dir), K_STAIR_FOOT * Math.sin(dir)), 0) - 0.8,
      stone: K_STEPS,
      side: K_ALFC,
    })
  }
  // cabezas de serpiente al pie de las alfardas de la escalera norte (+a)
  for (const side of [-1, 1]) {
    const c = side * (K_STAIR_W / 2 - K_ALF / 2)
    const hw = K_ALF / 2 + 0.12
    const head = shade(K_ALFC, -0.2)
    p.box(K_STAIR_FOOT - 1.2, K_STAIR_FOOT + 0.55, c - hw, c + hw, -0.3, 0.5, head) // mandíbula
    p.box(K_STAIR_FOOT - 1.0, K_STAIR_FOOT + 0.3, c - hw + 0.1, c + hw - 0.1, 0.5, 0.75, K_DARK) // boca
    p.box(K_STAIR_FOOT - 1.4, K_STAIR_FOOT + 0.8, c - hw, c + hw, 0.75, 1.55, head) // cabeza
    p.box(K_STAIR_FOOT - 1.6, K_STAIR_FOOT - 0.4, c - hw - 0.05, c + hw + 0.05, 1.55, 2.05, shade(head, -0.5)) // penacho
    p.box(K_STAIR_FOOT + 0.3, K_STAIR_FOOT + 0.82, c - hw - 0.02, c - hw + 0.25, 1.0, 1.3, K_DARK) // ojos
    p.box(K_STAIR_FOOT + 0.3, K_STAIR_FOOT + 0.82, c + hw - 0.25, c + hw + 0.02, 1.0, 1.3, K_DARK)
    solids.box(K_STAIR_FOOT - 1.6, K_STAIR_FOOT + 0.8, c - hw, c + hw, -0.3, 2.05)
  }
  // templo superior: puerta de tres vanos (dos columnas de serpiente) al norte, una en cada otra cara
  upperTemple(p, solids, {
    a: 0,
    c: 0,
    y: K_H,
    ha: 7.2,
    hc: 7.2,
    plinth: 0.35,
    wall: 2.75,
    medial: 0.6,
    frieze: 1.55,
    cornice: 0.75,
    out: 0.28,
    thick: 1.35,
    doors: [
      { side: 0, w: 6.0, h: 2.35, cols: 2, colW: 0.75 },
      { side: 1, w: 1.5, h: 2.25 },
      { side: 2, w: 1.5, h: 2.25 },
      { side: 3, w: 1.5, h: 2.25 },
    ],
    stone: K_TEMPLE,
    trim: shade(K_TEMPLE, 0.4),
    dark: K_DARK,
  })
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const EL_CASTILLO: LandmarkDef = {
  id: 'el-castillo-chichen',
  lat: K_LAT,
  lon: K_LON,
  yaw: -K_ROT,
  // la pirámide y sus ~40 building:part (alfardas, escalones, cuerpos)
  replaces: 45,
  extent: 60,
  // la plaza llana alrededor: 25 m fuera de los pies de las escaleras y fundido en otros 45 m
  patch: floorPatch('landmark:el-castillo:plaza', K_FLOOR, [-62, 62, -62, 62], 45, false),
  build: buildCastillo,
}

// ---------------------------------------------------------------------------
// Teotihuacán: pirámides del Sol y de la Luna
// ---------------------------------------------------------------------------

/** giro de Teotihuacán: 15,53° al este del norte (lados de la relación 3373254) */
const T_ROT = 15.53

// piedra volcánica (tezontle y basalto) en grises pardos; las terrazas, del polvo del suelo
const T_STONE = rgb(0xaba69c)
const T_BAND = rgb(0x99948b)
const T_TREAD = rgb(0xb9b2a3)
const T_STEPS = rgb(0xa29d93)
const T_ALF = rgb(0xb0aba1)
const T_ADOSADA = rgb(0x9f9a90)

/** centro de la planta de la relación 3373254 (centroide de las cuatro esquinas) */
const S_LAT = 19.6924073
const S_LON = -98.84354085
/** suelo alrededor: plano ajustado al relieve en el anillo de 190 m */
const S_FLOOR: FloorPlane = { lat: S_LAT, lon: S_LON, rot: T_ROT, h0: 2300.16, ga: 0.00799, gc: -0.00376 }

function buildSun(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const floor = planeInModel(S_FLOOR, ground, 190)
  const foot = (a: number, c: number) => Math.min(ground(a, c) ?? floor(a, c), floor(a, c))
  const base = floor(0, 0)
  // cuerpos (a lo largo de a: 220,6 m; de c: 224,9 m)
  const HA = 110.3
  const HC = 112.5
  const spec: Array<[number, number, number, number]> = [
    // y0, y1, entrada desde la base (en cada lado) hasta este cuerpo, talud
    [0, 12, 0, 17],
    [12, 33, 20, 28],
    [33, 49, 51, 14],
    [49, 54, 68, 4.5],
    [54, 65, 75.5, 16],
  ]
  const bodies: PyramidBody[] = spec.map(([y0, y1, inset, talud], k) => ({
    y0,
    y1,
    ha: HA - inset,
    hc: HC - inset,
    talud,
    round: k === 4 ? 9 : 2.5,
  }))
  const info = stepPyramid(p, solids, {
    a: 0,
    c: 0,
    base,
    bodies,
    stone: T_STONE,
    tread: T_TREAD,
    seg: 14,
    cseg: 3,
    mottle: 0.5,
    stains: 0.1,
    rough: 0.9,
    seed: 11,
    foot,
  })
  // plataforma adosada en la cara oeste (−c): cinco cuerpos de talud-tablero hasta 18 m
  const W = -Math.PI / 2
  const adC = -94 // centro de la adosada (c)
  const adH = 24 // semilado a lo largo de c (de −118 a −70: la parte de atrás queda dentro)
  const adA = 38 // semiancho (a): la pieza de 4 m de OSM llega a ±44
  const adBodies: PyramidBody[] = []
  for (let k = 0; k < 5; k++) {
    adBodies.push({ y0: k * 3.6, y1: (k + 1) * 3.6, ha: adA - k * 2.1, hc: adH - k * 2.1, talud: 1.1, band: 1.4, bandOut: 0.25, round: 0.3 })
  }
  const ad = stepPyramid(p, solids, {
    a: 0,
    c: adC,
    base: floor(0, -112),
    bodies: adBodies,
    stone: T_ADOSADA,
    band: shade(T_ADOSADA, -0.3),
    tread: T_TREAD,
    seg: 6,
    cseg: 1,
    mottle: 0.5,
    seed: 12,
    foot,
  })
  const adTop = ad.opts.base + 18
  // escalinata de la adosada (desde la explanada) y la grande, de su plataforma a la cima
  stairway(p, solids, {
    a: 0,
    c: adC,
    dir: W,
    width: 17,
    alfarda: 1.6,
    alfardaH: 0.45,
    // un solo tramo, de la explanada (c = −124, donde acaba el saliente de OSM) a lo alto
    flights: [{ u0: 30, y0: ad.opts.base, u1: ad.faceAt(W, adTop) + 0.3, y1: adTop, steps: 60 }],
    back: adH - 12,
    bottom: Math.min(foot(0, -126), ad.opts.base) - 1,
    stone: T_STEPS,
    side: T_ALF,
  })
  const main = flightsOver(info, W, adTop - base, 1.2, 0.3)
  stairway(p, solids, {
    a: 0,
    c: 0,
    dir: W,
    width: 15,
    alfarda: 1.5,
    alfardaH: 0.4,
    flights: main,
    back: bodies[4].hc - bodies[4].talud - 1,
    bottom: adTop - 2,
    stone: T_STEPS,
    side: T_ALF,
  })
  // los dos macizos que flanquean la escalera sobre la adosada (cara oeste del segundo cuerpo):
  // dos cuerpos de talud, de lo alto de la adosada a ~26 m; por detrás se meten en la pirámide
  for (const side of [-1, 1]) {
    stepPyramid(p, solids, {
      a: side * 15,
      c: -info.faceAt(W, adTop) + 6,
      base: adTop - 1,
      bodies: [
        { y0: 0, y1: 4.5, ha: 6, hc: 12, talud: 0.9, band: 1.6, bandOut: 0.2, round: 0.3 },
        { y0: 4.5, y1: 9, ha: 5, hc: 11, talud: 0.9, band: 1.6, bandOut: 0.2, round: 0.3 },
      ],
      stone: T_ADOSADA,
      band: shade(T_ADOSADA, -0.3),
      tread: T_TREAD,
      seg: 3,
      cseg: 1,
      seed: 13 + side,
      foot: () => adTop - 1,
    })
  }
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/** ¿dentro de la planta del Sol (con la adosada y 6 m de margen)? Ejes girados */
function inSun(lat: number, lon: number): boolean {
  const [a, c] = rotLocal(S_FLOOR, lat, lon)
  return Math.abs(a) < 117 && c > -131 && c < 119
}

/** centro de la caja de la vía 148480246 (la Luna con su adosada) */
const L_LAT = 19.6995785
const L_LON = -98.8439689
/** suelo alrededor: plano ajustado al relieve en el anillo de 150 m */
const L_FLOOR: FloorPlane = { lat: L_LAT, lon: L_LON, rot: T_ROT, h0: 2313.65, ga: 0.01837, gc: -0.00153 }

function buildMoon(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const floor = planeInModel(L_FLOOR, ground, 150)
  const foot = (a: number, c: number) => Math.min(ground(a, c) ?? floor(a, c), floor(a, c))
  const S = Math.PI // la fachada mira al sur (−a), a la Plaza de la Luna
  // cuerpo principal: de a −47,5 a 69,8 y de c −58,9 a 63,7 (vía de OSM)
  const MA = 11.15
  const MC = 2.4
  const base = floor(MA, MC)
  const spec: Array<[number, number, number, number, number]> = [
    // y0, y1, semilado en c, talud, tablero (faja vertical arriba)
    [0, 10, 61.3, 4, 1.6],
    [10, 18, 55.8, 5, 1.5],
    [18, 26.5, 49.3, 6, 1.5],
    [26.5, 33, 41.8, 5, 1.3],
    // la cima: montículo redondeado y gastado (tres tramos de perfil convexo)
    [33, 37.5, 35.3, 5, 0],
    [37.5, 41, 30.3, 6, 0],
    [41, 43, 24.3, 8, 0],
  ]
  const bodies: PyramidBody[] = spec.map(([y0, y1, hc, talud, band], k) => ({
    y0,
    y1,
    ha: hc - 2.65,
    hc,
    talud,
    band,
    bandOut: band > 0 ? 0.3 : 0,
    round: k >= 4 ? 8 + (k - 4) * 2 : 1.5,
  }))
  const info = stepPyramid(p, solids, {
    a: MA,
    c: MC,
    base,
    bodies,
    stone: T_STONE,
    band: T_BAND,
    tread: T_TREAD,
    seg: 10,
    cseg: 3,
    mottle: 0.5,
    stains: 0.1,
    rough: 0.6,
    seed: 21,
    foot,
  })
  // primer cuerpo ensanchado por delante (de c −69,6 a 75,4 y de a −49 a 16,7): dos cuerpos de talud-tablero
  stepPyramid(p, solids, {
    a: -16.15,
    c: 2.9,
    base: floor(-16, 2.9),
    bodies: [
      { y0: 0, y1: 5, ha: 32.85, hc: 72.5, talud: 1.2, band: 2, bandOut: 0.25 },
      { y0: 5, y1: 10, ha: 30.6, hc: 70.2, talud: 1.2, band: 2, bandOut: 0.25 },
    ],
    stone: T_ADOSADA,
    band: shade(T_ADOSADA, -0.3),
    tread: T_TREAD,
    seg: 8,
    cseg: 1,
    round: 0.3,
    seed: 22,
    foot,
  })
  // plataforma adosada al sur (de a −86,5 hacia dentro y de c −24 a 31,4): cinco cuerpos de talud-tablero
  // hasta 17 m; por detrás se mete en el cuerpo principal (su terraza de arriba llega a la cara)
  const AA = -56.5
  const AC = 3.7
  const adBodies: PyramidBody[] = []
  for (let k = 0; k < 5; k++) adBodies.push({ y0: k * 3.4, y1: (k + 1) * 3.4, ha: 30 - k * 2, hc: 27.7 - k * 2, talud: 0.9, band: 1.3, bandOut: 0.22, round: 0.3 })
  const ad = stepPyramid(p, solids, {
    a: AA,
    c: AC,
    base: floor(-75, AC),
    bodies: adBodies,
    stone: T_ADOSADA,
    band: shade(T_ADOSADA, -0.3),
    tread: T_TREAD,
    seg: 6,
    cseg: 1,
    seed: 23,
    foot,
  })
  const adTop = ad.opts.base + 17
  // su escalinata, del pie del saliente de OSM (a −86,6) a lo alto, algo a la izquierda (oeste) del eje
  stairway(p, solids, {
    a: AA,
    c: AC,
    dir: S,
    off: 0.6,
    width: 13.4,
    alfarda: 1.4,
    alfardaH: 0.7,
    flights: [{ u0: 30.1, y0: ad.opts.base, u1: ad.faceAt(S, adTop) + 0.3, y1: adTop, steps: 58 }],
    back: 8,
    bottom: Math.min(foot(-86.6, AC), ad.opts.base) - 1,
    stone: T_STEPS,
    side: T_ALF,
  })
  // la grande: de lo alto de la adosada al pie del montículo de la cima
  const fl = flightsOver(info, S, adTop - base, 1.0, 0.3).filter((f) => f.y0 < base + 33 - 0.1)
  stairway(p, solids, {
    a: MA,
    c: MC,
    dir: S,
    width: 14,
    alfarda: 1.5,
    alfardaH: 0.9,
    flights: fl,
    back: bodies[4].ha - 4,
    // (los tramos acaban en lo alto del cuarto cuerpo, al pie del montículo)
    bottom: adTop - 2,
    // (en la foto, la escalera va hundida entre los macizos y sale oscura)
    stone: shade(T_STEPS, -1.6),
    side: T_ALF,
  })
  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

/** ¿dentro de la planta de la Luna (con la adosada y 5 m de margen)? Ejes girados */
function inMoon(lat: number, lon: number): boolean {
  const [a, c] = rotLocal(L_FLOOR, lat, lon)
  if (a < -92 || a > 75 || c < -75 || c > 81) return false
  // la adosada solo entre c −29 y 36; el resto, de a −54 hacia el norte
  return a > -54 || (c > -29 && c < 36)
}

export const PYRAMID_OF_THE_MOON: LandmarkDef = {
  id: 'piramide-luna',
  lat: L_LAT,
  lon: L_LON,
  yaw: -T_ROT,
  replaces: 0,
  zone: inMoon,
  extent: 120,
  patch: floorPatch('landmark:piramide-luna:plaza', L_FLOOR, [-88, 71, -71, 77], 35, false),
  build: buildMoon,
}

export const PYRAMID_OF_THE_SUN: LandmarkDef = {
  id: 'piramide-sol',
  lat: S_LAT,
  lon: S_LON,
  yaw: -T_ROT,
  replaces: 0,
  zone: inSun,
  extent: 165,
  patch: floorPatch('landmark:piramide-sol:explanada', S_FLOOR, [-112, 112, -126, 114], 45, false),
  build: buildSun,
}
