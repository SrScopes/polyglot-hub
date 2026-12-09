import { fromDateKey } from './dates'
import { createId } from './id'
import { LANGUAGE_IDS } from './types'
import type {
  ActivityId,
  DateKey,
  Goals,
  LanguageId,
  Material,
  MaterialKind,
  Phase,
  SessionBlock,
  StudyPlan,
} from './types'

export const LANGUAGE_NAMES: Record<LanguageId, string> = {
  en: 'Inglés',
  de: 'Alemán',
  ru: 'Ruso',
  zh: 'Chino mandarín',
}

export const ACTIVITY_NAMES: Record<ActivityId, string> = {
  srs: 'Repaso SRS',
  study: 'Estudio',
  input: 'Escuchar (series, podcasts, lectura)',
  output: 'Hablar y escribir',
  scene: 'Escena',
  other: 'Otro',
}

export const MATERIAL_NAMES: Record<MaterialKind, string> = {
  series: 'Serie o video',
  podcast: 'Podcast',
  reading: 'Lectura',
  other: 'Material propio',
}

export const describeMaterial = ({ kind, name }: Material) => name ?? MATERIAL_NAMES[kind]

/** Horas de clase de referencia del FSI. Inglés no tiene valor del FSI. */
export const FSI_GOALS: Goals = { en: null, de: 900, ru: 1100, zh: 2200 }

/** Plan sugerido. Sin fechas: cada persona pone las suyas o elige la fase a mano. */
export const SUGGESTED_PHASES: Phase[] = [
  { id: 'fase-1', name: 'Fase 1', start: null, end: null, main: 'en', secondary: 'de', maintenance: [] },
  { id: 'fase-2', name: 'Fase 2', start: null, end: null, main: 'de', secondary: 'ru', maintenance: ['en'] },
  { id: 'fase-3', name: 'Fase 3', start: null, end: null, main: 'ru', secondary: 'zh', maintenance: ['en', 'de'] },
  { id: 'fase-4', name: 'Fase 4', start: null, end: null, main: 'zh', secondary: null, maintenance: ['en', 'de', 'ru'] },
]

const hasDates = ({ start, end }: Phase) => start !== null || end !== null

/** true si la fase tiene fechas y today cae entre ellas. Una fecha vacía no pone límite de ese lado. */
export function phaseCoversDate(phase: Phase, today: DateKey): boolean {
  return hasDates(phase) && (phase.start ?? today) <= today && today <= (phase.end ?? today)
}

/**
 * La fase vigente: la que por sus fechas incluye hoy (con varias, la que empezó al último) o, si ninguna, la
 * elegida a mano. Es lo único que decide cuál toca: las pantallas no miran activePhaseId por su cuenta.
 */
export function currentPhase(
  { phases, activePhaseId }: Pick<StudyPlan, 'phases' | 'activePhaseId'>,
  today: DateKey,
): Phase {
  const [dated] = phases
    .filter((candidate) => phaseCoversDate(candidate, today))
    .sort((a, b) => (b.start ?? '').localeCompare(a.start ?? ''))
  if (dated) return dated
  const phase = phases.find(({ id }) => id === activePhaseId)
  if (!phase) throw new Error(`El plan no tiene la fase ${activePhaseId}`)
  return phase
}

/** Ejemplo: "Principal: Alemán · Secundario: Ruso · Mantenimiento: Inglés". */
export function describePhase({ main, secondary, maintenance }: DayRoles): string {
  const parts = [`Principal: ${LANGUAGE_NAMES[main]}`]
  if (secondary) parts.push(`Secundario: ${LANGUAGE_NAMES[secondary]}`)
  if (maintenance.length > 0) {
    parts.push(`Mantenimiento: ${maintenance.map((language) => LANGUAGE_NAMES[language]).join(', ')}`)
  }
  return parts.join(' · ')
}

export type LanguageRole = 'main' | 'secondary' | 'maintenance' | 'later'

export const ROLE_NAMES: Record<LanguageRole, string> = {
  main: 'Principal',
  secondary: 'Secundario',
  maintenance: 'Mantenimiento',
  later: 'Más adelante',
}

export function getRole(phase: DayRoles, language: LanguageId): LanguageRole {
  if (phase.main === language) return 'main'
  if (phase.secondary === language) return 'secondary'
  return phase.maintenance.includes(language) ? 'maintenance' : 'later'
}

const ROLE_ORDER: LanguageRole[] = ['main', 'secondary', 'maintenance', 'later']

export function languagesByRole(phase: Phase): LanguageId[] {
  const rank = (language: LanguageId) => ROLE_ORDER.indexOf(getRole(phase, language))
  return [...LANGUAGE_IDS].sort((a, b) => rank(a) - rank(b))
}

/** Los idiomas que entran hoy y su papel. */
export type DayRoles = Pick<Phase, 'main' | 'secondary' | 'maintenance'>

/** Un idioma entra si está activo y ya empezó. */
export function entersToday({ languages }: StudyPlan, language: LanguageId, today: DateKey): boolean {
  const { status, startDate } = languages[language]
  return status === 'activo' && (startDate === null || startDate <= today)
}

/**
 * La fase vigente sin los idiomas que hoy no entran. Si el principal no entra, sube el secundario y, si tampoco,
 * el primero de mantenimiento. null = ningún idioma entra.
 */
export function todayRoles(plan: StudyPlan, today: DateKey): DayRoles | null {
  const phase = currentPhase(plan, today)
  const enters = (language: LanguageId | null): language is LanguageId =>
    language !== null && entersToday(plan, language, today)
  const main = [phase.main, phase.secondary, ...phase.maintenance].find(enters)
  if (!main) return null
  const secondary = main === phase.main && enters(phase.secondary) ? phase.secondary : null
  return { main, secondary, maintenance: phase.maintenance.filter((id) => id !== main && enters(id)) }
}

/** Ejemplo: "Hoy: 60 min · Principal: Inglés · Secundario: Alemán". */
export function describeToday(minutes: number, roles: DayRoles | null): string {
  if (minutes === 0) return 'Hoy: descanso'
  const parts = [`Hoy: ${minutes} min`]
  if (roles) parts.push(`Principal: ${LANGUAGE_NAMES[roles.main]}`)
  if (roles?.secondary) parts.push(`Secundario: ${LANGUAGE_NAMES[roles.secondary]}`)
  return parts.join(' · ')
}

/** Meta total del día según el día de la semana; 0 = descanso. */
export function dayMinutes({ weekdayMinutes }: StudyPlan, today: DateKey): number {
  const daysSinceMonday = (fromDateKey(today).getDay() + 6) % 7
  return weekdayMinutes[daysSinceMonday] ?? 0
}

/** Lo que dura el núcleo del día (repaso, principal y secundario). También es la sesión de un día de descanso. */
export const CORE_MINUTES = 60
/** Ningún bloque dura menos, salvo el de tarjetas en un día de menos de 10 minutos. */
const MIN_BLOCK_MINUTES = 5

const SLOTS = ['srs', 'main', 'third', 'input', 'output'] as const
export type Slot = (typeof SLOTS)[number]
export type SlotMinutes = Record<Slot, number>

/** Se reparten primero los restos mayores; en un empate, el primero de esta lista. */
const ROUNDING_ORDER: Slot[] = ['main', 'srs', 'third', 'input', 'output']
/** Bloques que desaparecen si quedan de menos de 5 minutos: su tiempo pasa al principal. */
const DROPPABLE: Slot[] = ['third', 'output', 'input']

/**
 * Reparte los minutos del día entre los bloques. Siempre suman exactamente `total`.
 * - Menos de 10: solo tarjetas. De 10 a 19: tarjetas 5 y el principal, el resto.
 * - Desde 20: hasta 60 en la proporción 15 · 35 · 10 (sin tercer bloque, 15 · 45) y lo que pase de 60, a
 *   Escuchar y a Hablar y escribir en 2 : 1. Con 60 y 150 da los antiguos día mínimo y día completo.
 */
export function splitMinutes(total: number, hasThirdBlock: boolean): SlotMinutes {
  const result: SlotMinutes = { srs: 0, main: 0, third: 0, input: 0, output: 0 }
  if (total <= 0) return result
  if (total < 2 * MIN_BLOCK_MINUTES) return { ...result, srs: total }
  if (total < 4 * MIN_BLOCK_MINUTES) return { ...result, srs: MIN_BLOCK_MINUTES, main: total - MIN_BLOCK_MINUTES }

  const core = Math.min(total, CORE_MINUTES)
  const extra = total - core
  const exact: SlotMinutes = {
    srs: (core * 15) / 60,
    main: (core * (hasThirdBlock ? 35 : 45)) / 60,
    third: hasThirdBlock ? (core * 10) / 60 : 0,
    input: (extra * 2) / 3,
    output: extra / 3,
  }
  for (const slot of DROPPABLE) {
    if (exact[slot] >= MIN_BLOCK_MINUTES) continue
    exact.main += exact[slot]
    exact[slot] = 0
  }

  // Redondeo por restos mayores: cada bloque baja a su entero y los minutos que faltan van a los de mayor resto.
  for (const slot of SLOTS) result[slot] = Math.floor(exact[slot])
  const missing = total - SLOTS.reduce((sum, slot) => sum + result[slot], 0)
  const byRemainder = [...ROUNDING_ORDER].sort(
    (a, b) => exact[b] - Math.floor(exact[b]) - (exact[a] - Math.floor(exact[a])),
  )
  for (const slot of byRemainder.slice(0, missing)) result[slot] += 1
  return result
}

type BlockPlan = Pick<SessionBlock, 'title' | 'activity' | 'plannedMinutes' | 'language' | 'languageOptions'>

/** Los bloques del día. Sin idiomas que entren (roles null), solo queda el repaso. */
export function planBlocks(roles: DayRoles | null, total: number): BlockPlan[] {
  const review = (language: LanguageId | null, plannedMinutes: number): BlockPlan => ({
    title: 'Repaso SRS',
    activity: 'srs',
    plannedMinutes,
    language,
    languageOptions: [...LANGUAGE_IDS],
  })
  if (!roles) return total > 0 ? [review(null, total)] : []

  const { main, secondary, maintenance } = roles
  const fixed = (language: LanguageId) => ({ language, languageOptions: [language] })
  const [onlyMaintained, ...otherMaintained] = maintenance
  // Con un solo idioma no hay con qué llenar el tercer bloque: su tiempo es del principal.
  let third: Omit<BlockPlan, 'plannedMinutes'> | null = null
  if (secondary) third = { title: 'Idioma secundario', activity: 'study', ...fixed(secondary) }
  else if (onlyMaintained) {
    const choice =
      otherMaintained.length === 0 ? fixed(onlyMaintained) : { language: null, languageOptions: maintenance }
    third = { title: 'Mantenimiento', activity: 'study', ...choice }
  }

  const minutes = splitMinutes(total, third !== null)
  const blocks: BlockPlan[] = [
    review(main, minutes.srs),
    { title: 'Idioma principal', activity: 'study', plannedMinutes: minutes.main, ...fixed(main) },
    ...(third ? [{ ...third, plannedMinutes: minutes.third }] : []),
    { title: 'Escuchar', activity: 'input', plannedMinutes: minutes.input, ...fixed(main) },
    { title: 'Hablar y escribir', activity: 'output', plannedMinutes: minutes.output, ...fixed(main) },
  ]
  return blocks.filter((block) => block.plannedMinutes > 0)
}

export function createBlocks(roles: DayRoles | null, total: number): SessionBlock[] {
  return planBlocks(roles, total).map((plan) => ({
    ...plan,
    id: createId(),
    status: 'pending',
    accumulatedMs: 0,
    lastStartedAt: null,
    loggedMinutes: 0,
    material: null,
  }))
}
