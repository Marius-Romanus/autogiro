// Autogiro de prueba de la pantalla de Mandos: el ELA 10 Eclipse del catálogo (su GLB, con sus piezas
// móviles) haciendo lo que mandan los mandos, para ver de un vistazo si cada eje va hacia donde debe.
//
// - La palanca inclina la cabeza y el disco del rotor (así se gobierna un autogiro) y, detrás, el
//   aparato: adelante = morro abajo, atrás = morro arriba, a los lados = alabeo. La palanca de la
//   cabina se mueve igual.
// - Los pedales mueven el timón, los pedales de la cabina y el morro; el gas, la hélice y la palanca
//   de gas; el prerrotador hace girar el rotor y el freno de rotor lo para; las luces se encienden.
// - Quieto mientras no se activa «Probar» (update con null): cambiando opciones, no distrae.
// Va en su propio lienzo WebGL y se descarta al salir de la pantalla (controlsMenu.ts lo crea de nuevo
// al volver; el GLB sale entonces de la caché del navegador).

import {
  ACESFilmicToneMapping,
  Box3,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface PreviewState {
  /** −1…1: + = palanca atrás (morro arriba) */
  pitch: number
  /** −1…1: + = palanca a la derecha */
  roll: number
  /** −1…1: + = pedal derecho */
  yaw: number
  /** 0…1 */
  throttle: number
  prerotator: boolean
  rotorBrake: boolean
  lights: boolean
  engine: boolean
}

const DEG = Math.PI / 180
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)
/** dirección hacia la cámara: detrás, a la izquierda y por encima */
const VIEW_DIR = new Vector3(-6.6, 4.1, -5.0).normalize()
/** luces del modelo (vacíos `lamp_*`, como en aircraft/AircraftLights.ts) */
const LAMP_COLORS: [RegExp, number, 'steady' | 'strobe' | 'beacon'][] = [
  [/^lamp_navL/, 0xff2a1a, 'steady'],
  [/^lamp_navR/, 0x22ff55, 'steady'],
  [/^lamp_tail/, 0xffffff, 'steady'],
  [/^lamp_landing/, 0xfff2c8, 'steady'],
  [/^lamp_strobe/, 0xffffff, 'strobe'],
  [/^lamp_beacon/, 0xff2a1a, 'beacon'],
]

const damp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)
const _q = new Quaternion()
const _q2 = new Quaternion()

interface Spin {
  pivot: Group
  spin: Group
}

/** Mete un nodo en pivote (inclinación) + grupo de giro, como AircraftView.wrapPivot. */
function wrap(node: Object3D): Spin {
  const parent = node.parent!
  const pivot = new Group()
  pivot.position.copy(node.position)
  pivot.quaternion.copy(node.quaternion)
  parent.add(pivot)
  parent.remove(node)
  node.position.set(0, 0, 0)
  node.quaternion.identity()
  const spin = new Group()
  pivot.add(spin)
  spin.add(node)
  return { pivot, spin }
}

export class ControlsPreview {
  readonly canvas: HTMLCanvasElement
  /** px del lienzo tapados a la derecha (los indicadores de la pantalla de Mandos) */
  coverRight = 0
  private renderer: WebGLRenderer | null = null
  private envTex: Texture | null = null
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 200)
  /** gira alrededor del centro de masas (el origen del modelo) */
  private readonly craft = new Group()
  private parts: {
    rotor?: Spin
    head?: Object3D
    headRest?: Quaternion
    prop?: Spin
    rudder?: Object3D
    rudderRest?: Quaternion
    stick?: Object3D
    stickRest?: Quaternion
    pedalL?: Object3D
    pedalR?: Object3D
    pedalRest?: [Quaternion, Quaternion]
    throttle?: Object3D
    throttleRest?: Quaternion
  } = {}
  private rotorBlur: Mesh | null = null
  private propBlur: Mesh | null = null
  private readonly lamps: { m: MeshStandardMaterial; mode: 'steady' | 'strobe' | 'beacon' }[] = []
  private readonly fit = { target: new Vector3(0, 1, 0), w: 4, h: 1.6 }
  private loaded = false
  private disposed = false
  private dirty = true
  private fitKey = -1
  // estado suavizado
  private att = { p: 0, r: 0, y: 0, hp: 0, hr: 0, rud: 0, stp: 0, str: 0, thr: 0 }
  private rotorRpm = 0
  /** (en reposo, las palas cruzadas: hacia la cámara de atrás se verían enormes en primer plano) */
  private rotorAng = Math.PI / 2
  private propSpeed = 0
  private propAng = 0
  private t = 0
  private w = 0
  private h = 0

  constructor(url: string) {
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'cm-canvas'
    this.buildStage()
    new GLTFLoader()
      .loadAsync(url)
      .then((g) => {
        if (this.disposed) return
        this.setup(g.scene)
        this.loaded = true
        this.dirty = true
      })
      .catch((e) => console.warn('Mandos: no se pudo cargar el autogiro de prueba', e))
  }

  private buildStage(): void {
    const s = this.scene
    s.add(new HemisphereLight(0xdfe8ff, 0x3a3326, 0.9))
    const sun = new DirectionalLight(0xffffff, 2.2)
    sun.position.set(-3, 8, -4)
    s.add(sun)
    // suelo de referencia: una rejilla tenue y la sombra
    const grid = new GridHelper(18, 18, 0x5a5a5a, 0x343434)
    ;(grid.material as Material).transparent = true
    ;(grid.material as Material).opacity = 0.5
    s.add(grid)
    const shadow = new Mesh(new CircleGeometry(1, 32), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }))
    shadow.name = 'shadow'
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.005
    s.add(shadow)
    s.add(this.craft)
  }

  private setup(model: Object3D): void {
    // piezas móviles (hijas directas del GLB, como en AircraftView)
    const get = (n: string) => model.getObjectByName(n) ?? undefined
    model.getObjectByName('pilot_rear')?.removeFromParent()
    const p = this.parts
    const rotor = get('rotor')
    const prop = get('prop')
    p.head = get('rotor_head')
    p.rudder = get('rudder')
    p.stick = get('stick')
    p.pedalL = get('pedal_L')
    p.pedalR = get('pedal_R')
    p.throttle = get('throttle')
    p.headRest = p.head?.quaternion.clone()
    p.rudderRest = p.rudder?.quaternion.clone()
    p.stickRest = p.stick?.quaternion.clone()
    p.throttleRest = p.throttle?.quaternion.clone()
    if (p.pedalL && p.pedalR) p.pedalRest = [p.pedalL.quaternion.clone(), p.pedalR.quaternion.clone()]
    // la maneta de freno va montada en la palanca de gas
    const tb = get('throttle_brake')
    if (p.throttle && tb) p.throttle.attach(tb)

    // vidrios: transparentes de verdad y sin tapar lo de detrás
    model.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (/glass/i.test(mat.name) || mat.transparent) {
          mat.transparent = true
          mat.depthWrite = false
          mat.side = DoubleSide
          m.renderOrder = 2
        }
      }
    })
    this.craft.add(model)
    model.updateMatrixWorld(true)

    // encuadre y sombra: por la caja del aparato
    const box = new Box3().setFromObject(model)
    const size = box.getSize(new Vector3())
    box.getCenter(this.fit.target)
    this.fit.w = Math.max(size.x, size.z) * 0.55
    this.fit.h = size.y * 0.8
    // apoyado en la rejilla (y el encuadre algo más alto: el disco del rotor queda por encima)
    this.craft.position.y = -box.min.y
    this.fit.target.y += -box.min.y + size.y * 0.12
    const shadow = this.scene.getObjectByName('shadow')!
    shadow.scale.set(size.x * 0.42, size.x * 0.2, 1)
    shadow.position.x = this.fit.target.x

    // rotor y hélice: pivote + giro, con un disco tenue para cuando giran deprisa
    if (rotor) {
      const r = new Box3().setFromObject(rotor).getSize(new Vector3())
      p.rotor = wrap(rotor)
      this.rotorBlur = this.blurDisc(Math.max(r.x, r.z) / 2, 0xd8dde2)
      this.rotorBlur.rotation.x = -Math.PI / 2
      p.rotor.pivot.add(this.rotorBlur)
    }
    if (prop) {
      const r = new Box3().setFromObject(prop).getSize(new Vector3())
      p.prop = wrap(prop)
      this.propBlur = this.blurDisc(Math.max(r.y, r.z) / 2, 0x9aa0a6)
      this.propBlur.rotation.y = Math.PI / 2
      this.propBlur.position.x = -0.05
      p.prop.pivot.add(this.propBlur)
    }

    // luces: una bolita que se enciende en cada vacío `lamp_*`
    model.traverse((o) => {
      const l = LAMP_COLORS.find(([re]) => re.test(o.name))
      if (!l) return
      const m = new MeshStandardMaterial({ color: 0x111111, emissive: new Color(l[1]), emissiveIntensity: 0, roughness: 0.4 })
      o.add(new Mesh(new SphereGeometry(0.055, 10, 8), m))
      this.lamps.push({ m, mode: l[2] })
    })
  }

  private blurDisc(r: number, color: number): Mesh {
    return new Mesh(new CircleGeometry(r, 48), new MeshBasicMaterial({ color, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }))
  }

  /**
   * Un fotograma. `st` null = quieto en neutro (solo se repinta si hace falta: al cargar, al cambiar de
   * tamaño o al dejar de probar).
   */
  update(dt: number, st: PreviewState | null): void {
    if (!this.ensureRenderer()) return
    if (!st) {
      if (this.dirty) {
        if (this.loaded) this.pose(dt, null)
        this.renderer!.render(this.scene, this.camera)
      }
      this.dirty = false
      return
    }
    this.t += dt
    if (this.loaded) this.pose(dt, st)
    this.renderer!.render(this.scene, this.camera)
    this.dirty = true // al parar, se vuelve a pintar en neutro
  }

  private pose(dt: number, st: PreviewState | null): void {
    const a = this.att
    const p = this.parts
    if (!st) {
      // quieto y en neutro
      Object.assign(a, { p: 0, r: 0, y: 0, hp: 0, hr: 0, rud: 0, stp: 0, str: 0, thr: 0 })
      this.rotorRpm = this.propSpeed = 0
    } else {
      const k = damp(dt, 0.22)
      const kh = damp(dt, 0.07)
      // actitud: tirar = morro arriba, palanca a la derecha = alabeo a la derecha, pedal derecho = morro a la derecha
      a.p += (st.pitch * 12 * DEG - a.p) * k
      a.r += (st.roll * 18 * DEG - a.r) * k
      a.y += (-st.yaw * 20 * DEG - a.y) * k
      a.hp += (st.pitch * 9 * DEG - a.hp) * kh
      a.hr += (st.roll * 9 * DEG - a.hr) * kh
      a.rud += (st.yaw * 25 * DEG - a.rud) * kh
      a.stp += (st.pitch - a.stp) * kh
      a.str += (st.roll - a.str) * kh
      a.thr += (st.throttle - a.thr) * kh
      // rotor: quieto; el prerrotador lo acelera y el freno lo para (y si no, se va parando solo)
      const target = st.rotorBrake ? 0 : st.prerotator ? 1 : 0
      const rate = st.rotorBrake ? 0.7 : st.prerotator ? 0.4 : 0.08
      this.rotorRpm += Math.sign(target - this.rotorRpm) * Math.min(Math.abs(target - this.rotorRpm), rate * dt)
      // hélice: según el gas (parada con el motor parado)
      const ps = st.engine ? 0.18 + 0.82 * st.throttle : 0
      this.propSpeed += (ps - this.propSpeed) * damp(dt, st.engine ? 0.35 : 0.9)
    }
    // (orden: guiñada, cabeceo, alabeo)
    this.craft.rotation.set(a.r, a.y, a.p, 'YZX')
    // cabeza y disco del rotor
    _q.setFromAxisAngle(Z, a.hp)
    _q2.setFromAxisAngle(X, a.hr)
    _q.multiply(_q2)
    if (p.head && p.headRest) p.head.quaternion.copy(p.headRest).multiply(_q)
    if (p.rotor) {
      p.rotor.pivot.quaternion.copy(_q)
      this.rotorAng = (this.rotorAng + this.rotorRpm * 11 * dt) % (Math.PI * 2)
      p.rotor.spin.quaternion.setFromAxisAngle(Y, -this.rotorAng)
    }
    if (this.rotorBlur) (this.rotorBlur.material as MeshBasicMaterial).opacity = Math.max(0, this.rotorRpm - 0.3) * 0.35
    if (p.prop) {
      this.propAng = (this.propAng + this.propSpeed * 32 * dt) % (Math.PI * 2)
      p.prop.spin.quaternion.setFromAxisAngle(X, -this.propAng)
    }
    if (this.propBlur) (this.propBlur.material as MeshBasicMaterial).opacity = Math.max(0, this.propSpeed - 0.3) * 0.5
    // timón, palanca, pedales y gas de la cabina
    if (p.rudder && p.rudderRest) p.rudder.quaternion.copy(p.rudderRest).multiply(_q.setFromAxisAngle(Y, a.rud))
    if (p.stick && p.stickRest) {
      _q.setFromAxisAngle(Z, a.stp * 13 * DEG)
      _q2.setFromAxisAngle(X, a.str * 11 * DEG)
      p.stick.quaternion.copy(p.stickRest).multiply(_q).multiply(_q2)
    }
    if (p.pedalL && p.pedalR && p.pedalRest) {
      const yaw = a.rud / (25 * DEG)
      p.pedalR.quaternion.copy(p.pedalRest[1]).multiply(_q.setFromAxisAngle(Z, -yaw * 14 * DEG))
      p.pedalL.quaternion.copy(p.pedalRest[0]).multiply(_q.setFromAxisAngle(Z, yaw * 14 * DEG))
    }
    if (p.throttle && p.throttleRest) p.throttle.quaternion.copy(p.throttleRest).multiply(_q.setFromAxisAngle(Z, -a.thr * 40 * DEG))
    // luces (destellos dos veces por segundo; la baliza, una)
    const on = st?.lights ?? false
    const ph = this.t % 1
    for (const l of this.lamps) {
      const lit = on && (l.mode === 'steady' || (l.mode === 'strobe' ? ph < 0.07 || (ph > 0.5 && ph < 0.57) : ph < 0.25))
      l.m.emissiveIntensity = lit ? 4 : 0
    }
  }

  /**
   * Cámara de persecución a la distancia justa para que quepa el aparato con su rotor, sea el lienzo
   * ancho o estrecho; lo tapado a la derecha (`coverRight`) no cuenta y el aparato se centra en el resto.
   */
  private frame(w: number, h: number): void {
    const right = this.coverRight
    const free = Math.max(1, w - right)
    const vf = (this.camera.fov * DEG) / 2
    const hf = Math.atan(Math.tan(vf) * (free / h))
    const d = Math.max(this.fit.w / Math.tan(hf), this.fit.h / Math.tan(vf))
    // imagen virtual centrada en el aparato, de la que se pinta la parte de la derecha
    this.camera.aspect = (w + right) / h
    this.camera.setViewOffset(w + right, h, right, 0, w, h)
    this.camera.position.copy(VIEW_DIR).multiplyScalar(d).add(this.fit.target)
    this.camera.lookAt(this.fit.target)
    this.camera.updateProjectionMatrix()
  }

  private ensureRenderer(): boolean {
    if (this.disposed) return false
    const cw = this.canvas.clientWidth
    const ch = this.canvas.clientHeight
    if (cw < 4 || ch < 4) return false
    if (!this.renderer) {
      try {
        this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
      } catch {
        return false
      }
      this.renderer.setClearColor(0x000000, 0)
      this.renderer.toneMapping = ACESFilmicToneMapping
      this.renderer.toneMappingExposure = 1.05
      // reflejos neutros de estudio (la pintura y el vidrio no se ven planos)
      const pm = new PMREMGenerator(this.renderer)
      this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture
      pm.dispose()
      this.scene.environment = this.envTex
      this.scene.environmentIntensity = 0.7
    }
    // (el encuadre se rehace al cambiar el tamaño y cuando llega el modelo)
    const fitKey = this.loaded ? 1 : 0
    if (cw !== this.w || ch !== this.h || fitKey !== this.fitKey) {
      this.w = cw
      this.h = ch
      this.fitKey = fitKey
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      this.renderer.setSize(cw, ch, false)
      this.frame(cw, ch)
      this.dirty = true
    }
    return true
  }

  /** Suelta todo (GPU incluida): la pantalla de Mandos se ha cerrado. */
  dispose(): void {
    this.disposed = true
    this.scene.traverse((o) => {
      const m = o as Mesh
      if (!m.geometry) return
      m.geometry.dispose()
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (!mat) continue
        for (const v of Object.values(mat)) if ((v as Texture | null)?.isTexture) (v as Texture).dispose()
        mat.dispose()
      }
    })
    this.envTex?.dispose()
    this.renderer?.dispose()
    this.renderer?.forceContextLoss()
    this.renderer = null
    this.canvas.remove()
  }
}
