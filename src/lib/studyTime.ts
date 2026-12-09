import { toDateKey } from './dates'
import { MAX_ENTRY_MINUTES } from './checks'
import { createId } from './id'
import { findRunningBlock, pauseBlock } from './session'
import type { AppData, LanguageId, PendingStudyTime, StudyEntry, TimedActivity } from './types'

// Tiempo de las escenas y del repaso fuera de un bloque de la sesión. Funciones puras.

const MINUTE_MS = 60_000

/** Si corre un bloque de otro idioma, lo pausa para que sus minutos no se mezclen. */
export function pauseOtherLanguage(data: AppData, language: LanguageId, now: number): AppData {
  const block = findRunningBlock(data)
  return block && block.language !== language ? pauseBlock(data, block.id, now) : data
}

/**
 * Lo mismo al empezar un repaso, que puede mezclar idiomas. El bloque de repaso nunca se pausa:
 * sus minutos son del idioma del bloque.
 */
export function pauseForReview(data: AppData, language: LanguageId | 'all', now: number): AppData {
  const block = findRunningBlock(data)
  return block && block.activity !== 'srs' && block.language !== language ? pauseBlock(data, block.id, now) : data
}

/** Suma tiempo de estudio, salvo que un bloque de la sesión ya esté contando esos minutos. */
export function addStudyTime(
  data: AppData,
  activity: TimedActivity,
  language: LanguageId,
  ms: number,
  now: number,
): AppData {
  if (ms <= 0 || findRunningBlock(data)) return data
  const isSame = (time: PendingStudyTime) => time.activity === activity && time.language === language
  const current = data.pendingTimes.find(isSame) ?? {
    id: createId(),
    activity,
    language,
    date: toDateKey(new Date(now)),
    ms: 0,
  }
  const others = data.pendingTimes.filter((time) => !isSame(time))
  return { ...data, pendingTimes: [...others, { ...current, ms: current.ms + ms }] }
}

/** Menos de un minuto no cuenta, igual que en los bloques. */
const toMinutes = (ms: number) => (ms < MINUTE_MS ? 0 : Math.min(MAX_ENTRY_MINUTES, Math.round(ms / MINUTE_MS)))

/** Minutos que se registrarían ahora. */
export function pendingMinutes(data: AppData): number {
  return data.pendingTimes.reduce((total, { ms }) => total + toMinutes(ms), 0)
}

/** Convierte el tiempo pendiente en registros de estudio. */
export function logStudyTime(data: AppData, now: number): AppData {
  if (data.pendingTimes.length === 0) return data
  const createdAt = new Date(now).toISOString()
  const logged = data.pendingTimes.flatMap(({ ms, ...time }): StudyEntry[] => {
    const minutes = toMinutes(ms)
    return minutes === 0 ? [] : [{ ...time, minutes, source: 'timer', material: null, createdAt }]
  })
  return { ...data, pendingTimes: [], entries: [...data.entries, ...logged] }
}
