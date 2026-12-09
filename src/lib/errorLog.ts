import { isCount, isOneOf, isOneOfOrNull, isText, isTextOrNull } from './checks'
import { ERROR_SOURCES, ERROR_TYPES, LANGUAGE_IDS, SCENE_MODES, SUMMARY_TYPES } from './types'
import type { AppData, ErrorSummary, LanguageId, SavedError, SummaryType } from './types'

// Lectura tolerante, a diferencia del resto de los datos: lo que no se entiende se descarta y se avisa, pero
// un error raro nunca impide abrir la app ni importar un respaldo.

export function createEmptySummary(): ErrorSummary {
  const noErrors = () => ({ gramatica: 0, trato: 0, significado: 0, natural: 0, 'sin-tipo': 0 })
  return { until: null, counts: { en: noErrors(), de: noErrors(), ru: noErrors(), zh: noErrors() } }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isMoment = (value: unknown): value is string => isText(value) && !Number.isNaN(Date.parse(value))

/** null = no es un error válido. Los datos opcionales pueden faltar. */
function readError(value: unknown): SavedError | null {
  if (!isObject(value)) return null
  const { id, at, language, source, expected } = value
  const { sceneId = null, nodeId = null, mode = null, errorType = null, chosen = null, written = null } = value
  if (!isText(id) || !isMoment(at) || !isText(expected)) return null
  if (!isOneOf(LANGUAGE_IDS, language) || !isOneOf(ERROR_SOURCES, source)) return null
  if (!isOneOfOrNull(SCENE_MODES, mode) || !isOneOfOrNull(ERROR_TYPES, errorType)) return null
  if (!isTextOrNull(sceneId) || !isTextOrNull(nodeId) || !isTextOrNull(chosen) || !isTextOrNull(written)) return null
  // O se eligió una opción o se escribió algo. Una tarjeta calificada «Otra vez» no tiene ninguna de las dos.
  if (chosen !== null && written !== null) return null
  return {
    id,
    // Siempre con el mismo formato, para poder ordenar por fecha comparando textos.
    at: new Date(at).toISOString(),
    language,
    source,
    sceneId,
    nodeId,
    mode,
    errorType,
    chosen,
    written,
    expected,
  }
}

/** null = el resumen no se entiende. */
function readSummary(value: unknown): ErrorSummary | null {
  if (!isObject(value) || !isObject(value.counts)) return null
  const { until, counts } = value
  if (until !== null && !isMoment(until)) return null
  const summary = createEmptySummary()
  summary.until = until
  for (const language of LANGUAGE_IDS) {
    const ofLanguage = counts[language]
    if (!isObject(ofLanguage)) return null
    for (const type of SUMMARY_TYPES) {
      const count = ofLanguage[type]
      if (!isCount(count)) return null
      summary.counts[language][type] = count
    }
  }
  return summary
}

interface ErrorHistory {
  errorLog: SavedError[]
  errorSummary: ErrorSummary
  /** Frases en español sobre lo que se descartó; vacío = todo se pudo leer. */
  warnings: string[]
}

/** Errores que se guardan en detalle; los más viejos quedan solo como conteos, para no acercarse a los 5 MB. */
export const ERROR_LOG_LIMIT = 2000

type History = Pick<AppData, 'errorLog' | 'errorSummary'>

const byMoment = (a: SavedError, b: SavedError) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)

/**
 * Deja en detalle solo los errores posteriores a `until`, del más viejo al más nuevo, y como máximo `limit`. Los
 * que sobran se suman al resumen con su idioma y su tipo, y `until` avanza hasta el último de ellos.
 */
export function compactErrors(errorLog: SavedError[], errorSummary: ErrorSummary, limit = ERROR_LOG_LIMIT): History {
  const { until } = errorSummary
  const kept = errorLog.filter(({ at }) => until === null || at > until).sort(byMoment)
  const overflow = kept.length - limit
  if (overflow <= 0) return { errorLog: kept, errorSummary }
  const old = kept.slice(0, overflow)
  const counts = structuredClone(errorSummary.counts)
  for (const { language, errorType } of old) counts[language][errorType ?? 'sin-tipo'] += 1
  return { errorLog: kept.slice(overflow), errorSummary: { until: old.at(-1)?.at ?? until, counts } }
}

export function addErrors(data: AppData, errors: SavedError[]): AppData {
  if (errors.length === 0) return data
  return { ...data, ...compactErrors([...data.errorLog, ...errors], data.errorSummary) }
}

/**
 * Combina el historial de un respaldo. Un error resumido ya no tiene id, así que no se puede saber si los dos
 * equipos contaron el mismo: el resumen toma el mayor conteo de cada casilla y el `until` más reciente, y los
 * errores anteriores a él se descartan. Así nunca se cuenta dos veces; si los equipos tenían historias distintas,
 * puede contar de menos.
 */
export function mergeErrorHistory(current: History, backup: History): History {
  const { errorSummary: mine } = current
  const { errorSummary: theirs } = backup
  const counts = structuredClone(mine.counts)
  for (const language of LANGUAGE_IDS) {
    for (const type of SUMMARY_TYPES) {
      counts[language][type] = Math.max(mine.counts[language][type], theirs.counts[language][type])
    }
  }
  const untils = [mine.until, theirs.until].filter((moment) => moment !== null).sort()
  const knownIds = new Set(current.errorLog.map(({ id }) => id))
  const errors = [...current.errorLog, ...backup.errorLog.filter(({ id }) => !knownIds.has(id))]
  return compactErrors(errors, { until: untils.at(-1) ?? null, counts })
}

export interface ErrorTotals {
  total: number
  byType: Record<SummaryType, number>
  byLanguage: Record<LanguageId, number>
}

/** Cuántos errores hay, en detalle y resumidos. */
export function countErrorHistory({ errorLog, errorSummary }: History): ErrorTotals {
  const byType: Record<SummaryType, number> = { gramatica: 0, trato: 0, significado: 0, natural: 0, 'sin-tipo': 0 }
  const byLanguage: Record<LanguageId, number> = { en: 0, de: 0, ru: 0, zh: 0 }
  for (const language of LANGUAGE_IDS) {
    for (const type of SUMMARY_TYPES) {
      const count = errorSummary.counts[language][type]
      byType[type] += count
      byLanguage[language] += count
    }
  }
  for (const { language, errorType } of errorLog) {
    byType[errorType ?? 'sin-tipo'] += 1
    byLanguage[language] += 1
  }
  return { total: LANGUAGE_IDS.reduce((sum, id) => sum + byLanguage[id], 0), byType, byLanguage }
}

/** Los errores más recientes primero. */
export const latestErrors = (errorLog: SavedError[], count: number): SavedError[] =>
  [...errorLog].sort((a, b) => byMoment(b, a)).slice(0, count)

export function readErrorHistory(rawLog: unknown, rawSummary: unknown): ErrorHistory {
  const warnings: string[] = []
  const byId = new Map<string, SavedError>()
  if (Array.isArray(rawLog)) {
    let discardedCount = 0
    for (const item of rawLog) {
      const error = readError(item)
      if (!error) discardedCount += 1
      // Si un id se repite, se conserva el primero.
      else if (!byId.has(error.id)) byId.set(error.id, error)
    }
    if (discardedCount === 1) warnings.push('Se descartó 1 error guardado que no se podía leer.')
    if (discardedCount > 1) warnings.push(`Se descartaron ${discardedCount} errores guardados que no se podían leer.`)
  } else {
    warnings.push('La lista de errores guardados no se podía leer y quedó vacía.')
  }
  const summary = readSummary(rawSummary)
  if (!summary) warnings.push('El resumen de errores anteriores no se podía leer y quedó en ceros.')
  return { errorLog: [...byId.values()], errorSummary: summary ?? createEmptySummary(), warnings }
}
