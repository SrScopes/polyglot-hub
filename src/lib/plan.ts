import { createId } from './id'
import { LANGUAGE_IDS } from './types'
import type {
  ActivityId,
  DayType,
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

export const DAY_TYPE_NAMES: Record<DayType, string> = {
  minimum: 'Día mínimo',
  full: 'Día completo',
}

/** Horas de clase de referencia del FSI. Inglés no tiene valor del FSI. */
export const FSI_GOALS: Goals = { en: null, de: 900, ru: 1100, zh: 2200 }

/** Plan sugerido. Sin fechas: cada persona pone las suyas o elige la fase a mano. */
export const SUGGESTED_PHASES: Phase[] = [
  { id: 'fase-1', name: 'Fase 1', start: null, end: null, main: 'en', secondary: 'de', maintenance: [] },
  { id: 'fase-2', name: 'Fase 2', start: null, end: null, main: 'de', secondary: 'ru', maintenance: ['en'] },
  { id: 'fase-3', name: 'Fase 3', start: null, end: null, main: 'ru', secondary: 'zh', maintenance: ['en', 'de'] },
  { id: 'fase-4', name: 'Fase 4', start: null, end: null, main: 'zh', secondary: null, maintenance: ['en', 'de', 'ru'] },
]

/** La fase vigente. Es lo único que decide cuál toca: las pantallas no miran activePhaseId por su cuenta. */
export function currentPhase({ phases, activePhaseId }: StudyPlan): Phase {
  const phase = phases.find(({ id }) => id === activePhaseId)
  if (!phase) throw new Error(`El plan no tiene la fase ${activePhaseId}`)
  return phase
}

export function goalsOf({ languages: { en, de, ru, zh } }: StudyPlan): Goals {
  return { en: en.goalHours, de: de.goalHours, ru: ru.goalHours, zh: zh.goalHours }
}

export function withGoals(plan: StudyPlan, goals: Goals): StudyPlan {
  const languages = { ...plan.languages }
  for (const id of LANGUAGE_IDS) languages[id] = { ...languages[id], goalHours: goals[id] }
  return { ...plan, languages }
}

/** Ejemplo: "Principal: Alemán · Secundario: Ruso · Mantenimiento: Inglés". */
export function describePhase({ main, secondary, maintenance }: Phase): string {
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

export function getRole(phase: Phase, language: LanguageId): LanguageRole {
  if (phase.main === language) return 'main'
  if (phase.secondary === language) return 'secondary'
  return phase.maintenance.includes(language) ? 'maintenance' : 'later'
}

const ROLE_ORDER: LanguageRole[] = ['main', 'secondary', 'maintenance', 'later']

export function languagesByRole(phase: Phase): LanguageId[] {
  const rank = (language: LanguageId) => ROLE_ORDER.indexOf(getRole(phase, language))
  return [...LANGUAGE_IDS].sort((a, b) => rank(a) - rank(b))
}

type BlockPlan = Pick<SessionBlock, 'title' | 'activity' | 'plannedMinutes' | 'language' | 'languageOptions'>

export function planBlocks({ main, secondary, maintenance }: Phase, dayType: DayType): BlockPlan[] {
  const fixed = (language: LanguageId) => ({ language, languageOptions: [language] })

  const [onlyMaintained, ...otherMaintained] = maintenance
  // Con un solo idioma no hay con qué llenar el tercer bloque: su tiempo es del principal.
  const hasThirdBlock = secondary !== null || onlyMaintained !== undefined

  const blocks: BlockPlan[] = [
    { title: 'Repaso SRS', activity: 'srs', plannedMinutes: 15, language: main, languageOptions: [...LANGUAGE_IDS] },
    { title: 'Idioma principal', activity: 'study', plannedMinutes: hasThirdBlock ? 35 : 45, ...fixed(main) },
  ]
  if (secondary) {
    blocks.push({ title: 'Idioma secundario', activity: 'study', plannedMinutes: 10, ...fixed(secondary) })
  } else if (onlyMaintained) {
    const choice =
      otherMaintained.length === 0 ? fixed(onlyMaintained) : { language: null, languageOptions: maintenance }
    blocks.push({ title: 'Mantenimiento', activity: 'study', plannedMinutes: 10, ...choice })
  }
  if (dayType === 'full') {
    blocks.push(
      { title: 'Escuchar', activity: 'input', plannedMinutes: 60, ...fixed(main) },
      { title: 'Hablar y escribir', activity: 'output', plannedMinutes: 30, ...fixed(main) },
    )
  }
  return blocks
}

export function createBlocks(phase: Phase, dayType: DayType): SessionBlock[] {
  return planBlocks(phase, dayType).map((plan) => ({
    ...plan,
    id: createId(),
    status: 'pending',
    accumulatedMs: 0,
    lastStartedAt: null,
    loggedMinutes: 0,
    material: null,
  }))
}
