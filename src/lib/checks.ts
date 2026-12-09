// Comprobaciones compartidas por todo lo que lee datos guardados o respaldos.

export const MAX_ENTRY_MINUTES = 24 * 60
export const MAX_GOAL_HOURS = 20_000
export const MAX_CARDS_PER_DAY = 999

/** Error con un mensaje en español listo para mostrarse al usuario. */
export class DataFormatError extends Error {}

export function asObject(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new DataFormatError(`Falta o está dañada esta parte: ${what}.`)
  }
  return value as Record<string, unknown>
}

export function check(condition: boolean, what: string): asserts condition {
  if (!condition) throw new DataFormatError(`Hay un valor no válido en: ${what}.`)
}

export const isOneOf = <T>(options: readonly T[], value: unknown): value is T => options.includes(value as T)
export const isOneOfOrNull = <T>(options: readonly T[], value: unknown): value is T | null =>
  value === null || isOneOf(options, value)
export const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0
export const isTextOrNull = (value: unknown): value is string | null => value === null || isText(value)
export const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const isIntegerUpTo = (max: number, value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max

export const isValidMinutes = (value: unknown): value is number => isIntegerUpTo(MAX_ENTRY_MINUTES, value)
export const isValidGoal = (value: unknown): value is number => isIntegerUpTo(MAX_GOAL_HOURS, value)
/** Cero es válido: sirve para no recibir tarjetas nuevas por un tiempo. */
export const isValidCardLimit = (value: unknown): value is number =>
  value === 0 || isIntegerUpTo(MAX_CARDS_PER_DAY, value)
/** Cero es válido: día de descanso. */
export const isValidDayMinutes = (value: unknown): value is number => value === 0 || isValidMinutes(value)
