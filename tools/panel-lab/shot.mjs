// Capturas del laboratorio de cabinas con un Chrome sin ventana (GPU de verdad, sin tocar la pantalla).
//
//   node tools/panel-lab/shot.mjs <salida.png> "id=mt03&view=eye" [más pares salida consulta…]
//   opciones (delante): --port 5637 (servidor de Vite del laboratorio)  --size 1600x900
//
// Lanza Chrome con su propio perfil temporal y un puerto de depuración libre, abre cada vista, espera a
// que el laboratorio diga que está listo (window.__lab.ready) y guarda la captura.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
let port = 5637
let size = [1600, 900]
while (args[0]?.startsWith('--')) {
  const k = args.shift()
  const v = args.shift()
  if (k === '--port') port = +v
  else if (k === '--size') size = v.split('x').map(Number)
}
if (args.length < 2 || args.length % 2) {
  console.error('uso: node tools/panel-lab/shot.mjs [--port N] [--size WxH] <salida.png> "<consulta>" …')
  process.exit(2)
}
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p))
if (!CHROME) {
  console.error('No encuentro Chrome')
  process.exit(2)
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-lab-'))
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    `--window-size=${size[0]},${size[1]}`,
    '--force_high_performance_gpu',
    '--use-angle=d3d11',
    '--hide-scrollbars',
    '--no-first-run',
    '--disable-extensions',
    'about:blank',
  ],
  { stdio: 'ignore' },
)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  // el puerto que eligió Chrome
  let dbg = 0
  for (let i = 0; i < 100 && !dbg; i++) {
    await sleep(100)
    try {
      dbg = +fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
    } catch {
      /* todavía no */
    }
  }
  if (!dbg) throw new Error('Chrome no abrió el puerto de depuración')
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
  if (!page) throw new Error('sin página en Chrome')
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
    else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning'))
      errors.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
  }
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++seq
      pending.set(id, res)
      ws.send(JSON.stringify({ id, method, params }))
    })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false })
  for (let i = 0; i < args.length; i += 2) {
    const out = args[i]
    const query = args[i + 1]
    errors.length = 0
    await send('Page.navigate', { url: `http://localhost:${port}/tools/panel-lab/?${query}` })
    let ok = false
    for (let k = 0; k < 150 && !ok; k++) {
      await sleep(200)
      const r = await send('Runtime.evaluate', { expression: 'window.__lab && window.__lab.ready === true', returnByValue: true })
      ok = r.result?.result?.value === true
    }
    await sleep(400)
    const shot = await send('Page.captureScreenshot', { format: 'png' })
    if (!shot.result?.data) throw new Error('sin captura: ' + JSON.stringify(shot.error ?? {}))
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
    console.log(`${ok ? 'ok ' : 'SIN LISTO '} ${out}  ← ${query}`)
    for (const e of [...new Set(errors)].slice(0, 8)) console.log('   consola:', String(e).slice(0, 300))
  }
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
