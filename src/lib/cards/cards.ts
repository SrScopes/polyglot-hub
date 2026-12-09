import { addErrors } from '../errorLog'
import { cardError } from '../errorRecords'
import type { WrittenAnswer } from '../errorRecords'
import { createId } from '../id'
import { normalize } from '../scenes/match'
import type { Scene } from '../scenes/types'
import { QUESTION_TYPES } from '../types'
import type {
  AppData,
  CardContent,
  DeletedCard,
  Flashcard,
  Grade,
  LanguageId,
  QuestionType,
  SceneRun,
} from '../types'
import { review } from './scheduler'

// Funciones puras, como las de session.ts: guardar el resultado es tarea de storage.ts.

export const MAX_CARD_TEXT = 200

export const toSeconds = (ms: number) => Math.floor(ms / 1000)

/** Dos tarjetas son la misma si coinciden el idioma y el texto, sin contar mayúsculas ni puntuación. */
export const cardKey = (language: LanguageId, text: string) => `${language}:${normalize(text) || text.trim()}`

/** La del texto actual y la del texto que tenía en su escena, si se editó. */
export function cardKeys({ language, text, origin }: Flashcard): string[] {
  return [...new Set([cardKey(language, text), ...(origin ? [cardKey(language, origin.text)] : [])])]
}

export function findByText(cards: Flashcard[], language: LanguageId, text: string): Flashcard | undefined {
  const key = cardKey(language, text)
  return cards.find((card) => card.language === language && cardKey(language, card.text) === key)
}

function createCard(content: CardContent, origin: Flashcard['origin'], now: number): Flashcard {
  const createdAt = new Date(now).toISOString()
  return { ...content, id: createId(), origin, createdAt, updatedAt: createdAt, reviews: [], schedule: null }
}

/** Agrega una tarjeta escrita a mano. Si ya existe, no cambia nada. */
export function addCard(data: AppData, content: CardContent, now: number): AppData {
  if (findByText(data.cards, content.language, content.text)) return data
  const key = cardKey(content.language, content.text)
  return {
    ...data,
    cards: [...data.cards, createCard(content, null, now)],
    deletedCards: data.deletedCards.filter((deleted) => deleted.key !== key),
  }
}

/** Cambia el contenido sin tocar los repasos. Si el texto nuevo es el de otra tarjeta, no cambia nada. */
export function editCard(data: AppData, id: string, content: CardContent, now: number): AppData {
  const same = findByText(data.cards, content.language, content.text)
  if (same && same.id !== id) return data
  const updatedAt = new Date(now).toISOString()
  return { ...data, cards: data.cards.map((card) => (card.id === id ? { ...card, ...content, updatedAt } : card)) }
}

export function deleteCard(data: AppData, id: string, now: number): AppData {
  const card = data.cards.find((candidate) => candidate.id === id)
  if (!card) return data
  const keys = cardKeys(card)
  const marks: DeletedCard[] = keys.map((key) => ({ key, deletedAt: new Date(now).toISOString() }))
  return {
    ...data,
    cards: data.cards.filter((candidate) => candidate.id !== id),
    deletedCards: [...data.deletedCards.filter(({ key }) => !keys.includes(key)), ...marks],
  }
}

type SceneVocabulary = Pick<Scene, 'id' | 'language' | 'vocabulary'>

/** Agrega el vocabulario de las escenas que falte, sin repetir tarjetas ni revivir las borradas. */
export function addSceneCards(data: AppData, scenes: SceneVocabulary[], now: number): AppData {
  const known = new Set([...data.cards.flatMap(cardKeys), ...data.deletedCards.map(({ key }) => key)])
  const added: Flashcard[] = []
  for (const { id: sceneId, language, vocabulary } of scenes) {
    for (const { text, es, note, pinyin, gender } of vocabulary) {
      const key = cardKey(language, text)
      if (known.has(key)) continue
      known.add(key)
      added.push(createCard({ language, text, es, note, pinyin, gender }, { sceneId, text }, now))
    }
  }
  return added.length > 0 ? { ...data, cards: [...data.cards, ...added] } : data
}

/** Escenas ya terminadas en modo Leer. */
export function finishedScenes<S extends SceneVocabulary>(scenes: S[], runs: SceneRun[]): S[] {
  const finished = new Set(runs.filter((run) => run.mode === 'leer').map((run) => run.sceneId))
  return scenes.filter((scene) => finished.has(scene.id))
}

export function gradeCard(
  data: AppData,
  id: string,
  answer: { grade: Grade; question: QuestionType },
  now: number,
): AppData {
  const { grade, question } = answer
  return {
    ...data,
    cards: data.cards.map((card) => {
      if (card.id !== id) return card
      const schedule = review(card.schedule, grade, toSeconds(now))
      const reviews = [...card.reviews, [schedule.lastReviewAt, grade, QUESTION_TYPES.indexOf(question)]]
      return { ...card, schedule, reviews: reviews as Flashcard['reviews'] }
    }),
  }
}

/** Califica la tarjeta y, si el repaso fue un error (cardError), lo guarda. */
export function answerCard(
  data: AppData,
  id: string,
  answer: { grade: Grade; question: QuestionType; written: WrittenAnswer },
  now: number,
): AppData {
  const card = data.cards.find((candidate) => candidate.id === id)
  if (!card) return data
  const error = cardError(card, answer.grade, answer.written, now)
  return addErrors(gradeCard(data, id, answer, now), error ? [error] : [])
}

export function lastReview(card: Flashcard): { grade: Grade; question: QuestionType } | null {
  const [, grade, question] = card.reviews.at(-1) ?? []
  return grade === undefined ? null : { grade, question: QUESTION_TYPES[question ?? 0] ?? 'recognize' }
}
