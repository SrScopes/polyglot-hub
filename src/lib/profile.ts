import { asObject, check, isOneOf, isOneOfOrNull, isText, isTextOrNull, isValidDayMinutes, isValidGoal } from './checks'
import { isDateKey } from './dates'
import { createDefaultPlan } from './defaults'
import { PROFESSIONS, PURPOSE_IDS, ROUTE_IDS } from './studyRoutes'
import {
  ADDRESS_FORMS,
  AGE_RANGES,
  CEFR_LEVELS,
  COUNTRIES,
  IDENTITIES,
  LANGUAGE_IDS,
  LANGUAGE_STATUSES,
  LEVEL_SOURCES,
  PRACTICE_FORMS,
  SETUP_STATES,
  VARIANTS,
} from './types'
import type { AppData, DateKey, LanguagePlan, Phase, Profile, StudyPlan } from './types'
import { isValidUserName } from './userName'

// Perfil y plan de la persona: cambios y lectura de datos de origen desconocido. Los valores iniciales están en defaults.ts.

const PROFESSION_IDS = PROFESSIONS.map(({ id }) => id)
const DAYS_PER_WEEK = 7

const isDateOrNull = (value: unknown): value is DateKey | null => value === null || isDateKey(value)
const isUnique = (items: unknown[]) => new Set(items).size === items.length

export const setName = (data: AppData, name: string): AppData => ({ ...data, profile: { ...data.profile, name } })

export function parseProfile(value: unknown): Profile {
  const profile = asObject(value, 'perfil')
  const { name, ageRange, identity, selfDescription, pronouns, address, practiceForms } = profile
  const { purposes, purposeOther, profession, routeMain, routeSecondary, country, variant, setup } = profile
  check(name === null || name === '' || isValidUserName(name), 'nombre')
  check(isOneOfOrNull(AGE_RANGES, ageRange), 'perfil (edad)')
  check(isOneOfOrNull(IDENTITIES, identity), 'perfil (identidad)')
  check(isTextOrNull(selfDescription), 'perfil (identidad)')
  check(isTextOrNull(pronouns), 'perfil (pronombres)')
  check(isOneOf(ADDRESS_FORMS, address), 'perfil (forma de trato)')
  check(isOneOf(PRACTICE_FORMS, practiceForms), 'perfil (formas que practica)')
  check(Array.isArray(purposes), 'perfil (propósitos)')
  check(purposes.every((purpose) => isOneOf(PURPOSE_IDS, purpose)) && isUnique(purposes), 'perfil (propósitos)')
  check(isTextOrNull(purposeOther), 'perfil (propósitos)')
  check(isOneOfOrNull(PROFESSION_IDS, profession), 'perfil (profesión)')
  check(isOneOfOrNull(ROUTE_IDS, routeMain), 'perfil (ruta principal)')
  check(isOneOfOrNull(ROUTE_IDS, routeSecondary), 'perfil (ruta secundaria)')
  check(isOneOf(COUNTRIES, country), 'perfil (país)')
  check(isOneOf(VARIANTS, variant), 'perfil (variante)')
  check(isOneOf(SETUP_STATES, setup), 'perfil (configuración inicial)')
  return {
    name,
    ageRange,
    identity,
    selfDescription,
    pronouns,
    address,
    practiceForms,
    purposes,
    purposeOther,
    profession,
    routeMain,
    routeSecondary,
    country,
    variant,
    setup,
  }
}

function parseLanguagePlan(value: unknown): LanguagePlan {
  const what = 'plan por idioma'
  const plan = asObject(value, what)
  const { status, studiedBefore, currentLevel, levelSource, startDate, targetDate, targetLevel, goalHours } = plan
  check(isOneOf(LANGUAGE_STATUSES, status), what)
  check(studiedBefore === null || typeof studiedBefore === 'boolean', what)
  check(isOneOfOrNull(CEFR_LEVELS, currentLevel), `${what} (nivel)`)
  check(isOneOfOrNull(LEVEL_SOURCES, levelSource), `${what} (nivel)`)
  check(isDateOrNull(startDate), `${what} (fechas)`)
  check(isDateOrNull(targetDate), `${what} (fechas)`)
  check(isOneOfOrNull(CEFR_LEVELS, targetLevel), `${what} (nivel meta)`)
  check(goalHours === null || isValidGoal(goalHours), 'metas')
  return { status, studiedBefore, currentLevel, levelSource, startDate, targetDate, targetLevel, goalHours }
}

function parsePhase(value: unknown): Phase {
  const { id, name, start, end, main, secondary, maintenance } = asObject(value, 'fases')
  check(isText(id), 'fases')
  check(isText(name), 'fases')
  check(isDateOrNull(start), 'fases (fechas)')
  check(isDateOrNull(end), 'fases (fechas)')
  check(start === null || end === null || start <= end, 'fases (fechas)')
  check(isOneOf(LANGUAGE_IDS, main), 'fases (idiomas)')
  check(isOneOfOrNull(LANGUAGE_IDS, secondary), 'fases (idiomas)')
  check(Array.isArray(maintenance), 'fases (idiomas)')
  check(maintenance.every((language) => isOneOf(LANGUAGE_IDS, language)), 'fases (idiomas)')
  // Un idioma tiene un solo papel en cada fase.
  check(isUnique([main, ...(secondary ? [secondary] : []), ...maintenance]), 'fases (idiomas)')
  return { id, name, start, end, main, secondary, maintenance }
}

export function parsePlan(value: unknown): StudyPlan {
  const { languages: rawLanguages, weekdayMinutes, phases: rawPhases, activePhaseId } = asObject(value, 'plan')
  const source = asObject(rawLanguages, 'plan por idioma')
  const { languages } = createDefaultPlan()
  for (const language of LANGUAGE_IDS) languages[language] = parseLanguagePlan(source[language])
  check(Array.isArray(weekdayMinutes) && weekdayMinutes.length === DAYS_PER_WEEK, 'minutos por día')
  check(weekdayMinutes.every(isValidDayMinutes), 'minutos por día')
  check(Array.isArray(rawPhases), 'fases')
  const phases = rawPhases.map(parsePhase)
  check(isUnique(phases.map(({ id }) => id)), 'fases (hay repetidas)')
  check(isText(activePhaseId) && phases.some(({ id }) => id === activePhaseId), 'fase')
  return { languages, weekdayMinutes, phases, activePhaseId }
}
