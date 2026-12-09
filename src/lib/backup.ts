import { mergeCards } from './cards/merge'
import { DataFormatError } from './checks'
import { daysBetween, formatDateTime, toDateKey } from './dates'
import { createDefaultDevice } from './defaults'
import { compactErrors, mergeErrorHistory } from './errorLog'
import { parseAppData } from './schema'
import type { ParsedData } from './schema'
import type { AppData, DateKey, StudyEntry } from './types'

const APP_ID = 'polyglot-hub'

export type ImportMode = 'merge' | 'replace'

/** Quita lo que solo tiene sentido en este equipo: temporizadores en curso, voces y micrófono. */
function withoutDeviceState(data: AppData): AppData {
  return { ...data, activeSession: null, pendingTimes: [], device: createDefaultDevice() }
}

export function serializeBackup(data: AppData, now: Date): string {
  const content = { app: APP_ID, exportedAt: now.toISOString(), data: withoutDeviceState(data) }
  return JSON.stringify(content, null, 2)
}

export function backupFileName(now: Date): string {
  return `${APP_ID}-respaldo-${toDateKey(now)}.json`
}

export const markExported = (data: AppData, now: Date): AppData => ({
  ...data,
  device: { ...data.device, lastExportAt: now.toISOString() },
})

export function describeLastExport(lastExportAt: string | null, today: DateKey): string {
  if (lastExportAt === null) return 'Nunca has exportado'
  const days = daysBetween(toDateKey(new Date(lastExportAt)), today)
  if (days <= 0) return 'Última exportación: hoy'
  return `Última exportación: hace ${days} ${days === 1 ? 'día' : 'días'}`
}

/** Momento (epoch ms) de lo último que se registró, terminó, repasó, editó o falló; null = sin actividad. */
export function lastActivityAt({ entries, sceneRuns, cards, errorLog }: AppData): number | null {
  let latest: number | null = null
  const consider = (ms: number) => {
    if (!Number.isNaN(ms) && (latest === null || ms > latest)) latest = ms
  }
  for (const { createdAt } of entries) consider(Date.parse(createdAt))
  for (const { finishedAt } of sceneRuns) consider(Date.parse(finishedAt))
  for (const { at } of errorLog) consider(Date.parse(at))
  for (const { updatedAt, reviews } of cards) {
    consider(Date.parse(updatedAt))
    // Los repasos están en orden y en segundos.
    consider((reviews.at(-1)?.[0] ?? NaN) * 1000)
  }
  return latest
}

/** Aviso para cuando el respaldo tiene menos avance reciente que este equipo; null = no hace falta. */
export function oldBackupWarning(current: AppData, backup: AppData): string | null {
  const here = lastActivityAt(current)
  const inFile = lastActivityAt(backup)
  if (here === null || (inFile !== null && inFile >= here)) return null
  const fileDate = inFile === null ? 'sin actividad' : formatDateTime(inFile)
  return `Este archivo es más antiguo que tu progreso actual (archivo: ${fileDate} · este dispositivo: ${formatDateTime(here)}). ¿Quieres continuar de todos modos?`
}

export function parseBackup(text: string): ParsedData {
  let content: unknown
  try {
    content = JSON.parse(text)
  } catch {
    throw new DataFormatError('El archivo no es un JSON válido.')
  }
  if (typeof content !== 'object' || content === null || !('app' in content) || content.app !== APP_ID) {
    throw new DataFormatError('El archivo no es un respaldo de Polyglot Hub.')
  }
  const { data, warnings } = parseAppData('data' in content ? content.data : null)
  return { data: withoutDeviceState(data), warnings }
}

function findMissing<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const knownIds = new Set(current.map((item) => item.id))
  return incoming.filter((item) => !knownIds.has(item.id))
}

export function findNewEntries(current: AppData, backup: AppData): StudyEntry[] {
  return findMissing(current.entries, backup.entries)
}

/**
 * merge: agrega los registros, escenas y errores que faltan (mergeErrorHistory) y une los repasos de las
 * tarjetas; conserva los ajustes, el perfil, el plan y la sesión de este dispositivo.
 * replace: deja lo que trae el respaldo. Las voces y el permiso del micrófono siempre son de este equipo.
 */
export function applyBackup(current: AppData, backup: AppData, mode: ImportMode): AppData {
  if (mode === 'replace') {
    return { ...backup, ...compactErrors(backup.errorLog, backup.errorSummary), device: current.device }
  }
  return {
    ...current,
    entries: [...current.entries, ...findNewEntries(current, backup)],
    sceneRuns: [...current.sceneRuns, ...findMissing(current.sceneRuns, backup.sceneRuns)],
    ...mergeErrorHistory(current, backup),
    ...mergeCards(current, backup),
  }
}
