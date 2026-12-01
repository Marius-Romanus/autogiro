// Instrumentos vivos de un panel real: un hueco (`slot`) por instrumento, en el sitio y con el tamaño
// que exporta blender/realpanel.py en `extras.layout.slots` del nodo `panel_face…`.
//
// Todos comparten un lienzo (atlas): cada hueco tiene su celda, con una capa fija (esfera) guardada
// aparte y la viva (agujas, cifras) que solo se repinta cuando cambia su lectura. Se dibujan con cinco
// mallas por panel: esferas (iluminadas por la escena, con un poco de luz propia para leerse de noche),
// pantallas y pilotos (luz propia), biseles, marcos y tornillos.

import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LIGHT_LAYER } from '../../render/Graphics.ts'
import { onLangChange } from '../../i18n.ts'
import type { HudData } from '../../hud/Hud.ts'
import { makeInstrument, PanelModel, type Instrument, type PanelData, type Slot } from './instruments.ts'

/** Marco del panel en coordenadas del modelo (three): origen y ejes U (derecha del piloto), V (arriba), N (hacia él). */
export interface BoardFrame {
  p0: Vector3
  U: Vector3
  V: Vector3
  N: Vector3
}

interface Cell {
  ins: Instrument
  slot: Slot
  x: number
  y: number
  w: number
  h: number
  bg: HTMLCanvasElement
  key: string
  scaleKey: string
}

/** píxeles por metro de las celdas: una esfera de 80 mm = 256 px (el doble de lo que ocupa en 1080p) */
const PX_PER_M = 3200
const MAX_CELL = 720
const GUTTER = 4
const _m = new Matrix4()

export class InstrumentBoard {
  readonly group = new Group()
  private canvas = document.createElement('canvas')
  private ctx: CanvasRenderingContext2D
  private tex: CanvasTexture
  private cells: Cell[] = []
  private model = new PanelModel()
  private disposables: { dispose(): void }[] = []
  private offLang: () => void
  private acc = 1
  private ready = false

  constructor(frame: BoardFrame, slots: Slot[], opt: { turbo?: boolean } = {}) {
    this.group.name = 'instrument_board'
    this.model.turbo = opt.turbo === true
    // --- celdas del atlas (estantes: de más alta a más baja)
    const items: { ins: Instrument; slot: Slot; w: number; h: number }[] = []
    for (const slot of slots) {
      const ins = makeInstrument(slot)
      if (!ins) {
        console.warn(`Panel: instrumento desconocido «${slot.k}»`)
        continue
      }
      const k = Math.min(PX_PER_M, MAX_CELL / Math.max(ins.w, ins.h))
      items.push({ ins, slot, w: Math.max(24, Math.round(ins.w * k)), h: Math.max(16, Math.round(ins.h * k)) })
    }
    const area = items.reduce((a, it) => a + (it.w + GUTTER) * (it.h + GUTTER), 0)
    let W = 512
    while (W < 2048 && (W * W < area * 1.25 || items.some((it) => it.w + GUTTER > W))) W *= 2
    const order = [...items].sort((a, b) => b.h - a.h)
    let x = GUTTER
    let y = GUTTER
    let shelf = 0
    for (const it of order) {
      if (x + it.w + GUTTER > W) {
        x = GUTTER
        y += shelf + GUTTER
        shelf = 0
      }
      const bg = document.createElement('canvas')
      bg.width = it.w
      bg.height = it.h
      this.cells.push({ ins: it.ins, slot: it.slot, x, y, w: it.w, h: it.h, bg, key: '\0', scaleKey: '\0' })
      x += it.w + GUTTER
      shelf = Math.max(shelf, it.h)
    }
    this.canvas.width = W
    this.canvas.height = Math.max(64, y + shelf + GUTTER)
    this.ctx = this.canvas.getContext('2d')!
    this.ctx.fillStyle = '#000'
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    this.tex = new CanvasTexture(this.canvas)
    this.tex.colorSpace = SRGBColorSpace
    this.tex.anisotropy = 8
    this.disposables.push(this.tex)

    // --- materiales
    const dialMat = lit(
      new MeshStandardMaterial({ map: this.tex, emissiveMap: this.tex, emissive: new Color(0xffffff), emissiveIntensity: 0.26, roughness: 0.55, metalness: 0 }),
    )
    // pantallas y pilotos: casi todo luz propia (al sol no se lavan, de noche no deslumbran)
    const glowMat = lit(
      new MeshStandardMaterial({ map: this.tex, color: new Color(0.3, 0.3, 0.3), emissiveMap: this.tex, emissive: new Color(0xffffff), emissiveIntensity: 0.85, roughness: 0.35, metalness: 0 }),
    )
    const bezelMat = lit(new MeshStandardMaterial({ color: new Color('#17181a'), roughness: 0.38, metalness: 0.55, side: DoubleSide }))
    const screwMat = lit(new MeshStandardMaterial({ color: new Color('#9a9da2'), roughness: 0.35, metalness: 0.9 }))
    this.disposables.push(dialMat, glowMat, bezelMat, screwMat)

    // --- geometría
    const dials: BufferGeometry[] = []
    const glows: BufferGeometry[] = []
    const bezels: BufferGeometry[] = []
    const screws: BufferGeometry[] = []
    for (const cell of this.cells) {
      const { ins, slot } = cell
      const lift = typeof slot.lift === 'number' ? slot.lift : 0.0012
      const uvTo = (g: BufferGeometry) => {
        // UV de la malla (0..1, v hacia arriba) → su celda del atlas (lienzo con flipY)
        const uv = g.attributes.uv
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, (cell.x + uv.getX(k) * cell.w) / this.canvas.width, 1 - (cell.y + (1 - uv.getY(k)) * cell.h) / this.canvas.height)
        }
        return g
      }
      const target = ins.glow ? glows : dials
      const bezel = typeof slot.bezel === 'string' ? slot.bezel : ''
      if (ins.round) {
        const r = ins.w / 2
        target.push(uvTo(new CircleGeometry(r, 48)).translate(slot.u, slot.v, lift))
        if (bezel === 'none') continue
        // bisel: aro saliente con su pared interior (da sombra y relieve a la esfera)
        const depth = bezel === 'flat' ? 0.002 : r > 0.02 ? 0.0055 : 0.003
        const lip = bezel === 'flat' ? 0.0015 : Math.max(0.002, r * 0.075)
        bezels.push(new RingGeometry(r * 0.955, r + lip, 48).translate(slot.u, slot.v, lift + depth))
        bezels.push(new CylinderGeometry(r * 0.985, r * 0.985, depth, 40, 1, true).rotateX(Math.PI / 2).translate(slot.u, slot.v, lift + depth / 2))
        bezels.push(new CylinderGeometry(r + lip, r + lip, depth + lift, 40, 1, true).rotateX(Math.PI / 2).translate(slot.u, slot.v, (lift + depth) / 2))
        if (slot.screws !== false && r >= 0.022) {
          // tornillos en las esquinas del cuadrado de fijación (89 mm en los de 80; 47 mm en los de 57)
          const sr = typeof slot.screwR === 'number' ? slot.screwR : r > 0.034 ? r * 1.5 : r * 1.2
          for (const a of [45, 135, 225, 315]) screws.push(screw(slot.u + Math.cos((a * Math.PI) / 180) * sr, slot.v + Math.sin((a * Math.PI) / 180) * sr))
        }
        continue
      }
      target.push(uvTo(new PlaneGeometry(ins.w, ins.h)).translate(slot.u, slot.v, lift))
      if (bezel === 'none') continue
      const fr = typeof slot.frame === 'number' ? slot.frame : Math.min(0.004, Math.max(0.0012, Math.min(ins.w, ins.h) * 0.06))
      const depth = Math.min(0.005, fr * 1.2)
      for (const [du, dv, bw, bh] of [
        [0, ins.h / 2 + fr / 2, ins.w + 2 * fr, fr],
        [0, -ins.h / 2 - fr / 2, ins.w + 2 * fr, fr],
        [-ins.w / 2 - fr / 2, 0, fr, ins.h],
        [ins.w / 2 + fr / 2, 0, fr, ins.h],
      ] as [number, number, number, number][]) {
        bezels.push(new BoxGeometry(bw, bh, depth + lift).translate(slot.u + du, slot.v + dv, (depth + lift) / 2))
      }
    }
    // base del panel: X → derecha del piloto, Y → arriba por el panel, Z → hacia el piloto
    _m.makeBasis(frame.U, frame.V, frame.N)
    this.group.quaternion.setFromRotationMatrix(_m)
    this.group.position.copy(frame.p0)
    for (const [list, mat, shadow] of [
      [dials, dialMat, false],
      [glows, glowMat, false],
      [bezels, bezelMat, true],
      [screws, screwMat, false],
    ] as [BufferGeometry[], Material, boolean][]) {
      if (!list.length) continue
      // (las geometrías de three traen o no índice según el tipo: sin índice todas para poder unirlas)
      const flat = list.map((g) => (g.index ? g.toNonIndexed() : g))
      const geo = mergeGeometries(flat)
      for (const g of [...list, ...flat]) g.dispose()
      if (!geo) continue
      this.disposables.push(geo)
      const m = new Mesh(geo, mat)
      m.layers.set(LIGHT_LAYER)
      m.castShadow = shadow
      m.receiveShadow = true
      this.group.add(m)
    }
    this.offLang = onLangChange(() => this.invalidate())
    // la letra condensada puede llegar después de la primera pintura
    document.fonts?.ready.then(() => this.invalidate()).catch(() => {})
  }

  /** Lecturas del panel (por si otra pieza de la cabina las necesita). */
  get data(): PanelData {
    return this.model.d
  }

  private invalidate(): void {
    for (const c of this.cells) c.scaleKey = '\0'
  }

  /**
   * @param h datos del HUD de este fotograma
   * @param pitch cabeceo y `roll` alabeo del aparato (rad)
   */
  update(dt: number, h: HudData, pitch: number, roll: number, lightsOn: boolean, radio: number): void {
    this.model.step(dt, h, pitch, roll, lightsOn, radio)
    this.acc += dt
    if (this.ready && this.acc < 1 / 20) return
    this.acc = 0
    this.ready = true
    const d = this.model.d
    const c = this.ctx
    let dirty = false
    for (const cell of this.cells) {
      const sk = cell.ins.scaleKey(d)
      if (sk !== cell.scaleKey) {
        cell.scaleKey = sk
        cell.key = '\0'
        const g = cell.bg.getContext('2d')!
        g.setTransform(1, 0, 0, 1, 0, 0)
        g.clearRect(0, 0, cell.w, cell.h)
        g.save()
        cell.ins.paintStatic(g, cell.w, cell.h, d)
        g.restore()
      }
      const key = cell.ins.key(d)
      if (key === cell.key) continue
      cell.key = key
      dirty = true
      c.setTransform(1, 0, 0, 1, cell.x, cell.y)
      c.save()
      c.beginPath()
      c.rect(0, 0, cell.w, cell.h)
      c.clip()
      c.drawImage(cell.bg, 0, 0)
      cell.ins.paint(c, cell.w, cell.h, d)
      c.restore()
    }
    if (dirty) this.tex.needsUpdate = true
  }

  dispose(): void {
    this.offLang()
    this.group.removeFromParent()
    for (const d of this.disposables) d.dispose()
  }
}

function screw(u: number, v: number): BufferGeometry {
  return new CylinderGeometry(0.0019, 0.0021, 0.0014, 10).rotateX(Math.PI / 2).translate(u, v, 0.0007)
}

/** Material iluminado por la escena: escribe alfa 0 (máscara de iluminación, ver Graphics.ts). */
function lit<T extends Material>(mat: T): T {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n\tgl_FragColor.a = 0.0;',
    )
  }
  mat.customProgramCacheKey = () => 'lit-alpha0'
  return mat
}
