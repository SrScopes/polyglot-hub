import type { LanguageId } from '../types'
import { foldAccents } from './accents'
import { compareEnglish, toFullForms } from './english'
import type { ChoiceNode, SceneOption } from './types'

/** Letras que un teclado en español no tiene, para ofrecerlas como botones. */
export const SPECIAL_LETTERS: Partial<Record<LanguageId, string[]>> = { de: ['ä', 'ö', 'ü', 'ß'] }

/** Sin mayúsculas, puntuación ni espacios repetidos. */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

/**
 * Deja iguales las formas equivalentes. Alemán: «heiße», «heisse» y «heise», o «schön», «schoen»
 * y «schon». Inglés: «I'm» y «I am». Chino: con o sin espacios, porque no separa palabras.
 * En todos, los nombres valen con o sin tilde: «José» y «Jose».
 */
function simplify(text: string, language: LanguageId): string {
  if (language === 'en') return toFullForms(text)
  const plain = foldAccents(normalize(text), { keepUmlauts: language === 'de' })
  if (language === 'zh') return plain.replace(/ /g, '')
  if (language !== 'de') return plain
  return plain
    .replace(/ä|ae/g, 'a')
    .replace(/ö|oe/g, 'o')
    .replace(/ü|ue/g, 'u')
    .replace(/ß|ss/g, 's')
}

/** Frases que valen para una opción: la suya, las de "accept" y estas con el saludo inicial de la opción. */
export function validPhrases({ text, accept }: SceneOption): string[] {
  const opening = /^.+?[.!?]+(?=\s)/u.exec(text)?.[0]
  const withOpening = opening ? accept.map((phrase) => `${opening} ${phrase}`) : []
  return [text, ...accept, ...withOpening]
}

interface Candidate {
  index: number
  option: SceneOption
  phrase: string
}

const RESULT_ORDER = { correcto: 0, rama: 1, error: 2 }

/** Todas las frases posibles, primero las de la opción correcta. */
function listCandidates(choice: ChoiceNode): Candidate[] {
  return choice.options
    .flatMap((option, index) => validPhrases(option).map((phrase) => ({ index, option, phrase })))
    .sort((a, b) => RESULT_ORDER[a.option.result] - RESULT_ORDER[b.option.result])
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row]
    for (let column = 1; column <= b.length; column += 1) {
      const substitution = (previous[column - 1] ?? 0) + (a[row - 1] === b[column - 1] ? 0 : 1)
      current.push(Math.min(substitution, (previous[column] ?? 0) + 1, (current[column - 1] ?? 0) + 1))
    }
    previous = current
  }
  return previous[b.length] ?? 0
}

/** De 0 (nada que ver) a 1 (idénticas). */
export function similarity(a: string, b: string): number {
  const length = Math.max(a.length, b.length)
  return length === 0 ? 1 : 1 - editDistance(a, b) / length
}

/**
 * phrase: la frase válida que coincidió, bien escrita.
 * spellingFixes: palabras aceptadas a las que les faltó una letra especial o el apóstrofo, ya corregidas.
 */
export type WrittenMatch =
  | { kind: 'match'; index: number; phrase: string; spellingFixes: string[] }
  | { kind: 'close' }
  | { kind: 'none' }

const CLOSE_SIMILARITY = 0.8

/** Palabras de la frase a las que les faltó una letra especial, o null si no es la misma frase. */
function compareLetters(input: string, phrase: string, language: LanguageId): string[] | null {
  if (simplify(input, language) !== simplify(phrase, language)) return null
  if (language !== 'de') return []
  // Una tilde que falta en un nombre no se avisa: solo las letras propias del alemán.
  const toLetters = (text: string) => foldAccents(normalize(text), { keepUmlauts: true })
  const writtenWords = toLetters(input).split(' ')
  // Con sus mayúsculas originales, porque en alemán los sustantivos las llevan. Se separa igual que
  // en normalize(), para que un nombre con guion no desacomode las posiciones.
  return phrase
    .split(/[\s\p{P}\p{S}]+/u)
    .filter(Boolean)
    .filter((word, position) => toLetters(word) !== writtenWords[position])
}

/**
 * Compara lo escrito con una frase. Devuelve las palabras a las que les faltó una letra especial
 * o el apóstrofo, ya corregidas, o null si no es la misma frase.
 */
export function comparePhrase(input: string, phrase: string, language: LanguageId): string[] | null {
  return language === 'en' ? compareEnglish(input, phrase) : compareLetters(input, phrase, language)
}

/** No es la misma frase, pero se parece lo suficiente para ser un error de dedo. */
export function isClosePhrase(input: string, phrase: string, language: LanguageId): boolean {
  return similarity(simplify(phrase, language), simplify(input, language)) >= CLOSE_SIMILARITY
}

export function matchWritten(choice: ChoiceNode, input: string, language: LanguageId): WrittenMatch {
  if (!normalize(input)) return { kind: 'none' }
  const candidates = listCandidates(choice)

  // Gana la que se escribió sin faltas; entre iguales, la respuesta correcta.
  const [best] = candidates
    .flatMap(({ index, phrase }) => {
      const spellingFixes = comparePhrase(input, phrase, language)
      return spellingFixes ? [{ index, phrase, spellingFixes }] : []
    })
    .sort((a, b) => a.spellingFixes.length - b.spellingFixes.length)
  if (best) return { kind: 'match', ...best }

  const isClose = candidates.some(
    ({ option, phrase }) => option.result === 'correcto' && isClosePhrase(input, phrase, language),
  )
  return { kind: isClose ? 'close' : 'none' }
}

export interface SpokenMatch {
  index: number
  phrase: string
}

const SPOKEN_SIMILARITY = 0.8
const SPOKEN_MARGIN = 0.04

/**
 * Busca qué opción se dijo entre lo que entendió el micrófono. Es flexible con las respuestas
 * buenas y estricta con las equivocadas: un error solo cuenta si se entendió palabra por palabra.
 * Devuelve null si no está claro, para pedir que se repita.
 */
export function matchSpoken(choice: ChoiceNode, heard: string[], language: LanguageId): SpokenMatch | null {
  const spoken = heard.map((text) => simplify(text, language)).filter(Boolean)
  // Al hablar, el apóstrofo lo pone el reconocedor: si falta, no es falta del usuario.
  const isSame = (phrase: string) =>
    language === 'en'
      ? heard.some((text) => compareEnglish(text, phrase) !== null)
      : spoken.includes(simplify(phrase, language))
  const candidates = listCandidates(choice)

  // Los candidatos empiezan por la respuesta correcta: si alguna alternativa coincide, gana ella.
  const exact = candidates.find(({ phrase }) => isSame(phrase))
  if (exact) return { index: exact.index, phrase: exact.phrase }

  const ranked = candidates
    .map(({ index, option, phrase }) => ({
      index,
      option,
      phrase,
      score: Math.max(0, ...spoken.map((text) => similarity(simplify(phrase, language), text))),
    }))
    .sort((a, b) => b.score - a.score)
  const best = ranked[0]
  if (!best || best.score < SPOKEN_SIMILARITY || best.option.result === 'error') return null
  const rival = ranked.find(({ index }) => index !== best.index)
  return best.score - (rival?.score ?? 0) >= SPOKEN_MARGIN ? { index: best.index, phrase: best.phrase } : null
}
