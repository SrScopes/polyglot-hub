import { describe, expect, it } from 'vitest'
import { applyBackup, serializeBackup } from './backup'
import { assignRole } from './phases'
import { createDefaultData, parseAppData } from './schema'
import { addManualEntry } from './session'
import {
  applyAnswers,
  dismissSetup,
  isSamePlan,
  moveTo,
  planOptions,
  proposeRoutes,
  searchProfessions,
  setupPrompt,
  stepProblem,
  stepsFor,
  weeklyMinutes,
  withIdentity,
  withLanguages,
  withPattern,
  withPurposes,
} from './setup'
import { createStore, DRAFT_KEY, STORAGE_KEY } from './storage'
import type { AppData } from './types'
import { createAnswers, createDraft, parseDraft, serializeDraft } from './welcomeDraft'
import type { WelcomeAnswers } from './welcomeDraft'

const TODAY = '2026-12-08'
const NOW = new Date(2026, 11, 8, 20, 0)
const newcomer = createDefaultData()
const migrated: AppData = {
  ...newcomer,
  profile: { ...newcomer.profile, name: 'Ana', setup: 'sugerida' },
  plan: { ...newcomer.plan, activePhaseId: 'fase-2' },
}
const withEntry = (data: AppData) =>
  addManualEntry(data, { date: TODAY, language: 'en', activity: 'study', minutes: 20 }, NOW.getTime())

describe('cuándo aparece', () => {
  const promptFor = (data: AppData) => setupPrompt({ data, problem: null })

  it('se abre sola solo para una persona nueva', () => {
    expect(promptFor(newcomer)).toBe('bienvenida')
    expect(promptFor(migrated)).toBe('aviso')
    expect(promptFor(dismissSetup(migrated))).toBeNull()
  })

  it('no se impone a quien combinó un respaldo en un equipo nuevo', () => {
    expect(promptFor(applyBackup(newcomer, withEntry(migrated), 'merge'))).toBe('aviso')
  })

  it('no se impone si los datos estaban dañados o no se puede guardar', () => {
    expect(setupPrompt({ data: newcomer, problem: 'damaged' })).toBe('aviso')
    expect(setupPrompt({ data: newcomer, problem: 'unavailable' })).toBe('aviso')
  })
})

describe('propuestas', () => {
  it.each([
    [['trabajo', 'estudios'], 26, 'ingenieria-construccion', 'estudios'],
    [['estudios', 'trabajo'], 26, 'ingenieria-construccion', 'estudios'],
    [['trabajo', 'viajes', 'cultura'], 19, 'salud', 'viajes'],
    [['viajes', 'mudanza'], null, 'viajes', null],
    [['pasatiempo', 'cultura'], null, 'cultura', null],
    [['pasatiempo', 'otro'], null, 'general', null],
    [['trabajo'], null, 'general', null],
    [['viajes'], 26, 'viajes', null],
    [[], null, null, null],
  ] as const)('de %j con la profesión %s salen %s y %s', (purposes, profession, routeMain, routeSecondary) => {
    expect(proposeRoutes({ purposes: [...purposes], profession })).toEqual({ routeMain, routeSecondary })
  })

  it('las rutas siguen a los propósitos hasta que la persona las cambia', () => {
    const studies = withPurposes(createAnswers(newcomer, TODAY), { purposes: ['estudios'] })
    expect(studies.routeMain).toBe('estudios')
    const own: WelcomeAnswers = { ...studies, routeMain: 'ciencias' }
    expect(withPurposes(own, { purposes: ['viajes'] }).routeMain).toBe('ciencias')
  })

  it('la forma de trato sigue a la identidad hasta que la persona la cambia', () => {
    const woman = withIdentity(createAnswers(newcomer, TODAY), 'mujer')
    expect(woman.address).toBe('femenino')
    expect(withIdentity(woman, 'hombre').address).toBe('masculino')
    expect(withIdentity(woman, 'otro').address).toBe('sin-marcas')
    expect(withIdentity({ ...woman, address: 'neutro' }, 'otro').address).toBe('neutro')
  })

  it('busca profesiones sin distinguir tildes ni el orden de las palabras', () => {
    const names = (query: string) => searchProfessions(query).flatMap((area) => area.professions.map(({ name }) => name))
    expect(names('INGENIERIA civil')).toEqual(['Ingeniería civil y construcción'])
    expect(names('civil ing')).toEqual(['Ingeniería civil y construcción'])
    expect(names('')).toHaveLength(50)
    expect(names('astronauta')).toEqual([])
  })
})

describe('pantallas', () => {
  const answers = createAnswers(newcomer, TODAY)

  it('una persona nueva no tiene idiomas marcados, y sin ellos se saltan las preguntas por idioma', () => {
    expect(answers.languages).toEqual([])
    expect(stepsFor(answers)).toEqual(['pais', 'perfil', 'proposito', 'idiomas', 'minutos', 'final'])
    expect(stepsFor(withLanguages(answers, ['ru'], newcomer, TODAY))).toHaveLength(8)
  })

  it('los minutos se agrupan según la forma de repartir la semana', () => {
    const days = { ...answers, minutes: ['10', '20', '30', '40', '50', '60', '0'] }
    expect(weeklyMinutes(days)).toBe(210)
    expect(withPattern(days, 'fin-de-semana').minutes).toEqual(['10', '10', '10', '10', '10', '60', '60'])
    expect(withPattern(days, 'igual').minutes).toEqual(Array(7).fill('10'))
    expect(withPattern(days, 'por-dia').minutes).toEqual(days.minutes)
  })

  it('reconoce cómo estaba repartida la semana', () => {
    const patternFor = (weekdayMinutes: number[]) =>
      createAnswers({ ...migrated, plan: { ...migrated.plan, weekdayMinutes } }, TODAY).minutesPattern
    expect(patternFor([60, 60, 60, 60, 60, 60, 60])).toBe('igual')
    expect(patternFor([60, 60, 60, 60, 60, 150, 150])).toBe('fin-de-semana')
    expect(patternFor([60, 60, 60, 60, 60, 150, 0])).toBe('por-dia')
  })

  it('explica qué falta corregir', () => {
    const withDates = (startDate: string, targetDate: string): WelcomeAnswers => ({
      ...answers,
      languages: ['de'],
      byLanguage: { ...answers.byLanguage, de: { ...answers.byLanguage.de, startDate, targetDate } },
    })
    expect(stepProblem('perfil', { ...answers, name: 'Ana3' }, TODAY)).toContain('letras')
    expect(stepProblem('perfil', { ...answers, name: ' ' }, TODAY)).toBeNull()
    expect(stepProblem('idiomas', answers, TODAY)).toContain('al menos un idioma')
    for (const text of ['', '-5', '1.5', '1441']) {
      expect(stepProblem('minutos', { ...answers, minutes: [...answers.minutes.slice(1), text] }, TODAY)).not.toBeNull()
    }
    expect(stepProblem('plan', withDates('2027-01-10', '2027-01-09'), TODAY)).toContain('posterior al inicio')
    expect(stepProblem('plan', withDates('', TODAY), TODAY)).toContain('posterior a hoy')
    expect(stepProblem('plan', withDates('2027-01-10', '2027-06-01'), TODAY)).toBeNull()
    expect(stepProblem('plan', withDates('', ''), TODAY)).toBeNull()
  })

  it('al cambiar de pantalla descarta lo que no era válido y conserva lo demás', () => {
    const draft = { ...createDraft(migrated, TODAY), step: 'perfil' as const }
    const edit = (name: string) => moveTo({ ...draft, current: { ...draft.current, name } }, 'pais', TODAY)
    expect(edit('Ana3').current.name).toBe('Ana')
    expect(edit('Sofía')).toMatchObject({ step: 'pais', entry: { name: 'Sofía' }, current: { name: 'Sofía' } })
  })
})

describe('guardar', () => {
  const isReadable = (data: AppData) => expect(parseAppData(JSON.parse(JSON.stringify(data))).data).toEqual(data)

  it('sin cambios, el plan de una persona migrada queda idéntico', () => {
    const saved = applyAnswers(migrated, createAnswers(migrated, TODAY), TODAY)
    expect(saved).toEqual(dismissSetup(migrated))
    expect(isSamePlan(planOptions(migrated, createAnswers(migrated, TODAY), TODAY))).toBe(true)
  })

  it('omitir todo deja a una persona nueva con el plan inicial', () => {
    expect(applyAnswers(newcomer, createAnswers(newcomer, TODAY), TODAY)).toEqual(dismissSetup(newcomer))
  })

  it('guarda todas las respuestas en un formato que la app puede volver a leer', () => {
    let answers = withLanguages(createAnswers(newcomer, TODAY), ['de', 'ru'], newcomer, TODAY)
    answers = withPurposes(answers, { purposes: ['trabajo', 'estudios', 'otro'], profession: 26 })
    answers = withIdentity(answers, 'otro')
    const { byLanguage } = answers
    const saved = applyAnswers(newcomer, {
      ...answers,
      ...{ name: '  José  Luis ', ageRange: '25-34', selfDescription: ' no binarie ', pronouns: ' ', purposeOther: 'leer' },
      roles: assignRole(answers.roles, 'ru', 'main'),
      byLanguage: {
        ...byLanguage,
        de: { studiedBefore: true, level: 'A2', startDate: '2027-01-10', targetDate: '2027-12-01', targetLevel: 'B1' },
        ru: { ...byLanguage.ru, studiedBefore: false, level: 'A1' },
      },
      minutes: ['60', '60', '60', '60', '60', '150', '0'],
    }, TODAY)
    isReadable(saved)
    expect(saved.profile).toMatchObject({
      ...{ name: 'José Luis', identity: 'otro', selfDescription: 'no binarie', pronouns: null, purposeOther: 'leer' },
      ...{ profession: 26, routeMain: 'ingenieria-construccion', routeSecondary: 'estudios', setup: 'lista' },
    })
    expect(saved.plan.languages).toMatchObject({
      en: { status: 'inactivo' },
      de: { status: 'activo', currentLevel: 'A2', levelSource: 'declarado', targetLevel: 'B1', goalHours: 900 },
      ru: { status: 'activo', studiedBefore: false, currentLevel: 'A1', startDate: null },
    })
    expect(saved.plan.weekdayMinutes).toEqual([60, 60, 60, 60, 60, 150, 0])
    expect(saved.plan.phases.map(({ main, secondary }) => [main, secondary])).toEqual([
      ['ru', 'de'],
      ['de', null],
    ])
  })

  it('descarta los textos de respuestas que ya no aplican', () => {
    const answers: WelcomeAnswers = {
      ...createAnswers(newcomer, TODAY),
      ...{ identity: 'mujer', selfDescription: 'x', pronouns: 'x', purposes: ['viajes'], purposeOther: 'x', profession: 26 },
    }
    expect(applyAnswers(newcomer, answers, TODAY).profile).toMatchObject({
      ...{ selfDescription: null, pronouns: null, purposeOther: null, profession: null },
    })
  })

  it('un idioma en pausa sigue en pausa y un nivel de examen no pasa a declarado', () => {
    const { plan } = migrated
    const de = { ...plan.languages.de, status: 'en-pausa', currentLevel: 'B1', levelSource: 'examen' } as const
    const data = { ...migrated, plan: { ...plan, languages: { ...plan.languages, de } } }
    expect(applyAnswers(data, createAnswers(data, TODAY), TODAY).plan.languages.de).toEqual(de)
  })
})

describe('borrador', () => {
  const draft = {
    ...createDraft(migrated, TODAY),
    step: 'minutos' as const,
    current: { ...createAnswers(migrated, TODAY), name: 'Nombre del borrador' },
  }

  function createDraftStore() {
    const values = new Map<string, string>()
    const store = createStore({
      read: (key) => values.get(key) ?? null,
      write: (key, value) => void values.set(key, value),
      remove: (key) => void values.delete(key),
      onExternalChange: () => {},
    })
    store.update(() => withEntry(migrated))
    return { store, values }
  }

  it('se recupera en su pantalla, sin tocar los datos reales ni viajar en el respaldo', () => {
    const { store, values } = createDraftStore()
    const before = values.get(STORAGE_KEY)
    store.saveDraft(draft)
    expect(store.readDraft()).toEqual(draft)
    expect(values.get(STORAGE_KEY)).toBe(before)
    expect(serializeBackup(store.getState().data, NOW)).not.toContain('Nombre del borrador')
  })

  it('se borra por su cuenta o con todos los datos', () => {
    const { store, values } = createDraftStore()
    store.saveDraft(draft)
    store.clearDraft()
    expect(store.readDraft()).toBeNull()
    expect(values.has(STORAGE_KEY)).toBe(true)
    store.saveDraft(draft)
    store.clear()
    expect(values.has(DRAFT_KEY)).toBe(false)
  })

  it('se descarta si está dañado o es de otra versión', () => {
    const saved = JSON.parse(serializeDraft(draft)) as typeof draft
    expect(parseDraft(JSON.stringify(saved))).toEqual(draft)
    const damaged = [
      '{roto',
      JSON.stringify({ ...saved, version: 2 }),
      JSON.stringify({ ...saved, step: 'personaje' }),
      JSON.stringify({ ...saved, current: { ...saved.current, minutes: ['60'] } }),
      JSON.stringify({ ...saved, entry: { ...saved.entry, languages: ['fr'] } }),
    ]
    expect(damaged.map(parseDraft)).toEqual(damaged.map(() => null))
  })
})
