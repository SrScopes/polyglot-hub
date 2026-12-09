import { addDays, startOfWeek } from './dates'
import type { DateKey, MinutesByLanguage, StudyEntry } from './types'

export const STREAK_MINIMUM_MINUTES = 10

export function minutesByLanguage(entries: StudyEntry[]): MinutesByLanguage {
  const totals: MinutesByLanguage = { en: 0, de: 0, ru: 0, zh: 0 }
  for (const entry of entries) totals[entry.language] += entry.minutes
  return totals
}

export function entriesOfWeek(entries: StudyEntry[], today: DateKey): StudyEntry[] {
  const monday = startOfWeek(today)
  const nextMonday = addDays(monday, 7)
  return entries.filter((entry) => entry.date >= monday && entry.date < nextMonday)
}

export function sumMinutes(entries: StudyEntry[]): number {
  return entries.reduce((total, entry) => total + entry.minutes, 0)
}

export interface Streak {
  days: number
  minutesToday: number
  /** true si hoy ya alcanzó el mínimo. */
  securedToday: boolean
}

/** Días seguidos con al menos 10 min. Hoy suma si ya cumple, pero no rompe la racha si aún no. */
export function calculateStreak(entries: StudyEntry[], today: DateKey): Streak {
  const minutesByDate = new Map<DateKey, number>()
  for (const { date, minutes } of entries) {
    minutesByDate.set(date, (minutesByDate.get(date) ?? 0) + minutes)
  }
  const isStudyDay = (date: DateKey) => (minutesByDate.get(date) ?? 0) >= STREAK_MINIMUM_MINUTES

  const securedToday = isStudyDay(today)
  let days = 0
  let cursor = securedToday ? today : addDays(today, -1)
  while (isStudyDay(cursor)) {
    days += 1
    cursor = addDays(cursor, -1)
  }
  return { days, minutesToday: minutesByDate.get(today) ?? 0, securedToday }
}

export function minutesByDay(entries: StudyEntry[]): Map<DateKey, MinutesByLanguage> {
  const days = new Map<DateKey, MinutesByLanguage>()
  for (const { date, language, minutes } of entries) {
    const day = days.get(date) ?? { en: 0, de: 0, ru: 0, zh: 0 }
    day[language] += minutes
    days.set(date, day)
  }
  return days
}

/** Del día más reciente al más antiguo; dentro del mismo día, primero lo último que se registró. */
export function recentEntries(entries: StudyEntry[], count: number): StudyEntry[] {
  return [...entries]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, count)
}
