import { toDateKey } from '../dates'
import { createId } from '../id'
import { SCENE_MODES } from '../types'
import type { AppData, ErrorCounts, SavedMode, SceneMode, SceneRun } from '../types'

// Funciones puras, como las de session.ts: guardar el resultado es tarea de storage.ts.

const toSavedMode = (mode: SceneMode) => (SCENE_MODES.indexOf(mode) + 1) as SavedMode

export const isRunOf = (run: SceneRun, mode: SceneMode) => run.level === toSavedMode(mode)

export function addSceneRun(
  data: AppData,
  { sceneId, mode, errors }: { sceneId: string; mode: SceneMode; errors: ErrorCounts },
  now: number,
): AppData {
  const date = new Date(now)
  const run: SceneRun = {
    id: createId(),
    sceneId,
    level: toSavedMode(mode),
    date: toDateKey(date),
    finishedAt: date.toISOString(),
    errors,
  }
  return { ...data, sceneRuns: [...data.sceneRuns, run] }
}

export function countErrors({ errors }: SceneRun): number {
  return Object.values(errors).reduce((sum, count) => sum + count, 0)
}

export interface ModeProgress {
  timesFinished: number
  fewestErrors: number | null
}

export function modeProgress(runs: SceneRun[], sceneId: string, mode: SceneMode): ModeProgress {
  const totals = runs.filter((run) => run.sceneId === sceneId && isRunOf(run, mode)).map(countErrors)
  return { timesFinished: totals.length, fewestErrors: totals.length > 0 ? Math.min(...totals) : null }
}

/** Primer modo sin terminar; null si ya se terminaron los cuatro. */
export function nextMode(runs: SceneRun[], sceneId: string): SceneMode | null {
  return SCENE_MODES.find((mode) => modeProgress(runs, sceneId, mode).timesFinished === 0) ?? null
}
