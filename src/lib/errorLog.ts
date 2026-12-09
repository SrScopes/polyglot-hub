import { isCount, isOneOf, isOneOfOrNull, isText, isTextOrNull } from './checks'
import { ERROR_SOURCES, ERROR_TYPES, LANGUAGE_IDS, SCENE_MODES, SUMMARY_TYPES } from './types'
import type { ErrorSummary, SavedError } from './types'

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
