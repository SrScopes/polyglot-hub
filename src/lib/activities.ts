import { buildQueue, describeQueue } from './cards/queue'
import type { CardScope, DayQueue } from './cards/queue'
import { describeMaterial, LANGUAGE_NAMES } from './plan'
import { MODES } from './scenes/modes'
import { countErrors, modeProgress } from './scenes/progress'
import { rankScenes } from './scenes/ranking'
import type { Scene } from './scenes/types'
import { LANGUAGE_IDS, SCENE_MODES } from './types'
import type { AppData, LanguageId, SceneMode, SceneRun, SessionBlock } from './types'

// Decide qué actividad abre cada bloque de la sesión. Funciones puras: Panel y Sesión muestran lo mismo.

export interface SceneStep {
  scene: Scene
  mode: SceneMode
  /** true si ese modo ya se había terminado. */
  isReplay: boolean
}

export type Activity =
  | { kind: 'review'; scope: CardScope; queue: DayQueue }
  | ({ kind: 'scene' } & SceneStep)
  /** Serie, podcast, lectura u otro material fuera de la app; option es la escena que también serviría. */
  | { kind: 'material'; option: SceneStep | null }
  | { kind: 'chooseLanguage' }
  /** Sin contenido; firstStep es la escena que hay que pasar antes, si la hay. */
  | { kind: 'empty'; reason: string; firstStep: SceneStep | null }

export interface ActivityContext {
  /** Todas las escenas; suggestActivity las ordena según el nivel y las rutas de la persona (rankScenes). */
  scenes: Scene[]
  /** El modo Escuchar es solo audio: sin voz en ese idioma no se propone. */
  hasVoice: (language: LanguageId) => boolean
  now: number
}

const isFinished = (runs: SceneRun[], scene: Scene, mode: SceneMode) =>
  modeProgress(runs, scene.id, mode).timesFinished > 0

function findPending(scenes: Scene[], runs: SceneRun[], modes: SceneMode[]): SceneStep | null {
  for (const scene of scenes) {
    const mode = modes.find((candidate) => !isFinished(runs, scene, candidate))
    if (mode) return { scene, mode, isReplay: false }
  }
  return null
}

export interface ReplayCandidate {
  scene: Scene
  mode: SceneMode
  /** El intento más reciente de ese modo. */
  lastRun: SceneRun
}

/**
 * Qué repetir cuando ya no hay pendientes: lo que tuvo más errores en su último intento; si empatan,
 * lo que lleva más tiempo sin practicarse; si siguen empatadas, la de menor `order`.
 * Se compara la hora y no solo el día: si no, en una misma tarde propondría siempre la misma escena.
 */
export function pickReplay(candidates: ReplayCandidate[]): ReplayCandidate | null {
  const [first] = [...candidates].sort(
    (a, b) =>
      countErrors(b.lastRun) - countErrors(a.lastRun) ||
      a.lastRun.finishedAt.localeCompare(b.lastRun.finishedAt) ||
      a.scene.order - b.scene.order,
  )
  return first ?? null
}

function findReplay(scenes: Scene[], runs: SceneRun[], modes: SceneMode[]): SceneStep | null {
  const candidates = scenes.flatMap((scene) =>
    modes.flatMap((mode): ReplayCandidate[] => {
      // Al combinar respaldos los intentos quedan en desorden: el último es el de fecha mayor.
      const lastRun = runs
        .filter((run) => run.sceneId === scene.id && run.mode === mode)
        .reduce<SceneRun | null>((last, run) => (last && last.finishedAt >= run.finishedAt ? last : run), null)
      return lastRun ? [{ scene, mode, lastRun }] : []
    }),
  )
  const picked = pickReplay(candidates)
  return picked && { scene: picked.scene, mode: picked.mode, isReplay: true }
}

function suggestReview(data: AppData, block: SessionBlock, language: LanguageId, now: number): Activity {
  const queueOf = (scope: CardScope) => buildQueue(data.cards, data.settings.cards, scope, now)
  const own = queueOf(language)
  if (own.cards.length > 0) return { kind: 'review', scope: language, queue: own }
  const all = queueOf('all')
  if (all.cards.length === 0) return { kind: 'empty', reason: 'No hay tarjetas por repasar hoy.', firstStep: null }
  if (block.status !== 'pending') return { kind: 'review', scope: 'all', queue: all }
  // Sin iniciar, el bloque puede cambiar de idioma: así los minutos se registran en el que se repasa.
  const [busiest = language] = LANGUAGE_IDS.filter((id) => block.languageOptions.includes(id)).sort(
    (a, b) => queueOf(b).cards.length - queueOf(a).cards.length,
  )
  return { kind: 'review', scope: busiest, queue: queueOf(busiest) }
}

export function suggestActivity(data: AppData, block: SessionBlock, context: ActivityContext): Activity {
  const { language, activity } = block
  const { sceneRuns: runs } = data
  if (!language) return { kind: 'chooseLanguage' }
  const isExternal = block.material !== null && block.status !== 'pending'
  if (isExternal && activity !== 'input') return { kind: 'material', option: null }
  if (activity === 'srs') return suggestReview(data, block, language, context.now)

  const scenes = rankScenes(context.scenes, language, data.profile, data.plan.languages[language].currentLevel)
  const read = scenes.filter((scene) => isFinished(runs, scene, 'leer'))
  const modes = SCENE_MODES.filter((mode) => mode !== 'escuchar' || context.hasVoice(language))
  const listening = modes.filter((mode) => mode === 'escuchar')

  if (activity === 'input') {
    const pending = findPending(read, runs, listening) ?? findPending(scenes, runs, listening)
    if (pending && !isExternal) return { kind: 'scene', ...pending }
    return { kind: 'material', option: pending ?? findReplay(scenes, runs, listening) }
  }

  const step =
    activity === 'output'
      ? (findPending(read, runs, ['hablar', 'escribir']) ?? findReplay(read, runs, ['hablar', 'escribir']))
      : (findPending(scenes, runs, modes) ?? findReplay(scenes, runs, modes))
  if (step) return { kind: 'scene', ...step }

  const firstStep = findPending(scenes, runs, ['leer'])
  return {
    kind: 'empty',
    reason: firstStep
      ? 'Aquí se practican escenas que ya pasaste en modo Leer, y todavía no hay ninguna.'
      : `Aún no hay escenas de ${LANGUAGE_NAMES[language].toLowerCase()} en la app.`,
    firstStep,
  }
}

export interface NextActivity {
  block: SessionBlock
  activity: Activity
}

export interface NextStep {
  next: NextActivity | null
  /** Bloques sin iniciar que se saltan por no tener contenido. */
  skipped: { title: string; reason: string }[]
}

/** Lo que sigue en la sesión: el bloque en curso, el último que se pausó o el primero pendiente con contenido. */
export function findNext(data: AppData, context: ActivityContext): NextStep {
  const blocks = data.activeSession?.blocks ?? []
  const withStatus = (status: SessionBlock['status']) => blocks.filter((block) => block.status === status)
  const ordered = [
    ...withStatus('running'),
    ...withStatus('paused').sort((a, b) => (b.lastStartedAt ?? 0) - (a.lastStartedAt ?? 0)),
    ...withStatus('pending'),
  ]
  const skipped: NextStep['skipped'] = []
  for (const block of ordered) {
    const activity = suggestActivity(data, block, context)
    if (activity.kind !== 'empty') return { next: { block, activity }, skipped }
    if (block.status === 'pending') skipped.push({ title: block.title, reason: activity.reason })
  }
  return { next: null, skipped }
}

/** Dirección que abre la actividad. Lo que no tiene pantalla propia se hace desde la sesión. */
export function activityPath(activity: Activity, blockId: string): string {
  switch (activity.kind) {
    case 'review':
      return activity.scope === 'all' ? '/cards/review' : `/cards/review?language=${activity.scope}`
    case 'scene':
      return `/scenes/${activity.scene.id}?modo=${activity.mode}&block=${blockId}`
    default:
      return '/session'
  }
}

/** «Entrevista de admisión», modo Escuchar. El espacio fijo (\u00a0) no deja separar «modo» de su nombre. */
export function describeStep({ scene, mode }: SceneStep): string {
  return `«${scene.titleEs}», modo\u00a0${MODES[mode].name}`
}

export function describeActivity({ block, activity }: NextActivity): string {
  switch (activity.kind) {
    case 'review':
      return `${describeQueue(activity.queue)}.`
    case 'scene':
      return `${activity.isReplay ? 'Repite ' : ''}${describeStep(activity)}.`
    case 'material':
      return block.material ? `${describeMaterial(block.material)}.` : 'Una serie, un podcast o una lectura.'
    case 'chooseLanguage':
      return 'Elige primero el idioma.'
    case 'empty':
      return activity.reason
  }
}
