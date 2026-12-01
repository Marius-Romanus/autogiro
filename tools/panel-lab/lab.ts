// Laboratorio de cabinas (solo desarrollo): carga un aparato con la misma vista del simulador
// (AircraftView + Cockpit: panel, instrumentos vivos, mandos animados) en una escena vacía, para ver su
// cabina sin cargar el mundo. Sirve para comparar el panel con las fotos de referencia y comprobar que
// los instrumentos se leen. http://localhost:<puerto>/tools/panel-lab/?id=mt03&view=eye
//
// Parámetros:
//   id      aparato del catálogo (mt03, ela07…)        floats=1  su versión con flotadores
//   view    eye    desde el ojo del piloto mirando al panel (por defecto)
//           sim    la cámara de cabina del simulador tal como sale (mirando al frente, 72°)
//           front  de frente al panel, perpendicular a su cara (para comparar con una foto frontal)
//           left / right / stick   los mandos de la pared izquierda, la derecha y la palanca
//           ext    por fuera, tres cuartos
//   fov     campo de visión vertical (grados; por defecto 72 en eye/sim, 40 en front)
//   pitch, yaw   giro extra de la cámara (grados)       dist  distancia de la vista front (m)
//   cam=x,y,z & look=x,y,z   cámara a mano, en coordenadas del modelo de three (+X morro, +Y arriba,
//           +Z derecha), relativas al ojo del piloto si rel=1
//   face    número de la cara de panel a la que mira front (0 = principal)
//   state   cruise (por defecto) | ground | off | prerot | climb     night=1  de noche
//   ias, alt, vs, rotor, engine, hdg, fuel, thr, brake, pre, trim, pitchDeg, rollDeg   lecturas a mano
//   hide=stick,…  oculta esos nodos (la palanca tapa el panel en la vista front)
//   pilot=1 deja ver al piloto (en las vistas de cabina se oculta, como en el simulador)

import '../../src/families/index.ts'
import { AmbientLight, Color, DirectionalLight, HemisphereLight, Object3D, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer, SRGBColorSpace, ACESFilmicToneMapping, Euler } from 'three'
import { AircraftView, type AircraftPose, type ViewControls } from '../../src/core/aircraft/AircraftView.ts'
import { airframeById } from '../../src/families/gyro/sim/airframes.ts'
import { aircraftById, aircraftUrl } from '../../src/core/aircraft/catalog.ts'
import { Hud, type HudData } from '../../src/core/hud/Hud.ts'
import { LIGHT_LAYER, OVERLAY_LAYER } from '../../src/core/render/Graphics.ts'

const q = new URLSearchParams(location.search)
const numQ = (k: string, def: number): number => (q.has(k) && isFinite(+q.get(k)!) ? +q.get(k)! : def)
const id = q.get('id') ?? 'mt03'
const viewName = q.get('view') ?? 'eye'
const night = q.get('night') === '1'
const info = document.getElementById('info')!
/** nodos que se ocultan (hide=stick,throttle): para ver el panel sin la palanca delante */
const hidden = (q.get('hide') ?? '').split(',').filter(Boolean)

const canvas = document.getElementById('gl') as HTMLCanvasElement
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.outputColorSpace = SRGBColorSpace
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1
const scene = new Scene()
scene.background = new Color(night ? '#05070c' : '#8fa6bd')
const sun = new DirectionalLight(0xfff4e0, night ? 0.02 : 3.2)
sun.position.set(-3, 6, -2.5)
scene.add(sun)
scene.add(new HemisphereLight(0xbfd4ee, 0x6a6452, night ? 0.03 : 1.1))
scene.add(new AmbientLight(0xffffff, night ? 0.01 : 0.25))

const camera = new PerspectiveCamera(72, 1, 0.02, 200)
camera.layers.enable(LIGHT_LAYER)
camera.layers.enable(OVERLAY_LAYER)

const view = new AircraftView(true)
scene.add(view.root)
const hud = new Hud(document.createElement('canvas'))
const model = aircraftById(id)
const af = airframeById(model.id, q.get('floats') === '1')

// --- estado del vuelo de mentira
const STATES: Record<string, Partial<HudData> & { thr: number; pitch?: number; roll?: number }> = {
  cruise: { iasKmh: 118, altFt: 2460, vsFpm: 80, rotorRpm: 352, engineRpm: 4850, heading: 78, thr: 0.72, pitch: 1.5, roll: -6 },
  climb: { iasKmh: 96, altFt: 1180, vsFpm: 640, rotorRpm: 365, engineRpm: 5650, heading: 262, thr: 1, pitch: 7, roll: 0 },
  ground: { iasKmh: 0, altFt: 2030, vsFpm: 0, rotorRpm: 0, engineRpm: 1750, heading: 78, thr: 0.05, onGround: true, parkBrake: true, rotorBrake: true },
  prerot: { iasKmh: 0, altFt: 2030, vsFpm: 0, rotorRpm: 205, engineRpm: 2400, heading: 78, thr: 0.22, onGround: true, parkBrake: true, prerot: true },
  off: { iasKmh: 0, altFt: 2030, vsFpm: 0, rotorRpm: 0, engineRpm: 0, heading: 78, thr: 0, onGround: true, engineOn: false, parkBrake: true, rotorBrake: true },
}
const st = STATES[q.get('state') ?? 'cruise'] ?? STATES.cruise
const k = af.rpmScale ?? 1
const tachK = af.engine.tach ? (af.engine.tach.red || af.engine.tach.max) / 5800 : 1
const ctl: ViewControls & { trim: number; rotorBrake: boolean; parkBrake: boolean } = {
  pitch: numQ('stickPitch', 0.1),
  roll: numQ('stickRoll', 0),
  yaw: numQ('pedals', 0),
  throttle: numQ('thr', st.thr),
  wheelBrake: numQ('brake', st.parkBrake ? 1 : 0),
  prerotator: q.has('pre') ? q.get('pre') === '1' : st.prerot === true,
  trim: numQ('trim', 0.15),
  rotorBrake: st.rotorBrake === true,
  parkBrake: st.parkBrake === true,
}
const hd: HudData = {
  iasKmh: numQ('ias', st.iasKmh ?? 0),
  altFt: numQ('alt', st.altFt ?? 0),
  vsFpm: numQ('vs', st.vsFpm ?? 0),
  rotorRpm: numQ('rotor', (st.rotorRpm ?? 0) * k),
  engineRpm: numQ('engine', (st.engineRpm ?? 0) * tachK),
  heading: numQ('hdg', st.heading ?? 0),
  slip: numQ('slip', 0.12),
  trim: ctl.trim,
  throttle: ctl.throttle ?? 0,
  g: 1,
  agl: st.onGround ? 0 : 300,
  gsKmh: (st.iasKmh ?? 0) * 0.93,
  windFrom: 250,
  windKt: 6,
  warnings: [],
  fuel: numQ('fuel', 0.68),
  fuelL: numQ('fuel', 0.68) * 70,
  fuelLow: numQ('fuel', 0.68) < 0.15,
  oilLow: false,
  prerot: ctl.prerotator === true,
  rotorBrake: ctl.rotorBrake,
  parkBrake: ctl.parkBrake,
  engineOn: st.engineOn !== false,
  camName: 'Cabina',
  onGround: st.onGround === true,
  stickPitch: ctl.pitch,
  stickRoll: ctl.roll,
  pedals: ctl.yaw ?? 0,
  mouseStick: false,
  wheelThrottle: false,
  beta: 0,
  cockpit: true,
  hint: '',
  rpmScale: af.rpmScale,
  tach: af.engine.tach,
  asi: af.asi,
}
const DEG = Math.PI / 180
const pose: AircraftPose & { omega: Vector3 } = {
  pos: new Vector3(),
  quat: new Quaternion().setFromEuler(new Euler(numQ('rollDeg', st.roll ?? 0) * DEG, 0, numQ('pitchDeg', st.pitch ?? 0) * DEG, 'YZX')),
  vel: new Vector3((hd.iasKmh / 3.6) * 1, 0, 0),
  hubBody: af.hub.clone().sub(af.cg),
  rotor: { omega: (hd.rotorRpm * Math.PI) / 30, rpm: hd.rotorRpm, normal: new Vector3(0, 1, 0) },
  headPitch: (af.head.base * Math.PI) / 180,
  headRoll: 0,
  rudder: 0,
  noseSteer: 0,
  engineRpm: hd.engineRpm,
  onGround: hd.onGround,
  omega: new Vector3(),
}
// el laboratorio enseña la cabina «nivelada»: la actitud solo la ven los instrumentos
const level = new Quaternion()
const poseView = { ...pose, quat: level }
pose.vel.applyQuaternion(pose.quat)

const wind = new Vector3(-2, 0, 1)
const eye = new Vector3()
const tmp = new Vector3()
let ready = false
let frames = 0

function parseVec(s: string | null): Vector3 | null {
  if (!s) return null
  const p = s.split(',').map(Number)
  return p.length === 3 && p.every(isFinite) ? new Vector3(p[0], p[1], p[2]) : null
}

/** Centro y normal (mundo) de la cara de panel n. */
function panelFrame(n: number): { c: Vector3; nrm: Vector3; up: Vector3 } | null {
  const faces: Object3D[] = []
  view.root.traverse((o) => {
    if (/^panel_face/.test(o.name) && typeof o.userData?.layout === 'string') faces.push(o)
  })
  faces.sort((a, b) => a.name.localeCompare(b.name))
  const f = faces[n] ?? faces[0]
  if (!f) {
    // tablero de época: su vacío `vintage_board`
    let vb: Object3D | null = null
    view.root.traverse((o) => {
      if (!vb && /^vintage_board/.test(o.name)) vb = o
    })
    if (!vb) return null
    const b = JSON.parse(((vb as Object3D).userData.board as string) ?? '{}')
    const tl = (b.tilt ?? 0) * DEG
    return { c: (vb as Object3D).getWorldPosition(new Vector3()), nrm: new Vector3(-Math.cos(tl), Math.sin(tl), 0), up: new Vector3(Math.sin(tl), Math.cos(tl), 0) }
  }
  const L = JSON.parse(f.userData.layout as string)
  const tl = L.tilt * DEG
  const up = new Vector3(Math.sin(tl), Math.cos(tl), 0)
  const nrm = new Vector3(-Math.cos(tl), Math.sin(tl), 0)
  const U = new Vector3(0, 0, 1)
  if (L.yaw) for (const a of [up, nrm, U]) a.applyAxisAngle(new Vector3(0, 1, 0), L.yaw * DEG)
  // centro del contorno
  const us = (L.outline as [number, number][]).map((p) => p[0])
  const vs = (L.outline as [number, number][]).map((p) => p[1])
  const cu = (Math.min(...us) + Math.max(...us)) / 2
  const cv = (Math.min(...vs) + Math.max(...vs)) / 2
  const c = f.getWorldPosition(new Vector3()).addScaledVector(U, cu).addScaledVector(up, cv)
  return { c, nrm, up }
}

function placeCamera(): void {
  view.eyeWorld(eye)
  const cockpitView = !['ext'].includes(viewName) && q.get('pilot') !== '1'
  view.setCockpitView(cockpitView)
  const pf = panelFrame(numQ('face', 0))
  let fov = 72
  const cam = parseVec(q.get('cam'))
  const look = parseVec(q.get('look'))
  const rel = q.get('rel') === '1'
  if (cam && look) {
    camera.position.copy(cam)
    if (rel) camera.position.add(eye)
    tmp.copy(look)
    if (rel) tmp.add(eye)
    camera.up.set(0, 1, 0)
    camera.lookAt(tmp)
  } else if (viewName === 'front' && pf) {
    fov = 40
    camera.position.copy(pf.c).addScaledVector(pf.nrm, numQ('dist', 0.62))
    camera.up.copy(pf.up)
    camera.lookAt(pf.c)
  } else if (viewName === 'sim') {
    camera.position.copy(eye)
    camera.up.set(0, 1, 0)
    camera.lookAt(tmp.copy(eye).add(new Vector3(Math.cos(-0.08), Math.sin(-0.08), 0)))
  } else if (viewName === 'left' || viewName === 'right') {
    const s = viewName === 'left' ? -1 : 1
    camera.position.copy(eye).add(new Vector3(-0.05, 0.02, -s * 0.12))
    camera.up.set(0, 1, 0)
    camera.lookAt(tmp.copy(eye).add(new Vector3(0.38, -0.5, s * 0.3)))
    fov = 60
  } else if (viewName === 'stick') {
    camera.position.copy(eye).add(new Vector3(-0.02, 0.0, 0.16))
    camera.up.set(0, 1, 0)
    const stick = view.parts.stick
    if (stick) camera.lookAt(stick.getWorldPosition(tmp).add(new Vector3(0, 0.36, 0)))
    else camera.lookAt(tmp.copy(eye).add(new Vector3(0.3, -0.6, 0)))
    fov = 45
  } else if (viewName === 'ext') {
    camera.position.copy(eye).add(new Vector3(2.6, 0.9, 2.2))
    camera.up.set(0, 1, 0)
    camera.lookAt(eye)
    fov = 45
  } else {
    camera.position.copy(eye)
    camera.up.set(0, 1, 0)
    if (pf) camera.lookAt(pf.c)
    else camera.lookAt(tmp.copy(eye).add(new Vector3(0.8, -0.5, 0)))
  }
  if (q.has('pitch')) camera.rotateX(numQ('pitch', 0) * DEG)
  if (q.has('yaw')) camera.rotateY(-numQ('yaw', 0) * DEG)
  camera.fov = numQ('fov', fov)
  camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
  camera.updateProjectionMatrix()
}

function resize(): void {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
}
window.addEventListener('resize', resize)
resize()

let last = performance.now()
function frame(): void {
  const now = performance.now()
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (view.loaded) {
    view.update(poseView, dt, ctl)
    for (const n of hidden) {
      const o = view.root.getObjectByName(n)
      if (o) o.visible = false
    }
    placeCamera()
    view.cockpit.update(dt, pose, wind, camera.position, hud, hd, true)
    frames++
    if (frames === 40) {
      ready = true
      ;(window as unknown as { __lab: unknown }).__lab = { ready: true, id, view: viewName, hd, ctl }
    }
  }
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}

info.textContent = `${model.name} · ${viewName}${night ? ' · noche' : ''}`
if (q.get('info') === '0') info.style.display = 'none'
void view.load(`/${aircraftUrl(model, q.get('floats') === '1')}`, af, null).then(async () => {
  try {
    await document.fonts.ready
  } catch {
    /* sin red: las letras de respaldo */
  }
  void ready
})
requestAnimationFrame(frame)
