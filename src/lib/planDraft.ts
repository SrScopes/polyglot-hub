import { isValidGoal, MAX_ENTRY_MINUTES, MAX_GOAL_HOURS } from './checks'
import { isDateKey } from './dates'
import { createId } from './id'
import { LANGUAGE_NAMES } from './plan'
import { weeklyMinutes } from './setup'
import type { MinutesAnswers } from './setup'
import { LANGUAGE_IDS } from './types'
import type { CefrLevel, LanguageId, LanguagePlan, LanguageStatus, Phase, StudyPlan } from './types'
import { patternOf } from './welcomeDraft'

// El plan mientras se edita en Ajustes → Plan. Los números y las fechas son texto, como los dan los campos;
// '' = vacío. Nada se guarda hasta aplicarlo con applyPlanDraft(). Funciones puras.

export type PhaseDraft = Omit<Phase, 'start' | 'end'> & { start: string; end: string }

export interface LanguageDraft {
  status: LanguageStatus
  currentLevel: CefrLevel | null
  startDate: string
  targetDate: string
  targetLevel: CefrLevel | null
  goalHours: string
}

export interface PlanDraft extends MinutesAnswers {
  phases: PhaseDraft[]
  activePhaseId: string
  languages: Record<LanguageId, LanguageDraft>
}

const toText = (value: string | number | null) => (value === null ? '' : String(value))
const textOrNull = (text: string) => (text.trim() === '' ? null : text.trim())

export function createPlanDraft(plan: StudyPlan): PlanDraft {
  const minutes = plan.weekdayMinutes.map(String)
  const languageDraft = (id: LanguageId): LanguageDraft => {
    const { status, currentLevel, startDate, targetDate, targetLevel, goalHours } = plan.languages[id]
    return {
      status,
      currentLevel,
      startDate: toText(startDate),
      targetDate: toText(targetDate),
      targetLevel,
      goalHours: toText(goalHours),
    }
  }
  return {
    minutesPattern: patternOf(minutes),
    minutes,
    phases: plan.phases.map((phase) => ({ ...phase, start: toText(phase.start), end: toText(phase.end) })),
    activePhaseId: plan.activePhaseId,
    languages: { en: languageDraft('en'), de: languageDraft('de'), ru: languageDraft('ru'), zh: languageDraft('zh') },
  }
}

/** Los idiomas que la persona estudia, aunque alguno esté en pausa. */
export const draftLanguages = ({ languages }: PlanDraft): LanguageId[] =>
  LANGUAGE_IDS.filter((id) => languages[id].status !== 'inactivo')

/** Una fase nueva al final, con el principal de la última. */
export function addPhase(draft: PlanDraft): PlanDraft {
  const last = draft.phases.at(-1)
  const phase: PhaseDraft = {
    id: createId(),
    name: `Fase ${draft.phases.length + 1}`,
    start: '',
    end: '',
    main: last?.main ?? draftLanguages(draft)[0] ?? 'en',
    secondary: null,
    maintenance: [],
  }
  return { ...draft, phases: [...draft.phases, phase] }
}

/** Siempre queda una fase. Si se borra la elegida a mano, pasa a serlo la primera. */
export function removePhase(draft: PlanDraft, id: string): PlanDraft {
  const phases = draft.phases.filter((phase) => phase.id !== id)
  const [first] = phases
  if (!first) return draft
  const activePhaseId = phases.some((phase) => phase.id === draft.activePhaseId) ? draft.activePhaseId : first.id
  return { ...draft, phases, activePhaseId }
}

export function withPhase(draft: PlanDraft, id: string, change: Partial<PhaseDraft>): PlanDraft {
  return { ...draft, phases: draft.phases.map((phase) => (phase.id === id ? { ...phase, ...change } : phase)) }
}

export function withLanguage(draft: PlanDraft, language: LanguageId, change: Partial<LanguageDraft>): PlanDraft {
  return { ...draft, languages: { ...draft.languages, [language]: { ...draft.languages[language], ...change } } }
}

const isDateOrEmpty = (text: string) => text === '' || isDateKey(text)

/** Una fecha vacía no pone límite de ese lado. */
function overlaps(a: PhaseDraft, b: PhaseDraft): boolean {
  const hasDates = (phase: PhaseDraft) => phase.start !== '' || phase.end !== ''
  if (!hasDates(a) || !hasDates(b)) return false
  const startsBeforeEnd = (x: PhaseDraft, y: PhaseDraft) => x.start === '' || y.end === '' || x.start <= y.end
  return startsBeforeEnd(a, b) && startsBeforeEnd(b, a)
}

function phasesProblem(phases: PhaseDraft[]): string | null {
  for (const phase of phases) {
    const name = phase.name.trim()
    if (name === '') return 'Cada fase necesita un nombre.'
    if (!isDateOrEmpty(phase.start) || !isDateOrEmpty(phase.end)) return `${name}: revisa las fechas.`
    if (phase.start !== '' && phase.end !== '' && phase.end < phase.start) {
      return `${name}: el fin debe ser igual o posterior al inicio.`
    }
  }
  for (const [index, phase] of phases.entries()) {
    const other = phases.slice(index + 1).find((candidate) => overlaps(phase, candidate))
    if (other) return `${phase.name.trim()} y ${other.name.trim()} tienen fechas que se enciman.`
  }
  return null
}

/**
 * Aquí no se exige que la fecha meta sea posterior a hoy, como en la bienvenida: con el tiempo, una meta guardada
 * queda en el pasado y no debe impedir guardar lo demás.
 */
function languagesProblem(draft: PlanDraft): string | null {
  for (const language of LANGUAGE_IDS) {
    const { startDate, targetDate, goalHours } = draft.languages[language]
    const name = LANGUAGE_NAMES[language]
    if (!isDateOrEmpty(startDate) || !isDateOrEmpty(targetDate)) return `${name}: revisa las fechas.`
    if (startDate !== '' && targetDate !== '' && targetDate <= startDate) {
      return `${name}: la fecha meta debe ser posterior al inicio.`
    }
    if (goalHours.trim() !== '' && !isValidGoal(Number(goalHours))) {
      return `${name}: escribe horas enteras, de 1 a ${MAX_GOAL_HOURS}, o deja las horas meta vacías.`
    }
  }
  return null
}

/** Lo que impide guardar, listo para mostrarse; null = todo bien. */
export function planDraftProblem(draft: PlanDraft): string | null {
  if (weeklyMinutes(draft) === null) return `Minutos por día: escribe minutos enteros, de 0 a ${MAX_ENTRY_MINUTES}.`
  return phasesProblem(draft.phases) ?? languagesProblem(draft)
}

function applyLanguage(plan: LanguagePlan, draft: LanguageDraft): LanguagePlan {
  const { status, currentLevel, startDate, targetDate, targetLevel, goalHours } = draft
  const isSameLevel = currentLevel === plan.currentLevel
  return {
    ...plan,
    status,
    currentLevel,
    // Un nivel cambiado a mano es declarado, aunque antes viniera de un examen.
    levelSource: isSameLevel ? plan.levelSource : currentLevel === null ? null : 'declarado',
    startDate: textOrNull(startDate),
    targetDate: textOrNull(targetDate),
    targetLevel,
    goalHours: goalHours.trim() === '' ? null : Number(goalHours),
  }
}

/** Guarda el borrador, ya validado con planDraftProblem(), sobre el plan de este momento. */
export function applyPlanDraft(plan: StudyPlan, draft: PlanDraft): StudyPlan {
  const languages = { ...plan.languages }
  for (const id of LANGUAGE_IDS) languages[id] = applyLanguage(languages[id], draft.languages[id])
  const phases = draftPhases(draft)
  const isKept = phases.some(({ id }) => id === draft.activePhaseId)
  return {
    languages,
    weekdayMinutes: draft.minutes.map(Number),
    phases,
    activePhaseId: isKept ? draft.activePhaseId : (phases[0]?.id ?? plan.activePhaseId),
  }
}

/** Las fases del borrador como se guardarán; sirve también para saber cuál manda hoy antes de guardar. */
export const draftPhases = ({ phases }: PlanDraft): Phase[] =>
  phases.map((phase) => ({ ...phase, name: phase.name.trim(), start: textOrNull(phase.start), end: textOrNull(phase.end) }))
