import type { CardReview, DeletedCard, Flashcard } from '../types'
import { cardKey, cardKeys } from './cards'
import { replay } from './scheduler'

export interface CardCollection {
  cards: Flashcard[]
  deletedCards: DeletedCard[]
}

function mergeReviews(a: CardReview[], b: CardReview[]): CardReview[] {
  const byMoment = new Map([...b, ...a].map((review) => [review[0], review]))
  return [...byMoment.values()].sort((x, y) => x[0] - y[0])
}

/** Une dos copias de una tarjeta: el contenido editado al último y los repasos de ambas. */
function mergeCard(mine: Flashcard, theirs: Flashcard): Flashcard {
  const newest = theirs.updatedAt > mine.updatedAt ? theirs : mine
  const reviews = mergeReviews(mine.reviews, theirs.reviews)
  return {
    ...newest,
    id: mine.id,
    origin: mine.origin ?? theirs.origin,
    createdAt: mine.createdAt < theirs.createdAt ? mine.createdAt : theirs.createdAt,
    reviews,
    schedule: replayIfNeeded(reviews, mine, theirs),
  }
}

/** Solo recalcula si de verdad se mezclaron repasos de los dos lados. */
function replayIfNeeded(reviews: CardReview[], ...copies: Flashcard[]): Flashcard['schedule'] {
  const complete = copies.find((copy) => copy.reviews.length === reviews.length)
  return complete ? complete.schedule : replay(reviews)
}

/** Lo que identifica a una tarjeta entre equipos, aunque cada uno la haya creado por su cuenta. */
const identities = ({ id, language, text, origin }: Flashcard) => [
  `id ${id}`,
  `text ${cardKey(language, text)}`,
  ...(origin ? [`origin ${cardKey(language, origin.text)}`] : []),
]

function joinCopies(cards: Flashcard[]): Flashcard[] {
  const joined: Flashcard[] = []
  const positions = new Map<string, number>()
  for (const card of cards) {
    const position = identities(card).map((identity) => positions.get(identity)).find((found) => found !== undefined)
    const index = position ?? joined.length
    const current = joined[index]
    const next = current ? mergeCard(current, card) : card
    joined[index] = next
    for (const identity of [...identities(card), ...identities(next)]) positions.set(identity, index)
  }
  // Unir dos puede dejar a una tercera con el mismo texto: se repite hasta que no queden copias.
  return joined.length < cards.length ? joinCopies(joined) : joined
}

/**
 * Una tarjeta borrada en cualquiera de los dos lados no regresa, salvo que se haya creado o editado
 * a mano después de borrarla.
 */
export function mergeCards(mine: CardCollection, theirs: CardCollection): CardCollection {
  const deletedAt = new Map<string, string>()
  for (const { key, deletedAt: date } of [...mine.deletedCards, ...theirs.deletedCards]) {
    if (date > (deletedAt.get(key) ?? '')) deletedAt.set(key, date)
  }
  const isAlive = (card: Flashcard) => {
    const isHandmade = card.origin === null || card.updatedAt !== card.createdAt
    return cardKeys(card).every((key) => {
      const date = deletedAt.get(key)
      return date === undefined || (isHandmade && card.updatedAt > date)
    })
  }
  const cards = joinCopies([...mine.cards, ...theirs.cards].filter(isAlive))
  const aliveKeys = new Set(cards.flatMap(cardKeys))
  return {
    cards,
    deletedCards: [...deletedAt]
      .filter(([key]) => !aliveKeys.has(key))
      .map(([key, date]) => ({ key, deletedAt: date })),
  }
}
