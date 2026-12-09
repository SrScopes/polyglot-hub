export const LANGUAGE_IDS = ['en', 'de', 'ru', 'zh'] as const
export type LanguageId = (typeof LANGUAGE_IDS)[number]

/** Niveles del Marco Común Europeo de Referencia (MCER). */
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type CefrLevel = (typeof CEFR_LEVELS)[number]

export const PHASE_IDS = [1, 2, 3, 4] as const
export type PhaseId = (typeof PHASE_IDS)[number]

export const ACTIVITY_IDS = ['srs', 'study', 'input', 'output', 'scene', 'other'] as const
export type ActivityId = (typeof ACTIVITY_IDS)[number]

export const THEMES = ['auto', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

export const DAY_TYPES = ['minimum', 'full'] as const
export type DayType = (typeof DAY_TYPES)[number]

/** Fecha local del usuario en formato YYYY-MM-DD. */
export type DateKey = string
/** Mes en formato YYYY-MM. */
export type MonthKey = string

export type MinutesByLanguage = Record<LanguageId, number>

/** Lo que se estudia fuera de la app. other = material propio en un bloque sin contenido. */
export const MATERIAL_KINDS = ['series', 'podcast', 'reading', 'other'] as const
export type MaterialKind = (typeof MATERIAL_KINDS)[number]

export interface Material {
  kind: MaterialKind
  name: string | null
}

export interface StudyEntry {
  id: string
  date: DateKey
  language: LanguageId
  minutes: number
  activity: ActivityId
  source: 'timer' | 'manual'
  /** null = se estudió con el contenido de la app o no se indicó. */
  material: Material | null
  createdAt: string
}

/** Horas meta por idioma; null = sin meta definida. */
export type Goals = Record<LanguageId, number | null>

export interface Settings {
  /** null = todavía no se pregunta; '' = se prefirió no darlo. */
  userName: string | null
  phase: PhaseId
  theme: Theme
  goals: Goals
  cards: CardLimits
}

export const BLOCK_STATUSES = ['pending', 'running', 'paused', 'done'] as const
export type BlockStatus = (typeof BLOCK_STATUSES)[number]

export interface SessionBlock {
  id: string
  title: string
  activity: ActivityId
  plannedMinutes: number
  /** null = el usuario todavía debe elegir idioma. */
  language: LanguageId | null
  /** Idiomas entre los que se puede elegir; con uno solo, el idioma es fijo. */
  languageOptions: LanguageId[]
  status: BlockStatus
  /** Tiempo ya acumulado en tramos anteriores a la última pausa. */
  accumulatedMs: number
  /** Momento (epoch ms) del último inicio o reanudación. */
  lastStartedAt: number | null
  loggedMinutes: number
  /** Lo que se estudia fuera de la app en este bloque; null = contenido de la app. */
  material: Material | null
}

export interface ActiveSession {
  dayType: DayType
  startedOn: DateKey
  blocks: SessionBlock[]
}

/** Formas de practicar una escena, de la más fácil a la más difícil. Se usan igual en la dirección (?modo=leer). */
export const SCENE_MODES = ['leer', 'escuchar', 'hablar', 'escribir'] as const
export type SceneMode = (typeof SCENE_MODES)[number]

/** Cómo se guarda el modo en los datos: su posición en SCENE_MODES, desde 1. */
export const SAVED_MODES = [1, 2, 3, 4] as const
export type SavedMode = (typeof SAVED_MODES)[number]

export const ERROR_TYPES = ['gramatica', 'trato', 'significado', 'natural'] as const
export type ErrorType = (typeof ERROR_TYPES)[number]
export type ErrorCounts = Record<ErrorType, number>

/** Una escena terminada en un modo. */
export interface SceneRun {
  id: string
  sceneId: string
  level: SavedMode
  date: DateKey
  finishedAt: string
  errors: ErrorCounts
}

/** Actividades que miden su propio tiempo fuera de un bloque de la sesión. */
export const TIMED_ACTIVITIES = ['scene', 'srs'] as const
export type TimedActivity = (typeof TIMED_ACTIVITIES)[number]

/** Tiempo de una escena o un repaso en curso que todavía no se convierte en registro. */
export interface PendingStudyTime {
  id: string
  activity: TimedActivity
  language: LanguageId
  date: DateKey
  ms: number
}

/** Artículo de los sustantivos alemanes. */
export const GENDERS = ['der', 'die', 'das'] as const
export type Gender = (typeof GENDERS)[number]

/** Tipos de pregunta de las tarjetas, de la más fácil a la más difícil. */
export const QUESTION_TYPES = ['recognize', 'listen', 'write'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

/** 1 = Otra vez, 2 = Difícil, 3 = Bien, 4 = Fácil. */
export const GRADES = [1, 2, 3, 4] as const
export type Grade = (typeof GRADES)[number]

/**
 * Un repaso: [momento en segundos, calificación, posición en QUESTION_TYPES]. Es una lista y no un
 * objeto porque se guardan miles y el navegador da unos 5 MB.
 */
export type CardReview = [at: number, grade: Grade, question: number]

export const CARD_PHASES = ['learning', 'review', 'relearning'] as const
export type CardPhase = (typeof CARD_PHASES)[number]

/** Lo que el algoritmo sabe de una tarjeta. Se puede recalcular a partir de sus repasos. */
export interface CardSchedule {
  phase: CardPhase
  learningStep: number
  stability: number
  difficulty: number
  /** Segundos, como en CardReview. */
  dueAt: number
  lastReviewAt: number
}

/** Lo que el usuario puede escribir en una tarjeta. */
export interface CardContent {
  language: LanguageId
  text: string
  es: string
  note: string | null
  pinyin: string | null
  gender: Gender | null
}

export interface Flashcard extends CardContent {
  id: string
  /** Escena de la que salió, con el texto original por si después se edita; null = creada a mano. */
  origin: { sceneId: string; text: string } | null
  createdAt: string
  updatedAt: string
  reviews: CardReview[]
  /** null = nueva, sin repasar. */
  schedule: CardSchedule | null
}

/** Marca de una tarjeta borrada, para que no regrese al repetir la escena o combinar un respaldo. */
export interface DeletedCard {
  key: string
  deletedAt: string
}

/** Total por día entre todos los idiomas. */
export interface CardLimits {
  newPerDay: number
  reviewsPerDay: number
}

/** Segundos de silencio tras los que el micrófono deja de escuchar. */
export const SILENCE_SECONDS = [2, 3, 4] as const
export type SilenceSeconds = (typeof SILENCE_SECONDS)[number]

/** Preferencias propias de este equipo: no viajan en los respaldos. */
export interface DeviceSettings {
  /** voiceURI de la voz preferida; null = la primera disponible. */
  voices: Record<LanguageId, string | null>
  /** Permite reconocimiento de voz que envía el audio al proveedor del navegador. */
  allowOnlineRecognition: boolean
  silenceSeconds: SilenceSeconds
  /** Momento (ISO) de la última exportación hecha en este equipo; null = nunca. */
  lastExportAt: string | null
}

export interface AppData {
  schemaVersion: 6
  settings: Settings
  entries: StudyEntry[]
  activeSession: ActiveSession | null
  sceneRuns: SceneRun[]
  pendingTimes: PendingStudyTime[]
  cards: Flashcard[]
  deletedCards: DeletedCard[]
  device: DeviceSettings
}
