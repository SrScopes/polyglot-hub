import type { DateKey, MonthKey } from './types'

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** Usa la hora local: toISOString() daría la fecha de mañana al estudiar de noche en México. */
export function toDateKey(date: Date): DateKey {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Mediodía local, para que un cambio de horario nunca mueva el día. */
export function fromDateKey(key: DateKey): Date {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function isDateKey(value: unknown): value is DateKey {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateKey(fromDateKey(value)) === value
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

/** Días de calendario entre dos fechas; negativo si la segunda es anterior. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000)
}

/** Ejemplo: "7 dic 2026, 8:05 p.m." */
export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Lunes de la semana a la que pertenece la fecha. */
export function startOfWeek(key: DateKey): DateKey {
  const daysSinceMonday = (fromDateKey(key).getDay() + 6) % 7
  return addDays(key, -daysSinceMonday)
}

export function formatDate(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Los 7 días, de lunes a domingo, de la semana a la que pertenece la fecha. */
export function weekDays(key: DateKey): DateKey[] {
  const monday = startOfWeek(key)
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function monthOf(key: DateKey): MonthKey {
  return key.slice(0, 7)
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const firstDay = fromDateKey(`${month}-01`)
  firstDay.setMonth(firstDay.getMonth() + count)
  return monthOf(toDateKey(firstDay))
}

/** Semanas de lunes a domingo; null en las casillas que son de otro mes. */
export function monthWeeks(month: MonthKey): (DateKey | null)[][] {
  const weeks: (DateKey | null)[][] = []
  let monday = startOfWeek(`${month}-01`)
  while (monthOf(monday) <= month) {
    weeks.push(weekDays(monday).map((day) => (monthOf(day) === month ? day : null)))
    monday = addDays(monday, 7)
  }
  return weeks
}

export function formatMonth(month: MonthKey): string {
  const text = fromDateKey(`${month}-01`).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatRelativeDate(key: DateKey, today: DateKey): string {
  if (key === today) return 'Hoy'
  if (key === addDays(today, -1)) return 'Ayer'
  const isThisYear = key.slice(0, 4) === today.slice(0, 4)
  return fromDateKey(key).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    ...(isThisYear ? { weekday: 'short' } : { year: 'numeric' }),
  })
}

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'Buenos días'
  return hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches'
}
