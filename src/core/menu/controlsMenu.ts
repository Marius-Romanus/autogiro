// Menú › Mandos: todas las teclas y los botones, ejes y setas de los mandos de juego, cambiables, con
// un panel en vivo de cada mando conectado (qué eje se mueve, qué botón se pulsa y qué hace) y un
// autogiro de prueba que hace lo que mandan los mandos (controlsPreview.ts).
//
// - Asignar: clic en una tecla o en el hueco del mando y pulsar la tecla, el botón o mover el eje. En
//   los ejes se pide el sentido («tira de la palanca», «a la derecha»), así que la inversión sale sola;
//   aun así cada eje tiene su «Invertir». Lo que ya tenía esa tecla o ese botón lo pierde (y se avisa).
// - «Configurar paso a paso»: la misma captura, encadenada para los mandos principales. Vale para un
//   joystick que el navegador no conoce (sin mapping 'standard': los botones son números sin nombre).
// - Mientras la pantalla está abierta, Input sigue leyendo los mandos (para la prueba) pero las
//   acciones de un toque no hacen nada: se enseñan aquí. Al salir, Input vuelve a como estaba.
// - También rehace la ayuda (tecla H) con las teclas y botones de verdad.
// Las asignaciones viven en input/bindings.ts; la lectura de los mandos, en input/pads.ts.

import './controls.css'
import './controlsText.ts'
import { applyI18n, has, onLangChange, t } from '../i18n.ts'
import type { Input, InputSnapshot } from '../input/Input.ts'
import type { Settings } from '../config.ts'
import { defaultControls } from '../../families/gyro/sim/autogyro.ts'
import {
  CONTROLS,
  CTL,
  GROUPS,
  MAX_KEYS,
  axisName,
  bindingsVersion,
  buttonName,
  hatArrow,
  hatDir,
  hatName,
  isAxis,
  isHatRest,
  keyLabel,
  keysCustomized,
  keysOf,
  onBindingsChange,
  padCustomized,
  padMap,
  padName,
  removeKey,
  resetKeys,
  resetPad,
  setKey,
  setPadSrc,
  srcLabel,
  type CtlId,
  type PadMap,
  type Src,
} from '../input/bindings.ts'
import { axisBase, axisSeen, connectedPads } from '../input/pads.ts'
import { ControlsPreview } from './controlsPreview.ts'
import { aircraftById } from '../aircraft/catalog.ts'

export interface ControlsHooks {
  input: Input
  settings: Settings
  /** guarda los ajustes (invertir cabeceo, ratón como palanca) */
  save(): void
}

/** mandos que pide «Configurar paso a paso», en este orden */
const WIZARD: CtlId[] = ['pitch', 'roll', 'yaw', 'throttle', 'brakes', 'prerotator', 'parkBrake', 'camera', 'ptt']
/** cuánto dura la captura antes de rendirse (ms) */
const CAPTURE_MS = 12000
/** lo que dura el letrero de una acción en la prueba (s) */
const FLASH_S = 1.6

let hooks: ControlsHooks
let menu: HTMLElement
let root: HTMLElement
let bar: HTMLElement
let table: HTMLElement
let devBox: HTMLElement
/** autogiro de prueba: existe solo mientras la pantalla está abierta */
let preview: ControlsPreview | null = null
let stage: HTMLElement
let tryBox: HTMLInputElement
/** «Probar»: el autogiro, los indicadores y los letreros siguen a los mandos (apagado al entrar) */
let trying = false
let badges: HTMLElement
let flash: HTMLElement
let readout: HTMLElement
let ind: { dot: HTMLElement; ped: HTMLElement; gas: HTMLElement; gasV: HTMLElement; brake: HTMLElement; trim: HTMLElement }

/** fila «Mandos» en Ajustes › Pilotaje */
let linkRow: HTMLElement | null = null
let open = false
let raf = 0
let lastT = 0
let snap: InputSnapshot | null = null
const pvCtl = defaultControls()
/** lo que la prueba lleva por su cuenta (en vuelo lo llevan main.ts y el modelo) */
const local = { park: true, rotorBrake: false, lights: false, engine: true }
let flashLeft = 0
let sig = ''

interface RowView {
  el: HTMLElement
  live: HTMLElement | null
  on: boolean
}
const rows = new Map<CtlId, RowView>()

interface DevView {
  el: HTMLElement
  axes: ({ row: HTMLElement; bar: HTMLElement | null; val: HTMLElement | null; rose: HTMLElement | null; still: boolean } | null)[]
  btns: HTMLElement[]
  last: HTMLElement
  prevAx: number[]
  prevBtn: boolean[]
}
const devViews = new Map<string, DevView>()

interface Snapshot {
  axes: number[]
  btn: boolean[]
}
interface Capture {
  id: CtlId
  mode: 'key' | 'pad'
  slot: number
  until: number
  /** estado de los mandos al empezar este paso */
  base: Map<string, Snapshot>
  /** reposo (al empezar el asistente, o este paso si va suelto) */
  rest: Map<string, Snapshot>
}
let cap: Capture | null = null
let wizard: { i: number; rest: Map<string, Snapshot>; wait: number } | null = null
let note = ''
let noteUntil = 0

const $ = <T extends HTMLElement = HTMLElement>(sel: string, from: ParentNode = root) => from.querySelector(sel) as T
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const padKey = (gp: Gamepad) => `${gp.index}|${gp.id}`
const name = (id: CtlId) => t(`ctl.${id}`)

// La captura de teclas va la primera de todas (en la fase de captura de window y registrada al cargar
// el módulo, antes que la repetición, el multijugador, la radio o Input): la tecla no hace nada más.
if (typeof window !== 'undefined')
  window.addEventListener(
    'keydown',
    (e) => {
      if (!cap) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.repeat) return
      if (e.code === 'Escape') {
        cancel()
        return
      }
      if (cap.mode !== 'key') return
      const id = cap.id
      const lost = setKey(id, cap.slot, e.code)
      done(lost, keyLabel(e.code))
    },
    true,
  )

export function setupControlsMenu(h: ControlsHooks): void {
  hooks = h
  menu = document.getElementById('menu')!
  const body = menu.querySelector('.m-body')!
  root = document.createElement('div')
  root.className = 'm-controls'
  root.innerHTML = `
    <div class="cm-main">
      <div class="cm-bar"></div>
      <div class="cm-table"></div>
    </div>
    <aside class="cm-side">
      <section class="cm-box cm-pv">
        <h3><span data-t="ctl.preview"></span><label class="cm-try"><span data-t="ctl.try"></span><span class="m-sw"><input type="checkbox" class="cm-try-in" /><i></i></span></label></h3>
        <div class="cm-stage">
          <div class="cm-off" data-t="ctl.tryHint"></div>
          <div class="cm-badges"></div>
          <div class="cm-flash"></div>
          <div class="cm-ind">
            <span class="cm-l" data-t="pv.stick"></span>
            <div class="cm-stick"><i></i></div>
            <span class="cm-l" data-t="pv.pedals"></span>
            <div class="cm-hbar cm-ped"><i></i></div>
            <div class="cm-vbars">
              <div class="cm-vbar cm-gas"><i></i></div>
              <div class="cm-vbar cm-brk"><i></i></div>
              <div class="cm-vbar cm-trim"><i></i></div>
              <span class="cm-l cm-l-gas"></span>
              <span class="cm-l" data-t="pv.brakeBar"></span>
              <span class="cm-l" data-t="pv.trimShort"></span>
            </div>
          </div>
        </div>
        <div class="cm-readout"></div>
      </section>
      <section class="cm-box cm-devs">
        <h3><span data-t="ctl.devices"></span><button type="button" class="cm-btn" data-act="wizard" data-t="ctl.wizard"></button></h3>
        <p class="cm-hint" data-t="ctl.wizardD"></p>
        <div class="cm-devlist"></div>
      </section>
      <section class="cm-box cm-kbm">
        <h3><span data-t="ctl.kbMouse"></span><button type="button" class="cm-btn" data-act="resetKeys" data-t="ctl.resetKeys"></button></h3>
        <div class="cm-kbm-rows"></div>
        <p class="cm-hint" data-t="ctl.mouseLook"></p>
      </section>
    </aside>`
  body.append(root)
  bar = $('.cm-bar')
  table = $('.cm-table')
  devBox = $('.cm-devlist')
  badges = $('.cm-badges')
  flash = $('.cm-flash')
  readout = $('.cm-readout')
  ind = {
    dot: $('.cm-stick i'),
    ped: $('.cm-ped i'),
    gas: $('.cm-gas i'),
    gasV: $('.cm-l-gas'),
    brake: $('.cm-brk i'),
    trim: $('.cm-trim i'),
  }
  stage = $('.cm-stage')
  tryBox = $<HTMLInputElement>('.cm-try-in')
  tryBox.addEventListener('change', () => setTrying(tryBox.checked))

  // «Invertir cabeceo» y «Ratón como palanca» se vienen de Ajustes › Pilotaje (con sus manejadores)
  const kbm = $('.cm-kbm-rows')
  const pilot = document.getElementById('invertPitch')?.closest('.m-group')
  for (const id of ['invertPitch', 'mouseStick']) {
    const row = document.getElementById(id)?.closest('.m-row')
    if (row) kbm.append(row)
  }
  // y en su lugar, el paso a esta pantalla
  if (pilot) {
    const link = document.createElement('button')
    link.type = 'button'
    link.className = 'm-row cm-link'
    link.dataset.screen = 'controls'
    link.innerHTML = '<span><b data-t="ctl.link"></b><small data-t="ctl.link.d"></small></span><span class="cm-arrow" aria-hidden="true">→</span>'
    pilot.append(link)
    linkRow = link
  }

  // título de la pantalla (junto al de Ajustes, que se oculta aquí)
  const title = menu.querySelector('.m-screen-title')
  if (title) {
    const h2 = document.createElement('h2')
    h2.className = 'cm-title'
    title.append(h2)
  }

  // (los botones no se quedan con el foco: Espacio son los frenos y volvería a pulsarlos)
  root.addEventListener('mousedown', (e) => {
    if ((e.target as HTMLElement).closest('button')) e.preventDefault()
  })
  root.addEventListener('click', onClick)
  root.addEventListener('change', onChange)

  new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['data-screen', 'class'] })
  onLangChange(() => {
    sig = ''
    texts()
    renderHelp()
  })
  onBindingsChange(() => {
    sig = ''
    renderHelp()
    // (los textos con `{key:…}`: pie del menú, botón de la guía…)
    applyI18n()
  })
  // (la ayuda enseña los botones del primer mando conectado)
  window.addEventListener('gamepadconnected', renderHelp)
  window.addEventListener('gamepaddisconnected', renderHelp)
  texts()
  renderHelp()
  applyI18n()
  sync()
}

/** Textos fijos (data-t) y título. */
function texts(): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-t]')) el.innerHTML = t(el.dataset.t!)
  for (const el of linkRow?.querySelectorAll<HTMLElement>('[data-t]') ?? []) el.innerHTML = t(el.dataset.t!)
  const h2 = menu.querySelector<HTMLElement>('.cm-title')
  if (h2) h2.textContent = t('ctl.title')
}

/** Abre o cierra el bucle de la pantalla según el menú. */
function sync(): void {
  const want = menu.dataset.screen === 'controls' && !menu.classList.contains('hidden')
  if (want === open) return
  open = want
  const input = hooks.input
  if (open) {
    snap = input.snapshot()
    local.park = input.parkBrake
    input.test = onTest
    sig = ''
    // el ELA 10 Eclipse del catálogo, quieto hasta que se active «Probar»
    preview = new ControlsPreview(`${import.meta.env.BASE_URL}${aircraftById('ela10').url}`)
    preview.coverRight = 118
    stage.prepend(preview.canvas)
    setTrying(false)
    lastT = performance.now()
    raf = requestAnimationFrame(frame)
  } else {
    cancelAnimationFrame(raf)
    cancel()
    wizard = null
    input.test = null
    if (snap) input.restore(snap)
    snap = null
    preview?.dispose()
    preview = null
  }
}

/** Enciende o apaga «Probar» (al apagar, todo vuelve a neutro y quieto). */
function setTrying(on: boolean): void {
  trying = on
  tryBox.checked = on
  root.querySelector('.cm-pv')!.classList.toggle('off', !on)
  if (!on) {
    flashLeft = 0
    flash.classList.remove('on')
    badges.dataset.html = badges.innerHTML = ''
    readout.dataset.html = readout.innerHTML = ''
    for (const el of [ind.dot, ind.ped, ind.gas, ind.brake, ind.trim]) el.style.cssText = ''
    ind.brake.classList.remove('park')
    ind.gasV.textContent = ''
  }
}

function frame(now: number): void {
  if (!open) return
  raf = requestAnimationFrame(frame)
  const dt = Math.min(0.1, Math.max(0.001, (now - lastT) / 1000))
  lastT = now
  const pads = connectedPads()
  const s = `${bindingsVersion()}|${pads.map((g) => `${g.index}:${g.id}:${g.axes.length}:${g.buttons.length}`).join(',')}|${keysCustomized()}`
  if (s !== sig) {
    sig = s
    renderTable(pads)
    renderDevices(pads)
  }
  const input = hooks.input
  pvCtl.prerotator = false
  pvCtl.wheelBrake = 0
  input.update(dt, pvCtl)
  if (cap) tickCapture(now)
  if (wizard && !cap && now >= wizard.wait) nextStep()
  tickRows()
  tickDevices(pads)
  tickPreview(dt)
  tickBar(now)
}

// ---------------------------------------------------------------------------
// Tabla de mandos
// ---------------------------------------------------------------------------

function renderTable(pads: Gamepad[]): void {
  const out: string[] = [
    `<div class="cm-head"><span>${t('ctl.colAction')}</span><span>${t('ctl.colKeys')}</span><span>${t('ctl.colPad')}</span></div>`,
  ]
  for (const g of GROUPS) {
    out.push(`<section class="cm-group"><h4>${t(`ctlg.${g}`)}</h4>`)
    for (const c of CONTROLS) if (c.group === g) out.push(rowHtml(c.id, pads))
    if (g === 'power')
      out.push(
        `<div class="cm-row cm-fixed"><div class="cm-name"><b>${t('ctl.digits')}</b><small>${t('ctl.digits.d')}</small></div><div class="cm-keys"><span class="cm-chip cm-static">1</span><span class="cm-dots">…</span><span class="cm-chip cm-static">0</span></div><div class="cm-pads"></div></div>`,
      )
    out.push('</section>')
  }
  table.innerHTML = out.join('')
  rows.clear()
  for (const el of table.querySelectorAll<HTMLElement>('.cm-row[data-id]'))
    rows.set(el.dataset.id as CtlId, { el, live: el.querySelector('.cm-live i'), on: false })
  markWaiting()
}

function rowHtml(id: CtlId, pads: Gamepad[]): string {
  const c = CTL[id]
  const d = has(`ctl.${id}.d`) ? `<small>${t(`ctl.${id}.d`)}</small>` : ''
  let keys: string
  if (isAxis(id)) keys = `<span class="cm-na">${t('ctl.onlyPad')}</span>`
  else {
    const list = keysOf(id)
    keys = list
      .map((code, i) => {
        const fixed = c.fixed && i === 0
        const x = fixed ? '' : `<i class="cm-x" data-act="keyx" data-id="${id}" data-code="${code}" title="${t('ctl.remove')}">×</i>`
        return fixed
          ? `<span class="cm-chip cm-static" title="${t('ctl.fixed')}">${esc(keyLabel(code))}</span>`
          : `<button type="button" class="cm-chip" data-act="key" data-id="${id}" data-slot="${i}" title="${t('ctl.change')}">${esc(keyLabel(code))}${x}</button>`
      })
      .join('')
    if (list.length < MAX_KEYS)
      keys += `<button type="button" class="cm-chip cm-add" data-act="key" data-id="${id}" data-slot="${list.length}" title="${t('ctl.addKey')}">+</button>`
  }
  let pad = ''
  if (!pads.length) pad = `<span class="cm-na">${t('ctl.noPadShort')}</span>`
  for (const gp of pads) {
    const s = padMap(gp)[id]
    const tag = pads.length > 1 ? `<em>${esc(shortName(gp))}</em>` : ''
    if (s) {
      pad +=
        `<span class="cm-pw"><button type="button" class="cm-chip cm-padchip" data-act="pad" data-id="${id}" data-dev="${gp.index}" title="${t('ctl.change')}">${tag}${esc(srcLabel(gp, s))}` +
        `<i class="cm-x" data-act="padx" data-id="${id}" data-dev="${gp.index}" title="${t('ctl.remove')}">×</i></button>` +
        (s.k === 'axis'
          ? `<label class="cm-inv"><input type="checkbox" data-act="inv" data-id="${id}" data-dev="${gp.index}"${s.inv ? ' checked' : ''} /><span>${t('ctl.invert')}</span></label>`
          : '') +
        `</span>`
    } else
      pad += `<button type="button" class="cm-chip cm-add" data-act="pad" data-id="${id}" data-dev="${gp.index}">${tag}${t('ctl.assign')}</button>`
  }
  const live = isAxis(id) ? `<span class="cm-live ${c.kind}"><i></i></span>` : ''
  return `<div class="cm-row k-${c.kind}" data-id="${id}"><div class="cm-name"><b>${name(id)}</b>${d}${live}</div><div class="cm-keys">${keys}</div><div class="cm-pads">${pad}</div></div>`
}

function shortName(gp: Gamepad): string {
  return padName(gp).split(/\s+/).slice(0, 2).join(' ')
}

/** Filas que se están usando ahora (teclado o mando) y barras de los ejes. */
function tickRows(): void {
  const act = hooks.input.active
  for (const [id, r] of rows) {
    const v = act.get(id)
    const on = v !== undefined && Math.abs(v) > 0.04
    if (on !== r.on) {
      r.on = on
      r.el.classList.toggle('on', on)
    }
    if (r.live) {
      const x = v ?? 0
      if (CTL[id].kind === 'axis1') r.live.style.cssText = `left:0;width:${Math.round(Math.max(0, x) * 100)}%`
      else r.live.style.cssText = `left:${50 + Math.min(0, x) * 50}%;width:${Math.abs(x) * 50}%`
    }
  }
}

function onClick(e: MouseEvent): void {
  const target = e.target as HTMLElement
  const el = target.closest<HTMLElement>('[data-act]')
  if (!el) {
    if (cap && !target.closest('.cm-bar')) stop()
    return
  }
  const act = el.dataset.act!
  const id = el.dataset.id as CtlId
  const gp = el.dataset.dev !== undefined ? (connectedPads().find((g) => g.index === Number(el.dataset.dev)) ?? null) : null
  switch (act) {
    case 'key':
      start(id, 'key', Number(el.dataset.slot))
      break
    case 'keyx':
      e.stopPropagation()
      stop()
      removeKey(id, el.dataset.code!)
      break
    case 'pad':
      start(id, 'pad', 0)
      break
    case 'padx':
      e.stopPropagation()
      stop()
      if (gp) setPadSrc(gp, id, null)
      break
    case 'resetKeys':
      stop()
      resetKeys()
      break
    case 'resetPad':
      stop()
      if (gp) resetPad(gp.id)
      break
    case 'wizard':
      startWizard()
      break
    case 'skip':
      if (wizard) {
        cap = null
        wizard.wait = 0
      }
      break
    case 'cancel':
      stop()
      break
  }
}

function onChange(e: Event): void {
  const el = e.target as HTMLInputElement
  if (el.dataset.act !== 'inv') return
  const gp = connectedPads().find((g) => g.index === Number(el.dataset.dev))
  const id = el.dataset.id as CtlId
  const s = gp ? padMap(gp)[id] : undefined
  if (gp && s?.k === 'axis') setPadSrc(gp, id, { ...s, inv: el.checked })
}

// ---------------------------------------------------------------------------
// Captura: la siguiente tecla, botón, seta o eje que se mueva
// ---------------------------------------------------------------------------

function padSnapshot(): Map<string, Snapshot> {
  const m = new Map<string, Snapshot>()
  for (const gp of connectedPads()) m.set(padKey(gp), { axes: [...gp.axes], btn: gp.buttons.map((b) => b.pressed || b.value > 0.5) })
  return m
}

function start(id: CtlId, mode: 'key' | 'pad', slot: number, rest?: Map<string, Snapshot>): void {
  const base = padSnapshot()
  cap = { id, mode, slot, until: performance.now() + CAPTURE_MS, base, rest: rest ?? padSnapshot() }
  note = ''
  markWaiting()
}

/** Para la captura y el asistente. */
function stop(): void {
  cap = null
  wizard = null
  markWaiting()
}

/** Esc o se acabó el tiempo. */
function cancel(): void {
  stop()
}

function markWaiting(): void {
  for (const el of root.querySelectorAll('.cm-wait')) el.classList.remove('cm-wait')
  for (const r of rows.values()) r.el.classList.remove('cm-capt')
  if (!cap) return
  const r = rows.get(cap.id)
  r?.el.classList.add('cm-capt')
  const sel =
    cap.mode === 'key' ? `[data-act="key"][data-id="${cap.id}"][data-slot="${cap.slot}"]` : `[data-act="pad"][data-id="${cap.id}"]`
  for (const el of root.querySelectorAll(sel)) el.classList.add('cm-wait')
  r?.el.scrollIntoView({ block: 'nearest' })
}

function tickCapture(now: number): void {
  const c = cap!
  if (now > c.until) {
    if (wizard) {
      cap = null
      wizard.wait = 0
    } else cancel()
    return
  }
  if (c.mode !== 'pad') return
  const kind = CTL[c.id].kind
  const axisCtl = kind === 'axis2' || kind === 'axis1'
  for (const gp of connectedPads()) {
    const key = padKey(gp)
    const b = c.base.get(key)
    const r = c.rest.get(key) ?? b
    if (!b || !r) {
      c.base.set(key, { axes: [...gp.axes], btn: gp.buttons.map((x) => x.pressed || x.value > 0.5) })
      if (!c.rest.has(key)) c.rest.set(key, c.base.get(key)!)
      continue
    }
    // botones (los de un sentido también: los gatillos de un mando tipo Xbox son analógicos)
    if (kind !== 'axis2')
      for (let i = 0; i < gp.buttons.length; i++) {
        const on = gp.buttons[i].pressed || gp.buttons[i].value > 0.5
        if (on && !b.btn[i]) return take(gp, { k: 'btn', i })
        if (!on) b.btn[i] = false
      }
    for (let i = 0; i < gp.axes.length; i++) {
      const v = gp.axes[i]
      // seta: Chrome la da como un eje que está por encima de 1 sin pulsar
      if (isHatRest(v)) {
        b.axes[i] = r.axes[i] = v
        continue
      }
      if (isHatRest(b.axes[i] ?? 0)) {
        if (axisCtl) continue
        const d = hatDir(v)
        if (d >= 0) return take(gp, { k: 'hat', i, d: ((Math.round(d / 2) * 2) % 8) as 0 | 2 | 4 | 6 })
        continue
      }
      // un eje: lejos del reposo y moviéndose en este paso (una palanca de gas que se quedó a tope
      // en el paso anterior no cuenta, ni la palanca que vuelve al centro)
      const fromRest = v - (r.axes[i] ?? 0)
      const fromBase = v - (b.axes[i] ?? 0)
      if (Math.abs(fromRest) < 0.5 || Math.abs(fromBase) < 0.3) continue
      if (axisCtl) return take(gp, { k: 'axis', i, inv: fromRest < 0 })
      if (Math.abs(fromRest) >= 0.6) return take(gp, { k: 'half', i, s: fromRest > 0 ? 1 : -1 })
    }
  }
}

function take(gp: Gamepad, s: Src): void {
  const c = cap!
  const lost = setPadSrc(gp, c.id, s)
  done(lost, srcLabel(gp, s))
}

/** Asignación hecha: aviso de lo que se ha quitado a otro mando y, en el asistente, el paso siguiente. */
function done(lost: CtlId[], label: string): void {
  const id = cap!.id
  cap = null
  note = `<b>${esc(label)}</b> → ${esc(name(id))}`
  if (lost.length) note += ` · ${t('ctl.lost', { name: esc(name(id)), other: lost.map((l) => esc(name(l))).join(', ') })}`
  noteUntil = performance.now() + 4500
  if (wizard) wizard.wait = performance.now() + 650
  markWaiting()
}

function startWizard(): void {
  if (!connectedPads().length) {
    note = t('ctl.noPad')
    noteUntil = performance.now() + 5000
    return
  }
  wizard = { i: -1, rest: padSnapshot(), wait: 0 }
  nextStep()
}

function nextStep(): void {
  const w = wizard!
  w.i++
  if (w.i >= WIZARD.length) {
    wizard = null
    note = t('ctl.wizardDone')
    noteUntil = performance.now() + 6000
    markWaiting()
    return
  }
  w.wait = Infinity
  start(WIZARD[w.i], 'pad', 0, w.rest)
}

/** Línea de arriba: lo que se está pidiendo, el aviso de la última asignación o la pista. */
function tickBar(now: number): void {
  let html: string
  if (cap) {
    const id = cap.id
    const prompt =
      cap.mode === 'key' ? t('ctl.cap.key', { name: esc(name(id)) }) : isAxis(id) ? t(`ctl.cap.${id}`) : t('ctl.cap.pad', { name: esc(name(id)) })
    const step = wizard ? `<span class="cm-step">${t('ctl.wizardStep', { n: wizard.i + 1, total: WIZARD.length })} · ${esc(name(id))}</span>` : ''
    const left = Math.max(0, Math.ceil((cap.until - now) / 1000))
    html =
      `<div class="cm-ask">${step}<span class="cm-prompt">${prompt}</span><span class="cm-sec">${left} s · ${t('ctl.cap.esc')}</span></div>` +
      `<div class="cm-ask-btns">${wizard ? `<button type="button" class="cm-btn" data-act="skip">${t('ctl.skip')}</button>` : ''}<button type="button" class="cm-btn" data-act="cancel">${t('ctl.cancel')}</button></div>`
  } else if (note && now < noteUntil) html = `<div class="cm-note">${note}</div>`
  else html = ''
  if (bar.dataset.html !== html) {
    bar.dataset.html = html
    bar.innerHTML = html
    bar.classList.toggle('on', !!html)
    bar.classList.toggle('asking', !!cap)
  }
}

// ---------------------------------------------------------------------------
// Mandos conectados: ejes, setas y botones en vivo
// ---------------------------------------------------------------------------

/** Qué mandos usan un botón, un eje o una seta de este mando de juego. */
function usersOf(map: PadMap, k: 'btn' | 'axis' | 'hat', i: number, dir = -1): CtlId[] {
  const out: CtlId[] = []
  for (const id of Object.keys(map) as CtlId[]) {
    const s = map[id]!
    if (s.i !== i) continue
    if (k === 'btn' ? s.k === 'btn' : k === 'hat' ? s.k === 'hat' && (dir < 0 || hatHasCardinal(dir, s.d)) : s.k === 'axis' || s.k === 'half') out.push(id)
  }
  return out
}

const hatHasCardinal = (dir: number, d: number) => {
  const diff = (dir - d + 8) % 8
  return diff === 0 || diff === 1 || diff === 7
}

function renderDevices(pads: Gamepad[]): void {
  devViews.clear()
  if (!pads.length) {
    devBox.innerHTML = `<p class="cm-nopad">${t('ctl.noPad')}</p>`
    return
  }
  devBox.innerHTML = ''
  for (const gp of pads) {
    const map = padMap(gp)
    const el = document.createElement('div')
    el.className = 'cm-dev'
    const std = gp.mapping === 'standard'
    const custom = padCustomized(gp.id)
    const hats = gp.axes.map((v, i) => (isHatRest(v) ? i : -1)).filter((i) => i >= 0)
    let axes = ''
    gp.axes.forEach((v, i) => {
      const users = usersOf(map, isHatRest(v) ? 'hat' : 'axis', i)
      const to = users.length ? `→ ${users.map((u) => esc(name(u))).join(', ')}` : ''
      if (isHatRest(v))
        axes +=
          `<div class="cm-ax cm-hatrow" data-i="${i}"><span class="n">${esc(hatName(hats.indexOf(i), hats.length))}</span>` +
          `<span class="cm-rose">${[0, 1, 2, 3, 4, 5, 6, 7].map((d) => `<i data-d="${d}">${hatArrow(d)}</i>`).join('')}<b></b></span><span class="to">${to}</span></div>`
      else
        axes +=
          `<div class="cm-ax" data-i="${i}"><span class="n">${esc(axisName(gp, i))}</span><span class="cm-abar"><i></i></span>` +
          `<span class="v"></span><span class="to">${to}</span></div>`
    })
    let btns = ''
    for (let i = 0; i < gp.buttons.length; i++) {
      const users = usersOf(map, 'btn', i)
      const label = std ? buttonName(gp, i).replace(/^(Cruceta|D-pad) /, '') : String(i + 1)
      const title = `${buttonName(gp, i)}${users.length ? ` → ${users.map(name).join(', ')}` : ''}`
      btns += `<span class="cm-b${users.length ? ' used' : ''}" title="${esc(title)}">${esc(label)}</span>`
    }
    el.innerHTML =
      `<div class="cm-dev-h"><div><b>${esc(padName(gp))}</b><small>${t(std ? 'ctl.std' : 'ctl.generic')}${custom ? ` · ${t('ctl.custom')}` : ''}</small></div>` +
      (custom ? `<button type="button" class="cm-btn" data-act="resetPad" data-dev="${gp.index}">${t('ctl.resetPad')}</button>` : '') +
      `</div>` +
      // (en el navegador solo se ven 32 botones: los de más arriba, solo en la app de escritorio)
      (!std && gp.buttons.length === 32 && !(window as Window & { __AUTOGIRO_APP__?: unknown }).__AUTOGIRO_APP__
        ? `<p class="cm-hint cm-32">${t('ctl.only32')}</p>`
        : '') +
      `<div class="cm-last">${t('ctl.last')}</div>` +
      `<h5>${t('ctl.axes')}</h5><div class="cm-axes">${axes}</div>` +
      `<h5>${t('ctl.buttons')}</h5><div class="cm-btns">${btns}</div>`
    devBox.append(el)
    devViews.set(padKey(gp), {
      el,
      axes: gp.axes.map((_, i) => {
        const row = el.querySelector<HTMLElement>(`.cm-ax[data-i="${i}"]`)
        if (!row) return null
        return { row, bar: row.querySelector('.cm-abar i'), val: row.querySelector('.v'), rose: row.querySelector('.cm-rose'), still: false }
      }),
      btns: [...el.querySelectorAll<HTMLElement>('.cm-b')],
      last: el.querySelector('.cm-last')!,
      prevAx: [...gp.axes],
      prevBtn: gp.buttons.map((b) => b.pressed),
    })
  }
}

function tickDevices(pads: Gamepad[]): void {
  for (const gp of pads) {
    const v = devViews.get(padKey(gp))
    if (!v) continue
    let lastSrc: { k: 'btn' | 'axis' | 'hat'; i: number; d: number } | null = null
    gp.axes.forEach((a, i) => {
      const r = v.axes[i]
      if (!r) return
      if (r.rose) {
        const d = hatDir(a)
        const cur = r.rose.dataset.d ?? '-1'
        if (String(d) !== cur) {
          r.rose.dataset.d = String(d)
          for (const el of r.rose.querySelectorAll<HTMLElement>('i')) el.classList.toggle('on', Number(el.dataset.d) === d)
          if (d >= 0) lastSrc = { k: 'hat', i, d }
        }
        return
      }
      const x = Math.max(-1, Math.min(1, a))
      if (r.bar) r.bar.style.cssText = `left:${50 + Math.min(0, x) * 50}%;width:${Math.abs(x) * 50}%`
      if (r.val) r.val.textContent = (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2)
      const still = !axisSeen(gp, i)
      if (still !== r.still) {
        r.still = still
        r.row.classList.toggle('still', still)
        r.row.title = still ? t('ctl.still') : ''
      }
      if (!still && Math.abs(a - v.prevAx[i]) > 0.03 && Math.abs(a - axisBase(gp, i)) > 0.3) lastSrc = { k: 'axis', i, d: -1 }
      v.prevAx[i] = a
    })
    gp.buttons.forEach((b, i) => {
      const on = b.pressed || b.value > 0.5
      if (on !== v.prevBtn[i]) {
        v.prevBtn[i] = on
        v.btns[i]?.classList.toggle('on', on)
        if (on) lastSrc = { k: 'btn', i, d: -1 }
      }
    })
    const ls = lastSrc as { k: 'btn' | 'axis' | 'hat'; i: number; d: number } | null
    if (ls) {
      const map = padMap(gp)
      const users = usersOf(map, ls.k, ls.i, ls.d)
      const src =
        ls.k === 'btn' ? buttonName(gp, ls.i) : ls.k === 'axis' ? axisName(gp, ls.i) : `${hatName(0, 1)} ${hatArrow(ls.d)}`
      const what = users.length ? users.map((u) => `<span>${esc(name(u))}</span>`).join(', ') : `<em>${t('ctl.lastFree')}</em>`
      v.last.innerHTML = t('ctl.lastIs', { src: esc(src), what })
      v.last.classList.add('on')
    }
  }
}

// ---------------------------------------------------------------------------
// Prueba: autogiro, indicadores y letreros
// ---------------------------------------------------------------------------

/** Acción de un toque mientras la pantalla está abierta: no se ejecuta, se enseña. */
function onTest(id: CtlId): void {
  if (!trying) return
  let text = name(id)
  const toggle = (k: keyof typeof local) => {
    local[k] = !local[k]
    text = t(local[k] ? 'pv.on' : 'pv.off', { name: name(id) })
  }
  if (id === 'parkBrake') toggle('park')
  else if (id === 'rotorBrake') toggle('rotorBrake')
  else if (id === 'lights') toggle('lights')
  else if (id === 'engine') toggle('engine')
  flash.textContent = text
  flash.classList.remove('on')
  void flash.offsetWidth
  flash.classList.add('on')
  flashLeft = FLASH_S
}

const pct = (v: number) => `${Math.round(Math.abs(v) * 100)} %`

function tickPreview(dt: number): void {
  if (!preview) return
  if (!trying) {
    preview.update(dt, null)
    return
  }
  const input = hooks.input
  const act = input.active
  const prerot = (act.get('prerotator') ?? 0) > 0.5
  preview.update(dt, {
    pitch: input.pitch,
    roll: input.roll,
    yaw: input.yaw,
    throttle: input.throttle,
    prerotator: prerot,
    rotorBrake: local.rotorBrake,
    lights: local.lights,
    engine: local.engine,
  })
  // letreros de lo que está pasando
  const b: [string, string][] = []
  if (input.brake > 0.04) b.push(['red', `${t('pv.brake')}${input.brake < 0.97 ? ` ${pct(input.brake)}` : ''}`])
  if (local.park) b.push(['amber', t('pv.park')])
  if (prerot) b.push(['', t('pv.prerot')])
  if (local.rotorBrake) b.push(['amber', t('pv.rotorBrake')])
  if (!local.engine) b.push(['amber', t('pv.engineOff')])
  if ((act.get('ptt') ?? 0) > 0.5) b.push(['', t('pv.ptt')])
  if ((act.get('fine') ?? 0) > 0.5) b.push(['', t('pv.fine')])
  if (input.lookHeld) {
    const lx = (act.get('lookRight') ?? 0) - (act.get('lookLeft') ?? 0) + (act.get('lookX') ?? 0)
    const ly = (act.get('lookUp') ?? 0) - (act.get('lookDown') ?? 0) + (act.get('lookY') ?? 0)
    const arrow = Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? '→' : '←') : ly > 0 ? '↑' : '↓'
    b.push(['', `${t('pv.look')} ${arrow}`])
  }
  const html = b.map(([c, s]) => `<span class="${c}">${esc(s)}</span>`).join('')
  if (badges.dataset.html !== html) {
    badges.dataset.html = html
    badges.innerHTML = html
  }
  if (flashLeft > 0) {
    flashLeft -= dt
    if (flashLeft <= 0) flash.classList.remove('on')
  }
  // indicadores: palanca (adelante = arriba en el cuadro), pedales, gas, freno y compensador
  ind.dot.style.cssText = `left:${50 + input.roll * 50}%;top:${50 + input.pitch * 50}%`
  ind.ped.style.cssText = `left:${50 + Math.min(0, input.yaw) * 50}%;width:${Math.abs(input.yaw) * 50}%`
  ind.gas.style.cssText = `height:${input.throttle * 100}%`
  ind.brake.style.cssText = `height:${Math.max(input.brake, local.park ? 1 : 0) * 100}%`
  ind.brake.classList.toggle('park', local.park && input.brake < 0.04)
  ind.trim.style.cssText = `bottom:${50 + Math.min(0, input.trim) * 50}%;height:${Math.abs(input.trim) * 50}%`
  const gasTxt = `${Math.round(input.throttle * 100)} %`
  if (ind.gasV.textContent !== gasTxt) ind.gasV.textContent = gasTxt
  // texto: palanca y pedales
  const dirTxt = (v: number, neg: string, pos: string) => (Math.abs(v) < 0.02 ? '' : `${pct(v)} ${t(v < 0 ? neg : pos)}`)
  const st = [dirTxt(input.pitch, 'pv.fwd', 'pv.back'), dirTxt(input.roll, 'pv.left', 'pv.right')].filter(Boolean).join(' · ') || t('pv.centered')
  const pd = dirTxt(input.yaw, 'pv.left', 'pv.right') || t('pv.centered')
  const txt = `<span><b>${t('pv.stick')}</b> ${st}</span><span><b>${t('pv.pedals')}</b> ${pd}</span><span><b>${t('pv.trim')}</b> ${input.trim >= 0 ? '+' : '−'}${pct(input.trim)}</span>`
  if (readout.dataset.html !== txt) {
    readout.dataset.html = txt
    readout.innerHTML = txt
  }
}

// ---------------------------------------------------------------------------
// Ayuda (tecla H): las teclas y botones de verdad
// ---------------------------------------------------------------------------

function renderHelp(): void {
  const help = document.getElementById('help')
  const keys = help?.querySelector<HTMLElement>('.keys')
  if (!help || !keys) return
  keys.removeAttribute('data-i18n')
  const foot = help.querySelector<HTMLElement>(':scope > p')
  foot?.removeAttribute('data-i18n')
  const gp = connectedPads()[0] ?? null
  const map = gp ? padMap(gp) : null
  const out: string[] = []
  for (const g of GROUPS) {
    const part: string[] = []
    for (const c of CONTROLS) {
      if (c.group !== g || c.id === 'pause') continue
      const ks = isAxis(c.id) ? [] : keysOf(c.id)
      const ps = map?.[c.id]
      if (!ks.length && !ps) continue
      const kb = ks.map((k) => `<kbd>${esc(keyLabel(k))}</kbd>`).join(' ')
      const pd = ps && gp ? `<span class="hk-pad">${esc(srcLabel(gp, ps))}</span>` : ''
      const d = has(`ctl.${c.id}.d`) ? ` <small>${t(`ctl.${c.id}.d`)}</small>` : ''
      part.push(`<div class="hk-k">${kb}${kb && pd ? ' ' : ''}${pd}</div><div class="hk-t">${esc(name(c.id))}${d}</div>`)
    }
    if (g === 'power') part.push(`<div class="hk-k"><kbd>1</kbd>…<kbd>0</kbd></div><div class="hk-t">${t('ctl.digits')} <small>${t('ctl.digits.d')}</small></div>`)
    if (part.length) out.push(`<div class="hk-g">${t(`ctlg.${g}`)}</div>`, ...part)
  }
  out.push(`<div class="hk-k"><kbd>Esc</kbd></div><div class="hk-t">${esc(name('pause'))}</div>`)
  keys.innerHTML = out.join('')
  if (foot) foot.innerHTML = `${t('ctl.mouseLook')}<br />${t('ctl.helpFoot')}`
}
