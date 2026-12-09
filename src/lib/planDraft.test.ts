import { describe, expect, it } from 'vitest'
import { createDefaultPlan } from './defaults'
import {
  addPhase,
  applyPlanDraft,
  createPlanDraft,
  planDraftProblem,
  removePhase,
  withLanguage,
  withPhase,
} from './planDraft'
import type { PlanDraft } from './planDraft'
import { parsePlan } from './profile'
import type { StudyPlan } from './types'

const plan: StudyPlan = {
  ...createDefaultPlan(),
  weekdayMinutes: [60, 60, 60, 60, 60, 150, 0],
  activePhaseId: 'fase-2',
}
const draft = createPlanDraft(plan)
const dated = (id: string, start: string, end: string) => (current: PlanDraft) => withPhase(current, id, { start, end })

describe('editar el plan', () => {
  it('sin cambios, el plan queda idéntico', () => {
    expect(draft.minutesPattern).toBe('por-dia')
    expect(planDraftProblem(draft)).toBeNull()
    expect(applyPlanDraft(plan, draft)).toEqual(plan)
  })

  it('guarda minutos, fechas, estado y metas en un formato que la app puede volver a leer', () => {
    let changed = { ...draft, minutes: ['30', '30', '30', '30', '30', '90', '0'] }
    changed = dated('fase-2', '2027-01-01', '2027-06-30')(changed)
    changed = withPhase(changed, 'fase-1', { name: '  Inglés primero ' })
    changed = withLanguage(changed, 'ru', { status: 'en-pausa', startDate: '2027-03-01', goalHours: '' })
    expect(planDraftProblem(changed)).toBeNull()
    const saved = applyPlanDraft(plan, changed)
    expect(parsePlan(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
    expect(saved.weekdayMinutes).toEqual([30, 30, 30, 30, 30, 90, 0])
    expect(saved.phases[0]?.name).toBe('Inglés primero')
    expect(saved.phases[1]).toMatchObject({ start: '2027-01-01', end: '2027-06-30' })
    expect(saved.languages.ru).toMatchObject({ status: 'en-pausa', startDate: '2027-03-01', goalHours: null })
    // Cambiar las metas no toca lo demás.
    expect(saved.languages.de).toEqual(plan.languages.de)
  })

  it('un nivel cambiado a mano es declarado; uno sin cambiar conserva su origen', () => {
    const fromExam = { ...plan, languages: { ...plan.languages, en: { ...plan.languages.en, currentLevel: 'B1', levelSource: 'examen' } } } as const
    const same = createPlanDraft(fromExam)
    expect(applyPlanDraft(fromExam, same).languages.en.levelSource).toBe('examen')
    const changed = withLanguage(same, 'en', { currentLevel: 'B2' })
    expect(applyPlanDraft(fromExam, changed).languages.en).toMatchObject({ currentLevel: 'B2', levelSource: 'declarado' })
    const cleared = withLanguage(same, 'en', { currentLevel: null })
    expect(applyPlanDraft(fromExam, cleared).languages.en).toMatchObject({ currentLevel: null, levelSource: null })
  })

  it('agrega y borra fases; siempre queda una', () => {
    const added = addPhase(draft)
    expect(added.phases).toHaveLength(5)
    expect(added.phases[4]).toMatchObject({ name: 'Fase 5', main: 'zh', secondary: null, start: '', end: '' })
    // Al borrar la elegida a mano, pasa a serlo la primera.
    expect(removePhase(draft, 'fase-2')).toMatchObject({ activePhaseId: 'fase-1' })
    expect(removePhase(draft, 'fase-3').activePhaseId).toBe('fase-2')
    let single = draft
    for (const id of ['fase-1', 'fase-2', 'fase-3']) single = removePhase(single, id)
    expect(removePhase(single, 'fase-4')).toBe(single)
  })
})

describe('qué impide guardar', () => {
  it.each([
    [{ ...draft, minutes: ['60', '60', '60', '60', '60', '60', '1441'] }, 'Minutos por día'],
    [{ ...draft, minutes: ['60', '60', '60', '60', '60', '60', ''] }, 'Minutos por día'],
    [withPhase(draft, 'fase-1', { name: '  ' }), 'necesita un nombre'],
    [dated('fase-1', '2027-02-01', '2027-01-01')(draft), 'Fase 1: el fin'],
    [withPhase(draft, 'fase-1', { start: '2027-02-30' }), 'Fase 1: revisa las fechas'],
    [dated('fase-2', '2027-01-01', '2027-06-30')(dated('fase-1', '2026-12-01', '2027-01-01')(draft)), 'se enciman'],
    // Sin fin, la fase sigue para siempre.
    [dated('fase-2', '2027-01-01', '')(dated('fase-1', '2026-12-01', '')(draft)), 'Fase 1 y Fase 2'],
    [withLanguage(draft, 'de', { startDate: '2027-01-10', targetDate: '2027-01-10' }), 'Alemán: la fecha meta'],
    [withLanguage(draft, 'zh', { goalHours: '1.5' }), 'Chino mandarín: escribe horas'],
  ])('caso %#: %s', (changed, message) => {
    expect(planDraftProblem(changed)).toContain(message)
  })

  it('acepta fases seguidas que no se enciman y una meta que ya quedó en el pasado', () => {
    const ok = dated('fase-2', '2027-01-01', '')(dated('fase-1', '2026-06-01', '2026-12-31')(draft))
    expect(planDraftProblem(ok)).toBeNull()
    expect(planDraftProblem(withLanguage(draft, 'en', { targetDate: '2020-01-01' }))).toBeNull()
  })
})
