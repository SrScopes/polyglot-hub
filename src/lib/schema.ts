import { isDateKey } from './dates'
import { FSI_GOALS } from './plan'
import {
  ACTIVITY_IDS,
  BLOCK_STATUSES,
  CARD_PHASES,
  DAY_TYPES,
  ERROR_TYPES,
  GENDERS,
  GRADES,
  LANGUAGE_IDS,
  MATERIAL_KINDS,
  PHASE_IDS,
  QUESTION_TYPES,
  SCENE_LEVELS,
  SILENCE_SECONDS,
  THEMES,
  TIMED_ACTIVITIES,
} from './types'
import type {
  ActiveSession,
  AppData,
  CardLimits,
  CardReview,
  CardSchedule,
  DeletedCard,
  DeviceSettings,
  ErrorCounts,
  Flashcard,
  Goals,
  Material,
  PendingStudyTime,
  SceneRun,
  SessionBlock,
  Settings,
  StudyEntry,
} from './types'
import { isValidUserName } from './userName'

export const SCHEMA_VERSION = 6
export const MAX_ENTRY_MINUTES = 24 * 60
export const MAX_GOAL_HOURS = 20_000
export const MAX_CARDS_PER_DAY = 999

/** Error con un mensaje en español listo para mostrarse al usuario. */
export class DataFormatError extends Error {}

export function createDefaultDevice(): DeviceSettings {
  return {
    voices: { en: null, de: null, ru: null, zh: null },
    allowOnlineRecognition: false,
    silenceSeconds: 3,
    lastExportAt: null,
  }
}

const DEFAULT_CARD_LIMITS: CardLimits = { newPerDay: 10, reviewsPerDay: 100 }

export function createDefaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      userName: null,
      phase: 1,
      theme: 'auto',
      goals: { ...FSI_GOALS },
      cards: { ...DEFAULT_CARD_LIMITS },
    },
    entries: [],
    activeSession: null,
    sceneRuns: [],
    pendingTimes: [],
    cards: [],
    deletedCards: [],
    device: createDefaultDevice(),
  }
}

function asObject(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new DataFormatError(`Falta o está dañada esta parte: ${what}.`)
  }
  return value as Record<string, unknown>
}

function check(condition: boolean, what: string): asserts condition {
  if (!condition) throw new DataFormatError(`Hay un valor no válido en: ${what}.`)
}

const isOneOf = <T>(options: readonly T[], value: unknown): value is T => options.includes(value as T)
const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const isIntegerUpTo = (max: number, value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max

export const isValidMinutes = (value: unknown): value is number => isIntegerUpTo(MAX_ENTRY_MINUTES, value)
export const isValidGoal = (value: unknown): value is number => isIntegerUpTo(MAX_GOAL_HOURS, value)
/** Cero es válido: sirve para no recibir tarjetas nuevas por un tiempo. */
export const isValidCardLimit = (value: unknown): value is number =>
  value === 0 || isIntegerUpTo(MAX_CARDS_PER_DAY, value)

function parseSettings(value: unknown): Settings {
  const { userName, phase, theme, goals: rawGoals, cards: rawLimits } = asObject(value, 'ajustes')
  check(userName === null || userName === '' || isValidUserName(userName), 'nombre')
  check(isOneOf(PHASE_IDS, phase), 'fase')
  check(isOneOf(THEMES, theme), 'tema')
  const source = asObject(rawGoals, 'metas')
  const goals: Goals = { ...FSI_GOALS }
  for (const language of LANGUAGE_IDS) {
    const goal = source[language]
    check(goal === null || isValidGoal(goal), 'metas')
    goals[language] = goal
  }
  const { newPerDay, reviewsPerDay } = asObject(rawLimits, 'límites de tarjetas')
  check(isValidCardLimit(newPerDay), 'límites de tarjetas')
  check(isValidCardLimit(reviewsPerDay), 'límites de tarjetas')
  return { userName, phase, theme, goals, cards: { newPerDay, reviewsPerDay } }
}

function parseMaterial(value: unknown, where: string): Material | null {
  if (value === null) return null
  const { kind, name } = asObject(value, where)
  check(isOneOf(MATERIAL_KINDS, kind), where)
  check(name === null || isText(name), where)
  return { kind, name }
}

function parseEntry(value: unknown, index: number): StudyEntry {
  const where = `registro ${index + 1}`
  const { id, date, language, minutes, activity, source, material, createdAt } = asObject(value, where)
  check(isText(id), `${where} (identificador)`)
  check(isDateKey(date), `${where} (fecha)`)
  check(isOneOf(LANGUAGE_IDS, language), `${where} (idioma)`)
  check(isValidMinutes(minutes), `${where} (minutos)`)
  check(isOneOf(ACTIVITY_IDS, activity), `${where} (actividad)`)
  check(source === 'timer' || source === 'manual', `${where} (origen)`)
  check(isText(createdAt), `${where} (fecha de creación)`)
  return {
    id,
    date,
    language,
    minutes,
    activity,
    source,
    material: parseMaterial(material, `${where} (material)`),
    createdAt,
  }
}

function parseEntries(value: unknown): StudyEntry[] {
  check(Array.isArray(value), 'registros')
  const entries = value.map(parseEntry)
  check(new Set(entries.map((entry) => entry.id)).size === entries.length, 'registros (hay repetidos)')
  return entries
}

function parseBlock(value: unknown): SessionBlock {
  const what = 'sesión en curso'
  const block = asObject(value, what)
  const { id, title, activity, plannedMinutes, language, languageOptions, status } = block
  const { accumulatedMs, lastStartedAt, loggedMinutes } = block
  check(isText(id), what)
  check(isText(title), what)
  check(isOneOf(ACTIVITY_IDS, activity), what)
  check(isValidMinutes(plannedMinutes), what)
  check(language === null || isOneOf(LANGUAGE_IDS, language), what)
  check(Array.isArray(languageOptions), what)
  check(languageOptions.every((option) => isOneOf(LANGUAGE_IDS, option)), what)
  check(isOneOf(BLOCK_STATUSES, status), what)
  check(isCount(accumulatedMs), what)
  check(lastStartedAt === null || isCount(lastStartedAt), what)
  check(isCount(loggedMinutes), what)
  return {
    id,
    title,
    activity,
    plannedMinutes,
    language,
    languageOptions,
    status,
    accumulatedMs,
    lastStartedAt,
    loggedMinutes,
    material: parseMaterial(block.material, what),
  }
}

function parseSession(value: unknown): ActiveSession | null {
  if (value === null) return null
  const { dayType, startedOn, blocks } = asObject(value, 'sesión en curso')
  check(isOneOf(DAY_TYPES, dayType), 'sesión en curso')
  check(isDateKey(startedOn), 'sesión en curso')
  check(Array.isArray(blocks), 'sesión en curso')
  return { dayType, startedOn, blocks: blocks.map(parseBlock) }
}

function parseSceneRun(value: unknown, index: number): SceneRun {
  const where = `escena terminada ${index + 1}`
  const { id, sceneId, level, date, finishedAt, errors: rawErrors } = asObject(value, where)
  check(isText(id), where)
  check(isText(sceneId), where)
  check(isOneOf(SCENE_LEVELS, level), where)
  check(isDateKey(date), where)
  check(isText(finishedAt), where)
  const source = asObject(rawErrors, where)
  const errors: ErrorCounts = { gramatica: 0, trato: 0, significado: 0, natural: 0 }
  for (const type of ERROR_TYPES) {
    const count = source[type]
    check(isCount(count), where)
    errors[type] = count
  }
  return { id, sceneId, level, date, finishedAt, errors }
}

function parseSceneRuns(value: unknown): SceneRun[] {
  check(Array.isArray(value), 'escenas terminadas')
  return value.map(parseSceneRun)
}

function parsePendingTime(value: unknown): PendingStudyTime {
  const what = 'tiempo sin registrar'
  const { id, activity, language, date, ms } = asObject(value, what)
  check(isText(id), what)
  check(isOneOf(TIMED_ACTIVITIES, activity), what)
  check(isOneOf(LANGUAGE_IDS, language), what)
  check(isDateKey(date), what)
  check(isCount(ms), what)
  return { id, activity, language, date, ms }
}

function parsePendingTimes(value: unknown): PendingStudyTime[] {
  check(Array.isArray(value), 'tiempo sin registrar')
  return value.map(parsePendingTime)
}

function parseReviews(value: unknown, where: string): CardReview[] {
  const what = `${where} (repasos)`
  check(Array.isArray(value), what)
  return value.map((item, index) => {
    check(Array.isArray(item), what)
    const [at, grade, question] = item as unknown[]
    check(isCount(at), what)
    check(index === 0 || at >= Number((value[index - 1] as unknown[])[0]), what)
    check(isOneOf(GRADES, grade), what)
    check(isCount(question) && question in QUESTION_TYPES, what)
    return [at, grade, question]
  })
}

function parseSchedule(value: unknown, where: string): CardSchedule | null {
  if (value === null) return null
  const what = `${where} (próximo repaso)`
  const { phase, learningStep, stability, difficulty, dueAt, lastReviewAt } = asObject(value, what)
  check(isOneOf(CARD_PHASES, phase), what)
  check(isCount(learningStep), what)
  check(isCount(stability) && stability > 0, what)
  check(isCount(difficulty) && difficulty >= 1, what)
  check(isCount(dueAt), what)
  check(isCount(lastReviewAt), what)
  return { phase, learningStep, stability, difficulty, dueAt, lastReviewAt }
}

function parseOrigin(value: unknown, where: string): Flashcard['origin'] {
  if (value === null) return null
  const { sceneId, text } = asObject(value, `${where} (escena)`)
  check(isText(sceneId), `${where} (escena)`)
  check(isText(text), `${where} (escena)`)
  return { sceneId, text }
}

function parseCard(value: unknown, index: number): Flashcard {
  const where = `tarjeta ${index + 1}`
  const card = asObject(value, where)
  const { id, language, text, es, note, pinyin, gender, createdAt, updatedAt } = card
  check(isText(id), `${where} (identificador)`)
  check(isOneOf(LANGUAGE_IDS, language), `${where} (idioma)`)
  check(isText(text), `${where} (texto)`)
  check(isText(es), `${where} (traducción)`)
  check(note === null || isText(note), `${where} (nota)`)
  check(pinyin === null || isText(pinyin), `${where} (pinyin)`)
  check(gender === null || isOneOf(GENDERS, gender), `${where} (género)`)
  check(isText(createdAt), `${where} (fecha de creación)`)
  check(isText(updatedAt), `${where} (fecha de cambio)`)
  const reviews = parseReviews(card.reviews, where)
  const schedule = parseSchedule(card.schedule, where)
  check((schedule === null) === (reviews.length === 0), `${where} (repasos)`)
  const origin = parseOrigin(card.origin, where)
  return { id, language, text, es, note, pinyin, gender, origin, createdAt, updatedAt, reviews, schedule }
}

function parseCards(value: unknown): Flashcard[] {
  check(Array.isArray(value), 'tarjetas')
  const cards = value.map(parseCard)
  check(new Set(cards.map((card) => card.id)).size === cards.length, 'tarjetas (hay repetidas)')
  return cards
}

function parseDeletedCards(value: unknown): DeletedCard[] {
  const what = 'tarjetas borradas'
  check(Array.isArray(value), what)
  return value.map((item) => {
    const { key, deletedAt } = asObject(item, what)
    check(isText(key), what)
    check(isText(deletedAt), what)
    return { key, deletedAt }
  })
}

function parseDevice(value: unknown): DeviceSettings {
  const what = 'voces'
  const { voices: rawVoices, allowOnlineRecognition, silenceSeconds, lastExportAt } = asObject(value, what)
  const source = asObject(rawVoices, what)
  const device = createDefaultDevice()
  for (const language of LANGUAGE_IDS) {
    const voice = source[language]
    check(voice === null || isText(voice), what)
    device.voices[language] = voice
  }
  check(typeof allowOnlineRecognition === 'boolean', what)
  check(isOneOf(SILENCE_SECONDS, silenceSeconds), what)
  check(lastExportAt === null || (isText(lastExportAt) && !Number.isNaN(Date.parse(lastExportAt))), 'última exportación')
  return { ...device, allowOnlineRecognition, silenceSeconds, lastExportAt }
}

function withoutMaterial(items: unknown, what: string): unknown[] {
  check(Array.isArray(items), what)
  return items.map((item) => ({ ...asObject(item, what), material: null }))
}

/** Convierte datos de versiones anteriores al formato actual, una versión a la vez. */
function migrate(original: Record<string, unknown>): Record<string, unknown> {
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
  return data
}

/** Valida datos de origen desconocido y los deja en la versión actual. */
export function parseAppData(value: unknown): AppData {
  const data = migrate(asObject(value, 'datos'))
  const version = data.schemaVersion
  if (typeof version === 'number' && version > SCHEMA_VERSION) {
    throw new DataFormatError('Los datos son de una versión más nueva de la app. Actualízala e inténtalo de nuevo.')
  }
  check(version === SCHEMA_VERSION, 'versión de los datos')
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: parseSettings(data.settings),
    entries: parseEntries(data.entries),
    activeSession: parseSession(data.activeSession),
    sceneRuns: parseSceneRuns(data.sceneRuns),
    pendingTimes: parsePendingTimes(data.pendingTimes),
    cards: parseCards(data.cards),
    deletedCards: parseDeletedCards(data.deletedCards),
    device: parseDevice(data.device),
  }
}
