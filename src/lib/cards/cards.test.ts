import { DefaultScheduler } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { toDateKey } from '../dates'
import { findScene, SCENES } from '../scenes/library'
import type { Scene } from '../scenes/types'
import { createDefaultData } from '../schema'
import type { AppData, CardContent, Flashcard, Grade, LanguageId, QuestionType } from '../types'
import { addCard, addSceneCards, deleteCard, editCard, finishedScenes, gradeCard, lastReview } from './cards'
import { mergeCards } from './merge'
import { buildQueue, describeQueue, formatInterval } from './queue'
import { replay, review } from './scheduler'

const at = (day: number, hour = 9, minute = 0) => new Date(2026, 11, day, hour, minute).getTime()
const MINUTE = 60_000

const content = (text: string, language: LanguageId = 'de'): CardContent => ({
  ...{ language, text, es: `${text} (es)`, note: null, pinyin: null, gender: null },
})
const withCards = (texts: string[], language: LanguageId = 'de', data = createDefaultData()) =>
  texts.reduce((current, text) => addCard(current, content(text, language), at(1)), data)

function cardOf(data: AppData, text: string): Flashcard {
  const card = data.cards.find((candidate) => candidate.text === text)
  if (!card) throw new Error(`No está la tarjeta ${text}`)
  return card
}
const grade = (data: AppData, text: string, value: Grade, now: number, question: QuestionType = 'recognize') =>
  gradeCard(data, cardOf(data, text).id, { grade: value, question }, now)
/** Aprendida el día indicado: sale de los pasos de minutos y queda para otro día. */
const learn = (data: AppData, text: string, now: number) =>
  grade(grade(data, text, 3, now), text, 3, now + 10 * MINUTE)
const queueOf = (data: AppData, now: number, scope: LanguageId | 'all' = 'all') =>
  buildQueue(data.cards, data.settings.cards, scope, now)
const textsOf = (cards: Flashcard[]) => cards.map((card) => card.text)
const dueDay = (data: AppData, text: string) => toDateKey(new Date((cardOf(data, text).schedule?.dueAt ?? 0) * 1000))

describe('algoritmo', () => {
  it('coincide con el programador completo de la librería', async () => {
    const reference = await DefaultScheduler({ version: 'FSRS-6' })
    const grades: Grade[] = [3, 2, 3, 3, 1, 3, 4, 2, 1, 1, 3, 3, 4]
    // A mediodía UTC los días de la librería y los locales coinciden.
    let seconds = Date.UTC(2026, 11, 7, 17) / 1000
    let mine = null as ReturnType<typeof review> | null
    let theirs = reference.newCard({ now: new Date(seconds * 1000) })
    for (const value of grades) {
      mine = review(mine, value, seconds)
      theirs = reference.review({ card: theirs, grade: value, now: new Date(seconds * 1000) }).card
      expect(mine.dueAt * 1000).toBe(theirs.dueAt.getTime())
      expect(mine.stability).toBe(theirs.stability)
      expect(mine.difficulty).toBe(theirs.difficulty)
      seconds = mine.dueAt
    }
  })

  it('los botones dan intervalos en orden', () => {
    const learned = replay([[at(7) / 1000, 3, 0], [at(7, 9, 10) / 1000, 3, 1]])
    const now = learned?.dueAt ?? 0
    const intervals = ([1, 2, 3, 4] as const).map((value) => review(learned, value, now).dueAt - now)
    expect(intervals).toEqual([...intervals].sort((a, b) => a - b))
    expect(formatInterval(intervals[0] ?? 0)).toBe('10 min')
  })

  it('el día cambia a medianoche local y no a las 6 p. m.', () => {
    const first = review(null, 3, at(7, 17) / 1000)
    const sameEvening = review(first, 3, at(7, 19) / 1000)
    const sameAfternoon = review(review(null, 3, at(7, 14) / 1000), 3, at(7, 16) / 1000)
    expect(sameEvening.stability).toBe(sameAfternoon.stability)
    // De las 11 p. m. a las 7 a. m. sí pasó un día.
    const nextMorning = review(review(null, 3, at(7, 23) / 1000), 3, at(8, 7) / 1000)
    expect(nextMorning.stability).toBeGreaterThan(sameEvening.stability)
  })

  it('no falla si el reloj de otro equipo iba adelantado', () => {
    const ahead = review(null, 3, at(9) / 1000)
    expect(review(ahead, 3, at(8) / 1000).lastReviewAt).toBe(at(9) / 1000)
  })

  it('recalcular desde el historial da el mismo estado', () => {
    let data = learn(withCards(['neu']), 'neu', at(7))
    data = grade(data, 'neu', 1, at(9, 20), 'write')
    data = grade(data, 'neu', 3, at(9, 20, 11), 'write')
    const { reviews, schedule } = cardOf(data, 'neu')
    expect(reviews).toHaveLength(4)
    expect(replay(reviews)).toEqual(schedule)
    expect(lastReview(cardOf(data, 'neu'))).toEqual({ grade: 3, question: 'write' })
  })
})

describe('crear, editar y borrar', () => {
  const scene = findScene('de-a1-01') as Scene

  it('el vocabulario de una escena se agrega una sola vez', () => {
    const data = addSceneCards(createDefaultData(), [scene], at(7))
    expect(data.cards).toHaveLength(scene.vocabulary.length)
    expect(cardOf(data, 'neu')).toMatchObject({ language: 'de', es: 'nuevo', origin: { sceneId: 'de-a1-01' } })
    expect(addSceneCards(data, [scene], at(8))).toBe(data)
  })

  it('respeta las que ya se crearon a mano', () => {
    const data = addSceneCards(withCards(['guten morgen!']), [scene], at(7))
    expect(data.cards).toHaveLength(scene.vocabulary.length)
    expect(textsOf(data.cards)).not.toContain('Guten Morgen')
  })

  it('no duplica al crear ni al editar, pero el mismo texto vale en otro idioma', () => {
    const data = withCards(['Hand', 'Arm'])
    expect(addCard(data, content('¡hand!'), at(7))).toBe(data)
    expect(editCard(data, cardOf(data, 'Arm').id, content('hand'), at(7))).toBe(data)
    expect(addCard(data, content('hand', 'en'), at(7)).cards).toHaveLength(3)
  })

  it('editar conserva los repasos y no revive el texto original de la escena', () => {
    let data = learn(addSceneCards(createDefaultData(), [scene], at(7)), 'neu', at(7))
    const before = cardOf(data, 'neu')
    data = editCard(data, before.id, { ...content('neu, neue'), es: 'nuevo, nueva' }, at(8))
    expect(cardOf(data, 'neu, neue')).toMatchObject({ reviews: before.reviews, schedule: before.schedule })
    expect(addSceneCards(data, [scene], at(8))).toBe(data)
  })

  it('una tarjeta borrada no vuelve con la escena, pero sí a mano', () => {
    let data = addSceneCards(createDefaultData(), [scene], at(7))
    data = deleteCard(data, cardOf(data, 'neu').id, at(8))
    expect(addSceneCards(data, [scene], at(9))).toBe(data)
    data = addCard(data, content('neu'), at(9))
    expect(cardOf(data, 'neu').reviews).toEqual([])
    expect(data.deletedCards).toEqual([])
  })

  it('reconoce las escenas ya terminadas en modo Leer', () => {
    const errors = { gramatica: 0, trato: 0, significado: 0, natural: 0 }
    const run = { id: 'r', sceneId: 'de-a1-01', date: '2026-12-06', finishedAt: 'x', errors }
    expect(finishedScenes(SCENES, [{ ...run, mode: 'escuchar' }])).toEqual([])
    expect(finishedScenes(SCENES, [{ ...run, mode: 'leer' }])).toEqual([scene])
  })
})

describe('lo que toca hoy', () => {
  const words = Array.from({ length: 15 }, (_, index) => `Wort ${index + 1}`)

  it('limita las nuevas y las vuelve a dar al día siguiente', () => {
    let data = withCards(words)
    expect(queueOf(data, at(7))).toMatchObject({ newCount: 10, reviewCount: 0, heldBackCount: 5 })
    for (const word of words.slice(0, 10)) data = learn(data, word, at(7))
    expect(queueOf(data, at(7, 20))).toMatchObject({ cards: [], newCount: 0, heldBackCount: 5 })
    expect(queueOf(data, at(8))).toMatchObject({ newCount: 5, heldBackCount: 0 })
  })

  it('el límite es el total entre idiomas, y en «todos» se turnan', () => {
    let data = withCards(['one', 'two'], 'en', withCards(words))
    expect(textsOf(queueOf(data, at(7)).cards).slice(0, 5)).toEqual(['one', 'Wort 1', 'two', 'Wort 2', 'Wort 3'])
    for (const word of words.slice(0, 9)) data = learn(data, word, at(7))
    expect(queueOf(data, at(7, 12), 'en').newCount).toBe(1)
  })

  it('un repaso toca desde que empieza su día, aunque lo hayas visto de noche', () => {
    const data = learn(withCards(['neu']), 'neu', at(7, 22))
    expect(dueDay(data, 'neu')).toBe('2026-12-09')
    expect(queueOf(data, at(8, 23)).cards).toEqual([])
    expect(queueOf(data, at(9, 6))).toMatchObject({ reviewCount: 1, newCount: 0 })
  })

  it('limita los repasos, empezando por los más atrasados, y no cuenta dos veces la misma tarjeta', () => {
    let data = withCards(['a1', 'b2', 'c3'])
    data = learn(learn(learn(data, 'b2', at(2)), 'c3', at(3)), 'a1', at(4))
    data = { ...data, settings: { ...data.settings, cards: { newPerDay: 0, reviewsPerDay: 2 } } }
    expect(queueOf(data, at(20))).toMatchObject({ reviewCount: 2, heldBackCount: 1 })
    expect(textsOf(queueOf(data, at(20)).cards)).toEqual(['b2', 'c3'])
    data = grade(data, 'b2', 1, at(20))
    data = grade(data, 'b2', 1, at(20, 9, 10))
    // b2 sigue en la ronda porque se está reaprendiendo, sin quitarle su lugar a c3.
    expect(textsOf(queueOf(data, at(20, 9, 11)).cards)).toEqual(['c3', 'b2'])
    expect(textsOf(queueOf(data, at(20, 9, 30)).cards)).toEqual(['b2', 'c3'])
  })

  it('describe la cuenta en español', () => {
    const describeCounts = (reviewCount: number, newCount: number) =>
      describeQueue({ cards: [], heldBackCount: 0, reviewCount, newCount })
    expect(describeCounts(8, 10)).toBe('18 tarjetas hoy: 8 repasos y 10 nuevas')
    expect(describeCounts(1, 0)).toBe('1 tarjeta hoy: 1 repaso')
    expect(describeCounts(0, 0)).toBe('Sin tarjetas por repasar hoy')
  })

  it.each([
    [20, '1 min'],
    [600, '10 min'],
    [5 * 3_600, '5 h'],
    [86_400, '1 día'],
    [11 * 86_400, '11 días'],
    [46 * 86_400, '1.5 meses'],
    [365 * 86_400, '1 año'],
  ])('%i segundos se leen «%s»', (seconds, text) => {
    expect(formatInterval(seconds)).toBe(text)
  })
})

describe('combinar dos equipos', () => {
  const scene = findScene('de-a1-01') as Scene
  /** Cada equipo terminó la escena por su cuenta, así que los identificadores son distintos. */
  const phone = addSceneCards(createDefaultData(), [scene], at(5))
  const computer = addSceneCards(createDefaultData(), [scene], at(6))

  it('une los repasos de la misma tarjeta y recalcula su fecha', () => {
    const onPhone = learn(phone, 'neu', at(7))
    const onComputer = grade(learn(computer, 'neu', at(7, 8)), 'neu', 3, at(10))
    const merged = mergeCards(onPhone, onComputer)
    expect(merged.cards).toHaveLength(scene.vocabulary.length)
    const card = merged.cards.find(({ text }) => text === 'neu')
    expect(card?.reviews).toHaveLength(5)
    expect(card?.schedule).toEqual(replay(card?.reviews ?? []))
    expect(mergeCards(merged, onComputer)).toEqual(merged)
    // Da lo mismo en qué equipo se combine.
    const reversed = mergeCards(onComputer, onPhone).cards.find(({ text }) => text === 'neu')
    expect(reversed?.schedule).toEqual(card?.schedule)
  })

  it('gana la última edición', () => {
    const edited = editCard(computer, cardOf(computer, 'neu').id, { ...content('neu, neue'), es: 'nuevo, nueva' }, at(8))
    const merged = mergeCards(learn(phone, 'neu', at(7)), edited)
    expect(merged.cards).toHaveLength(scene.vocabulary.length)
    expect(merged.cards.find(({ text }) => text === 'neu, neue')?.reviews).toHaveLength(2)
  })

  it('lo borrado en un equipo no regresa desde el otro', () => {
    const deleted = deleteCard(phone, cardOf(phone, 'neu').id, at(8))
    for (const merged of [mergeCards(deleted, computer), mergeCards(computer, deleted)]) {
      expect(textsOf(merged.cards)).not.toContain('neu')
      expect(merged.deletedCards).toHaveLength(1)
    }
    const recreated = addCard(deleted, content('neu'), at(9))
    expect(textsOf(mergeCards(deleted, recreated).cards)).toContain('neu')
  })

  it('si dos tarjetas distintas acaban con el mismo texto, se unen', () => {
    const both = withCards(['Hand', 'Arm'])
    const renamed = editCard(deleteCard(both, cardOf(both, 'Hand').id, at(2)), cardOf(both, 'Arm').id, content('Hand'), at(3))
    expect(textsOf(mergeCards(both, renamed).cards)).toEqual(['Hand'])
  })
})
