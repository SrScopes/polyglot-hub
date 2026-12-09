import { describe, expect, it } from 'vitest'
import { createDefaultPlan, createDefaultProfile } from './defaults'
import { goalsOf, withGoals } from './plan'
import { parsePlan, parseProfile } from './profile'
import type { LanguagePlan, Profile, StudyPlan } from './types'

describe('perfil', () => {
  const full: Profile = {
    ...{ name: 'Ana Sofía', ageRange: '25-34', identity: 'otro', selfDescription: 'no binarie', pronouns: 'elle' },
    ...{ address: 'neutro', practiceForms: 'femeninas', purposes: ['trabajo', 'otro'], purposeOther: 'leer novelas' },
    ...{ profession: 26, routeMain: 'ingenieria-construccion', routeSecondary: 'estudios', country: 'MX', variant: 'es-MX', setup: 'lista' },
  }

  it('acepta el vacío y el completo', () => {
    expect(parseProfile(createDefaultProfile())).toEqual(createDefaultProfile())
    expect(parseProfile(full)).toEqual(full)
  })

  it.each([
    [{ name: 'Ana3' }, 'nombre'],
    [{ ageRange: '30' }, 'edad'],
    [{ identity: 'x' }, 'identidad'],
    [{ address: null }, 'forma de trato'],
    [{ practiceForms: 'x' }, 'formas que practica'],
    [{ purposes: ['volar'] }, 'propósitos'],
    [{ purposes: ['viajes', 'viajes'] }, 'propósitos'],
    [{ profession: 51 }, 'profesión'],
    [{ routeMain: 'cocina' }, 'ruta principal'],
    [{ country: 'XX' }, 'país'],
  ])('rechaza %j', (change, message) => {
    expect(() => parseProfile({ ...full, ...change })).toThrow(message)
  })
})

describe('plan', () => {
  const plan = createDefaultPlan()
  const withLanguage = (change: Partial<LanguagePlan>): StudyPlan => ({
    ...plan,
    languages: { ...plan.languages, en: { ...plan.languages.en, ...change } },
  })
  const withPhase = (change: object) => ({ ...plan, phases: [{ ...plan.phases[0], ...change }] })

  it('acepta el inicial y uno con fechas, niveles y días de descanso', () => {
    expect(parsePlan(plan)).toEqual(plan)
    const dated: StudyPlan = {
      ...withLanguage({ status: 'en-pausa', studiedBefore: true, currentLevel: 'C1', levelSource: 'declarado', targetDate: '2027-03-01', targetLevel: 'C2' }),
      weekdayMinutes: [60, 60, 60, 60, 60, 150, 0],
    }
    expect(parsePlan(dated)).toEqual(dated)
    expect(parsePlan(withPhase({ start: '2026-12-08', end: '2026-12-08' })).phases[0]?.end).toBe('2026-12-08')
  })

  it.each([
    [{ ...plan, weekdayMinutes: [60] }, 'minutos por día'],
    [{ ...plan, weekdayMinutes: [60, 60, 60, 60, 60, 60, 1441] }, 'minutos por día'],
    [{ ...plan, activePhaseId: 'fase-9' }, 'fase'],
    [{ ...plan, phases: [] }, 'fase'],
    [{ ...plan, phases: [plan.phases[0], plan.phases[0]] }, 'repetidas'],
    [withPhase({ start: '2027-01-01', end: '2026-01-01' }), 'fechas'],
    [withPhase({ secondary: 'en' }), 'idiomas'],
    [withPhase({ maintenance: ['fr'] }), 'idiomas'],
    [withLanguage({ currentLevel: 'B3' as 'B1' }), 'nivel'],
    [withLanguage({ targetDate: '2027-02-30' }), 'fechas'],
    [withLanguage({ goalHours: 0 }), 'metas'],
  ])('rechaza el caso %#: %s', (damaged, message) => {
    expect(() => parsePlan(damaged)).toThrow(message)
  })

  it('cambiar las metas no toca lo demás', () => {
    const goals = { en: 600, de: null, ru: 1100, zh: 1 }
    const changed = withGoals(withLanguage({ currentLevel: 'B1' }), goals)
    expect(goalsOf(changed)).toEqual(goals)
    expect(changed.languages.en.currentLevel).toBe('B1')
  })
})
