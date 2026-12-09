import { toDateKey } from './dates'
import { createId } from './id'
import { createBlocks, dayMinutes, todayRoles } from './plan'
import type { AppData, LanguageId, Material, SessionBlock, StudyEntry } from './types'

// Funciones puras: reciben los datos y devuelven datos nuevos. Guardarlos es tarea de storage.ts.

const MINUTE_MS = 60_000

/** Tiempo transcurrido, con tope en la duración planeada. */
export function elapsedMs(block: SessionBlock, now: number): number {
  const currentStretch =
    block.status === 'running' && block.lastStartedAt !== null ? Math.max(0, now - block.lastStartedAt) : 0
  return Math.min(block.accumulatedMs + currentStretch, block.plannedMinutes * MINUTE_MS)
}

export function remainingMs(block: SessionBlock, now: number): number {
  return block.plannedMinutes * MINUTE_MS - elapsedMs(block, now)
}

/** Minutos que se registrarían al terminar el bloque ahora; menos de un minuto no cuenta. */
export function loggableMinutes(block: SessionBlock, now: number): number {
  const elapsed = elapsedMs(block, now)
  return elapsed < MINUTE_MS ? 0 : Math.round(elapsed / MINUTE_MS)
}

export function findRunningBlock(data: AppData): SessionBlock | undefined {
  return data.activeSession?.blocks.find((block) => block.status === 'running')
}

/**
 * Empieza la sesión de hoy con los minutos de este día de la semana, o con los que se indiquen (un día de
 * descanso que se quiere estudiar). Sin minutos no hay sesión.
 */
export function startSession(data: AppData, now: number, minutes?: number): AppData {
  if (data.activeSession) return data
  const today = toDateKey(new Date(now))
  const blocks = createBlocks(todayRoles(data.plan, today), minutes ?? dayMinutes(data.plan, today))
  if (blocks.length === 0) return data
  return { ...data, activeSession: { startedOn: today, blocks } }
}

/**
 * Deja abierta la sesión de hoy. Si quedó una de otro día sin nada corriendo, antes la cierra: sus
 * minutos se registran en su fecha, en vez de pasar a hoy al reanudar un bloque.
 */
export function openTodaySession(data: AppData, now: number, minutes?: number): AppData {
  const isOld = data.activeSession !== null && data.activeSession.startedOn !== toDateKey(new Date(now))
  return startSession(isOld && !findRunningBlock(data) ? endSession(data, now) : data, now, minutes)
}

function mapBlocks(data: AppData, change: (block: SessionBlock) => SessionBlock): AppData {
  if (!data.activeSession) return data
  return { ...data, activeSession: { ...data.activeSession, blocks: data.activeSession.blocks.map(change) } }
}

const pause = (block: SessionBlock, now: number): SessionBlock =>
  block.status === 'running' ? { ...block, status: 'paused', accumulatedMs: elapsedMs(block, now) } : block

/** Inicia o reanuda un bloque; si otro estaba corriendo, lo pausa. */
export function startBlock(data: AppData, blockId: string, now: number): AppData {
  const target = data.activeSession?.blocks.find((block) => block.id === blockId)
  if (!target || target.language === null || target.status === 'running' || target.status === 'done') return data
  return mapBlocks(data, (block) =>
    block.id === blockId ? { ...block, status: 'running', lastStartedAt: now } : pause(block, now),
  )
}

export function pauseBlock(data: AppData, blockId: string, now: number): AppData {
  return mapBlocks(data, (block) => (block.id === blockId ? pause(block, now) : block))
}

export function setBlockLanguage(data: AppData, blockId: string, language: LanguageId): AppData {
  return mapBlocks(data, (block) =>
    block.id === blockId && block.status === 'pending' && block.languageOptions.includes(language)
      ? { ...block, language }
      : block,
  )
}

/** Indica qué se estudia fuera de la app en este bloque; su registro llevará ese nombre. */
export function setBlockMaterial(data: AppData, blockId: string, material: Material): AppData {
  return mapBlocks(data, (block) => (block.id === blockId && block.status !== 'done' ? { ...block, material } : block))
}

/**
 * Termina un bloque y registra sus minutos. Repetirlo no duplica nada (por ejemplo, con dos
 * pestañas abiertas). Con menos de un minuto, el bloque vuelve a quedar pendiente.
 */
export function finishBlock(data: AppData, blockId: string, now: number): AppData {
  const block = data.activeSession?.blocks.find((candidate) => candidate.id === blockId)
  if (!block || (block.status !== 'running' && block.status !== 'paused')) return data
  if (block.language === null || block.lastStartedAt === null) return data

  const minutes = loggableMinutes(block, now)
  if (minutes === 0) {
    return mapBlocks(data, (candidate) =>
      candidate.id === blockId
        ? { ...candidate, status: 'pending', accumulatedMs: 0, lastStartedAt: null }
        : candidate,
    )
  }

  const entry: StudyEntry = {
    id: block.id,
    // El día en que se estudió, aunque el bloque se cierre después de medianoche.
    date: toDateKey(new Date(block.lastStartedAt)),
    language: block.language,
    minutes,
    activity: block.activity,
    source: 'timer',
    material: block.material,
    createdAt: new Date(now).toISOString(),
  }
  const updated = mapBlocks(data, (candidate) =>
    candidate.id === blockId
      ? { ...candidate, status: 'done', accumulatedMs: elapsedMs(block, now), loggedMinutes: minutes }
      : candidate,
  )
  return { ...updated, entries: [...updated.entries, entry] }
}

/** Da por hecho un bloque sin iniciar, con los minutos que indica el usuario. Repetirlo no duplica nada. */
export function logBlockManually(
  data: AppData,
  blockId: string,
  minutes: number,
  material: Material,
  now: number,
): AppData {
  const block = data.activeSession?.blocks.find((candidate) => candidate.id === blockId)
  if (!block || block.status !== 'pending' || block.language === null) return data
  const date = new Date(now)
  const entry: StudyEntry = {
    id: block.id,
    date: toDateKey(date),
    language: block.language,
    minutes,
    activity: block.activity,
    source: 'manual',
    material,
    createdAt: date.toISOString(),
  }
  const updated = mapBlocks(data, (candidate) =>
    candidate.id === blockId ? { ...candidate, status: 'done', loggedMinutes: minutes, material } : candidate,
  )
  return { ...updated, entries: [...updated.entries, entry] }
}

/** Cierra la sesión registrando antes los bloques iniciados que sigan abiertos. */
export function endSession(data: AppData, now: number): AppData {
  const blocks = data.activeSession?.blocks ?? []
  const logged = blocks.reduce((current, block) => finishBlock(current, block.id, now), data)
  return { ...logged, activeSession: null }
}

export type ManualEntry = Pick<StudyEntry, 'date' | 'language' | 'minutes' | 'activity'>

export function addManualEntry(data: AppData, entry: ManualEntry, now: number): AppData {
  const complete: StudyEntry = {
    ...entry,
    id: createId(),
    source: 'manual',
    material: null,
    createdAt: new Date(now).toISOString(),
  }
  return { ...data, entries: [...data.entries, complete] }
}
