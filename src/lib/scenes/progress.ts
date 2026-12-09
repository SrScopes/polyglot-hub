import { toDateKey } from '../dates'
import { createId } from '../id'
import { SCENE_LEVELS } from '../types'
import type { AppData, ErrorCounts, SceneLevel, SceneRun } from '../types'

// Funciones puras, como las de session.ts: guardar el resultado es tarea de storage.ts.

export function addSceneRun(
  data: AppData,
  run: { sceneId: string; level: SceneLevel; errors: ErrorCounts },
  now: number,
): AppData {
  const date = new Date(now)
  const complete: SceneRun = { ...run, id: createId(), date: toDateKey(date), finishedAt: date.toISOString() }
  return { ...data, sceneRuns: [...data.sceneRuns, complete] }
}

export function countErrors({ errors }: SceneRun): number {
  return Object.values(errors).reduce((sum, count) => sum + count, 0)
}

export interface LevelProgress {
  timesFinished: number
  fewestErrors: number | null
}

export function levelProgress(runs: SceneRun[], sceneId: string, level: SceneLevel): LevelProgress {
  const totals = runs.filter((run) => run.sceneId === sceneId && run.level === level).map(countErrors)
  return { timesFinished: totals.length, fewestErrors: totals.length > 0 ? Math.min(...totals) : null }
}

/** Primer nivel sin terminar; null si ya se terminaron los cuatro. */
export function nextLevel(runs: SceneRun[], sceneId: string): SceneLevel | null {
  return SCENE_LEVELS.find((level) => levelProgress(runs, sceneId, level).timesFinished === 0) ?? null
}
