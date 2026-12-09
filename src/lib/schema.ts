import { asObject, check, DataFormatError, isCount, isOneOf, isText, isValidCardLimit, isValidMinutes } from './checks'
import { isDateKey } from './dates'
import { createDefaultDevice, createDefaultPlan, createDefaultProfile, DEFAULT_CARD_LIMITS } from './defaults'
import { createEmptySummary, readErrorHistory } from './errorLog'
import { migrate } from './migrations'
import { parsePlan, parseProfile } from './profile'
import {
  ACTIVITY_IDS,
  BLOCK_STATUSES,
  CARD_PHASES,
  ERROR_TYPES,
  GENDERS,
  GRADES,
  LANGUAGE_IDS,
  MATERIAL_KINDS,
  QUESTION_TYPES,
  SCENE_MODES,
  SILENCE_SECONDS,
  THEMES,
  TIMED_ACTIVITIES,
} from './types'
import type {
  ActiveSession,
  AppData,
  CardReview,
  CardSchedule,
  DeletedCard,
  DeviceSettings,
  ErrorCounts,
  Flashcard,
  Material,
  PendingStudyTime,
  SceneRun,
  SessionBlock,
  Settings,
  StudyEntry,
} from './types'

export const SCHEMA_VERSION = 7

export function createDefaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { theme: 'auto', cards: { ...DEFAULT_CARD_LIMITS } },
    profile: createDefaultProfile(),
    plan: createDefaultPlan(),
    entries: [],
    activeSession: null,
    sceneRuns: [],
    pendingTimes: [],
    cards: [],
    deletedCards: [],
    errorLog: [],
    errorSummary: createEmptySummary(),
    device: createDefaultDevice(),
  }
}

function parseSettings(value: unknown): Settings {
  const { theme, cards: rawLimits } = asObject(value, 'ajustes')
  check(isOneOf(THEMES, theme), 'tema')
  const { newPerDay, reviewsPerDay } = asObject(rawLimits, 'límites de tarjetas')
  check(isValidCardLimit(newPerDay), 'límites de tarjetas')
  check(isValidCardLimit(reviewsPerDay), 'límites de tarjetas')
  return { theme, cards: { newPerDay, reviewsPerDay } }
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
  // Un dayType que haya quedado de antes (día mínimo o completo) se descarta: los bloques ya tienen sus minutos.
  const { startedOn, blocks } = asObject(value, 'sesión en curso')
  check(isDateKey(startedOn), 'sesión en curso')
  check(Array.isArray(blocks), 'sesión en curso')
  return { startedOn, blocks: blocks.map(parseBlock) }
}

function parseSceneRun(value: unknown, index: number): SceneRun {
  const where = `escena terminada ${index + 1}`
  const { id, sceneId, mode, date, finishedAt, errors: rawErrors } = asObject(value, where)
  check(isText(id), where)
  check(isText(sceneId), where)
  check(isOneOf(SCENE_MODES, mode), where)
  check(isDateKey(date), where)
  check(isText(finishedAt), where)
  const source = asObject(rawErrors, where)
  const errors: ErrorCounts = { gramatica: 0, trato: 0, significado: 0, natural: 0 }
  for (const type of ERROR_TYPES) {
    const count = source[type]
    check(isCount(count), where)
    errors[type] = count
  }
  return { id, sceneId, mode, date, finishedAt, errors }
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

export interface ParsedData {
  data: AppData
  /** Lo que se tuvo que descartar, en español y listo para mostrarse; vacío = todo se pudo leer. */
  warnings: string[]
}

/** Valida datos de origen desconocido y los deja en la versión actual. */
export function parseAppData(value: unknown): ParsedData {
  const data = migrate(asObject(value, 'datos'))
  const version = data.schemaVersion
  if (typeof version === 'number' && version > SCHEMA_VERSION) {
    throw new DataFormatError('Los datos son de una versión más nueva de la app. Actualízala e inténtalo de nuevo.')
  }
  check(version === SCHEMA_VERSION, 'versión de los datos')
  const { errorLog, errorSummary, warnings } = readErrorHistory(data.errorLog, data.errorSummary)
  return {
    data: {
      schemaVersion: SCHEMA_VERSION,
      settings: parseSettings(data.settings),
      profile: parseProfile(data.profile),
      plan: parsePlan(data.plan),
      entries: parseEntries(data.entries),
      activeSession: parseSession(data.activeSession),
      sceneRuns: parseSceneRuns(data.sceneRuns),
      pendingTimes: parsePendingTimes(data.pendingTimes),
      cards: parseCards(data.cards),
      deletedCards: parseDeletedCards(data.deletedCards),
      errorLog,
      errorSummary,
      device: parseDevice(data.device),
    },
    warnings,
  }
}
