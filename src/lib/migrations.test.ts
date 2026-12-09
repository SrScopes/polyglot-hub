import { describe, expect, it } from 'vitest'
import { applyBackup, parseBackup, serializeBackup } from './backup'
import { currentPhase, planBlocks, todayRoles } from './plan'
import { createDefaultData, parseAppData } from './schema'
import { createStore, STORAGE_KEY } from './storage'

// Los datos viejos van escritos tal como se guardaban, no a partir del código actual: así representan de verdad
// lo que hay en el navegador de quien ya usaba la app.

const entry = { id: 'e1', date: '2026-12-06', language: 'en', minutes: 25, activity: 'study', source: 'manual', createdAt: '2026-12-07T02:00:00.000Z' }
const series = { ...entry, id: 'e2', language: 'de', activity: 'input', source: 'timer', material: { kind: 'series', name: 'Dark' } }
const block = {
  ...{ id: 'b1', title: 'Idioma principal', activity: 'study', plannedMinutes: 35, language: 'de', languageOptions: ['de'] },
  ...{ status: 'running', accumulatedMs: 60_000, lastStartedAt: 1_780_000_000_000, loggedMinutes: 0 },
}
const session = { dayType: 'full', startedOn: '2026-12-06', blocks: [block] }
const errors = { gramatica: 2, trato: 1, significado: 0, natural: 3 }
const oldRun = (level: number) => ({ id: `r${level}`, sceneId: 'de-a1-01', level, date: '2026-12-06', finishedAt: '2026-12-07T02:30:00.000Z', errors })
const card = {
  ...{ id: 'c1', language: 'de', text: 'neu', es: 'nuevo', note: 'adjetivo', pinyin: null, gender: null },
  ...{ origin: { sceneId: 'de-a1-01', text: 'neu' }, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' },
  reviews: [[1_780_000_000, 3, 0]],
  schedule: { phase: 'learning', learningStep: 1, stability: 2.3, difficulty: 2.1, dueAt: 1_780_000_600, lastReviewAt: 1_780_000_000 },
}
const voices = { en: null, de: 'Katja', ru: null, zh: null }
const goals = { en: 600, de: 900, ru: null, zh: 2500 }
const limits = { newPerDay: 5, reviewsPerDay: 80 }

const version1 = { schemaVersion: 1, settings: { phase: 2, theme: 'dark', goals }, entries: [entry], activeSession: null }
const version2 = {
  ...version1,
  schemaVersion: 2,
  sceneRuns: [1, 2, 3, 4].map(oldRun),
  pendingSceneTime: null,
  device: { voices, allowOnlineRecognition: true },
}
const version3 = {
  ...version2,
  schemaVersion: 3,
  pendingSceneTime: { id: 'p1', language: 'de', date: '2026-12-06', ms: 90_000 },
  device: { ...version2.device, silenceSeconds: 4 },
}
const version4 = {
  ...{ schemaVersion: 4, settings: { ...version1.settings, cards: limits }, entries: [entry], activeSession: session },
  ...{ sceneRuns: version2.sceneRuns, cards: [card], deletedCards: [{ key: 'de:alt', deletedAt: '2026-12-02T00:00:00.000Z' }] },
  ...{ pendingTimes: [{ id: 'p1', activity: 'srs', language: 'de', date: '2026-12-06', ms: 90_000 }], device: version3.device },
}
const version5 = {
  ...version4,
  schemaVersion: 5,
  entries: [{ ...entry, material: null }, series],
  activeSession: { ...session, blocks: [{ ...block, material: null }] },
}
const version6 = {
  ...version5,
  schemaVersion: 6,
  settings: { ...version5.settings, userName: 'José' },
  device: { ...version5.device, lastExportAt: '2026-12-05T00:00:00.000Z' },
}

const language = { status: 'activo', studiedBefore: null, currentLevel: null, levelSource: null, startDate: null, targetDate: null, targetLevel: null }
const noErrors = { gramatica: 0, trato: 0, significado: 0, natural: 0, 'sin-tipo': 0 }
const newRun = (mode: string, index: number) => {
  const { level: _level, ...run } = oldRun(index + 1)
  return { ...run, mode }
}
/** version6 en el formato 7, completa: si algo se pierde o se inventa, esta comparación falla. */
const expected = {
  schemaVersion: 7,
  settings: { theme: 'dark', cards: limits },
  profile: {
    ...{ name: 'José', ageRange: null, identity: null, selfDescription: null, pronouns: null },
    ...{ address: 'sin-marcas', practiceForms: 'ambas', purposes: [], purposeOther: null, profession: null },
    ...{ routeMain: null, routeSecondary: null, country: 'MX', variant: 'es-MX', setup: 'sugerida' },
  },
  plan: {
    languages: {
      en: { ...language, goalHours: 600 },
      de: { ...language, goalHours: 900 },
      ru: { ...language, goalHours: null },
      zh: { ...language, goalHours: 2500 },
    },
    weekdayMinutes: [60, 60, 60, 60, 60, 60, 60],
    phases: [
      { id: 'fase-1', name: 'Fase 1', start: null, end: null, main: 'en', secondary: 'de', maintenance: [] },
      { id: 'fase-2', name: 'Fase 2', start: null, end: null, main: 'de', secondary: 'ru', maintenance: ['en'] },
      { id: 'fase-3', name: 'Fase 3', start: null, end: null, main: 'ru', secondary: 'zh', maintenance: ['en', 'de'] },
      { id: 'fase-4', name: 'Fase 4', start: null, end: null, main: 'zh', secondary: null, maintenance: ['en', 'de', 'ru'] },
    ],
    activePhaseId: 'fase-2',
  },
  entries: version5.entries,
  // Sin el tipo de día: los bloques ya guardan sus minutos.
  activeSession: { startedOn: '2026-12-06', blocks: [{ ...block, material: null }] },
  sceneRuns: ['leer', 'escuchar', 'hablar', 'escribir'].map(newRun),
  pendingTimes: version4.pendingTimes,
  cards: [card],
  deletedCards: version4.deletedCards,
  errorLog: [],
  errorSummary: { until: null, counts: { en: noErrors, de: noErrors, ru: noErrors, zh: noErrors } },
  device: version6.device,
}
const unnamed = { ...expected, profile: { ...expected.profile, name: null } }
const neverExported = { ...version3.device, lastExportAt: null }

const open = (saved: object) => {
  const values = new Map([[STORAGE_KEY, JSON.stringify(saved)]])
  const store = createStore({
    read: (key) => values.get(key) ?? null,
    write: (key, value) => void values.set(key, value),
    remove: (key) => void values.delete(key),
    onExternalChange: () => {},
  })
  return { store, values }
}
const dataOf = (saved: object) => {
  const { data, problem, warnings } = open(saved).store.getState()
  expect({ problem, warnings }).toEqual({ problem: null, warnings: [] })
  return data
}

describe('abrir datos de versiones anteriores', () => {
  it('la 6 conserva todo y deja aplicado el mismo plan', () => {
    const data = dataOf(version6)
    expect(data).toEqual(expected)
    const phase = currentPhase(data.plan, '2026-12-06')
    expect(phase).toMatchObject({ main: 'de', secondary: 'ru', maintenance: ['en'] })
    const roles = todayRoles(data.plan, '2026-12-06')
    expect(planBlocks(roles, 150).map(({ language: id, plannedMinutes }) => [id, plannedMinutes])).toEqual([
      ['de', 15],
      ['de', 35],
      ['ru', 10],
      ['de', 60],
      ['de', 30],
    ])
  })

  it('la 6 distingue no haber preguntado el nombre de haberlo omitido', () => {
    const named = (userName: string | null) => dataOf({ ...version6, settings: { ...version6.settings, userName } }).profile.name
    expect(named(null)).toBeNull()
    expect(named('')).toBe('')
  })

  it('la 5 conserva todo, sin nombre ni fecha de exportación', () => {
    expect(dataOf(version5)).toEqual({ ...unnamed, device: neverExported })
  })

  it('la 4 conserva los registros y la sesión abierta, sin material', () => {
    expect(dataOf(version4)).toEqual({ ...unnamed, entries: [{ ...entry, material: null }], device: neverExported })
  })

  it('la 3 conserva el tiempo de una escena a medias y recibe los límites', () => {
    expect(dataOf(version3)).toEqual({
      ...unnamed,
      settings: { theme: 'dark', cards: { newPerDay: 10, reviewsPerDay: 100 } },
      entries: [{ ...entry, material: null }],
      activeSession: null,
      pendingTimes: [{ ...version3.pendingSceneTime, activity: 'scene' }],
      cards: [],
      deletedCards: [],
      device: neverExported,
    })
  })

  it('la 2 recibe el silencio predeterminado y la 1 conserva los registros', () => {
    expect(dataOf(version2)).toMatchObject({ sceneRuns: expected.sceneRuns, device: { voices, allowOnlineRecognition: true, silenceSeconds: 3 } })
    expect(dataOf(version1)).toMatchObject({ entries: [{ ...entry, material: null }], plan: expected.plan, sceneRuns: [] })
  })

  it('da siempre lo mismo, y al guardar queda en la 7', () => {
    expect(parseAppData(version6)).toEqual(parseAppData(version6))
    const { store, values } = open(version6)
    store.update((data) => ({ ...data, settings: { ...data.settings, theme: 'light' } }))
    const saved = JSON.parse(values.get(STORAGE_KEY) ?? '')
    expect(saved).toEqual({ ...expected, settings: { ...expected.settings, theme: 'light' } })
    expect(dataOf(saved)).toEqual(saved)
  })

  it('una 7 que todavía guarda el tipo de día se abre sin él y con su sesión', () => {
    expect(dataOf({ ...expected, activeSession: version5.activeSession })).toEqual(expected)
  })

  it('rechaza las que están dañadas', () => {
    const settings = (change: object) => () => parseAppData({ ...version6, settings: { ...version6.settings, ...change } })
    expect(settings({ phase: 9 })).toThrow('fase')
    expect(settings({ goals: { ...goals, de: -1 } })).toThrow('metas')
    expect(settings({ userName: 'Ana3' })).toThrow('nombre')
    expect(() => parseAppData({ ...version6, sceneRuns: [oldRun(7)] })).toThrow('escena terminada 1')
  })
})

describe('importar un respaldo antiguo', () => {
  const asBackup = (data: object) => parseBackup(JSON.stringify({ app: 'polyglot-hub', exportedAt: 'x', data })).data
  const own = createDefaultData()

  it.each([
    ['1', version1],
    ['2', version2],
    ['3', version3],
    ['4', version4],
    ['5', version5],
    ['6', version6],
  ])('la %s se acepta', (_version, data) => {
    expect(asBackup(data)).toMatchObject({ schemaVersion: 7, plan: expected.plan, entries: [{ id: 'e1' }, ...data.entries.slice(1)] })
  })

  it.each([
    ['5', version5, unnamed],
    ['6', version6, expected],
  ])('la %s, al reemplazar, trae el perfil, el plan y el progreso', (_version, data, { profile }) => {
    const { plan, entries, sceneRuns, cards, deletedCards, settings } = expected
    const replaced = applyBackup(own, asBackup(data), 'replace')
    expect(replaced).toEqual({ ...own, settings, profile, plan, entries, sceneRuns, cards, deletedCards })
    expect(parseBackup(serializeBackup(replaced, new Date())).data).toEqual(replaced)
  })

  it.each([
    ['5', version5],
    ['6', version6],
  ])('la %s, al combinar, suma el progreso una sola vez y respeta este equipo', (_version, data) => {
    const { entries, sceneRuns, cards, deletedCards } = expected
    const once = applyBackup(own, asBackup(data), 'merge')
    expect(once).toEqual({ ...own, entries, sceneRuns, cards, deletedCards })
    expect(applyBackup(once, asBackup(data), 'merge')).toEqual(once)
  })
})
