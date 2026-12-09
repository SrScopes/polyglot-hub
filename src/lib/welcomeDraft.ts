import { asObject, check, isOneOf, isOneOfOrNull } from './checks'
import { chosenLanguages, rolesOf } from './phases'
import type { Roles } from './phases'
import { ROLE_NAMES } from './plan'
import type { LanguageRole } from './plan'
import { PROFESSIONS, PURPOSE_IDS, ROUTE_IDS } from './studyRoutes'
import type { PurposeId, RouteId } from './studyRoutes'
import { ADDRESS_FORMS, AGE_RANGES, CEFR_LEVELS, IDENTITIES, LANGUAGE_IDS, PRACTICE_FORMS } from './types'
import type { AddressForm, AgeRange, AppData, CefrLevel, DateKey, Identity, LanguageId, PracticeForms } from './types'

// Respuestas de la bienvenida antes de guardarlas. Viven en una clave aparte (storage.ts), fuera de AppData:
// no tocan los datos reales ni viajan en los respaldos.

export const WELCOME_STEPS = [
  'pais',
  'perfil',
  'proposito',
  'idiomas',
  'experiencia',
  'minutos',
  'plan',
  'final',
] as const
export type WelcomeStep = (typeof WELCOME_STEPS)[number]

export const MINUTES_PATTERNS = ['igual', 'fin-de-semana', 'por-dia'] as const
export type MinutesPattern = (typeof MINUTES_PATTERNS)[number]

export const PLAN_CHOICES = ['sugerido', 'propio'] as const
export type PlanChoice = (typeof PLAN_CHOICES)[number]

/** Las fechas son texto, como las da el campo; '' = sin fecha. */
export interface LanguageAnswers {
  studiedBefore: boolean | null
  level: CefrLevel | null
  startDate: string
  targetDate: string
  targetLevel: CefrLevel | null
}

export interface WelcomeAnswers {
  /** null = la pantalla del perfil se omitió o no se ha visto. */
  name: string | null
  ageRange: AgeRange | null
  identity: Identity | null
  selfDescription: string
  pronouns: string
  address: AddressForm
  practiceForms: PracticeForms
  purposes: PurposeId[]
  purposeOther: string
  profession: number | null
  routeMain: RouteId | null
  routeSecondary: RouteId | null
  /** Vacío = sin responder: se quedan los que ya tenía. */
  languages: LanguageId[]
  roles: Roles
  byLanguage: Record<LanguageId, LanguageAnswers>
  minutesPattern: MinutesPattern
  /** De lunes a domingo, tal como se escribieron. */
  minutes: string[]
  planChoice: PlanChoice
}

export interface WelcomeDraft {
  step: WelcomeStep
  /** Cómo estaban las respuestas al entrar a esta pantalla: a eso se vuelve con «Omitir». */
  entry: WelcomeAnswers
  current: WelcomeAnswers
}

/** true = todavía no tiene un plan suyo, solo el inicial. */
export const isNewPerson = ({ profile }: AppData) => profile.setup === 'pendiente'

export function patternOf(minutes: string[]): MinutesPattern {
  const isSame = (days: string[]) => new Set(days).size === 1
  if (isSame(minutes)) return 'igual'
  return isSame(minutes.slice(0, 5)) && isSame(minutes.slice(5)) ? 'fin-de-semana' : 'por-dia'
}

/** Las respuestas prellenadas con lo que ya se sabe de la persona. */
export function createAnswers(data: AppData, today: DateKey): WelcomeAnswers {
  const { profile, plan } = data
  const languages = chosenLanguages(plan)
  const answersOf = (id: LanguageId): LanguageAnswers => {
    const { studiedBefore, currentLevel, startDate, targetDate, targetLevel } = plan.languages[id]
    return {
      studiedBefore,
      level: currentLevel,
      startDate: startDate ?? '',
      targetDate: targetDate ?? '',
      targetLevel,
    }
  }
  const minutes = plan.weekdayMinutes.map(String)
  return {
    name: profile.name,
    ageRange: profile.ageRange,
    identity: profile.identity,
    selfDescription: profile.selfDescription ?? '',
    pronouns: profile.pronouns ?? '',
    address: profile.address,
    practiceForms: profile.practiceForms,
    purposes: profile.purposes,
    purposeOther: profile.purposeOther ?? '',
    profession: profile.profession,
    routeMain: profile.routeMain,
    routeSecondary: profile.routeSecondary,
    // El plan inicial trae los cuatro activos, pero una persona nueva todavía no ha elegido ninguno.
    languages: isNewPerson(data) ? [] : languages,
    roles: rolesOf(plan, languages, today),
    byLanguage: { en: answersOf('en'), de: answersOf('de'), ru: answersOf('ru'), zh: answersOf('zh') },
    minutesPattern: patternOf(minutes),
    minutes,
    planChoice: isNewPerson(data) ? 'sugerido' : 'propio',
  }
}

export function createDraft(data: AppData, today: DateKey): WelcomeDraft {
  const answers = createAnswers(data, today)
  return { step: 'pais', entry: answers, current: answers }
}

const DRAFT_VERSION = 1
const ROLES = Object.keys(ROLE_NAMES) as LanguageRole[]
const PROFESSION_IDS = PROFESSIONS.map(({ id }) => id)
const isString = (value: unknown): value is string => typeof value === 'string'

function parseList<T>(options: readonly T[], value: unknown, what: string): T[] {
  check(Array.isArray(value) && new Set(value).size === value.length, what)
  check(value.every((item) => isOneOf(options, item)), what)
  return value as T[]
}

function parseLanguageAnswers(value: unknown): LanguageAnswers {
  const what = 'borrador (idiomas)'
  const { studiedBefore, level, startDate, targetDate, targetLevel } = asObject(value, what)
  check(studiedBefore === null || typeof studiedBefore === 'boolean', what)
  check(isOneOfOrNull(CEFR_LEVELS, level), what)
  check(isString(startDate), what)
  check(isString(targetDate), what)
  check(isOneOfOrNull(CEFR_LEVELS, targetLevel), what)
  return { studiedBefore, level, startDate, targetDate, targetLevel }
}

function parseRole(value: unknown): LanguageRole {
  check(isOneOf(ROLES, value), 'borrador (prioridades)')
  return value
}

function parseAnswers(value: unknown): WelcomeAnswers {
  const what = 'borrador'
  const answers = asObject(value, what)
  const { name, ageRange, identity, selfDescription, pronouns, address, practiceForms, purposeOther } = answers
  const { profession, routeMain, routeSecondary, minutesPattern, minutes, planChoice } = answers
  check(name === null || isString(name), what)
  check(isOneOfOrNull(AGE_RANGES, ageRange), what)
  check(isOneOfOrNull(IDENTITIES, identity), what)
  check(isString(selfDescription), what)
  check(isString(pronouns), what)
  check(isOneOf(ADDRESS_FORMS, address), what)
  check(isOneOf(PRACTICE_FORMS, practiceForms), what)
  check(isString(purposeOther), what)
  check(isOneOfOrNull(PROFESSION_IDS, profession), what)
  check(isOneOfOrNull(ROUTE_IDS, routeMain), what)
  check(isOneOfOrNull(ROUTE_IDS, routeSecondary), what)
  check(isOneOf(MINUTES_PATTERNS, minutesPattern), what)
  check(Array.isArray(minutes) && minutes.length === 7 && minutes.every(isString), what)
  check(isOneOf(PLAN_CHOICES, planChoice), what)
  const roles = asObject(answers.roles, what)
  const byLanguage = asObject(answers.byLanguage, what)
  return {
    name,
    ageRange,
    identity,
    selfDescription,
    pronouns,
    address,
    practiceForms,
    purposes: parseList(PURPOSE_IDS, answers.purposes, what),
    purposeOther,
    profession,
    routeMain,
    routeSecondary,
    languages: parseList(LANGUAGE_IDS, answers.languages, what),
    roles: { en: parseRole(roles.en), de: parseRole(roles.de), ru: parseRole(roles.ru), zh: parseRole(roles.zh) },
    byLanguage: {
      en: parseLanguageAnswers(byLanguage.en),
      de: parseLanguageAnswers(byLanguage.de),
      ru: parseLanguageAnswers(byLanguage.ru),
      zh: parseLanguageAnswers(byLanguage.zh),
    },
    minutesPattern,
    minutes,
    planChoice,
  }
}

export const serializeDraft = (draft: WelcomeDraft) => JSON.stringify({ version: DRAFT_VERSION, ...draft })

/** null = no hay borrador o no se puede leer. Perderlo solo cuesta volver a responder, así que no se avisa. */
export function parseDraft(raw: string | null): WelcomeDraft | null {
  if (raw === null) return null
  try {
    const { version, step, entry, current } = asObject(JSON.parse(raw), 'borrador')
    check(version === DRAFT_VERSION, 'borrador (versión)')
    check(isOneOf(WELCOME_STEPS, step), 'borrador (pantalla)')
    return { step, entry: parseAnswers(entry), current: parseAnswers(current) }
  } catch {
    return null
  }
}
