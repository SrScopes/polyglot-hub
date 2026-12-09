import { describe, expect, it } from 'vitest'
import {
  applyBackup,
  backupFileName,
  describeLastExport,
  lastActivityAt,
  markExported,
  oldBackupWarning,
  parseBackup,
  serializeBackup,
} from './backup'
import { addCard, gradeCard } from './cards/cards'
import { addSceneRun } from './scenes/progress'
import { createDefaultData } from './schema'
import { addManualEntry, setBlockMaterial, startBlock, startSession } from './session'
import { createStore, DAMAGED_KEY, STORAGE_KEY } from './storage'
import type { AppData } from './types'

const NOW = new Date(2026, 11, 6, 20, 0)

function createMemoryBackend(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    values,
    read: (key: string) => values.get(key) ?? null,
    write: (key: string, value: string) => void values.set(key, value),
    remove: (key: string) => void values.delete(key),
    onExternalChange: () => {},
  }
}

const addMinutes = (minutes: number) => (data: AppData) =>
  addManualEntry(data, { date: '2026-12-06', language: 'en', activity: 'study', minutes }, NOW.getTime())

describe('almacenamiento', () => {
  it('conserva los datos y la sesión en curso al recargar', () => {
    const backend = createMemoryBackend()
    const store = createStore(backend)
    store.update(addMinutes(20))
    store.update((data) => startSession(data, 'full', NOW.getTime()))
    store.update((data) => startBlock(data, data.activeSession?.blocks[0]?.id ?? '', NOW.getTime()))
    store.update((data) =>
      setBlockMaterial(data, data.activeSession?.blocks[0]?.id ?? '', { kind: 'series', name: 'Dark' }),
    )
    expect(createStore(backend).getState()).toEqual(store.getState())
  })

  it('no pisa lo que escribió otra pestaña', () => {
    const backend = createMemoryBackend()
    const [tabA, tabB] = [createStore(backend), createStore(backend)]
    tabA.update(addMinutes(10))
    tabB.update(addMinutes(20))
    expect(tabB.getState().data.entries.map((entry) => entry.minutes)).toEqual([10, 20])
  })

  it('guarda una copia si los datos están dañados', () => {
    const backend = createMemoryBackend({ [STORAGE_KEY]: '{roto' })
    expect(createStore(backend).getState()).toEqual({ data: createDefaultData(), problem: 'damaged' })
    expect(backend.values.get(DAMAGED_KEY)).toBe('{roto')
  })

  it('avisa si el navegador no deja guardar', () => {
    const backend = createMemoryBackend()
    const store = createStore({
      ...backend,
      write: () => {
        throw new Error('sin espacio')
      },
    })
    store.update(addMinutes(10))
    expect(store.getState().problem).toBe('unavailable')
    expect(store.getState().data.entries).toHaveLength(1)
  })

  it('borra todo', () => {
    const backend = createMemoryBackend()
    const store = createStore(backend)
    store.update(addMinutes(10))
    store.clear()
    expect(store.getState().data).toEqual(createDefaultData())
    expect(backend.values.size).toBe(0)
  })
})

describe('respaldo', () => {
  const phone = addMinutes(10)(createDefaultData())
  const computer = addMinutes(20)({ ...phone, settings: { ...phone.settings, phase: 2 } })

  it('lo exportado se puede importar igual', () => {
    expect(parseBackup(serializeBackup(computer, NOW))).toEqual(computer)
    expect(backupFileName(NOW)).toBe('polyglot-hub-respaldo-2026-12-06.json')
  })

  it('combinar suma lo que falta, sin duplicar ni cambiar ajustes', () => {
    const merged = applyBackup(phone, computer, 'merge')
    expect(merged.entries.map((entry) => entry.minutes)).toEqual([10, 20])
    expect(merged.settings.phase).toBe(1)
    expect(applyBackup(merged, computer, 'merge').entries).toHaveLength(2)
  })

  it('el nombre viaja como los demás ajustes', () => {
    const named = { ...computer, settings: { ...computer.settings, userName: 'José' } }
    const backup = parseBackup(serializeBackup(named, NOW))
    expect(applyBackup(phone, backup, 'replace').settings.userName).toBe('José')
    expect(applyBackup(phone, backup, 'merge').settings.userName).toBeNull()
  })

  it('reemplazar deja solo lo del respaldo', () => {
    expect(applyBackup(addMinutes(99)(phone), computer, 'replace')).toEqual(computer)
  })

  it('rechaza archivos ajenos, dañados o más nuevos', () => {
    const edit = (change: object) => JSON.stringify({ app: 'polyglot-hub', data: { ...computer, ...change } })
    expect(() => parseBackup('hola')).toThrow('no es un JSON válido')
    expect(() => parseBackup('{"otra":1}')).toThrow('no es un respaldo')
    expect(() => parseBackup(edit({ schemaVersion: 7 }))).toThrow('versión más nueva')
    expect(() => parseBackup(edit({ entries: [{ ...computer.entries[0], minutes: -5 }] }))).toThrow('registro 1 (minutos)')
    expect(() => parseBackup(edit({ settings: { ...computer.settings, userName: 'Ana3' } }))).toThrow('nombre')
    expect(() => parseBackup(edit({ entries: [computer.entries[0], computer.entries[0]] }))).toThrow('repetidos')
  })

  it('combina escenas terminadas; voces y micrófono son siempre de este equipo', () => {
    const run = { id: 'r1', sceneId: 'de-a1-01', level: 1, date: '2026-12-06', finishedAt: 'x' } as const
    const errors = { gramatica: 1, trato: 0, significado: 0, natural: 0 }
    const voices = { en: null, de: 'Katja', ru: null, zh: null }
    const device = { voices, allowOnlineRecognition: true, silenceSeconds: 4, lastExportAt: NOW.toISOString() } as const
    const source: AppData = { ...computer, sceneRuns: [{ ...run, errors }], device }
    const text = serializeBackup(source, NOW)
    expect(text).not.toContain('Katja')
    const merged = applyBackup(phone, parseBackup(text), 'merge')
    expect(applyBackup(merged, parseBackup(text), 'merge').sceneRuns).toEqual(source.sceneRuns)
    expect(applyBackup(source, parseBackup(text), 'replace').device).toEqual(source.device)
    expect(applyBackup(phone, parseBackup(text), 'replace').device.allowOnlineRecognition).toBe(false)
  })
})

describe('última exportación', () => {
  it('se guarda en este equipo y no viaja en el respaldo', () => {
    const exported = markExported(createDefaultData(), NOW)
    expect(exported.device.lastExportAt).toBe(NOW.toISOString())
    const backup = parseBackup(serializeBackup(exported, NOW))
    expect(backup.device.lastExportAt).toBeNull()
    expect(applyBackup(exported, backup, 'replace').device.lastExportAt).toBe(NOW.toISOString())
  })

  it.each([
    [null, 'Nunca has exportado'],
    [new Date(2026, 11, 6, 8), 'Última exportación: hoy'],
    // Cuenta días de calendario: ayer a las 23:50 ya es "hace 1 día".
    [new Date(2026, 11, 5, 23, 50), 'Última exportación: hace 1 día'],
    [new Date(2026, 10, 26, 8), 'Última exportación: hace 10 días'],
    // Si el reloj del equipo se atrasó.
    [new Date(2026, 11, 9, 8), 'Última exportación: hoy'],
  ])('%s: «%s»', (date, text) => {
    expect(describeLastExport(date?.toISOString() ?? null, '2026-12-06')).toBe(text)
  })
})

describe('aviso de archivo viejo', () => {
  const at = (day: number, hour = 20) => new Date(2026, 11, day, hour, 5).getTime()
  const entry = { date: '2026-12-01', language: 'en', activity: 'study', minutes: 10 } as const
  const study = (ms: number) => addManualEntry(createDefaultData(), entry, ms)
  const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ')

  it('la última actividad es lo más reciente entre registros, escenas y tarjetas', () => {
    expect(lastActivityAt(createDefaultData())).toBeNull()
    // Cuenta cuándo se registró, no el día al que corresponde.
    const entries = study(at(3))
    expect(lastActivityAt(entries)).toBe(at(3))
    const errors = { gramatica: 0, trato: 0, significado: 0, natural: 0 }
    const scene = addSceneRun(entries, { sceneId: 'de-a1-01', mode: 'leer', errors }, at(4))
    expect(lastActivityAt(scene)).toBe(at(4))
    const content = { language: 'de', text: 'neu', es: 'nuevo', note: null, pinyin: null, gender: null } as const
    const card = addCard(scene, content, at(5))
    expect(lastActivityAt(card)).toBe(at(5))
    expect(lastActivityAt(gradeCard(card, card.cards[0]?.id ?? '', { grade: 3, question: 'recognize' }, at(6)))).toBe(at(6))
  })

  it('avisa con las dos fechas si el archivo es más antiguo', () => {
    expect(plain(oldBackupWarning(study(at(7)), study(at(5, 9))))).toBe(
      'Este archivo es más antiguo que tu progreso actual (archivo: 5 dic 2026, 9:05 a.m. · este dispositivo: 7 dic 2026, 8:05 p.m.). ¿Seguro que quieres continuar?',
    )
    expect(oldBackupWarning(study(at(7)), createDefaultData())).toContain('(archivo: sin actividad ·')
  })

  it('no avisa si el archivo es igual o más nuevo, o si aquí no hay nada', () => {
    expect(oldBackupWarning(study(at(5)), study(at(7)))).toBeNull()
    expect(oldBackupWarning(study(at(5)), study(at(5)))).toBeNull()
    expect(oldBackupWarning(createDefaultData(), study(at(5)))).toBeNull()
    expect(oldBackupWarning(createDefaultData(), createDefaultData())).toBeNull()
  })
})

describe('tarjetas en el respaldo', () => {
  const content = { language: 'de', text: 'neu', es: 'nuevo', note: 'adjetivo', pinyin: null, gender: null } as const
  const created = addCard(createDefaultData(), content, NOW.getTime())
  const id = created.cards[0]?.id ?? ''
  const reviewed = gradeCard(created, id, { grade: 3, question: 'recognize' }, NOW.getTime())

  it('viajan con su historial y se pueden combinar o reemplazar', () => {
    const backup = parseBackup(serializeBackup(reviewed, NOW))
    expect(backup.cards).toEqual(reviewed.cards)
    expect(applyBackup(created, backup, 'merge').cards).toEqual(reviewed.cards)
    expect(applyBackup(createDefaultData(), backup, 'replace').cards).toEqual(reviewed.cards)
  })

  it('rechaza tarjetas dañadas', () => {
    const edit = (change: object) =>
      JSON.stringify({ app: 'polyglot-hub', data: { ...reviewed, cards: [{ ...reviewed.cards[0], ...change }] } })
    expect(() => parseBackup(edit({ es: '' }))).toThrow('tarjeta 1 (traducción)')
    expect(() => parseBackup(edit({ reviews: [[5, 9, 0]] }))).toThrow('tarjeta 1 (repasos)')
    expect(() => parseBackup(edit({ reviews: [] }))).toThrow('tarjeta 1 (repasos)')
    expect(() => parseBackup(edit({ schedule: { phase: 'review' } }))).toThrow('tarjeta 1 (próximo repaso)')
  })
})

describe('datos de versiones anteriores', () => {
  const current = addMinutes(25)(createDefaultData())
  const { userName: _userName, ...settings5 } = current.settings
  const { cards: _limits, ...settings } = settings5
  const { activeSession } = current
  const withoutMaterial = <T extends { material: unknown }>(items: T[]) => items.map(({ material: _material, ...rest }) => rest)
  const entries = withoutMaterial(current.entries)
  const errors = { gramatica: 1, trato: 0, significado: 0, natural: 0 }
  const sceneRuns = [{ id: 'r1', sceneId: 'de-a1-01', level: 1, date: '2026-12-06', finishedAt: 'x', errors }]
  const device = { voices: { en: null, de: 'Katja', ru: null, zh: null }, allowOnlineRecognition: true }

  const version1 = { schemaVersion: 1, settings, entries, activeSession }
  const version2 = { ...version1, schemaVersion: 2, sceneRuns, pendingSceneTime: null, device }
  const pendingSceneTime = { id: 'p1', language: 'de', date: '2026-12-06', ms: 90_000 }
  const version3 = { ...version2, schemaVersion: 3, pendingSceneTime, device: { ...device, silenceSeconds: 4 } }
  const session = startSession(createDefaultData(), 'full', NOW.getTime()).activeSession
  const version5 = {
    ...current,
    schemaVersion: 5,
    settings: settings5,
    sceneRuns,
    activeSession: session,
    device: version3.device,
  }
  const version4 = {
    ...current,
    schemaVersion: 4,
    settings: settings5,
    device: version3.device,
    entries,
    activeSession: session && { ...session, blocks: withoutMaterial(session.blocks) },
  }
  const open = (saved: object) =>
    createStore(createMemoryBackend({ [STORAGE_KEY]: JSON.stringify(saved) })).getState()

  it('la 1 conserva los registros', () => {
    expect(open(version1)).toEqual({ data: current, problem: null })
  })

  it('la 2 conserva escenas, voces y permisos, y recibe el silencio predeterminado', () => {
    expect(open(version2)).toEqual({
      data: { ...current, sceneRuns, device: { ...device, silenceSeconds: 3, lastExportAt: null } },
      problem: null,
    })
  })

  it('la 3 conserva todo, incluido el tiempo de una escena a medias, y recibe los límites', () => {
    const { data, problem } = open(version3)
    expect(problem).toBeNull()
    expect(data).toEqual({
      ...current,
      sceneRuns,
      pendingTimes: [{ ...pendingSceneTime, activity: 'scene' }],
      device: { ...version3.device, lastExportAt: null },
    })
    expect(data.settings.cards).toEqual({ newPerDay: 10, reviewsPerDay: 100 })
  })

  it('la 4 conserva los registros y la sesión abierta, sin material', () => {
    expect(open(version4)).toEqual({
      data: { ...current, activeSession: session, device: { ...version3.device, lastExportAt: null } },
      problem: null,
    })
  })

  it('la 5 conserva todo, sin nombre ni fecha de exportación', () => {
    const { data, problem } = open(version5)
    expect(problem).toBeNull()
    expect(data).toEqual({
      ...current,
      settings: { ...settings5, userName: null },
      sceneRuns,
      activeSession: session,
      device: { ...version3.device, lastExportAt: null },
    })
  })

  it('se pueden importar desde un respaldo antiguo', () => {
    for (const data of [version1, version2, version3, version4, version5]) {
      const backup = parseBackup(JSON.stringify({ app: 'polyglot-hub', data }))
      expect(backup).toMatchObject({ schemaVersion: 6, entries: current.entries, cards: [] })
    }
  })
})
