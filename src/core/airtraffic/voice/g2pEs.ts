// Español escrito → fonemas (AFI, con las mismas convenciones que eSpeak, que es con lo que se
// entrenaron las voces Piper): la ortografía española es casi fonética, así que bastan unas reglas.
//
//   «Casarrubios, viento en cola izquierda» → «kasarˈuβjos, bjˈento eŋ kˈola iθkjˈeɾða»
//
// Castellano de España (c/z → θ, ll → ʎ), b/d/g suaves entre vocales (β ð ɣ), r simple y múltiple,
// diptongos (i/u sin acento junto a otra vocal → j/w) y el acento: la tilde o, si no la hay, llana
// si acaba en vocal, n o s y aguda en otro caso. Las palabras átonas (artículos, preposiciones…)
// van sin acento, como las dice eSpeak.

const STRONG = 'aeoáéó'
const WEAK = 'iuíúü'
const ACC: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' }
/** palabras que se dicen sin acento */
const ATONE = new Set('el la los las lo de del al a en y e o u que con por para un una mi su se me te nos sin'.split(' '))

interface Unit {
  ph: string
  /** vocal: fuerte (a e o), débil (i u) o con tilde */
  v?: 'S' | 'W'
  acc?: boolean
}

function isVowel(c: string | undefined): boolean {
  return c !== undefined && (STRONG.includes(c) || WEAK.includes(c))
}

/** Letras → unidades (consonantes ya resueltas; las vocales, marcadas para el acento). */
function units(w: string): Unit[] {
  const u: Unit[] = []
  const n = w.length
  for (let i = 0; i < n; i++) {
    const c = w[i]
    const nx = w[i + 1]
    const pv = i > 0 ? w[i - 1] : ''
    const soft = i > 0 && pv !== 'n' && pv !== 'm' && pv !== 'l' // (tras pausa, n, m o l: oclusiva)
    if (isVowel(c)) {
      // la u de «que», «qui», «gue», «gui» no suena
      if (c === 'u' && (pv === 'q' || pv === 'g') && (nx === 'e' || nx === 'i' || nx === 'é' || nx === 'í')) continue
      // «y» no llega aquí; la i/u: vocal
      const base = ACC[c] ?? c
      u.push({ ph: base, v: STRONG.includes(c) ? 'S' : 'W', acc: c in ACC && c !== 'ü' })
      continue
    }
    switch (c) {
      case 'b':
      case 'v':
        u.push({ ph: soft && pv !== 'n' ? 'β' : 'b' })
        break
      case 'd':
        u.push({ ph: i > 0 && pv !== 'n' && pv !== 'l' ? 'ð' : 'd' })
        break
      case 'g':
        if (nx === 'e' || nx === 'i' || nx === 'é' || nx === 'í') u.push({ ph: 'x' })
        else u.push({ ph: soft && pv !== 'n' ? 'ɣ' : 'ɡ' })
        break
      case 'c':
        if (nx === 'h') {
          u.push({ ph: 'tʃ' })
          i++
        } else if (nx === 'e' || nx === 'i' || nx === 'é' || nx === 'í') u.push({ ph: 'θ' })
        else u.push({ ph: 'k' })
        break
      case 'q':
        u.push({ ph: 'k' })
        break
      case 'z':
        u.push({ ph: 'θ' })
        break
      case 'j':
        u.push({ ph: 'x' })
        break
      case 'h':
        break
      case 'l':
        if (nx === 'l') {
          u.push({ ph: 'ʎ' })
          i++
        } else u.push({ ph: 'l' })
        break
      case 'y':
        // consonante ante vocal; si no, vocal i («rey», «y»)
        if (isVowel(nx)) u.push({ ph: 'ʝ' })
        else u.push({ ph: 'i', v: 'W' })
        break
      case 'ñ':
        u.push({ ph: 'ɲ' })
        break
      case 'r':
        if (nx === 'r') {
          u.push({ ph: 'r' })
          i++
        } else u.push({ ph: i === 0 || pv === 'n' || pv === 'l' || pv === 's' ? 'r' : 'ɾ' })
        break
      case 'x':
        u.push({ ph: 'ks' })
        break
      case 'w':
        u.push({ ph: 'w' })
        break
      case 'n':
        // n ante velar: ŋ; ante bilabial: m
        if (nx === 'c' && w[i + 2] !== 'e' && w[i + 2] !== 'i') u.push({ ph: 'ŋ' })
        else if (nx === 'g' || nx === 'k' || nx === 'q' || nx === 'j') u.push({ ph: 'ŋ' })
        else if (nx === 'b' || nx === 'v' || nx === 'p' || nx === 'm') u.push({ ph: 'm' })
        else u.push({ ph: 'n' })
        break
      default:
        if (/[a-zñ]/.test(c)) u.push({ ph: c })
    }
  }
  return u
}

/** Una palabra (en minúsculas, sin cifras) → fonemas. */
export function wordEs(word: string, stressed = !ATONE.has(word)): string {
  const u = units(word)
  // núcleos: grupos de vocales seguidas, partidos donde hay hiato (dos fuertes o una débil con tilde)
  const nuclei: { from: number; to: number; main: number }[] = []
  for (let i = 0; i < u.length; i++) {
    if (!u[i].v) continue
    let j = i
    while (j + 1 < u.length && u[j + 1].v) j++
    // [i..j] vocales seguidas: partir en sílabas
    let k = i
    while (k <= j) {
      let end = k
      const strongOrAcc = (q: Unit) => q.v === 'S' || (q.acc ?? false)
      // una fuerte (o débil con tilde) se lleva las débiles sin tilde de alrededor
      while (end + 1 <= j) {
        const a = u[end]
        const b = u[end + 1]
        if (strongOrAcc(a) && strongOrAcc(b)) break
        // débil + débil + fuerte: la primera débil va con la anterior solo si no hay fuerte antes
        if (!strongOrAcc(a) && !strongOrAcc(b) && end + 2 <= j && strongOrAcc(u[end + 2])) {
          end++
          break
        }
        end++
        if (strongOrAcc(a) && !strongOrAcc(b) && end + 1 <= j && strongOrAcc(u[end + 1])) break
      }
      let main = -1
      for (let m = k; m <= end; m++) if (strongOrAcc(u[m])) main = m
      if (main < 0) main = end // «ui», «iu»: la segunda
      nuclei.push({ from: k, to: end, main })
      k = end + 1
    }
    i = j
  }
  // sílaba acentuada
  let stress = -1
  if (stressed && nuclei.length) {
    const acc = nuclei.findIndex((n) => u.slice(n.from, n.to + 1).some((q) => q.acc))
    if (acc >= 0) stress = acc
    else if (nuclei.length === 1) stress = 0
    else {
      const last = word[word.length - 1]
      stress = isVowel(last) || last === 'n' || last === 's' || last === 'y' ? nuclei.length - 2 : nuclei.length - 1
    }
  }
  // escribir: las débiles que no son núcleo, semivocales (j/w delante, i/u detrás)
  const role = new Map<number, string>()
  nuclei.forEach((n, idx) => {
    for (let m = n.from; m <= n.to; m++) {
      if (m === n.main) role.set(m, (idx === stress ? 'ˈ' : '') + u[m].ph)
      else if (m < n.main) role.set(m, u[m].ph === 'i' ? 'j' : u[m].ph === 'u' ? 'w' : u[m].ph)
      else role.set(m, u[m].ph)
    }
  })
  let out = ''
  for (let m = 0; m < u.length; m++) out += role.get(m) ?? u[m].ph
  return out
}

/**
 * Una frase (ya con los números en letra) → fonemas: palabras separadas por espacio, comas y punto
 * final como pausas. La n final se asimila a la consonante de la palabra siguiente («en plataforma»
 * → «em plataˈfoɾma», «en cola» → «eŋ kˈola»).
 */
export function phraseEs(text: string): string {
  const parts = text
    .toLowerCase()
    .replace(/[-–—/]/g, ' ')
    .split(/([,.;:!?])/)
  const out: string[] = []
  for (const p of parts) {
    if (/^[,.;:!?]$/.test(p)) {
      if (out.length) out[out.length - 1] += p === ',' || p === ';' || p === ':' ? ',' : '.'
      continue
    }
    for (const w of p.split(/\s+/)) {
      const clean = w.replace(/[^a-záéíóúüñ]/g, '')
      if (clean) out.push(wordEs(clean))
    }
  }
  // entre palabras sin pausa: b/d/g suaves tras vocal o s/r («de la pista» → «ðe la»), y la n final
  // se asimila
  for (let i = 0; i + 1 < out.length; i++) {
    const prev = out[i].slice(-1)
    if ('aeiousɾr'.includes(prev)) {
      const soft: Record<string, string> = { b: 'β', d: 'ð', ɡ: 'ɣ' }
      const nx = out[i + 1]
      const k = nx[0] === 'ˈ' ? 1 : 0
      if (soft[nx[k]]) out[i + 1] = nx.slice(0, k) + soft[nx[k]] + nx.slice(k + 1)
    }
    if (!out[i].endsWith('n')) continue
    const f = out[i + 1].replace('ˈ', '')[0]
    if (f === 'p' || f === 'b' || f === 'm') out[i] = out[i].slice(0, -1) + 'm'
    else if (f === 'k' || f === 'ɡ' || f === 'x') out[i] = out[i].slice(0, -1) + 'ŋ'
  }
  let s = out.join(' ')
  if (!/[.,]$/.test(s)) s += '.'
  return s
}
