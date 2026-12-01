// Captura de la cabina en el SIMULADOR de verdad (mundo, luz y cámara de cabina reales), con un Chrome
// sin ventana. Para la comprobación final de un panel: lo que ve el jugador.
//
//   node tools/panel-lab/sim-shot.mjs <salida.png> <id del aparato> [cabeceo de la cámara en rad, p. ej. -0.45]
//   opciones (delante): --port 5637  --size 1920x1080  --fov 72  --wait 14 (segundos de carga del mundo)
//                       --nohud (sin los relojes 2D de abajo ni la guía)

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
let port = 5637
let size = [1920, 1080]
let fov = 0
let wait = 14
let hud = true
while (args[0]?.startsWith('--')) {
  const k = args.shift()
  if (k === '--nohud') {
    hud = false
    continue
  }
  const v = args.shift()
  if (k === '--port') port = +v
  else if (k === '--size') size = v.split('x').map(Number)
  else if (k === '--fov') fov = +v
  else if (k === '--wait') wait = +v
}
const [out, id, pitchArg] = args
if (!out || !id) {
  console.error('uso: node tools/panel-lab/sim-shot.mjs [--port N] [--size WxH] [--fov G] <salida.png> <id> [cabeceo]')
  process.exit(2)
}
const pitch = pitchArg === undefined ? -0.42 : +pitchArg
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p))
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-shot-'))
const chrome = spawn(
  CHROME,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size[0]},${size[1]}`, '--force_high_performance_gpu', '--use-angle=d3d11', '--hide-scrollbars', '--no-first-run', '--disable-extensions', '--autoplay-policy=no-user-gesture-required', 'about:blank'],
  { stdio: 'ignore' },
)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  let dbg = 0
  for (let i = 0; i < 100 && !dbg; i++) {
    await sleep(100)
    try {
      dbg = +fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
    } catch {
      /* todavía no */
    }
  }
  let targets = null
  for (const host of ['127.0.0.1', '[::1]', 'localhost']) {
    try {
      targets = await (await fetch(`http://${host}:${dbg}/json/list`)).json()
      break
    } catch {
      /* siguiente */
    }
  }
  const page = targets?.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.onopen = res
    ws.onerror = rej
  })
  let seq = 0
  const pending = new Map()
  const errors = []
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m)
      pending.delete(m.id)
    } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text)
  }
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++seq
      pending.set(i, res)
      ws.send(JSON.stringify({ id: i, method, params }))
    })
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `http://localhost:${port}/` })
  for (let k = 0; k < 150; k++) {
    await sleep(300)
    if ((await ev('!!(window.app && window.app.view && window.app.view.loaded)')) === true) break
  }
  // el aparato, a volar (salida en pista) y a la cabina mirando al panel
  await ev(`(() => { const a = window.app; a.settings.aircraft = ${JSON.stringify(id)}; a.settings.quality = a.settings.quality; a.fly(); return 1 })()`)
  for (let k = 0; k < 100; k++) {
    await sleep(300)
    if ((await ev('!!(window.app.view.loaded && !window.app.menuOpen)')) === true) break
  }
  await ev(`(() => { const a = window.app; a.rig.setMode('cockpit', a.ac, 0); Object.defineProperty(a.rig, 'pitchOff', { get: () => ${pitch}, set: () => {} }); Object.defineProperty(a.rig, 'yawOff', { get: () => 0, set: () => {} }); ${fov ? `Object.defineProperty(a.rig, 'fov', { get: () => ${fov}, set: () => {} });` : ''} ${hud ? '' : 'a.hud.visible = false; const g = document.getElementById("guide"); if (g) g.style.display = "none";'} return 1 })()`)
  await sleep(wait * 1000)
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
  console.log('ok', out)
  for (const e of [...new Set(errors)].slice(0, 6)) console.log('   error:', String(e).slice(0, 300))
  ws.close()
}

main()
  .catch((e) => {
    console.error('ERROR', e.message)
    process.exitCode = 1
  })
  .finally(async () => {
    chrome.kill()
    await sleep(500)
    try {
      fs.rmSync(profile, { recursive: true, force: true })
    } catch {
      /* Chrome aún lo suelta */
    }
  })
