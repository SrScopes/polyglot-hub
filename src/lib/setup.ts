import { lastActivityAt } from './backup'
import { isValidDayMinutes, MAX_ENTRY_MINUTES } from './checks'
import { isDateKey } from './dates'
import { chosenLanguages, ownPhases, rolesOf, singlePhase, suggestPhases } from './phases'
import type { PhasePlan } from './phases'
import { LANGUAGE_NAMES } from './plan'
import { foldAccents } from './scenes/accents'
import type { StoreState } from './storage'
import { PROFESSION_AREAS, PROFESSIONS, PURPOSE_IDS, PURPOSES } from './studyRoutes'
import type { ProfessionArea, PurposeId, RouteId } from './studyRoutes'
import { LANGUAGE_IDS } from './types'
import type { AddressForm, AppData, DateKey, Identity, LanguageId, LanguagePlan, Profile } from './types'
import { cleanUserName, isValidUserName, NAME_HELP } from './userName'
import { isNewPerson, WELCOME_STEPS } from './welcomeDraft'
import type {
  LanguageAnswers,
  MinutesPattern,
  PlanChoice,
  WelcomeAnswers,
  WelcomeDraft,
  WelcomeStep,
} from './welcomeDraft'

// Reglas de la bienvenida: cuándo aparece, qué propone, qué valida y cómo se guarda. Funciones puras.

/**
 * bienvenida: se abre sola. aviso: el Panel solo la ofrece. Nunca se le impone a quien ya tiene actividad ni
 * a quien tuvo un problema con sus datos, que primero necesita recuperar su respaldo.
 */
export function setupPrompt({ data, problem }: Pick<StoreState, 'data' | 'problem'>): 'bienvenida' | 'aviso' | null {
  if (data.profile.setup === 'lista') return null
  const hasActivity = lastActivityAt(data) !== null || data.activeSession !== null || data.pendingTimes.length > 0
  return isNewPerson(data) && !hasActivity && problem === null ? 'bienvenida' : 'aviso'
}

export const dismissSetup = (data: AppData): AppData => ({ ...data, profile: { ...data.profile, setup: 'lista' } })

/** Sin idiomas elegidos no hay nada que preguntar por idioma. */
export function stepsFor({ languages }: WelcomeAnswers): WelcomeStep[] {
  return WELCOME_STEPS.filter((step) => languages.length > 0 || (step !== 'experiencia' && step !== 'plan'))
}

export function suggestAddress(identity: Identity | null): AddressForm {
  if (identity === 'hombre') return 'masculino'
  return identity === 'mujer' ? 'femenino' : 'sin-marcas'
}

type RouteAnswers = Pick<WelcomeAnswers, 'purposes' | 'profession'>
type Routes = Pick<WelcomeAnswers, 'routeMain' | 'routeSecondary'>

/** Primero la ruta de la profesión y luego las de los propósitos, en el orden de la lista. General, solo si no hay otra. */
export function proposeRoutes({ purposes, profession }: RouteAnswers): Routes {
  const routeOf = (purpose: PurposeId): RouteId | null =>
    purpose === 'trabajo' ? (PROFESSIONS.find(({ id }) => id === profession)?.route ?? null) : PURPOSES[purpose].route
  const routes = new Set(PURPOSE_IDS.filter((purpose) => purposes.includes(purpose)).map(routeOf))
  const [main, secondary = null] = [...routes].filter((route) => route !== null && route !== 'general')
  return { routeMain: main ?? (purposes.length > 0 ? 'general' : null), routeSecondary: main ? secondary : null }
}

/** Cambia la identidad y, si la forma de trato seguía siendo la propuesta, también la forma de trato. */
export function withIdentity(answers: WelcomeAnswers, identity: Identity): WelcomeAnswers {
  const isProposed = answers.address === suggestAddress(answers.identity)
  return { ...answers, identity, address: isProposed ? suggestAddress(identity) : answers.address }
}

/** Cambia propósitos o profesión y, si las rutas seguían siendo las propuestas, también las rutas. */
export function withPurposes(answers: WelcomeAnswers, change: Partial<RouteAnswers>): WelcomeAnswers {
  const proposed = proposeRoutes(answers)
  const isProposed = answers.routeMain === proposed.routeMain && answers.routeSecondary === proposed.routeSecondary
  const next = { ...answers, ...change }
  return isProposed ? { ...next, ...proposeRoutes(next) } : next
}

export const withLanguages = (
  answers: WelcomeAnswers,
  languages: LanguageId[],
  data: AppData,
  today: DateKey,
): WelcomeAnswers => ({
  ...answers,
  languages,
  roles: rolesOf(data.plan, languages.length > 0 ? languages : chosenLanguages(data.plan), today),
})

export const withLanguageAnswers = (
  answers: WelcomeAnswers,
  language: LanguageId,
  change: Partial<LanguageAnswers>,
): WelcomeAnswers => ({
  ...answers,
  byLanguage: { ...answers.byLanguage, [language]: { ...answers.byLanguage[language], ...change } },
})

/** Días (0 = lunes) que comparten un mismo campo en cada forma de repartir la semana. */
export const MINUTES_GROUPS: Record<MinutesPattern, number[][]> = {
  igual: [[0, 1, 2, 3, 4, 5, 6]],
  'fin-de-semana': [
    [0, 1, 2, 3, 4],
    [5, 6],
  ],
  'por-dia': [[0], [1], [2], [3], [4], [5], [6]],
}

/** Minutos de lunes a domingo, tal como se escribieron, y cómo se agrupan. Lo usan la bienvenida y Ajustes → Plan. */
export type MinutesAnswers = Pick<WelcomeAnswers, 'minutesPattern' | 'minutes'>

/** Al agrupar días, todos toman los minutos del primero del grupo. */
export function withPattern<T extends MinutesAnswers>(answers: T, minutesPattern: MinutesPattern): T {
  const minutes = [...answers.minutes]
  for (const group of MINUTES_GROUPS[minutesPattern]) {
    for (const day of group) minutes[day] = answers.minutes[group[0] ?? day] ?? ''
  }
  return { ...answers, minutesPattern, minutes }
}

const toMinutes = (text: string) => (text.trim() === '' ? null : Number(text))

/** Minutos a la semana; null si falta alguno o no es válido. */
export function weeklyMinutes({ minutes }: Pick<MinutesAnswers, 'minutes'>): number | null {
  const values = minutes.map(toMinutes)
  return values.every(isValidDayMinutes) ? values.reduce((total, value) => total + value, 0) : null
}

const simplify = (text: string) => foldAccents(text).toLowerCase()

/** Profesiones, por área, que contienen todas las palabras buscadas. No distingue tildes ni mayúsculas. */
export function searchProfessions(query: string): ProfessionArea[] {
  const words = simplify(query).split(/\s+/).filter(Boolean)
  return PROFESSION_AREAS.map((area) => ({
    ...area,
    professions: area.professions.filter(({ name }) => {
      const text = simplify(`${name} ${area.name}`)
      return words.every((word) => text.includes(word))
    }),
  })).filter(({ professions }) => professions.length > 0)
}

function dateProblem({ languages, byLanguage }: WelcomeAnswers, today: DateKey): string | null {
  for (const language of languages) {
    const { startDate, targetDate } = byLanguage[language]
    const name = LANGUAGE_NAMES[language]
    if ([startDate, targetDate].some((date) => date !== '' && !isDateKey(date))) return `${name}: revisa las fechas.`
    if (targetDate === '') continue
    if (startDate > today && targetDate <= startDate) return `${name}: la fecha meta debe ser posterior al inicio.`
    if (targetDate <= today) return `${name}: la fecha meta debe ser posterior a hoy.`
  }
  return null
}

/** Lo que impide avanzar, listo para mostrarse; null = todo bien. «Omitir» siempre permite seguir. */
export function stepProblem(step: WelcomeStep, answers: WelcomeAnswers, today: DateKey): string | null {
  switch (step) {
    case 'perfil': {
      const name = cleanUserName(answers.name ?? '')
      return name === '' || isValidUserName(name) ? null : NAME_HELP
    }
    case 'idiomas':
      return answers.languages.length > 0 ? null : 'Elige al menos un idioma o toca «Omitir».'
    case 'minutos':
      return weeklyMinutes(answers) === null ? `Escribe minutos enteros, de 0 a ${MAX_ENTRY_MINUTES}.` : null
    case 'plan':
      return dateProblem(answers, today)
    default:
      return null
  }
}

/** Las respuestas de ahora, o las de antes de entrar a la pantalla si lo que tiene no es válido. */
export const validAnswers = ({ step, entry, current }: WelcomeDraft, today: DateKey): WelcomeAnswers =>
  stepProblem(step, current, today) === null ? current : entry

/** Cambia de pantalla, también con los botones del navegador. Lo que no era válido se descarta. */
export function moveTo(draft: WelcomeDraft, step: WelcomeStep, today: DateKey): WelcomeDraft {
  const answers = validAnswers(draft, today)
  return { step, entry: answers, current: answers }
}

/** Los dos planes que se ofrecen al final. */
export function planOptions(data: AppData, answers: WelcomeAnswers, today: DateKey): Record<PlanChoice, PhasePlan> {
  const languages = answers.languages.length > 0 ? answers.languages : chosenLanguages(data.plan)
  const buildOwn = isNewPerson(data) ? singlePhase : ownPhases
  return {
    sugerido: suggestPhases(answers.roles, languages),
    propio: buildOwn(data.plan, answers.roles, languages, today),
  }
}

export const isSamePlan = ({ sugerido, propio }: Record<PlanChoice, PhasePlan>) =>
  JSON.stringify([sugerido.phases, sugerido.activePhaseId]) === JSON.stringify([propio.phases, propio.activePhaseId])

const textOrNull = (text: string) => text.trim() || null

function applyProfile(profile: Profile, answers: WelcomeAnswers): Profile {
  const { name, ageRange, identity, address, practiceForms, purposes, routeMain, routeSecondary } = answers
  const isOther = identity === 'otro'
  return {
    ...profile,
    name: name === null ? null : cleanUserName(name),
    ageRange,
    identity,
    selfDescription: isOther ? textOrNull(answers.selfDescription) : null,
    pronouns: isOther ? textOrNull(answers.pronouns) : null,
    address,
    practiceForms,
    purposes,
    purposeOther: purposes.includes('otro') ? textOrNull(answers.purposeOther) : null,
    profession: purposes.includes('trabajo') ? answers.profession : null,
    routeMain,
    routeSecondary,
    setup: 'lista',
  }
}

function applyLanguage(plan: LanguagePlan, language: LanguageId, { languages, byLanguage }: WelcomeAnswers): LanguagePlan {
  if (languages.length === 0) return plan
  if (!languages.includes(language)) return { ...plan, status: 'inactivo' }
  const { studiedBefore, level, startDate, targetDate, targetLevel } = byLanguage[language]
  const declared = level === null ? null : 'declarado'
  return {
    ...plan,
    // Un idioma en pausa sigue en pausa.
    status: plan.status === 'inactivo' ? 'activo' : plan.status,
    studiedBefore,
    currentLevel: level,
    levelSource: level === plan.currentLevel ? plan.levelSource : declared,
    startDate: startDate || null,
    targetDate: targetDate || null,
    targetLevel,
  }
}

/** Guarda las respuestas, ya validadas, sobre los datos de este momento. */
export function applyAnswers(data: AppData, answers: WelcomeAnswers, today: DateKey): AppData {
  const languages = { ...data.plan.languages }
  for (const id of LANGUAGE_IDS) languages[id] = applyLanguage(languages[id], id, answers)
  return {
    ...data,
    profile: applyProfile(data.profile, answers),
    plan: {
      languages,
      weekdayMinutes: answers.minutes.map(Number),
      ...planOptions(data, answers, today)[answers.planChoice],
    },
  }
}
