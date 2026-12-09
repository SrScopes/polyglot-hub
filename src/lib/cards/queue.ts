import { LANGUAGE_IDS } from '../types'
import type { CardLimits, Flashcard, LanguageId } from '../types'
import { toSeconds } from './cards'

export type CardScope = LanguageId | 'all'

export interface DayQueue {
  /** En el orden en que tocan: aprendiendo, repasos y nuevas. */
  cards: Flashcard[]
  reviewCount: number
  newCount: number
  /** Las que tocaban hoy y quedan fuera por el límite diario. */
  heldBackCount: number
}

/** Segundos en que empieza el día local, más los días indicados. */
function dayStart(now: number, days = 0): number {
  const date = new Date(now)
  return toSeconds(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime())
}

/** Turna los idiomas: una de cada uno, conservando su orden. */
function alternateLanguages(cards: Flashcard[]): Flashcard[] {
  const groups = LANGUAGE_IDS.map((language) => cards.filter((card) => card.language === language))
  const longest = Math.max(...groups.map((group) => group.length))
  return Array.from({ length: longest }, (_, index) => groups.flatMap((group) => group[index] ?? [])).flat()
}

/** Cuánto queda hoy de cada límite. Ver varias veces la misma tarjeta en el día cuenta una sola vez. */
function remainingLimits(cards: Flashcard[], limits: CardLimits, today: number) {
  let { newPerDay, reviewsPerDay } = limits
  for (const { reviews } of cards) {
    const first = reviews[0]?.[0]
    const last = reviews.at(-1)?.[0]
    if (first === undefined || last === undefined || last < today) continue
    if (first >= today) newPerDay -= 1
    else reviewsPerDay -= 1
  }
  return { newLeft: Math.max(0, newPerDay), reviewsLeft: Math.max(0, reviewsPerDay) }
}

export function buildQueue(cards: Flashcard[], limits: CardLimits, scope: CardScope, now: number): DayQueue {
  const today = dayStart(now)
  const tomorrow = dayStart(now, 1)
  const { newLeft, reviewsLeft } = remainingLimits(cards, limits, today)
  const inScope = cards.filter((card) => scope === 'all' || card.language === scope)

  const dueAt = (card: Flashcard) => card.schedule?.dueAt ?? 0
  const due = inScope
    .filter((card) => card.schedule && card.schedule.dueAt < tomorrow)
    .sort((a, b) => dueAt(a) - dueAt(b))
  // Las que se están aprendiendo vuelven en minutos y no gastan límite: dejarlas a medias las haría olvidar.
  const learning = due.filter((card) => card.schedule?.phase !== 'review')
  const allReviews = due.filter((card) => card.schedule?.phase === 'review')
  const unseen = inScope.filter((card) => !card.schedule)
  const allNew = scope === 'all' ? alternateLanguages(unseen) : unseen

  const reviews = allReviews.slice(0, reviewsLeft)
  const fresh = allNew.slice(0, newLeft)
  const isReady = (card: Flashcard) => dueAt(card) <= toSeconds(now)
  return {
    cards: [
      ...learning.filter(isReady),
      ...reviews,
      ...fresh,
      // Si ya no queda nada más, no tiene caso esperar los minutos que faltan.
      ...learning.filter((card) => !isReady(card)),
    ],
    reviewCount: learning.length + reviews.length,
    newCount: fresh.length,
    heldBackCount: allReviews.length - reviews.length + (allNew.length - fresh.length),
  }
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** «18 tarjetas hoy: 8 repasos y 10 nuevas». */
export function describeQueue({ reviewCount, newCount }: DayQueue): string {
  const total = reviewCount + newCount
  if (total === 0) return 'Sin tarjetas por repasar hoy'
  const parts = [
    ...(reviewCount > 0 ? [plural(reviewCount, 'repaso', 'repasos')] : []),
    ...(newCount > 0 ? [plural(newCount, 'nueva', 'nuevas')] : []),
  ]
  return `${plural(total, 'tarjeta', 'tarjetas')} hoy: ${parts.join(' y ')}`
}

const DAY = 86_400

/** «10 min», «3 días», «1.5 meses». */
export function formatInterval(seconds: number): string {
  if (seconds < 3_600) return `${Math.max(1, Math.round(seconds / 60))} min`
  if (seconds < DAY) return `${Math.round(seconds / 3_600)} h`
  const days = Math.round(seconds / DAY)
  if (days < 31) return plural(days, 'día', 'días')
  const [amount, one, many] = days < 365 ? [days / 30.4, 'mes', 'meses'] : [days / 365, 'año', 'años']
  const rounded = Math.round(amount * 10) / 10
  return `${rounded.toLocaleString('es-MX')} ${rounded === 1 ? one : many}`
}
