// Puente Nuevo de Ronda (1751–1793, José Martín de Aldehuela y Juan Antonio Díaz Machuca) sobre
// el Tajo del Guadalevín. El juego lo dibujaba como un puente genérico de pilas lisas; aquí va la
// fábrica de sillares: el gran arco central de medio punto con la antigua cárcel encima (su
// ventana con frontón), los dos arcos laterales que apoyan en el borde de los tajos, las dos pilas
// macizas con sus contrafuertes rematados en cubos de media naranja, el arco bajo por donde pasa
// el río y los estribos escalonados que bajan por las paredes del tajo.
//
// Posición y planta (OpenStreetMap): la calle «Puente Nuevo» (vía 26698947, bridge=yes, layer=1)
// de 36.7404899, −5.1657095 (sur, el barrio antiguo) a 36.740947, −5.1660533 (norte, el
// Mercadillo): 59 m a rumbo 328,8°; la huella de la fábrica (vía 910570368, man_made=bridge,
// bridge:structure=arch) mide 60 × 10 m sobre ese eje.
// Medidas (Wikipedia en español e inglés, «Puente Nuevo (Ronda)»): 98 m de alto sobre el fondo
// del tajo, 66–70 m de largo, tres vanos; el arco central de medio punto, de 14 m de luz, con una
// cámara encima (la cárcel) a la que se entra por la casa del antiguo cuerpo de guardia; debajo,
// sobre una cortadura de 33 m, el arco pequeño del río. Piedra de Ronda (calcarenita ocre).
// Proporciones del alzado sacadas de fotos de Wikimedia Commons («Ronda - Puente Nuevo tall»,
// «Ronda Puente Nuevo and El Tajo gorge», «Puente Nuevo (Ronda) 01»), a escala con la luz central:
// cuerpo central de ~29 m entre los arcos laterales (de ~11 m de luz), arranque del arco central
// a ~21 m bajo la calzada, cornisa del arco bajo a ~46 m.
//
// La calzada la dibuja Bridges.ts (con el tráfico): en el juego queda a 722,9 m (75 m sobre el
// suelo del MDT en el centro) y sube 0,047 m por metro hacia el norte; su eje va ~2,1 m al este de la vía de
// OSM, así que el modelo se centra en la calzada dibujada. La fábrica llega hasta 3 cm bajo ella.
// El MDT recoge el tajo como una V más ancha que la real: las pilas y los estribos bajan hasta su
// suelo (con ground) y los estribos rellenan lo que en la realidad es la roca del borde.

import { Color, type Material } from 'three'
import { archCurve, meshOf, nearPolyline, Painter, rgb, shade, Solids, type GroundFn, type LandmarkDef, type LandmarkModel } from './kit.ts'

/** la calle sobre el puente (OSM, vía 26698947), de sur a norte */
const ROAD: Array<[number, number]> = [
  [36.7404899, -5.1657095],
  [36.740515, -5.1657281],
  [36.740685, -5.1658542],
  [36.740947, -5.1660533],
]
/** y su continuación hacia el sur, la calle Armiñán, que OSM también tiene sobre el puente (vía 197699920) */
const ARMINAN: Array<[number, number]> = [
  [36.7404138, -5.1656949],
  [36.7404541, -5.1657026],
  [36.7404899, -5.1657095],
]
/** centro: mitad de la calle, 2,1 m al este (donde la pone Bridges.ts) */
const CENTRE: [number, number] = [36.7407284, -5.1658612]
/** rumbo del eje (grados, hacia el norte) */
const AXIS = -31.2

// alturas respecto a la calzada en el centro (y = DECK + valor)
// La calzada se mide desde la explanada del norte (plaza de España, 724,0 m en el MDT, llana a
// cualquier resolución): el suelo del centro, en el fondo del tajo, cambia hasta 8 m según el
// detalle del relieve cargado al construir el modelo.
const DECK_BELOW_PLAZA = 1.08 // la calzada en el centro, bajo la explanada (722,92 m)
const DECK_FALLBACK = 75.0 // sobre el suelo del centro, si no hay relieve de la explanada
/** perfil de la calzada de Bridges.ts (medido en el juego): [a, altura respecto al centro] */
const PROFILE: Array<[number, number]> = [
  [-45, -2.07], [-36, -2.07], [-29, -1.63], [-20, -0.95], [0, 0], [20, 0.92], [25, 1.05], [29, 0.92], [40, 0.92],
]
const W = 5.0 // semiancho de la fábrica en lo alto (aceras y pretiles incluidos)
const ROAD_HW = 3.6 // semiancho de la calzada de Bridges.ts
const END = 31.5 // la fábrica llega hasta aquí (encastrada en el borde del tajo)
// por el sur, un macizo bajo la calle Armiñán (que el juego dibuja como puente con su estribo
// de hormigón al final): de a = −31,5 a −39,8 y de c = −10,2 (oeste) a +W
const SOUTH = 39.8
const SOUTH_W = 10.2

const RC = 7 // arco central: radio (luz 14 m)
const SPRING_C = -21 // y su arranque
const BODY = 14.6 // semilargo del cuerpo central (de arco lateral a arco lateral)
const RS = 5.4 // arcos laterales: radio
const SPRING_S = -10
const SILL_S = -16 // fondo de los arcos laterales (cima de los estribos)
const LEDGE = -46 // cornisa sobre el arco del río
const RL = 5 // arco del río: radio (las pilas se acercan 2 m a cada lado)
const SPRING_L = -55
const BUT_A0 = 9.2 // contrafuertes: de a = 9,2 a 14,6 en cada pila
const BUT_P = 2.7 // y salen 2,7 m de la cara

// piedra de Ronda: calcarenita ocre dorada; los estribos, más gastados y oscuros
const STONE = rgb(0xb9ad97)
const STONE_LIGHT = rgb(0xc9bfac)
const STONE_DARK = rgb(0x9f927f)
const ABUT = rgb(0xa89d8a)
const WINDOW = rgb(0x3a2a1e)
const IRON = rgb(0x262422)
const PAVING = rgb(0xb5aea2)

function hash(k: number): number {
  const s = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return s - Math.floor(s)
}

function build(material: Material, ground: GroundFn): LandmarkModel {
  const p = new Painter()
  const solids = new Solids()
  const plaza = [ground(50, -5), ground(55, 0), ground(60, 5)].filter((h): h is number => h !== null)
  const DECK = plaza.length ? plaza.reduce((s, h) => s + h, 0) / plaza.length - DECK_BELOW_PLAZA : DECK_FALLBACK
  const prof = (a: number) => {
    const t = PROFILE
    if (a <= t[0][0]) return t[0][1]
    for (let i = 1; i < t.length; i++) if (a <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (a - t[i - 1][0])) / (t[i][0] - t[i - 1][0])
    return t[t.length - 1][1]
  }
  /** cara de arriba de la fábrica: 5 cm bajo la calzada */
  const top = (a: number) => DECK + prof(a) - 0.05
  const Y = (v: number) => DECK + v
  /** tope de los choques bajo la calzada de a0 a a1 */
  const capTop = (a0: number, a1: number) => DECK + Math.min(prof(a0), prof(a1), prof((a0 + a1) / 2)) - 0.3
  /** borde de arriba (siguiendo el perfil) de a0 a a1, desplazado dy */
  const topEdge = (a0: number, a1: number, dy: number): Array<[number, number]> => {
    const pts: Array<[number, number]> = [[a0, top(a0) + dy]]
    for (const [a] of PROFILE) if (a > a0 + 0.2 && a < a1 - 0.2) pts.push([a, top(a) + dy])
    pts.push([a1, top(a1) + dy])
    return pts
  }
  const g = (a: number, c: number) => ground(a, c) ?? 0
  /**
   * El suelo más bajo bajo un rectángulo, `bury` m enterrado: el relieve que llega aquí (nivel 15)
   * es más grueso que el que se dibuja y en el tajo difiere hasta 15 m, así que se entierra de sobra.
   */
  const gmin = (a0: number, a1: number, c0: number, c1: number, bury = 18) => {
    let m = Infinity
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) m = Math.min(m, g(a0 + ((a1 - a0) * i) / 3, c0 + ((c1 - c0) * j) / 3))
    return m - bury
  }
  /** caja que baja hasta el suelo */
  const footBox = (a0: number, a1: number, c0: number, c1: number, y1: number, col: Color, solid = true) => {
    const y0 = gmin(a0, a1, c0, c1)
    if (y0 >= y1) return
    p.box(a0, a1, c0, c1, y0, y1, col)
    if (solid) solids.box(a0, a1, c0, c1, y0, y1)
  }
  /** caja a ambos lados del eje (a → −a) */
  const both = (f: (s: number) => void) => {
    f(1)
    f(-1)
  }

  // --- alzado: una pieza de ±W de grueso con el hueco del río, el del arco central y los laterales ---
  // fondo siguiendo el suelo (el más bajo en todo el grueso)
  const STEP = 1.5
  // (y nunca por encima de los huecos: bajo el vano central, el arranque del arco del río; bajo
  // los laterales, su umbral; donde el MDT sube más, la fábrica queda enterrada en él)
  const lim = (a: number) => (Math.abs(a) <= RC + 0.5 ? Y(SPRING_L) - 1 : Math.abs(a) <= BODY + 2 * RS + 1 ? Y(SILL_S) - 1 : top(a) - 3)
  const bottom = (a: number) => Math.min(gmin(a - STEP / 2, a + STEP / 2, -W - 1, W + 1), lim(a))
  const outline: Array<[number, number]> = topEdge(-END, END, 0)
  for (let a = END; a > RL + 0.01; a -= STEP) outline.push([a, bottom(a)])
  outline.push([RL, bottom(RL)])
  // arco del río (de derecha a izquierda)
  for (const [u, y] of archCurve(-RL, RL, Y(SPRING_L), RL, 12).reverse()) outline.push([u, y])
  outline.push([-RL, bottom(-RL)])
  for (let a = -RL - STEP; a > -END + 0.01; a -= STEP) outline.push([a, bottom(a)])
  outline.push([-END, bottom(-END)])
  const holes: Array<Array<[number, number]>> = []
  // vano central: de la cornisa del arco bajo al arco de medio punto
  holes.push([[-RC, Y(LEDGE)], [RC, Y(LEDGE)], ...archCurve(-RC, RC, Y(SPRING_C), RC, 16).reverse()])
  // arcos laterales
  for (const s of [1, -1]) {
    const u0 = s > 0 ? BODY : -BODY - 2 * RS
    holes.push([[u0 + 2 * RS, Y(SILL_S)], [u0, Y(SILL_S)], ...archCurve(u0, RS, Y(SPRING_S), RS, 12)])
  }
  p.slab(0, 0, 0, outline, holes, -W, W, STONE)

  // --- coronación: cornisa, aceras y pretiles (siguen la pendiente de la calzada) ---
  const band = (y0: number, y1: number, t0: number, t1: number, col: Color, a0 = -END, a1 = END) =>
    p.slab(0, 0, 0, [...topEdge(a0, a1, y0), ...topEdge(a0, a1, y1).reverse()], [], t0, t1, col)
  band(-1.0, -0.4, -W - 0.35, W + 0.35, STONE_LIGHT) // cornisa
  band(-2.2, -1.9, -W - 0.12, W + 0.12, STONE_LIGHT) // moldura bajo la cornisa
  for (const s of [1, -1]) {
    const [t0, t1] = s > 0 ? [ROAD_HW, W] : [-W, -ROAD_HW]
    band(-0.1, 0.15, t0, t1, PAVING, s > 0 ? -END : -29) // acera (la del oeste, hasta donde tuerce la calle Armiñán)
    const [q0, q1] = s > 0 ? [W - 0.55, W] : [-W, -W + 0.55]
    band(0.1, 1.05, q0, q1, STONE) // pretil
    const [r0, r1] = s > 0 ? [W - 0.62, W + 0.07] : [-W - 0.07, -W + 0.62]
    band(1.05, 1.2, r0, r1, STONE_LIGHT) // albardilla
  }
  // (los choques, bajo la calzada: en ella se puede posar el aparato; los pretiles, aparte)
  for (let a = -END; a < END - 0.01; a += 7) {
    const a1 = Math.min(END, a + 7)
    solids.box(a, a1, -W - 0.4, W + 0.4, Y(-2.2), capTop(a, a1))
    for (const s of [1, -1]) solids.box(a, a1, s > 0 ? W - 0.55 : -W, s > 0 ? W : -W + 0.55, Y(-1), Math.max(top(a), top(a1)) + 1.2)
  }

  // --- macizo del sur, bajo el arranque de la calle Armiñán ---
  {
    const so: Array<[number, number]> = topEdge(-SOUTH, -END, 0)
    for (let a = -END; a > -SOUTH + 0.01; a -= STEP) so.push([a, gmin(a - STEP, a, -SOUTH_W, W)])
    so.push([-SOUTH, gmin(-SOUTH, -SOUTH + STEP, -SOUTH_W, W)])
    p.slab(0, 0, 0, so, [], -SOUTH_W, W, ABUT)
    for (let a = -SOUTH; a < -END - 0.01; a += STEP) solids.box(a, Math.min(-END, a + STEP), -SOUTH_W, W, gmin(a, a + STEP, -SOUTH_W, W), capTop(a, a + STEP))
    // cornisa, pretiles y albardillas al oeste (vuelta hasta el pretil del puente) y al este
    band(-1.0, -0.4, -SOUTH_W - 0.35, -W, STONE_LIGHT, -SOUTH, -END)
    band(-1.0, -0.4, W, W + 0.35, STONE_LIGHT, -SOUTH, -END)
    band(0.1, 1.05, -SOUTH_W, -SOUTH_W + 0.55, STONE, -SOUTH, -END)
    band(1.05, 1.2, -SOUTH_W - 0.07, -SOUTH_W + 0.62, STONE_LIGHT, -SOUTH, -END)
    band(0.1, 1.05, -SOUTH_W, -W, STONE, -END, -END + 0.55)
    band(1.05, 1.2, -SOUTH_W - 0.07, -W, STONE_LIGHT, -END - 0.07, -END + 0.62)
    band(0.1, 1.05, W - 0.55, W, STONE, -SOUTH, -END)
    band(1.05, 1.2, W - 0.62, W + 0.07, STONE_LIGHT, -SOUTH, -END)
    band(-0.1, 0.15, ROAD_HW, W - 0.55, PAVING, -SOUTH, -END)
    for (let a = -SOUTH; a < -END - 0.01; a += 4) {
      const a1 = Math.min(-END, a + 4)
      solids.box(a, a1, -SOUTH_W, -SOUTH_W + 0.55, Y(-3), Math.max(top(a), top(a1)) + 1.2)
      solids.box(a, a1, W - 0.55, W, Y(-3), Math.max(top(a), top(a1)) + 1.2)
    }
  }

  // --- cuerpo central: la cárcel sobre el arco, con su ventana y frontón en cada cara ---
  for (const s of [1, -1]) {
    const f = s * W
    const out = (d: number) => (s > 0 ? [f, f + d] : [f - d, f]) as [number, number]
    // dovelas del arco central y de los laterales (rosca algo saliente)
    const ring = (u0: number, r: number, w: number, spring: number, col: Color) => {
      const outer = archCurve(u0 - w, r + w, spring, r + w, 16)
      const inner = archCurve(u0, r, spring, r, 16).reverse()
      const [t0, t1] = out(0.18)
      p.slab(0, 0, 0, [...outer, ...inner], [], t0, t1, col)
    }
    ring(-RC, RC, 1.3, Y(SPRING_C), STONE_LIGHT)
    ring(BODY, RS, 0.9, Y(SPRING_S), STONE_LIGHT)
    ring(-BODY - 2 * RS, RS, 0.9, Y(SPRING_S), STONE_LIGHT)
    // ventana de la cárcel con su marco y frontón
    {
      const [t0, t1] = out(0.12)
      p.box(-1.25, 1.25, t0, t1, Y(-11.2), Y(-6.3), STONE_LIGHT)
      const [w0, w1] = out(0.16)
      p.box(-0.8, 0.8, w0, w1, Y(-10.7), Y(-6.8), WINDOW)
      const [b0, b1] = out(0.45)
      p.box(-1.6, 1.6, b0, b1, Y(-11.5), Y(-11.2), IRON) // balcón
      const [f0, f1] = out(0.3)
      p.slab(0, 0, 0, [[-1.7, Y(-6.3)], [1.7, Y(-6.3)], [0, Y(-5.0)]], [], f0, f1, STONE_LIGHT)
    }
    // imposta corrida a la altura del arranque de los arcos laterales
    {
      const [t0, t1] = out(0.2)
      for (const [a0, a1] of [[-BODY, BODY], [BODY + 2 * RS, END], [-END, -BODY - 2 * RS]]) p.box(a0, a1, t0, t1, Y(SPRING_S - 0.5), Y(SPRING_S), STONE_LIGHT)
      // pilastras en los extremos, junto a los arcos laterales
      for (const u of [BODY + 2 * RS + 1.1, -BODY - 2 * RS - 1.1]) {
        const [q0, q1] = out(0.3)
        p.box(u - 0.8, u + 0.8, q0, q1, Y(SILL_S), Y(-2.2), shade(STONE, -0.3))
      }
    }
    // impostas del arco central (en la cara de las pilas)
    for (const k of [1, -1]) {
      const [t0, t1] = out(0.35)
      const a0 = k > 0 ? RC - 0.2 : -BUT_A0 - 0.3
      const a1 = k > 0 ? BUT_A0 + 0.3 : -RC + 0.2
      p.box(a0, a1, t0, t1, Y(SPRING_C - 0.7), Y(SPRING_C), STONE_LIGHT)
    }
  }

  // --- pilas: contrafuertes con cubos de media naranja, cornisas y zarpas ---
  both((k) => {
    const A0 = k * BUT_A0
    const A1 = k * BODY
    const [a0, a1] = [Math.min(A0, A1), Math.max(A0, A1)]
    const am = (a0 + a1) / 2
    for (const s of [1, -1]) {
      const f = s * W
      const span = (d: number) => (s > 0 ? [f - 0.5, f + d] : [f - d, f + 0.5]) as [number, number]
      // fuste del contrafuerte, hasta la cornisa de −24
      const [t0, t1] = span(BUT_P)
      footBox(a0, a1, t0, t1, Y(-24), shade(STONE, (hash(k * 3 + s) - 0.5) * 1.2))
      // cornisa
      const [q0, q1] = span(BUT_P + 0.35)
      p.box(a0 - 0.35, a1 + 0.35, q0, q1, Y(-24.6), Y(-24), STONE_LIGHT)
      // cubo semicircular con su media naranja
      const r = (a1 - a0) / 2
      p.lathe(am, f, [[r, Y(-24)], [r, Y(-16)], [r + 0.2, Y(-15.9)], [r + 0.2, Y(-15.6)], [r * 0.92, Y(-15.5)], [r * 0.8, Y(-14.2)], [r * 0.55, Y(-13.2)], [0.25, Y(-12.5)], [0.25, Y(-12.0)], [0, Y(-11.8)]], STONE, 16)
      solids.cyl(am, f, r, Y(-24), Y(-13))
      // zarpas: la pila engorda abajo
      const [z0, z1] = span(BUT_P + 0.8)
      footBox(a0 - 0.6, a1 + 0.4, z0, z1, Y(LEDGE - 0.6), shade(STONE, -0.35))
      const [y0, y1] = span(BUT_P + 1.6)
      footBox(a0 - 1.2, a1 + 0.8, y0, y1, Y(-60), shade(STONE, -0.55))
    }
    // cuerpo bajo de la pila, más grueso que la fábrica de arriba, del arco del río al contrafuerte
    const [b0, b1] = k > 0 ? [RL, BODY] : [-BODY, -RL]
    footBox(b0, b1, -W - 1.0, W + 1.0, Y(LEDGE), STONE)
    p.box(b0 - (k < 0 ? 0.4 : 0), b1 + (k > 0 ? 0.4 : 0), -W - 1.4, W + 1.4, Y(LEDGE - 0.6), Y(LEDGE + 0.1), STONE_LIGHT)
    // jamba del vano grande hasta la cornisa: la pila de arriba (para los choques)
    solids.box(Math.min(k * RC, k * BODY), Math.max(k * RC, k * BODY), -W, W, gmin(Math.min(k * RC, k * BODY), Math.max(k * RC, k * BODY), -W, W), Y(SPRING_C + RC - 0.5))
  })
  // tímpano del arco del río: hasta la cornisa, con su rosca
  for (const s of [1, -1]) {
    const f = s * (W + 1.0)
    const outer = archCurve(-RL - 0.8, RL + 0.8, Y(SPRING_L), RL + 0.8, 14)
    const inner = archCurve(-RL, RL, Y(SPRING_L), RL, 14).reverse()
    p.slab(0, 0, 0, [...outer, ...inner], [], s > 0 ? f - 0.2 : f, s > 0 ? f : f + 0.2, STONE_LIGHT)
  }
  p.slab(0, 0, 0, [[-RL - 0.01, Y(SPRING_L)], ...archCurve(-RL, RL, Y(SPRING_L), RL, 14), [RL + 0.01, Y(SPRING_L)], [RL + 0.01, Y(LEDGE)], [-RL - 0.01, Y(LEDGE)]], [], -W - 1.0, W + 1.0, STONE)
  solids.box(-RC, RC, -W - 1, W + 1, Y(SPRING_L + RL * 0.75), Y(LEDGE))
  both((k) => {
    const [a0, a1] = k > 0 ? [RL, RC] : [-RC, -RL]
    solids.box(a0, a1, -W - 1, W + 1, gmin(a0, a1, -W, W), Y(LEDGE))
  })

  // --- estribos escalonados bajo los arcos laterales, hasta el suelo del tajo ---
  for (let a = BODY; a < END - 0.01; a += STEP) {
    for (const k of [1, -1]) {
      const a0 = k > 0 ? a : -Math.min(END, a + STEP)
      const a1 = k > 0 ? Math.min(END, a + STEP) : -a
      const tone = shade(ABUT, (hash(a * 7 + k) - 0.5) * 0.8)
      footBox(a0, a1, -W - 0.6, W + 0.6, Y(-26), tone)
      footBox(a0, a1, -W - 1.4, W + 1.4, Y(-38), shade(tone, -0.3))
      footBox(a0, a1, -W - 2.2, W + 2.2, Y(-52), shade(tone, -0.5))
      // macizo de arriba (bajo el umbral de los arcos laterales)
      solids.box(a0, a1, -W, W, gmin(a0, a1, -W, W), Y(SILL_S))
    }
  }
  // remate de cada escalón: una albardilla clara
  for (const [y, w] of [[-26, 0.6], [-38, 1.4], [-52, 2.2]] as Array<[number, number]>) {
    for (const k of [1, -1]) {
      const a0 = k > 0 ? BODY : -END
      const a1 = k > 0 ? END : -BODY
      let any = false
      for (let a = a0; a <= a1; a += STEP) if (gmin(a, a + 0.1, -W - w, W + w, 0) < Y(y) - 0.4) any = true
      if (!any) continue
      for (const s of [1, -1]) {
        const f = s * (W + w)
        p.box(a0, a1, s > 0 ? f - 0.3 : f, s > 0 ? f + 0.12 : f + 0.3, Y(y) - 0.35, Y(y) + 0.02, STONE_LIGHT)
      }
    }
  }

  // --- choques del cuerpo alto: sobre el arco central, sobre los laterales y los extremos ---
  solids.box(-BODY, BODY, -W, W, Y(SPRING_C + RC - 0.6), capTop(-BODY, BODY))
  for (let i = 0; i < 6; i++) {
    // el intradós del arco central, a escalones (cada uno con el hueco a media altura)
    const y = SPRING_C + (RC * i) / 6
    const half = Math.sqrt(RC * RC - (RC * (i + 0.5) / 6) ** 2)
    both((k) => solids.box(k > 0 ? half : -RC - 0.01, k > 0 ? RC + 0.01 : -half, -W, W, Y(y), Y(y + RC / 6)))
  }
  both((k) => {
    const [s0, s1] = k > 0 ? [BODY, BODY + 2 * RS] : [-BODY - 2 * RS, -BODY]
    solids.box(s0, s1, -W, W, Y(SPRING_S + RS * 0.6), capTop(s0, s1))
    const [e0, e1] = k > 0 ? [BODY + 2 * RS, END] : [-END, -BODY - 2 * RS]
    solids.box(e0, e1, -W, W, gmin(e0, e1, -W, W), capTop(e0, e1))
  })

  // --- farolas de hierro sobre los pretiles ---
  for (const a of [-24, -12, 0, 12, 24]) {
    for (const s of [1, -1]) {
      const c = s * (W - 0.28)
      const y0 = top(a) + 1.2
      p.beam([a, c, y0], [a, c, y0 + 3.4], 0.14, 0.14, IRON)
      p.beam([a, c, y0 + 3.4], [a, c - s * 0.5, y0 + 3.6], 0.08, 0.08, IRON)
      p.box(a - 0.2, a + 0.2, c - s * 0.5 - 0.2, c - s * 0.5 + 0.2, y0 + 3.0, y0 + 3.55, IRON)
    }
  }
  // rejas de forja sobre el arco central (los dos paños del mirador): barrotes y pasamanos
  for (const s of [1, -1]) {
    const c = s * (W - 0.28)
    for (let a = -3.5; a <= 3.51; a += 0.5) {
      const h = 2.2 + 0.4 * (1 - Math.abs(a) / 3.5)
      p.beam([a, c, top(a) + 1.15], [a, c, top(a) + h], 0.05, 0.05, IRON)
    }
    p.beam([-3.5, c, top(-3.5) + 2.2], [3.5, c, top(3.5) + 2.2], 0.07, 0.07, IRON)
    p.beam([-3.5, c, top(-3.5) + 1.6], [3.5, c, top(3.5) + 1.6], 0.05, 0.05, IRON)
  }

  return { object: meshOf(p, material), inside: (x, y, z) => solids.inside(x, y, z) }
}

export const RONDA_BRIDGE: LandmarkDef = {
  id: 'puente-nuevo-ronda',
  lat: CENTRE[0],
  lon: CENTRE[1],
  // el eje del modelo (a) a lo largo del puente, hacia el norte del Mercadillo
  yaw: -AXIS,
  replaces: 0,
  // la huella de OSM (10 m de ancho) y la calzada, con la estructura genérica de Bridges.ts
  zone: nearPolyline([...ARMINAN.slice(0, 2), ...ROAD], 6.5),
  replacesBridge: true,
  extent: 60,
  build,
}
