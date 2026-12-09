import { currentPhase, getRole } from './plan'
import type { LanguageRole } from './plan'
import { LANGUAGE_IDS } from './types'
import type { LanguageId, Phase, StudyPlan } from './types'

// Arma las fases a partir de los idiomas y sus prioridades. Funciones puras.

export type Roles = Record<LanguageId, LanguageRole>
export type PhasePlan = Pick<StudyPlan, 'phases' | 'activePhaseId'>

/** Los idiomas que la persona estudia, aunque alguno esté en pausa. */
export const chosenLanguages = ({ languages }: StudyPlan): LanguageId[] =>
  LANGUAGE_IDS.filter((id) => languages[id].status !== 'inactivo')

/**
 * Papel de cada idioma elegido, según la fase vigente. Si el principal o el secundario ya no está entre los
 * elegidos, otro toma su lugar; nunca se inventa un secundario donde no lo había.
 */
export function rolesOf(plan: StudyPlan, languages: LanguageId[]): Roles {
  const phase = currentPhase(plan)
  const roles: Roles = { en: 'later', de: 'later', ru: 'later', zh: 'later' }
  for (const language of languages) roles[language] = getRole(phase, language)

  const fill = (role: LanguageRole, sources: LanguageRole[]) => {
    if (languages.some((language) => roles[language] === role)) return
    for (const source of sources) {
      const candidate = LANGUAGE_IDS.find((id) => languages.includes(id) && roles[id] === source)
      if (!candidate) continue
      roles[candidate] = role
      return
    }
  }
  fill('main', ['secondary', 'later', 'maintenance'])
  if (phase.secondary) fill('secondary', ['later'])
  return roles
}

/** Solo hay un principal y un secundario: quien tenía ese papel recibe el que deja el otro idioma. */
export function assignRole(roles: Roles, language: LanguageId, role: LanguageRole): Roles {
  const previous = roles[language]
  const isExclusive = role === 'main' || role === 'secondary'
  const holder = isExclusive ? LANGUAGE_IDS.find((id) => roles[id] === role) : undefined
  // El principal solo cambia cuando otro idioma toma su lugar.
  if (previous === role || (previous === 'main' && !holder)) return roles
  return { ...roles, ...(holder && { [holder]: previous }), [language]: role }
}

const SEQUENCE: LanguageRole[] = ['maintenance', 'main', 'secondary', 'later']

/**
 * La plantilla del plan sugerido, adaptada: una fase por idioma, en la que el siguiente es el secundario y los
 * anteriores quedan en mantenimiento. La vigente es la del idioma principal.
 */
export function suggestPhases(roles: Roles, languages: LanguageId[]): PhasePlan {
  const sequence = SEQUENCE.flatMap((role) => LANGUAGE_IDS.filter((id) => languages.includes(id) && roles[id] === role))
  const phases = sequence.map((main, index): Phase => {
    const number = index + 1
    return {
      id: `fase-${number}`,
      name: `Fase ${number}`,
      start: null,
      end: null,
      main,
      secondary: sequence[number] ?? null,
      maintenance: sequence.slice(0, index),
    }
  })
  return { phases, activePhaseId: phases.find(({ main }) => roles[main] === 'main')?.id ?? 'fase-1' }
}

/**
 * El plan de la persona, con sus prioridades en la fase vigente. De las demás fases solo salen los idiomas que
 * acaba de quitar; una fase cuyo principal se quitó desaparece.
 */
export function ownPhases(plan: StudyPlan, roles: Roles, languages: LanguageId[]): PhasePlan {
  const active = currentPhase(plan)
  const withRole = (role: LanguageRole) => LANGUAGE_IDS.filter((id) => languages.includes(id) && roles[id] === role)
  const maintained = withRole('maintenance')
  const updated: Phase = {
    ...active,
    main: withRole('main')[0] ?? active.main,
    secondary: withRole('secondary')[0] ?? null,
    // Conserva el orden que ya tenían.
    maintenance: [...new Set([...active.maintenance.filter((id) => maintained.includes(id)), ...maintained])],
  }
  const removed = chosenLanguages(plan).filter((id) => !languages.includes(id))
  const phases = plan.phases.flatMap((phase) => {
    if (phase.id === active.id) return [updated]
    if (removed.includes(phase.main)) return []
    const secondary = phase.secondary && removed.includes(phase.secondary) ? null : phase.secondary
    return [{ ...phase, secondary, maintenance: phase.maintenance.filter((id) => !removed.includes(id)) }]
  })
  return { phases, activePhaseId: active.id }
}

/** Una sola fase con las prioridades que se eligieron, para quien todavía no tenía plan. */
export function singlePhase(plan: StudyPlan, roles: Roles, languages: LanguageId[]): PhasePlan {
  const { phases, activePhaseId } = ownPhases(plan, roles, languages)
  return { phases: phases.filter(({ id }) => id === activePhaseId), activePhaseId }
}
