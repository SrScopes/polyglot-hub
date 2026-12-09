import { createId } from './id'
import { LANGUAGE_IDS } from './types'
import type { ActivityId, DayType, Goals, LanguageId, Material, MaterialKind, PhaseId, SessionBlock } from './types'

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

export interface Phase {
  main: LanguageId
  secondary: LanguageId | null
  maintenance: LanguageId[]
}

export const PHASES: Record<PhaseId, Phase> = {
  1: { main: 'en', secondary: 'de', maintenance: [] },
  2: { main: 'de', secondary: 'ru', maintenance: ['en'] },
  3: { main: 'ru', secondary: 'zh', maintenance: ['en', 'de'] },
  4: { main: 'zh', secondary: null, maintenance: ['en', 'de', 'ru'] },
}

export type LanguageRole = 'main' | 'secondary' | 'maintenance' | 'later'

export const ROLE_NAMES: Record<LanguageRole, string> = {
  main: 'Principal',
  secondary: 'Secundario',
  maintenance: 'Mantenimiento',
  later: 'Más adelante',
}

export function getRole(phaseId: PhaseId, language: LanguageId): LanguageRole {
  const phase = PHASES[phaseId]
  if (phase.main === language) return 'main'
  if (phase.secondary === language) return 'secondary'
  return phase.maintenance.includes(language) ? 'maintenance' : 'later'
}

const ROLE_ORDER: LanguageRole[] = ['main', 'secondary', 'maintenance', 'later']

export function languagesByRole(phaseId: PhaseId): LanguageId[] {
  const rank = (language: LanguageId) => ROLE_ORDER.indexOf(getRole(phaseId, language))
  return [...LANGUAGE_IDS].sort((a, b) => rank(a) - rank(b))
}

type BlockPlan = Pick<SessionBlock, 'title' | 'activity' | 'plannedMinutes' | 'language' | 'languageOptions'>

export function planBlocks(phaseId: PhaseId, dayType: DayType): BlockPlan[] {
  const { main, secondary, maintenance } = PHASES[phaseId]
  const fixed = (language: LanguageId) => ({ language, languageOptions: [language] })

  const blocks: BlockPlan[] = [
    { title: 'Repaso SRS', activity: 'srs', plannedMinutes: 15, language: main, languageOptions: [...LANGUAGE_IDS] },
    { title: 'Idioma principal', activity: 'study', plannedMinutes: 35, ...fixed(main) },
    secondary
      ? { title: 'Idioma secundario', activity: 'study', plannedMinutes: 10, ...fixed(secondary) }
      : { title: 'Mantenimiento', activity: 'study', plannedMinutes: 10, language: null, languageOptions: maintenance },
  ]
  if (dayType === 'full') {
    blocks.push(
      { title: 'Escuchar', activity: 'input', plannedMinutes: 60, ...fixed(main) },
      { title: 'Hablar y escribir', activity: 'output', plannedMinutes: 30, ...fixed(main) },
    )
  }
  return blocks
}

export function createBlocks(phaseId: PhaseId, dayType: DayType): SessionBlock[] {
  return planBlocks(phaseId, dayType).map((plan) => ({
    ...plan,
    id: createId(),
    status: 'pending',
    accumulatedMs: 0,
    lastStartedAt: null,
    loggedMinutes: 0,
    material: null,
  }))
}
