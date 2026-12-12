// Generación de palabras trampa a partir de la lista congelada (trampas-lista.ts).
// Funciona igual en la página y en Node (que lee TypeScript sin compilar): sin enums ni sintaxis que no se borre.
import type { Contrast } from './trampas-lista'

export interface TrapPair {
  correct: string
  trap: string
  /** «par»: está en la lista; «forma»: su forma -s, -ed o -ing (solo inglés). */
  origin: 'par' | 'forma'
}

const isVowel = (letter: string | undefined) => !!letter && 'aeiou'.includes(letter)

/**
 * Formas posibles de una palabra inglesa, en orden de preferencia, por terminación (-s, -ed, -ing).
 * Dentro de una terminación, la posición dice cómo se formó: 0 normal, 1 con la última consonante doble.
 */
function englishForms(word: string): string[][] {
  const last = word.at(-1) ?? ''
  const beforeLast = word.at(-2)
  const consonantY = last === 'y' && !isVowel(beforeLast)
  const stem = word.slice(0, -1)
  return [
    /(s|sh|ch|x|z)$/.test(word) ? [`${word}es`] : consonantY ? [`${stem}ies`] : [`${word}s`],
    last === 'e' ? [`${word}d`] : consonantY ? [`${stem}ied`] : [`${word}ed`, `${word}${last}ed`],
    last === 'e' && beforeLast !== 'e' ? [`${stem}ing`] : [`${word}ing`, `${word}${last}ing`],
  ]
}

const VOWELS = 'aeiouyäöü'

/**
 * Para `codaOnly`: ¿las dos palabras difieren en una sola letra, l por r o al revés, y esa letra va después de
 * vocal (o de vocal + «h» muda: «mehl») y cierra sílaba? En inglés, una «e» final muda no abre sílaba: «fire», «fires».
 */
export function isCodaSwap(correct: string, trap: string, language: 'en' | 'de'): boolean {
  if (correct.length !== trap.length) return false
  const changed = [...correct].flatMap((letter, index) => (letter === trap[index] ? [] : [index]))
  if (changed.length !== 1) return false
  const at = changed[0]!
  if ([correct[at], trap[at]].sort().join('') !== 'lr') return false
  const before = correct[at - 1] === 'h' ? correct[at - 2] : correct[at - 1]
  if (!before || !VOWELS.includes(before)) return false
  const after = correct.slice(at + 1)
  if (after === '' || !VOWELS.includes(after[0]!)) return true
  return language === 'en' && /^e[sd]?$/.test(after)
}

/**
 * Los pares de un contraste que existen en el modelo, con sus formas -s, -ed, -ing en inglés
 * (las dos palabras del par deben existir en esa forma) y, con `bothWays`, también al revés.
 */
export function expandPairs(contrast: Contrast, known: (word: string) => boolean): TrapPair[] {
  const found = new Map<string, TrapPair>()
  const add = (correct: string, trap: string, origin: TrapPair['origin']) => {
    if (contrast.codaOnly && !isCodaSwap(correct, trap, contrast.language)) return
    if (correct !== trap && known(correct) && known(trap) && !found.has(`${correct}>${trap}`)) {
      found.set(`${correct}>${trap}`, { correct, trap, origin })
    }
  }
  const directions = contrast.pairs.flatMap(([a, b]) => (contrast.bothWays ? [[a, b], [b, a]] : [[a, b]]))
  for (const [correct, trap] of directions as [string, string][]) {
    add(correct, trap, 'par')
    if (contrast.language !== 'en') continue
    const trapForms = englishForms(trap)
    // La misma forma en las dos palabras: «vatted» va con «batted», no con «bated».
    englishForms(correct).forEach((options, index) => {
      const position = options.findIndex((form, option) => known(form) && known(trapForms[index]?.[option] ?? ''))
      if (position >= 0) add(options[position]!, trapForms[index]![position]!, 'forma')
    })
  }
  return [...found.values()]
}

/** Una palabra trampa de una pregunta: qué palabra de la frase correcta reemplaza y qué contrastes la generaron. */
export interface Trap {
  word: string
  replaces: string
  contrasts: string[]
}

/** Para una palabra correcta: sus trampas, cada una con los contrastes que la generan. */
export type TrapFinder = (word: string) => Map<string, Set<string>>

/** Prepara la búsqueda de trampas de un idioma: los pares se expanden una sola vez. */
export function makeTrapFinder(contrasts: Contrast[], known: (word: string) => boolean): TrapFinder {
  const fromPairs = new Map<string, Map<string, Set<string>>>()
  for (const contrast of contrasts) {
    for (const { correct, trap } of expandPairs(contrast, known)) {
      const traps = fromPairs.get(correct) ?? new Map<string, Set<string>>()
      traps.set(trap, (traps.get(trap) ?? new Set<string>()).add(contrast.id))
      fromPairs.set(correct, traps)
    }
  }
  return (word) => {
    const found = new Map<string, Set<string>>()
    for (const [trap, ids] of fromPairs.get(word) ?? []) found.set(trap, new Set(ids))
    for (const contrast of contrasts) {
      for (const trap of applyRules(contrast, word, known)) found.set(trap, (found.get(trap) ?? new Set<string>()).add(contrast.id))
    }
    return found
  }
}

export interface TrapGrammar {
  /** La gramática de siempre (todas las frases de la pregunta y [unk]) más una variante por trampa. */
  grammar: string[]
  traps: Trap[]
}

/**
 * Agrega las trampas a la gramática. Cada trampa entra como una variante de la frase correcta con UNA palabra cambiada.
 * `correctPhrases`: las frases que valen como respuesta correcta, ya en palabras de Vosk.
 * `forbidden`: las palabras de todas las frases de la pregunta; una trampa nunca puede ser una de ellas.
 */
export function addTraps(
  baseGrammar: string[],
  correctPhrases: string[],
  forbidden: Set<string>,
  findTraps: TrapFinder,
  unknown: string,
): TrapGrammar {
  const variants: string[] = []
  const traps = new Map<string, Trap>()
  for (const phrase of correctPhrases) {
    const words = phrase.split(' ')
    words.forEach((word, index) => {
      for (const [trap, contrasts] of findTraps(word)) {
        if (forbidden.has(trap)) continue
        variants.push([...words.slice(0, index), trap, ...words.slice(index + 1)].join(' '))
        const key = `${word}>${trap}`
        const known = traps.get(key)
        traps.set(key, { word: trap, replaces: word, contrasts: [...new Set([...(known?.contrasts ?? []), ...contrasts])].sort() })
      }
    })
  }
  const base = baseGrammar.filter((phrase) => phrase !== unknown)
  return { grammar: [...new Set([...base, ...variants]), unknown], traps: [...traps.values()] }
}

/** Las trampas que aparecen en lo que entendió el motor. */
export function trapsHeard(heard: string, traps: Trap[]): Trap[] {
  const words = new Set(heard.split(/\s+/).filter(Boolean))
  return traps.filter((trap) => words.has(trap.word))
}

/** Lo que dan las reglas de escritura para una palabra: una trampa por cada lugar donde coincide cada regla. */
export function applyRules(contrast: Contrast, word: string, known: (word: string) => boolean): string[] {
  const results: string[] = []
  for (const rule of contrast.rules) {
    const pattern = new RegExp(rule.pattern, 'g')
    const found: string[] = []
    for (const match of word.matchAll(pattern)) {
      const start = match.index
      const replaced = match[0].replace(new RegExp(rule.pattern), rule.replace)
      const candidate = word.slice(0, start) + replaced + word.slice(start + match[0].length)
      if (candidate !== word && known(candidate)) found.push(candidate)
    }
    results.push(...found)
    if (contrast.firstFound && found.length) break
  }
  return [...new Set(results)]
}
