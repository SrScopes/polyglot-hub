import { asObject, check } from './checks'
import { createDefaultDevice, createDefaultPlan, createDefaultProfile, DEFAULT_CARD_LIMITS } from './defaults'
import { createEmptySummary } from './errorLog'
import { LANGUAGE_IDS, SCENE_MODES } from './types'

type Json = Record<string, unknown>

// Cada paso debe dar siempre el mismo resultado: los datos viejos se convierten en cada apertura hasta que
// algo se guarda. Nada de ids al azar ni de la fecha de hoy.

function mapObjects(items: unknown, what: string, change: (item: Json) => Json): Json[] {
  check(Array.isArray(items), what)
  return items.map((item) => change(asObject(item, what)))
}

const withoutMaterial = (items: unknown, what: string) => mapObjects(items, what, (item) => ({ ...item, material: null }))

/**
 * Nombre, fase y metas salen de los ajustes; los modos de las escenas dejan de ser números y la sesión en curso
 * deja el tipo de día: sus bloques ya guardan sus minutos.
 */
function toVersion7(data: Json): Json {
  const { userName, phase, goals: rawGoals, ...settings } = asObject(data.settings, 'ajustes')
  const goals = asObject(rawGoals, 'metas')
  const plan = createDefaultPlan()
  const languages = LANGUAGE_IDS.map((id) => [id, { ...plan.languages[id], goalHours: goals[id] }])
  const session = data.activeSession === null ? null : asObject(data.activeSession, 'sesión en curso')
  const { dayType: _dayType, ...activeSession } = session ?? {}
  return {
    ...data,
    settings,
    activeSession: session && activeSession,
    profile: { ...createDefaultProfile(), name: userName, setup: 'sugerida' },
    plan: { ...plan, languages: Object.fromEntries(languages), activePhaseId: `fase-${String(phase)}` },
    sceneRuns: mapObjects(data.sceneRuns, 'escenas terminadas', ({ level, ...run }) => ({
      ...run,
      mode: SCENE_MODES[Number(level) - 1],
    })),
    errorLog: [],
    errorSummary: createEmptySummary(),
    schemaVersion: 7,
  }
}

/** Convierte datos de versiones anteriores al formato actual, una versión a la vez. */
export function migrate(original: Json): Json {
  let data = original
  if (data.schemaVersion === 1) {
    data = { ...data, sceneRuns: [], pendingSceneTime: null, device: createDefaultDevice(), schemaVersion: 2 }
  }
  if (data.schemaVersion === 2) {
    const { silenceSeconds } = createDefaultDevice()
    data = { ...data, device: { ...asObject(data.device, 'voces'), silenceSeconds }, schemaVersion: 3 }
  }
  if (data.schemaVersion === 3) {
    const { pendingSceneTime, ...rest } = data
    data = {
      ...rest,
      settings: { ...asObject(data.settings, 'ajustes'), cards: DEFAULT_CARD_LIMITS },
      pendingTimes: pendingSceneTime ? [{ ...asObject(pendingSceneTime, 'tiempo de escena'), activity: 'scene' }] : [],
      cards: [],
      deletedCards: [],
      schemaVersion: 4,
    }
  }
  if (data.schemaVersion === 4) {
    const what = 'sesión en curso'
    const session = data.activeSession === null ? null : asObject(data.activeSession, what)
    data = {
      ...data,
      entries: withoutMaterial(data.entries, 'registros'),
      activeSession: session && { ...session, blocks: withoutMaterial(session.blocks, what) },
      schemaVersion: 5,
    }
  }
  if (data.schemaVersion === 5) {
    data = {
      ...data,
      settings: { ...asObject(data.settings, 'ajustes'), userName: null },
      device: { ...asObject(data.device, 'voces'), lastExportAt: null },
      schemaVersion: 6,
    }
  }
  if (data.schemaVersion === 6) data = toVersion7(data)
  return data
}
