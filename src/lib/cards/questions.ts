import { comparePhrase, isClosePhrase, normalize } from '../scenes/match'
import { QUESTION_TYPES } from '../types'
import type { Gender, Grade, LanguageId, QuestionType } from '../types'
import { splitArticle } from './german'

/**
 * Alterna los tipos de pregunta: al acertar pasa al siguiente y con «Otra vez» repite el mismo.
 * Sin una voz del idioma no se puede escuchar, así que ese tipo se omite.
 */
export function nextQuestion(
  last: { question: QuestionType; grade: Grade } | null,
  hasVoice: boolean,
): QuestionType {
  const position = last ? QUESTION_TYPES.indexOf(last.question) + (last.grade === 1 ? 0 : 1) : 0
  const question = QUESTION_TYPES[position % QUESTION_TYPES.length] ?? 'recognize'
  return question === 'listen' && !hasVoice ? 'write' : question
}

export interface WrittenCard {
  language: LanguageId
  text: string
  gender: Gender | null
}

/**
 * correct: con las palabras a las que les faltó una letra especial o el apóstrofo.
 * article: el sustantivo está bien y solo falla o falta el artículo alemán.
 */
export type WrittenResult =
  | { kind: 'correct'; spellingFixes: string[] }
  | { kind: 'article'; article: Gender }
  | { kind: 'close' }
  | { kind: 'wrong' }

/** Formas válidas de escribir la tarjeta: lo que va entre paréntesis y el «to» inglés son opcionales. */
function validForms({ language, text, gender }: WrittenCard): string[] {
  const withoutNotes = text.replace(/\([^)]*\)/g, ' ').trim()
  const forms = normalize(withoutNotes) ? [text, withoutNotes] : [text]
  if (language === 'en') return [...forms, ...forms.map((form) => form.replace(/^to\s+(?=\S)/i, ''))]
  const needsArticle = language === 'de' && gender !== null && !splitArticle(text)
  return needsArticle ? [...forms, ...forms.map((form) => `${gender} ${form}`)] : forms
}

export function checkWritten(card: WrittenCard, input: string): WrittenResult {
  const { language } = card
  if (!normalize(input)) return { kind: 'wrong' }
  const forms = validForms(card)
  const [spellingFixes] = forms
    .flatMap((form) => {
      const fixes = comparePhrase(input, form, language)
      return fixes ? [fixes] : []
    })
    .sort((a, b) => a.length - b.length)
  if (spellingFixes) return { kind: 'correct', spellingFixes }

  if (language === 'de') {
    const article = splitArticle(card.text)?.article ?? card.gender
    const withoutArticle = (text: string) => text.trim().replace(/^(der|die|das)\s+/i, '')
    const hasSameNoun = forms.some((form) => comparePhrase(withoutArticle(input), withoutArticle(form), language))
    if (article && hasSameNoun) return { kind: 'article', article }
  }
  return { kind: forms.some((form) => isClosePhrase(input, form, language)) ? 'close' : 'wrong' }
}
