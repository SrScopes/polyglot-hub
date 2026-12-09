import { describe, expect, it } from 'vitest'
import { createDefaultPlan } from './defaults'
import { assignRole, ownPhases, phaseRoles, rolesOf, singlePhase, suggestPhases, withPhaseRoles } from './phases'
import { SUGGESTED_PHASES } from './plan'
import type { LanguageId, StudyPlan } from './types'

const TODAY = '2026-12-08'
const ALL: LanguageId[] = ['en', 'de', 'ru', 'zh']
const planIn = (phase: number): StudyPlan => ({ ...createDefaultPlan(), activePhaseId: `fase-${phase}` })
const rolesIn = (plan: StudyPlan, languages: LanguageId[]) => rolesOf(plan, languages, TODAY)
const rows = ({ phases }: Pick<StudyPlan, 'phases'>) =>
  phases.map(({ main, secondary, maintenance }) => [main, secondary, maintenance.join()])

describe('prioridades', () => {
  it('salen de la fase vigente', () => {
    expect(rolesIn(planIn(2), ALL)).toEqual({ en: 'maintenance', de: 'main', ru: 'secondary', zh: 'later' })
    expect(rolesIn(planIn(4), ALL)).toEqual({ en: 'maintenance', de: 'maintenance', ru: 'maintenance', zh: 'main' })
  })

  it('si una fase manda por sus fechas, salen de ella', () => {
    const base = planIn(1)
    const plan = { ...base, phases: base.phases.map((phase) => (phase.id === 'fase-3' ? { ...phase, start: TODAY } : phase)) }
    expect(rolesIn(plan, ALL)).toMatchObject({ ru: 'main', zh: 'secondary' })
  })

  it('si falta el principal o el secundario, otro idioma toma su lugar', () => {
    expect(rolesIn(planIn(1), ['ru', 'zh'])).toEqual({ en: 'later', de: 'later', ru: 'main', zh: 'secondary' })
    expect(rolesIn(planIn(1), ['de', 'ru'])).toEqual({ en: 'later', de: 'main', ru: 'secondary', zh: 'later' })
    expect(rolesIn(planIn(1), ['zh']).zh).toBe('main')
    // Los de mantenimiento no suben a secundario.
    expect(rolesIn(planIn(3), ['en', 'de', 'ru'])).toMatchObject({ en: 'maintenance', de: 'maintenance', ru: 'main' })
  })

  it('siempre hay un solo principal y, como máximo, un secundario', () => {
    const roles = rolesIn(planIn(1), ALL)
    expect(assignRole(roles, 'ru', 'main')).toEqual({ en: 'later', de: 'secondary', ru: 'main', zh: 'later' })
    expect(assignRole(roles, 'de', 'main')).toMatchObject({ en: 'secondary', de: 'main' })
    expect(assignRole(roles, 'zh', 'secondary')).toMatchObject({ de: 'later', zh: 'secondary' })
    expect(assignRole(roles, 'de', 'maintenance')).toMatchObject({ en: 'main', de: 'maintenance' })
    expect(assignRole(roles, 'en', 'later')).toBe(roles)
  })

  it('los papeles de una fase van y vienen sin cambiarla', () => {
    for (const phase of SUGGESTED_PHASES) expect(withPhaseRoles(phase, phaseRoles(phase))).toEqual(phase)
    const [first] = SUGGESTED_PHASES
    if (!first) throw new Error('Falta la fase 1')
    expect(withPhaseRoles(first, assignRole(phaseRoles(first), 'zh', 'maintenance'))).toMatchObject({
      main: 'en',
      secondary: 'de',
      maintenance: ['zh'],
    })
  })
})

describe('plan sugerido', () => {
  it.each([1, 2, 3, 4])('con los cuatro idiomas es la plantilla y se queda en la fase %i', (phase) => {
    const suggested = suggestPhases(rolesIn(planIn(phase), ALL), ALL)
    expect(suggested).toEqual({ phases: SUGGESTED_PHASES, activePhaseId: `fase-${phase}` })
  })

  it('se adapta a uno, dos y tres idiomas', () => {
    const suggest = (languages: LanguageId[]) => rows(suggestPhases(rolesIn(planIn(1), languages), languages))
    expect(suggest(['zh'])).toEqual([['zh', null, '']])
    expect(suggest(['de', 'zh'])).toEqual([
      ['de', 'zh', ''],
      ['zh', null, 'de'],
    ])
    expect(suggest(['en', 'ru', 'zh'])).toEqual([
      ['en', 'ru', ''],
      ['ru', 'zh', 'en'],
      ['zh', null, 'en,ru'],
    ])
  })

  it('respeta las prioridades que se eligieron', () => {
    const roles = assignRole(rolesIn(planIn(1), ['en', 'ru']), 'ru', 'main')
    expect(rows(suggestPhases(roles, ['en', 'ru']))).toEqual([
      ['ru', 'en', ''],
      ['en', null, 'ru'],
    ])
  })
})

describe('plan propio', () => {
  it('sin cambios queda idéntico', () => {
    const plan = planIn(3)
    const { phases, activePhaseId } = plan
    expect(ownPhases(plan, rolesIn(plan, ALL), ALL, TODAY)).toEqual({ phases, activePhaseId })
  })

  it('al quitar un idioma sale de todas las fases y desaparece la suya', () => {
    const languages: LanguageId[] = ['en', 'de', 'ru']
    const plan = planIn(2)
    expect(rows(ownPhases(plan, rolesIn(plan, languages), languages, TODAY))).toEqual([
      ['en', 'de', ''],
      ['de', 'ru', 'en'],
      ['ru', null, 'en,de'],
    ])
  })

  it('las prioridades solo cambian la fase vigente y conservan sus fechas', () => {
    const base = planIn(1)
    // Fechas futuras: hoy todavía manda la elegida a mano.
    const plan = { ...base, phases: base.phases.map((phase) => ({ ...phase, start: '2030-01-01' })) }
    const { phases } = ownPhases(plan, assignRole(rolesIn(plan, ALL), 'zh', 'main'), ALL, TODAY)
    expect(phases[0]).toMatchObject({ main: 'zh', secondary: 'de', start: '2030-01-01' })
    expect(phases.slice(1)).toEqual(plan.phases.slice(1))
  })

  it('si manda una fase por sus fechas, cambia esa y la elegida a mano se conserva', () => {
    const base = planIn(1)
    const plan = { ...base, phases: base.phases.map((phase) => (phase.id === 'fase-2' ? { ...phase, end: TODAY } : phase)) }
    const result = ownPhases(plan, assignRole(rolesIn(plan, ALL), 'zh', 'secondary'), ALL, TODAY)
    expect(result.phases[1]).toMatchObject({ main: 'de', secondary: 'zh' })
    expect(result.activePhaseId).toBe('fase-1')
  })

  it('para una persona nueva es una sola fase', () => {
    const plan = planIn(1)
    expect(rows(singlePhase(plan, rolesIn(plan, ['ru', 'zh']), ['ru', 'zh'], TODAY))).toEqual([['ru', 'zh', '']])
  })
})
