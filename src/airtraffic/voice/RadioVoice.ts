// Las llamadas de radio del tráfico, habladas: cada piloto con su voz (Piper, tts.worker.ts) y por
// el receptor de la radio (RadioFx de la radio de las salas: banda de 300–3000 Hz, saturación,
// soplido y chasquidos del silenciador al abrir y cerrar).
//
// Como en una frecuencia de verdad, se habla de uno en uno: si dos llamadas se pisan, la segunda
// espera a que acabe la primera; la que se ha quedado vieja esperando (más de 12 s) ya no se dice.

import { getLang, type Lang } from '../../i18n.ts'
import { RadioFx } from '../../net/radio/RadioFx.ts'
import type { RadioMsg } from '../sim.ts'
import { speechPhonemes } from './speech.ts'
import type { FromWorker, ToWorker, VoiceLang } from './tts.worker.ts'

/** tamaño aproximado de cada voz (para el aviso de la primera descarga) */
export const VOICE_MB: Record<Lang, number> = { es: 77, en: 79 }
const STALE = 12
/** pausa entre una llamada y la siguiente (s) */
const GAP = 0.6

interface Pending {
  id: number
  at: number
  callsign: string
  /** 0 señal limpia … 1 en el límite */
  weak: number
  rate: number
}

interface Tx {
  from: number
  to: number
  weak: number
}

export type VoiceStatus = { lang: Lang; state: 'downloading'; pct: number } | { lang: Lang; state: 'ready' } | { lang: Lang; state: 'error' }

/** hash estable de un indicativo (la misma voz para el mismo piloto) */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export class RadioVoice {
  enabled = true
  onStatus: ((s: VoiceStatus) => void) | null = null
  private worker: Worker | null = null
  private fx: RadioFx | null = null
  private out: AudioNode | null = null
  private nextId = 1
  private readonly pending = new Map<number, Pending>()
  private readonly txs: Tx[] = []
  /** cuándo queda libre la frecuencia (tiempo del contexto de audio) */
  private free = 0
  private muted = false
  private readonly ready = new Set<Lang>()

  /** Habla un mensaje: `weak` 0..1, cuánto le cuesta llegar (distancia). */
  say(m: RadioMsg, weak: number): void {
    if (!this.enabled || !this.fx) return
    const lang = getLang() as VoiceLang
    let phonemes: string
    try {
      phonemes = speechPhonemes(m, lang)
    } catch {
      return
    }
    const h = hash(m.callsign)
    // en español hay dos voces (hombre y mujer: una de cada cuatro); el resto lo cambia el tono y
    // el ritmo de cada uno. En inglés, una de las 904 voces.
    const speaker = lang === 'es' ? (h % 4 === 0 ? 1 : 0) : h % 904
    const speed = 1.02 + ((h >>> 8) % 100) / 100 * 0.16
    const rate = lang === 'es' ? 0.94 + ((h >>> 16) % 100) / 100 * 0.12 : 0.98 + ((h >>> 16) % 100) / 100 * 0.05
    const id = this.nextId++
    this.pending.set(id, { id, at: this.fx.ctx.currentTime, callsign: m.callsign, weak, rate })
    this.ensureWorker().postMessage({ type: 'speak', id, lang, phonemes, speaker, speed } satisfies ToWorker)
  }

  /**
   * Cada fotograma: salida de audio del juego, en pausa o no, y abre o cierra el silenciador
   * (soplido de la portadora) según lo que esté sonando.
   */
  update(output: { ctx: AudioContext; node: AudioNode } | null, paused: boolean): void {
    if (!output) return
    if (!this.fx || this.out !== output.node) {
      this.fx?.close()
      this.fx = new RadioFx(output)
      this.fx.setVolume(0.75)
      this.out = output.node
    }
    const fx = this.fx
    if (paused !== this.muted) {
      this.muted = paused
      // (el mismo mudo que al transmitir: corta todo lo que sale del receptor)
      fx.setTransmitting(paused)
    }
    const now = fx.ctx.currentTime
    while (this.txs.length && this.txs[0].to < now) this.txs.shift()
    const tx = this.txs.find((t) => t.from <= now && now <= t.to)
    // ruido de cabina del que habla: un autogiro es una cabina abierta con el motor detrás
    fx.setCarrier(tx ? tx.weak : null, null, tx ? 0.05 : 0)
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./tts.worker.ts', import.meta.url), { type: 'module', name: 'voz-radio' })
      this.worker.onmessage = (e: MessageEvent<FromWorker>) => this.onWorker(e.data)
    }
    return this.worker
  }

  private onWorker(m: FromWorker): void {
    if (m.type === 'progress') {
      if (!this.ready.has(m.lang)) this.onStatus?.({ lang: m.lang, state: 'downloading', pct: m.total ? Math.round((100 * m.loaded) / m.total) : 0 })
      return
    }
    if (m.type === 'ready') {
      this.ready.add(m.lang)
      this.onStatus?.({ lang: m.lang, state: 'ready' })
      return
    }
    const p = this.pending.get(m.id)
    this.pending.delete(m.id)
    if (m.type === 'error') {
      console.warn('[voz de radio]', m.message)
      this.onStatus?.({ lang: getLang(), state: 'error' })
      return
    }
    const fx = this.fx
    if (!p || !fx || !this.enabled) return
    const ctx = fx.ctx
    const now = ctx.currentTime
    const start = Math.max(now + 0.12, this.free + GAP)
    if (start - p.at > STALE) return
    const buf = ctx.createBuffer(1, m.samples.length, m.rate)
    buf.copyToChannel(m.samples as Float32Array<ArrayBuffer>, 0)
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.value = p.rate
    const g = ctx.createGain()
    g.gain.value = 1.4
    src.connect(g).connect(fx.input)
    src.onended = () => g.disconnect()
    const dur = buf.duration / p.rate
    // el silenciador se abre un poco antes de la voz (el emisor pulsa y luego habla) y se cierra
    // al soltar, con su cola de ruido
    const open = start - 0.12
    fx.squelchOpen(open, p.weak)
    src.start(start)
    const end = start + dur + 0.08
    fx.squelchClose(end, p.weak)
    this.txs.push({ from: open, to: end, weak: p.weak })
    this.free = end
  }

  dispose(): void {
    this.worker?.terminate()
    this.worker = null
    this.fx?.close()
    this.fx = null
  }
}
