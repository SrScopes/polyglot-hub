import type { PurposeId, RouteId } from './studyRoutes'

export const LANGUAGE_IDS = ['en', 'de', 'ru', 'zh'] as const
export type LanguageId = (typeof LANGUAGE_IDS)[number]

/** Niveles del Marco Común Europeo de Referencia (MCER). */
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type CefrLevel = (typeof CEFR_LEVELS)[number]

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
  theme: Theme
  cards: CardLimits
}

export const AGE_RANGES = ['<13', '13-17', '18-24', '25-34', '35-44', '45-54', '55+', 'prefiero-no-decir'] as const
export type AgeRange = (typeof AGE_RANGES)[number]

export const IDENTITIES = ['hombre', 'mujer', 'otro', 'prefiero-no-decir'] as const
export type Identity = (typeof IDENTITIES)[number]

/** Cómo le habla la app a la persona. */
export const ADDRESS_FORMS = ['masculino', 'femenino', 'neutro', 'sin-marcas'] as const
export type AddressForm = (typeof ADDRESS_FORMS)[number]

/** Formas gramaticales que la persona practica en los ejercicios. */
export const PRACTICE_FORMS = ['masculinas', 'femeninas', 'ambas'] as const
export type PracticeForms = (typeof PRACTICE_FORMS)[number]

export const COUNTRIES = ['MX'] as const
export type Country = (typeof COUNTRIES)[number]

export const VARIANTS = ['es-MX'] as const
export type Variant = (typeof VARIANTS)[number]

/**
 * Configuración inicial. pendiente: persona nueva. sugerida: ya usaba la app antes de que existiera el perfil,
 * así que solo se le ofrece. lista: la terminó o la omitió.
 */
export const SETUP_STATES = ['pendiente', 'sugerida', 'lista'] as const
export type SetupState = (typeof SETUP_STATES)[number]

/** Todo es opcional: null = sin responder. */
export interface Profile {
  /** null = todavía no se pregunta; '' = se prefirió no darlo. */
  name: string | null
  ageRange: AgeRange | null
  identity: Identity | null
  /** Solo con identity 'otro', en texto libre. */
  selfDescription: string | null
  pronouns: string | null
  address: AddressForm
  practiceForms: PracticeForms
  purposes: PurposeId[]
  /** Texto libre del propósito 'otro'. */
  purposeOther: string | null
  /** Número de PROFESSIONS. */
  profession: number | null
  routeMain: RouteId | null
  routeSecondary: RouteId | null
  country: Country
  variant: Variant
  setup: SetupState
}

export const LANGUAGE_STATUSES = ['activo', 'en-pausa', 'inactivo'] as const
export type LanguageStatus = (typeof LANGUAGE_STATUSES)[number]

export const LEVEL_SOURCES = ['declarado', 'examen'] as const
export type LevelSource = (typeof LEVEL_SOURCES)[number]

export interface LanguagePlan {
  status: LanguageStatus
  studiedBefore: boolean | null
  /** null = no se sabe. */
  currentLevel: CefrLevel | null
  levelSource: LevelSource | null
  /** null = ya empezó. */
  startDate: DateKey | null
  targetDate: DateKey | null
  targetLevel: CefrLevel | null
  /** Horas meta; null = sin meta definida. */
  goalHours: number | null
}

export interface Phase {
  id: string
  name: string
  /** null = sin fecha. */
  start: DateKey | null
  end: DateKey | null
  main: LanguageId
  secondary: LanguageId | null
  maintenance: LanguageId[]
}

export interface StudyPlan {
  languages: Record<LanguageId, LanguagePlan>
  /** Meta total de cada día, de lunes a domingo; 0 = descanso. */
  weekdayMinutes: number[]
  phases: Phase[]
  /** La fase elegida a mano. Para saber cuál está vigente se usa currentPhase(), de plan.ts. */
  activePhaseId: string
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

export const ERROR_TYPES = ['gramatica', 'trato', 'significado', 'natural'] as const
export type ErrorType = (typeof ERROR_TYPES)[number]
export type ErrorCounts = Record<ErrorType, number>

/** Una escena terminada en un modo. */
export interface SceneRun {
  id: string
  sceneId: string
  mode: SceneMode
  date: DateKey
  finishedAt: string
  errors: ErrorCounts
}

export const ERROR_SOURCES = ['escena', 'escritura', 'habla', 'tarjeta', 'examen'] as const
export type ErrorSource = (typeof ERROR_SOURCES)[number]

/** Un error con su detalle, para el repaso de refuerzo. null = no aplica. */
export interface SavedError {
  id: string
  /** Momento, en ISO. */
  at: string
  language: LanguageId
  source: ErrorSource
  sceneId: string | null
  nodeId: string | null
  mode: SceneMode | null
  /** Lo escrito o dicho que no corresponde a ninguna opción no tiene tipo. */
  errorType: ErrorType | null
  /** La opción elegida, o bien lo que se escribió o dijo: nunca las dos. */
  chosen: string | null
  written: string | null
  expected: string
}

export const SUMMARY_TYPES = [...ERROR_TYPES, 'sin-tipo'] as const
export type SummaryType = (typeof SUMMARY_TYPES)[number]

/** Conteos de los errores más viejos, que ya no se guardan en detalle. */
export interface ErrorSummary {
  /** Momento (ISO) del último error resumido; null = ninguno. */
  until: string | null
  counts: Record<LanguageId, Record<SummaryType, number>>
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
  schemaVersion: 7
  settings: Settings
  profile: Profile
  plan: StudyPlan
  entries: StudyEntry[]
  activeSession: ActiveSession | null
  sceneRuns: SceneRun[]
  pendingTimes: PendingStudyTime[]
  cards: Flashcard[]
  deletedCards: DeletedCard[]
  errorLog: SavedError[]
  errorSummary: ErrorSummary
  device: DeviceSettings
}
