// Inglés escrito → fonemas (AFI de eSpeak, inglés americano) para las llamadas de radio del tráfico.
//
// El inglés no se deja leer con reglas, pero la fraseología es un vocabulario cerrado: cada palabra
// que puede salir (plantillas de radioText.ts, alfabeto aeronáutico, números) está aquí, con la
// transcripción que da eSpeak NG (generada una vez; eSpeak no va con el juego, es GPL). Lo que no
// está (el nombre del aeródromo: casi siempre español, del mapa) se lee con las reglas del español
// pasadas a sonidos ingleses, como lo diría un piloto extranjero.

import { wordEs } from './g2pEs.ts'

const LEX: Record<string, string> = {
  traffic: 'tɹˈæfɪk', on: 'ɔn', the: 'ðə', apron: 'ˈeɪpɹən', taxiing: 'tˈæksiɪŋ', to: 'tə', holding: 'hˈoʊldɪŋ',
  point: 'pˈɔɪnt', runway: 'ɹˈʌnweɪ', short: 'ʃˈɔːɹt', lining: 'lˈaɪnɪŋ', up: 'ˈʌp', taking: 'tˈeɪkɪŋ', off: 'ˈɔf',
  remaining: 'ɹᵻmˈeɪnɪŋ', in: 'ɪn', circuit: 'sˈɜːkɪt', leaving: 'lˈiːvɪŋ', area: 'ˈɛɹiə', left: 'lˈɛft',
  right: 'ɹˈaɪt', downwind: 'dˈaʊnwɪnd', touch: 'tˈʌtʃ', and: 'ænd', go: 'ɡˈoʊ', full: 'fˈʊl', stop: 'stˈɑːp',
  final: 'fˈaɪnəl', occupied: 'ˈɑːkjʊpˌaɪd', going: 'ɡˈoʊɪŋ', around: 'ɚɹˈaʊnd', vacated: 'vˈeɪkeɪɾᵻd',
  gyroplane: 'dʒˈaɪɹəplˌeɪn', miles: 'mˈaɪlz', mile: 'mˈaɪl', out: 'ˈaʊt', joining: 'dʒˈɔɪnɪŋ', center: 'sˈɛntɚ',
  // alfabeto
  alfa: 'ˈælfə', bravo: 'bɹˈɑːvoʊ', charlie: 'tʃˈɑːɹli', delta: 'dˈɛltə', echo: 'ˈɛkoʊ', foxtrot: 'fˈɑːkstɹɑːt',
  golf: 'ɡˈɑːlf', hotel: 'hoʊtˈɛl', india: 'ˈɪndiə', juliett: 'dʒˌuːlɪˈɛt', kilo: 'kˈiːloʊ', lima: 'lˈiːmɐ',
  mike: 'mˈaɪk', november: 'noʊvˈɛmbɚ', oscar: 'ˈɑːskɚ', papa: 'pˈɑːpə', quebec: 'kwᵻbˈɛk', romeo: 'ɹˈoʊmɪˌoʊ',
  sierra: 'siːˈɛɹə', tango: 'tˈæŋɡoʊ', uniform: 'jˈuːnɪfˌɔːɹm', victor: 'vˈɪktɚ', whiskey: 'wˈɪski',
  xray: 'ˈɛksɹˈeɪ', yankee: 'jˈæŋkiː', zulu: 'zˈuːluː',
  // números
  zero: 'zˈiəɹoʊ', one: 'wˈʌn', two: 'tˈuː', three: 'θɹˈiː', four: 'fˈoːɹ', five: 'fˈaɪv', six: 'sˈɪks',
  seven: 'sˈɛvən', eight: 'ˈeɪt', niner: 'nˈaɪnɚ', nine: 'nˈaɪn', ten: 'tˈɛn', eleven: 'ᵻlˈɛvən', twelve: 'twˈɛlv',
  thirteen: 'θˈɜːtiːn', fourteen: 'fˈoːɹtiːn', fifteen: 'fˈɪftiːn', sixteen: 'sˈɪkstiːn', seventeen: 'sˈɛvəntˌiːn',
  eighteen: 'ˈeɪtiːn', nineteen: 'nˈaɪntiːn', twenty: 'twˈɛnti',
}

/** sonidos del español que el inglés no tiene, por los suyos */
const ES_TO_EN: Record<string, string> = { ɾ: 'ɹ', r: 'ɹ', β: 'b', ð: 'd', ɣ: 'ɡ', x: 'h', ʝ: 'j', ʎ: 'j', ɲ: 'nj', e: 'eɪ', o: 'oʊ', a: 'ɑː', i: 'iː', u: 'uː' }

function foreignWord(w: string): string {
  let out = ''
  for (const c of wordEs(w)) out += ES_TO_EN[c] ?? c
  return out
}

/** Una frase en inglés (ya con los números en letra) → fonemas. */
export function phraseEn(text: string): string {
  const parts = text.toLowerCase().replace(/x-ray/g, 'xray').replace(/[-–—/]/g, ' ').split(/([,.;:!?])/)
  const out: string[] = []
  for (const p of parts) {
    if (/^[,.;:!?]$/.test(p)) {
      if (out.length) out[out.length - 1] += p === ',' || p === ';' || p === ':' ? ',' : '.'
      continue
    }
    for (const w of p.split(/\s+/)) {
      const clean = w.replace(/[^a-záéíóúüñ']/g, '')
      if (clean) out.push(LEX[clean] ?? foreignWord(clean))
    }
  }
  let s = out.join(' ')
  if (!/[.,]$/.test(s)) s += '.'
  return s
}
