import { GENDERS } from '../types'
import type { Gender } from '../types'

export interface NounWithArticle {
  article: Gender
  /** El artículo tal como se escribió, con o sin mayúscula. */
  written: string
  noun: string
}

const startsWithCapital = (word: string) => /^\p{Lu}/u.test(word)

/**
 * Separa el artículo del sustantivo: «der Bauingenieur», «der neue Kollege», «Die Rechnung, bitte».
 * Los sustantivos alemanes llevan mayúscula: por eso en «Das ist gut» no hay artículo.
 */
export function splitArticle(text: string): NounWithArticle | null {
  const [, written = '', noun = ''] = /^(der|die|das)\s+(\S.*)$/isu.exec(text.trim()) ?? []
  const article = GENDERS.find((gender) => gender === written.toLowerCase())
  if (!article) return null
  const words = noun.split(/\s+/)
  const hasNoun = startsWithCapital(written) ? startsWithCapital(words[0] ?? '') : words.some(startsWithCapital)
  return hasNoun ? { article, written, noun } : null
}
