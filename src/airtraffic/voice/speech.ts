// Lo que dice en voz alta cada mensaje de radio del tráfico: el mismo texto que sale escrito
// (radioText.ts), pero como se dice por radio: el indicativo deletreado con el alfabeto aeronáutico
// («EC-GK9» → «Eco Charlie Golf Kilo Nueve»), la pista cifra a cifra («26» → «dos seis») y en fonemas
// para la voz (g2pEs.ts / g2pEn.ts).

import { getLang, t, type Lang } from '../../i18n.ts'
import type { RadioMsg } from '../sim.ts'
import { phraseEn } from './g2pEn.ts'
import { phraseEs } from './g2pEs.ts'

/** alfabeto aeronáutico tal y como lo pronuncian los pilotos españoles (para las reglas del español) */
const NATO_ES = 'Alfa Bravo Charli Delta Eco Foxtrot Golf Otel India Yuliet Kilo Lima Maik Novémber Óscar Papa Kébec Romeo Sierra Tango Yúniform Víctor Güiski Éxrei Yanqui Zulú'.split(' ')
const NATO_EN = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ')
const DIG_ES = 'cero uno dos tres cuatro cinco seis siete ocho nueve'.split(' ')
const DIG_EN = 'zero one two three four five six seven eight niner'.split(' ')
const NUM_ES = 'cero una dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte'.split(' ')
const NUM_EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')

/** «EC-GK9» → palabras del alfabeto y cifras */
export function spell(s: string, lang: Lang): string {
  const nato = lang === 'es' ? NATO_ES : NATO_EN
  const dig = lang === 'es' ? DIG_ES : DIG_EN
  const out: string[] = []
  for (const c of s.toUpperCase()) {
    if (c >= 'A' && c <= 'Z') out.push(nato[c.charCodeAt(0) - 65])
    else if (c >= '0' && c <= '9') out.push(dig[c.charCodeAt(0) - 48])
  }
  return out.join(' ')
}

/** pista «26», «08L» → «dos seis», «cero ocho izquierda» */
function runway(id: string, lang: Lang): string {
  const dig = lang === 'es' ? DIG_ES : DIG_EN
  const out: string[] = []
  for (const c of id.toUpperCase()) {
    if (c >= '0' && c <= '9') out.push(dig[c.charCodeAt(0) - 48])
    else if (c === 'L') out.push(lang === 'es' ? 'izquierda' : 'left')
    else if (c === 'R') out.push(lang === 'es' ? 'derecha' : 'right')
    else if (c === 'C') out.push(lang === 'es' ? 'centro' : 'center')
  }
  return out.join(' ')
}

function number(n: number, lang: Lang): string {
  const w = lang === 'es' ? NUM_ES : NUM_EN
  return n >= 0 && n < w.length && Number.isInteger(n) ? w[n] : spell(String(Math.round(n)), lang)
}

/** El texto hablado de un mensaje, en el idioma del juego (palabras; para la voz, `speechPhonemes`). */
export function speechText(m: RadioMsg, lang: Lang = getLang()): string {
  const field = String(m.vars.field || '') || t('atc.field')
  const side = m.vars.side ? t(`atc.${m.vars.side}`) : ''
  const vars: Record<string, string | number> = { ...m.vars, field, side, cs: spell(m.callsign, lang) }
  if (m.vars.rwy !== undefined) vars.rwy = runway(String(m.vars.rwy), lang)
  if (typeof m.vars.nm === 'number') vars.nm = number(m.vars.nm, lang)
  let s = t(`atc.${m.key}`, vars)
  // «a una millas» → «a una milla»
  if (m.vars.nm === 1) s = lang === 'es' ? s.replace('millas', 'milla') : s.replace('miles', 'mile')
  return s
}

/** Fonemas de un mensaje para la voz Piper. */
export function speechPhonemes(m: RadioMsg, lang: Lang = getLang()): string {
  const text = speechText(m, lang)
  return lang === 'es' ? phraseEs(text) : phraseEn(text)
}
