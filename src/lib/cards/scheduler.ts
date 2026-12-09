import { dateChrono, defineScheduler } from 'ts-fsrs'
import {
  schedulerDesiredRetentionMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
} from 'ts-fsrs/middlewares'
import { FSRS6_DEFAULT_WEIGHTS, FSRS6Model } from 'ts-fsrs/models/fsrs-6'
import { CARD_PHASES } from '../types'
import type { CardReview, CardSchedule, Grade } from '../types'

// Único archivo que conoce la librería del algoritmo (FSRS-6). El resto de la app usa CardSchedule.

const scheduler = defineScheduler({ model: FSRS6Model, chrono: dateChrono })
  .use(
    schedulerDesiredRetentionMiddleware,
    schedulerLearningStepsMiddleware,
    schedulerMaximumIntervalMiddleware,
    schedulerMonotonicIntervalMiddleware,
  )
  .create({
    config: {
      weights: [...FSRS6_DEFAULT_WEIGHTS],
      enableShortTerm: true,
      numRelearningSteps: 1,
      fractionalDays: false,
      // Programa cada tarjeta para cuando la probabilidad de recordarla baje a 90 %.
      desiredRetention: 0.9,
      learningSteps: ['1m', '10m'],
      relearningSteps: ['10m'],
      allowModelOverride: false,
      maximumInterval: 36_500,
    },
  })

/**
 * La librería cambia de día a medianoche UTC, que en México son las 6 p. m. Se le da la hora local
 * como si fuera UTC para que sus días sean los del usuario.
 */
function toLocalClock(seconds: number): Date {
  const date = new Date(seconds * 1000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
}

function fromLocalClock(clock: Date): number {
  const date = new Date(
    clock.getUTCFullYear(),
    clock.getUTCMonth(),
    clock.getUTCDate(),
    clock.getUTCHours(),
    clock.getUTCMinutes(),
    clock.getUTCSeconds(),
  )
  return Math.round(date.getTime() / 1000)
}

/** Estado de una tarjeta después de calificarla. schedule null = es su primer repaso. */
export function review(schedule: CardSchedule | null, grade: Grade, at: number): CardSchedule {
  // Si el reloj de otro equipo iba adelantado, el tiempo transcurrido nunca es negativo.
  const reviewedAt = Math.max(at, schedule?.lastReviewAt ?? at)
  const now = toLocalClock(reviewedAt)
  const blank = scheduler.newCard({ now })
  const card = schedule
    ? {
        ...blank,
        state: (CARD_PHASES.indexOf(schedule.phase) + 1) as 1 | 2 | 3,
        scheduleStatus: schedule.phase === 'review' ? ('review' as const) : ('learning' as const),
        learningStep: schedule.learningStep,
        stability: schedule.stability,
        difficulty: schedule.difficulty,
        dueAt: toLocalClock(schedule.dueAt),
        lastReviewAt: toLocalClock(schedule.lastReviewAt),
      }
    : blank
  const { card: next } = scheduler.review({ card, grade, now })
  return {
    phase: CARD_PHASES[next.state - 1] ?? 'learning',
    learningStep: next.learningStep,
    stability: next.stability,
    difficulty: next.difficulty,
    dueAt: fromLocalClock(next.dueAt),
    lastReviewAt: reviewedAt,
  }
}

/** Recalcula el estado desde cero, por ejemplo al unir los repasos de dos equipos. */
export function replay(reviews: CardReview[]): CardSchedule | null {
  return reviews.reduce<CardSchedule | null>((schedule, [at, grade]) => review(schedule, grade, at), null)
}
