// Mandos: teclado, ratón como palanca y mandos de juego (Gamepad API: joysticks, mandos tipo Xbox).
// Qué tecla o botón hace cada cosa sale de bindings.ts (se cambia en Menú › Mandos); la lectura de
// los mandos de juego, de pads.ts.

import type { Controls } from '../../families/gyro/sim/autogyro.ts'
import { KEY_THROTTLE_RATE, keyPitchRate } from '../../families/gyro/sim/assist.ts'
import type { Settings } from '../config.ts'
import { CTL, initBindings, keyCtls, keysOf, type CtlId, type PressId } from './bindings.ts'
import { readPads } from './pads.ts'

/** Acciones de un toque (teclado, mando o botones de la cabina) y el botón central del ratón. */
export type Action = PressId | 'wheelMode'

/** gas por muesca de rueda en modo gas */
const WHEEL_THROTTLE_STEP = 0.05
/** gas por segundo con un gatillo o botón del mando a fondo */
const PAD_THROTTLE_RATE = 0.6
/** compensador por segundo */
const TRIM_RATE = 0.35
/** píxeles de «arrastre» por segundo al mirar con la seta o un eje (como mover el ratón) */
const LOOK_RATE = 520

/** Lo que Input guarda entre fotogramas (la pantalla de Mandos lo prueba y luego lo deja como estaba). */
export interface InputSnapshot {
  pitch: number
  roll: number
  yaw: number
  throttle: number
  trim: number
  parkBrake: boolean
  keyStick: number
  lever: number
}

export class Input {
  readonly keys = new Set<string>()
  private actions: Action[] = []
  // estado de mandos suavizado
  pitch = 0
  roll = 0
  yaw = 0
  throttle = 0
  trim = 0
  parkBrake = true
  // ratón
  mouseStick = false
  /** con el ratón como palanca, la rueda mueve el gas en vez del zoom (botón central alterna) */
  wheelThrottle = false
  /** posición de la palanca de ratón (−1…1 por eje); normalmente = cursor */
  private mouseX = 0
  private mouseY = 0
  /** posición real del cursor (−1…1) */
  private curX = 0
  private curY = 0
  // vista con ratón (arrastre)
  lookDX = 0
  lookDY = 0
  wheel = 0
  dragging = false
  /** se está mirando con la seta, la cruceta o un eje (la cámara de cabina no vuelve al frente) */
  lookHeld = false
  private dragPx = 0
  private lockAsked = false
  private resync = false
  /** hay entrada activa de cabeceo/alabeo/pedales (para la ayuda de pilotaje) */
  keyPitch = false
  keyRoll = false
  keyYaw = false
  hasJoystick = false
  /** el cabeceo viene de un mando analógico (joystick, mando o ratón) */
  analog = false
  /** posición retenida de la palanca en cabeceo (teclado) */
  keyStick = 0
  private pitchHold = 0
  private lastPitchDir = 0
  /** última posición de la palanca de gas del mando (−1 = sin dato): solo manda cuando se mueve */
  private lever = -1
  /** freno de ruedas pedido ahora (0…1, sin el de parking) */
  brake = 0
  /**
   * Valor 0…1 (o −1…1 en los ejes) de cada mando que se está usando ahora, por teclado o mando de
   * juego. Lo pinta la pantalla de Mandos.
   */
  readonly active = new Map<CtlId, number>()
  /**
   * Pantalla de Mandos abierta: las acciones de un toque no se ejecutan, se le pasan a ella para
   * enseñarlas (menos Esc / el botón de menú, que vuelve atrás).
   */
  test: ((id: CtlId) => void) | null = null
  /**
   * Mandos de realidad virtual (los rellena src/core/vr/Vr.ts mientras dura la sesión; null fuera de
   * ella): palanquitas como las de un mando de consola, gas por velocidad (−1…1), freno y prerrotador.
   */
  xr: { pitch: number; roll: number; yaw: number; throttle: number; brake: number; prerotator: boolean } | null = null

  private settings: Settings
  constructor(settings: Settings, el: HTMLElement) {
    this.settings = settings
    initBindings(settings)
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null
      // (F2 y F3 sí: no escriben nada y el foco suele quedarse en un interruptor del menú)
      if (target?.tagName === 'INPUT' && e.code !== 'F3' && e.code !== 'F2') return
      // Con el desplegable abierto, sus teclas (Esc, flechas, letras) son suyas
      // (con la lista abierta el foco está en la <option>, no en el <select>)
      const sel = target?.closest?.('select')
      if (sel && selectOpen(sel)) return
      const ctls = keyCtls(e.code)
      if (!this.keys.has(e.code)) {
        for (const id of ctls) {
          if (CTL[id].kind !== 'press') continue
          // (Tab, F4: los atiende su módulo; aquí solo se enseñan en la pantalla de Mandos)
          if (this.test && id !== 'pause') this.test(id)
          else if (!CTL[id].ext) this.actions.push(id as PressId)
        }
      }
      this.keys.add(e.code)
      // sin lo que haría el navegador (desplazar la página, volver atrás, F3 «buscar siguiente»…);
      // Tab sigue moviendo el foco por el menú (en vuelo lo para el multijugador)
      if (ctls.length && e.code !== 'Tab' && e.code !== 'Escape') e.preventDefault()
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => {
      this.keys.clear()
      this.endDrag(el)
    })
    el.addEventListener('mousedown', (e) => {
      if (e.button === 0 || e.button === 2) {
        this.dragging = true
        this.dragPx = 0
        this.lockAsked = false
      }
      if (e.button === 1) {
        e.preventDefault() // sin autodesplazamiento del navegador
        if (this.mouseStick) this.actions.push('wheelMode')
      }
    })
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 || e.button === 2) this.endDrag(el)
    })
    // el bloqueo puede llegar después de soltar (clic corto): soltarlo entonces
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === el && !this.dragging) document.exitPointerLock()
    })
    window.addEventListener('mousemove', (e) => {
      const locked = document.pointerLockElement === el
      const x = locked ? this.curX : (e.clientX / window.innerWidth) * 2 - 1
      const y = locked ? this.curY : (e.clientY / window.innerHeight) * 2 - 1
      // primer evento tras un arrastre: el cursor reaparece, no es un movimiento
      const dx = this.resync ? 0 : x - this.curX
      const dy = this.resync ? 0 : y - this.curY
      if (!this.dragging) this.resync = false
      this.curX = x
      this.curY = y
      if (this.dragging) {
        this.lookDX += e.movementX
        this.lookDY += e.movementY
        // Girar la cámara NO mueve la palanca: se queda donde estaba y se oculta
        // el cursor (pointer lock) para que al soltar siga en el mismo sitio.
        if (this.mouseStick) {
          this.dragPx += Math.abs(e.movementX) + Math.abs(e.movementY)
          if (!this.lockAsked && this.dragPx > 4) {
            this.lockAsked = true
            try {
              const p: unknown = el.requestPointerLock()
              if (p instanceof Promise) p.catch(() => {})
            } catch {
              /* sin bloqueo: la palanca recupera el cursor poco a poco (abajo) */
            }
          }
          return
        }
      }
      if (!this.mouseStick) {
        this.mouseX = x
        this.mouseY = y
        return
      }
      // La palanca sigue al cursor; si quedaron desfasados (arrastre sin bloqueo)
      // se van juntando sólo mientras el ratón se mueve, sin saltos.
      this.mouseX = approach(this.mouseX + dx, x, MOUSE_CATCHUP * Math.abs(dx))
      this.mouseY = approach(this.mouseY + dy, y, MOUSE_CATCHUP * Math.abs(dy))
    })
    el.addEventListener('contextmenu', (e) => e.preventDefault())
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        if (this.wheelIsThrottle) {
          // rueda hacia delante = más gas; 5 % por muesca (≈100 px), proporcional en touchpad
          const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1)
          const notches = Math.max(-1, Math.min(1, px / 100))
          this.throttle = Math.max(0, Math.min(1, this.throttle - notches * WHEEL_THROTTLE_STEP))
        } else this.wheel += Math.sign(e.deltaY)
      },
      { passive: false },
    )
    this.mouseStick = settings.mouseStick
  }

  private endDrag(el: HTMLElement): void {
    if (!this.dragging) return
    this.dragging = false
    if (document.pointerLockElement === el) {
      this.resync = true
      document.exitPointerLock()
    }
  }

  /** la rueda del ratón está ahora en modo gas */
  get wheelIsThrottle(): boolean {
    return this.mouseStick && this.wheelThrottle
  }

  /** se mira alrededor (ratón arrastrando, seta o eje): la cámara de cabina no vuelve sola al frente */
  get looking(): boolean {
    return this.dragging || this.lookHeld
  }

  /** Acción pedida desde fuera del teclado (interruptores de la cabina pulsados con el ratón). */
  trigger(a: Action): void {
    this.actions.push(a)
  }

  consumeActions(): Action[] {
    const a = this.actions
    this.actions = []
    return a
  }

  consumeLook(): { dx: number; dy: number; wheel: number } {
    const r = { dx: this.lookDX, dy: this.lookDY, wheel: this.wheel }
    this.lookDX = this.lookDY = this.wheel = 0
    return r
  }

  snapshot(): InputSnapshot {
    const { pitch, roll, yaw, throttle, trim, parkBrake, keyStick, lever } = this
    return { pitch, roll, yaw, throttle, trim, parkBrake, keyStick, lever }
  }

  restore(s: InputSnapshot): void {
    Object.assign(this, s)
    this.lookDX = this.lookDY = this.wheel = 0
  }

  /** ¿Está pulsada alguna tecla de este mando? */
  private keyDown(id: CtlId): boolean {
    for (const c of keysOf(id)) if (this.keys.has(c)) return true
    return false
  }

  /** Actualiza los mandos (dt en s) y los vuelca en `ctl`. */
  update(dt: number, ctl: Controls): void {
    const s = this.settings
    const inv = s.invertPitch ? -1 : 1
    const pf = readPads()
    const act = this.active
    act.clear()
    const kb = (id: CtlId): number => (this.keyDown(id) ? 1 : 0)
    /** valor 0…1 de un mando de mantener: teclado o mando de juego */
    const v = (id: CtlId): number => {
      const x = Math.max(kb(id), pf.hold[id] ?? 0)
      if (x > 0) act.set(id, x)
      return x
    }

    // --- palanca con teclado (o botones del mando): retorno suave al centro ---
    const kp = v('stickBack') - v('stickFwd') // + = tirar (atrás)
    const kr = v('stickRight') - v('stickLeft')
    const ky = v('yawRight') - v('yawLeft')
    const rate = (target: number, cur: number, up: number, down: number) => {
      const r = target !== 0 ? up : down
      const d = target - cur
      return cur + Math.sign(d) * Math.min(Math.abs(d), r * dt)
    }
    // Palanca en cabeceo por teclado: MANTIENE la posición (como una palanca
    // compensada). En un autogiro la posición de palanca fija la velocidad, así
    // que soltar la tecla no debe devolverla al centro. Toques cortos = ajuste
    // fino; mantener pulsado = recorrido rápido (recogida). Inicio = centrar.
    const fine = v('fine') > 0.5 ? 0.4 : 1
    const dir = kp * inv
    const sdir = Math.sign(dir)
    this.pitchHold = sdir !== 0 && sdir === this.lastPitchDir ? this.pitchHold + dt : 0
    this.lastPitchDir = sdir
    this.keyStick = Math.max(-1, Math.min(1, this.keyStick + dir * keyPitchRate(this.pitchHold) * fine * dt))
    if (v('center') > 0.5) this.keyStick = rate(0, this.keyStick, 1.5, 1.5)
    let pitch = this.keyStick
    let roll = rate(kr * fine, this.roll, 1.6, 2.4)
    let yaw = rate(ky, this.yaw, 2.5, 3.0)
    this.keyPitch = dir !== 0
    this.keyRoll = kr !== 0
    this.keyYaw = ky !== 0
    this.analog = false

    // gas
    const kt = kb('throttleUp') - kb('throttleDown')
    const pt = (pf.hold.throttleUp ?? 0) - (pf.hold.throttleDown ?? 0)
    v('throttleUp')
    v('throttleDown')
    this.throttle = Math.max(0, Math.min(1, this.throttle + (kt * KEY_THROTTLE_RATE + pt * PAD_THROTTLE_RATE) * dt))
    // 1…9 y 0: posiciones fijas (si esa tecla no se ha dado a otra cosa)
    for (let i = 0; i <= 9; i++) {
      const c = `Digit${i}`
      if (this.keys.has(c) && !keyCtls(c).length) this.throttle = i === 0 ? 1 : (i - 1) / 9
    }
    // compensador
    this.trim = Math.max(-1, Math.min(1, this.trim + (v('trimUp') - v('trimDown')) * dt * TRIM_RATE))

    // --- ratón como palanca ---
    if (this.mouseStick) {
      const dz = (x: number) => (Math.abs(x) < 0.03 ? 0 : x)
      pitch = Math.max(-1, Math.min(1, dz(this.mouseY) * 1.6 * inv))
      roll = Math.max(-1, Math.min(1, dz(this.mouseX) * 1.6))
      this.analog = true
    }

    // --- ejes de los mandos de juego ---
    this.hasJoystick = pf.count > 0
    const ap = pf.axes.pitch
    if (ap !== undefined) {
      // el stick de un mando tipo Xbox se suma a la posición retenida (que hace de compensador); un
      // joystick manda él (y lo retenido con el teclado queda como un desplazamiento)
      if (!pf.std.pitch || ap) {
        pitch = Math.max(-1, Math.min(1, this.keyStick + (pf.std.pitch ? expo(ap) : ap) * inv))
        this.analog = true
      }
      act.set('pitch', ap)
    }
    const ar = pf.axes.roll
    if (ar !== undefined) {
      if (kr === 0 && (!pf.std.roll || ar)) {
        roll = pf.std.roll ? expo(ar) : ar
        this.analog = true
      }
      act.set('roll', ar)
    }
    const ay = pf.axes.yaw
    if (ay !== undefined) {
      if (ky === 0 && (!pf.std.yaw || ay)) yaw = pf.std.yaw ? expo(ay) : ay
      act.set('yaw', ay)
    }
    // palanca de gas: manda cuando se mueve (si no, el teclado o los gatillos pueden cambiarlo)
    const at = pf.axes.throttle
    if (at !== undefined) {
      if (this.lever < 0 || Math.abs(at - this.lever) > 0.004) {
        this.throttle = at
        this.lever = at
      }
      act.set('throttle', at)
    }
    const ab = pf.axes.brake ?? 0
    if (pf.axes.brake !== undefined) act.set('brake', ab)
    this.brake = Math.max(v('brakes'), ab)

    // mirar alrededor con la seta, la cruceta o un eje
    const lx = Math.max(-1, Math.min(1, (pf.axes.lookX ?? 0) + v('lookRight') - v('lookLeft')))
    const ly = Math.max(-1, Math.min(1, (pf.axes.lookY ?? 0) + v('lookUp') - v('lookDown')))
    if (pf.axes.lookX) act.set('lookX', pf.axes.lookX)
    if (pf.axes.lookY) act.set('lookY', pf.axes.lookY)
    this.lookHeld = lx !== 0 || ly !== 0
    if (!this.test) {
      this.lookDX += lx * LOOK_RATE * dt
      this.lookDY -= ly * LOOK_RATE * dt
    }

    // acciones de un toque desde el mando
    for (const id of pf.edges) {
      if (this.test && id !== 'pause') this.test(id)
      else this.actions.push(id as PressId)
    }
    // (las de un toque pulsadas ahora, para la pantalla de Mandos)
    for (const id of Object.keys(pf.hold) as CtlId[]) if (CTL[id].kind === 'press') act.set(id, pf.hold[id]!)
    for (const c of this.keys) for (const id of keyCtls(c)) if (CTL[id].kind === 'press') act.set(id, 1)
    v('prerotator')
    v('ptt')

    // --- mandos de realidad virtual: igual que el mando de consola ---
    const x = this.xr
    if (x) {
      const dz = (n: number, d = 0.1) => (Math.abs(n) < d ? 0 : (n - Math.sign(n) * d) / (1 - d))
      const p = dz(x.pitch)
      const r = dz(x.roll)
      const y = dz(x.yaw)
      if (p || r) {
        pitch = Math.max(-1, Math.min(1, this.keyStick + expo(p) * inv))
        roll = expo(r)
        this.analog = true
      }
      if (y) yaw = expo(y)
      this.throttle = Math.max(0, Math.min(1, this.throttle + dz(x.throttle, 0.15) * dt * PAD_THROTTLE_RATE))
      if (x.prerotator) ctl.prerotator = true
      this.brake = Math.max(this.brake, x.brake)
    }

    this.pitch = pitch
    this.roll = roll
    this.yaw = yaw

    ctl.pitch = pitch
    ctl.roll = roll
    ctl.yaw = yaw
    ctl.throttle = this.throttle
    ctl.trim = this.trim
    ctl.prerotator = ctl.prerotator || (act.get('prerotator') ?? 0) > 0.5
    ctl.wheelBrake = Math.max(ctl.wheelBrake, this.brake, this.parkBrake ? 1 : 0)
  }
}

/** fracción del movimiento del ratón que se usa para reunir palanca y cursor */
const MOUSE_CATCHUP = 0.4

function approach(v: number, target: number, step: number): number {
  const d = target - v
  return Math.abs(d) <= step ? target : v + Math.sign(d) * step
}

function expo(v: number): number {
  return 0.45 * v + 0.55 * v * v * v
}

/** ¿Está abierto el desplegable de este <select>? (`:open` no existe en navegadores viejos) */
function selectOpen(el: HTMLElement): boolean {
  try {
    return el.matches(':open')
  } catch {
    return false
  }
}
