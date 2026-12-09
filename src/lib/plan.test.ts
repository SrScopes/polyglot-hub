import { describe, expect, it } from 'vitest'
import { createDefaultPlan } from './defaults'
import {
  currentPhase,
  dayMinutes,
  describeToday,
  planBlocks,
  splitMinutes,
  SUGGESTED_PHASES,
  todayRoles,
} from './plan'
import type { DayRoles, SlotMinutes } from './plan'
import type { LanguagePlan, Phase, StudyPlan } from './types'

const minutes = (values: Partial<SlotMinutes>): SlotMinutes => ({
  srs: 0,
  main: 0,
  third: 0,
  input: 0,
  output: 0,
  ...values,
})

describe('reparto de los minutos del día', () => {
  it.each([
    [0, {}],
    [5, { srs: 5 }],
    [10, { srs: 5, main: 5 }],
    [15, { srs: 5, main: 10 }],
    // El secundario quedaría en 3.3 min: desaparece y su tiempo pasa al principal.
    [20, { srs: 5, main: 15 }],
    [45, { srs: 11, main: 26, third: 8 }],
    [60, { srs: 15, main: 35, third: 10 }],
    // Escuchar quedaría en 3.3 y Hablar en 1.7: los dos pasan al principal.
    [65, { srs: 15, main: 40, third: 10 }],
    [70, { srs: 15, main: 38, third: 10, input: 7 }],
    [90, { srs: 15, main: 35, third: 10, input: 20, output: 10 }],
    [150, { srs: 15, main: 35, third: 10, input: 60, output: 30 }],
    [300, { srs: 15, main: 35, third: 10, input: 160, output: 80 }],
  ])('con tercer bloque, %i min', (total, expected) => {
    expect(splitMinutes(total, true)).toEqual(minutes(expected))
  })

  it.each([
    [0, {}],
    [5, { srs: 5 }],
    [10, { srs: 5, main: 5 }],
    [15, { srs: 5, main: 10 }],
    [20, { srs: 5, main: 15 }],
    [45, { srs: 11, main: 34 }],
    [60, { srs: 15, main: 45 }],
    [90, { srs: 15, main: 45, input: 20, output: 10 }],
    [150, { srs: 15, main: 45, input: 60, output: 30 }],
    [300, { srs: 15, main: 45, input: 160, output: 80 }],
  ])('sin tercer bloque, %i min', (total, expected) => {
    expect(splitMinutes(total, false)).toEqual(minutes(expected))
  })

  it('siempre suma el total y, desde 10 min, ningún bloque dura menos de 5', () => {
    for (const hasThirdBlock of [true, false]) {
      for (let total = 0; total <= 400; total += 1) {
        const values = Object.values(splitMinutes(total, hasThirdBlock))
        expect(values.reduce((sum, value) => sum + value, 0)).toBe(total)
        if (total >= 10) expect(values.filter((value) => value > 0 && value < 5)).toEqual([])
      }
    }
  })
})

describe('bloques del día', () => {
  const summary = (roles: DayRoles | null, total: number) =>
    planBlocks(roles, total).map((block) => [block.language, block.plannedMinutes])

  it('60 y 150 min dan el antiguo día mínimo y el completo en todas las fases', () => {
    for (const phase of SUGGESTED_PHASES) {
      const total = (day: number) => planBlocks(phase, day).reduce((sum, block) => sum + block.plannedMinutes, 0)
      expect([total(60), total(150)]).toEqual([60, 150])
    }
    expect(planBlocks(SUGGESTED_PHASES[0] ?? null, 150).map(({ title }) => title)).toEqual([
      'Repaso SRS',
      'Idioma principal',
      'Idioma secundario',
      'Escuchar',
      'Hablar y escribir',
    ])
  })

  it('con uno o dos idiomas no pide elegir y el día dura lo mismo', () => {
    const alone: DayRoles = { main: 'zh', secondary: null, maintenance: [] }
    expect(summary(alone, 60)).toEqual([
      ['zh', 15],
      ['zh', 45],
    ])
    expect(summary({ ...alone, maintenance: ['de'] }, 60)).toEqual([
      ['zh', 15],
      ['zh', 35],
      ['de', 10],
    ])
  })

  it('sin idiomas que entren solo queda el repaso, y en descanso nada', () => {
    expect(summary(null, 30)).toEqual([[null, 30]])
    expect(summary(null, 0)).toEqual([])
    expect(summary({ main: 'en', secondary: 'de', maintenance: [] }, 0)).toEqual([])
  })
})

describe('fase vigente', () => {
  const phase = (id: string, start: string | null, end: string | null): Phase => ({
    id,
    name: id,
    start,
    end,
    main: 'en',
    secondary: null,
    maintenance: [],
  })
  const planWith = (...phases: Phase[]): StudyPlan => ({ ...createDefaultPlan(), phases, activePhaseId: 'a' })

  it('sin fechas manda la elegida a mano', () => {
    expect(currentPhase(planWith(phase('a', null, null), phase('b', null, null)), '2026-12-08').id).toBe('a')
  })

  it('con fechas manda la que incluye hoy; fuera de ellas, la elegida a mano', () => {
    const plan = planWith(phase('a', null, null), phase('b', '2026-12-01', '2026-12-31'))
    expect(currentPhase(plan, '2026-12-08').id).toBe('b')
    expect(currentPhase(plan, '2026-12-31').id).toBe('b')
    expect(currentPhase(plan, '2027-01-01').id).toBe('a')
    expect(currentPhase(plan, '2026-11-30').id).toBe('a')
  })

  it('una fecha vacía no pone límite; con varias, la que empezó al último', () => {
    expect(currentPhase(planWith(phase('a', null, null), phase('b', '2027-01-01', null)), '2030-06-01').id).toBe('b')
    expect(currentPhase(planWith(phase('a', null, null), phase('b', null, '2026-12-10')), '2026-12-08').id).toBe('b')
    const both = planWith(phase('a', null, null), phase('b', '2026-12-01', '2026-12-31'), phase('c', '2026-12-05', null))
    expect(currentPhase(both, '2026-12-08').id).toBe('c')
  })
})

describe('idiomas que entran hoy', () => {
  const TODAY = '2026-12-08'
  const planWith = (activePhaseId: string, changes: Partial<Record<'en' | 'de' | 'ru' | 'zh', Partial<LanguagePlan>>>) => {
    const plan = createDefaultPlan()
    for (const [id, change] of Object.entries(changes) as [keyof typeof changes, Partial<LanguagePlan>][]) {
      plan.languages[id] = { ...plan.languages[id], ...change }
    }
    return { ...plan, activePhaseId }
  }

  it('todos entran si están activos y ya empezaron', () => {
    expect(todayRoles(planWith('fase-1', { de: { startDate: TODAY } }), TODAY)).toEqual({
      main: 'en',
      secondary: 'de',
      maintenance: [],
    })
  })

  it('uno en pausa o con inicio futuro no entra', () => {
    const paused = { main: 'en', secondary: null, maintenance: [] }
    expect(todayRoles(planWith('fase-1', { de: { status: 'en-pausa' } }), TODAY)).toEqual(paused)
    expect(todayRoles(planWith('fase-1', { de: { startDate: '2026-12-09' } }), TODAY)).toEqual(paused)
  })

  it('si el principal no entra, sube el secundario y, si tampoco, el de mantenimiento', () => {
    expect(todayRoles(planWith('fase-2', { de: { status: 'en-pausa' } }), TODAY)).toEqual({
      main: 'ru',
      secondary: null,
      maintenance: ['en'],
    })
    expect(todayRoles(planWith('fase-2', { de: { status: 'en-pausa' }, ru: { status: 'inactivo' } }), TODAY)).toEqual({
      main: 'en',
      secondary: null,
      maintenance: [],
    })
    expect(todayRoles(planWith('fase-1', { en: { status: 'en-pausa' }, de: { status: 'en-pausa' } }), TODAY)).toBeNull()
  })
})

describe('el día', () => {
  it('toma los minutos de su día de la semana, de lunes a domingo', () => {
    const plan = { ...createDefaultPlan(), weekdayMinutes: [10, 20, 30, 40, 50, 60, 0] }
    expect(dayMinutes(plan, '2026-12-07')).toBe(10)
    expect(dayMinutes(plan, '2026-12-12')).toBe(60)
    expect(dayMinutes(plan, '2026-12-13')).toBe(0)
  })

  it('se describe con sus minutos y sus idiomas', () => {
    expect(describeToday(60, { main: 'en', secondary: 'de', maintenance: [] })).toBe(
      'Hoy: 60 min · Principal: Inglés · Secundario: Alemán',
    )
    expect(describeToday(45, { main: 'zh', secondary: null, maintenance: ['en'] })).toBe(
      'Hoy: 45 min · Principal: Chino mandarín',
    )
    expect(describeToday(0, null)).toBe('Hoy: descanso')
  })
})
