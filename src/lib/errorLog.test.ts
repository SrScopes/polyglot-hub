import { describe, expect, it } from 'vitest'
import { applyBackup, lastActivityAt, parseBackup, serializeBackup } from './backup'
import { createEmptySummary, readErrorHistory } from './errorLog'
import { createDefaultData } from './schema'
import { createStore, STORAGE_KEY } from './storage'
import type { AppData, SavedError } from './types'

const NOW = new Date(2026, 11, 8, 20, 0)

const chosen: SavedError = {
  ...{ id: 'x1', at: '2026-12-08T10:00:00.000Z', language: 'en', source: 'escena', sceneId: 'en-b1-01', nodeId: 'c1' },
  ...{ mode: 'leer', errorType: 'gramatica', chosen: 'I have 30 years.', written: null, expected: "I'm 30." },
}
const written: SavedError = {
  ...{ id: 'x2', at: '2026-12-08T11:00:00.000Z', language: 'de', source: 'escritura', sceneId: 'de-a1-01', nodeId: 'c3' },
  ...{ mode: 'escribir', errorType: null, chosen: null, written: 'Ich habe Bauingenieur', expected: 'Ich bin Bauingenieur.' },
}
/** Calificada «Otra vez»: ni se eligió ni se escribió nada. */
const card: SavedError = {
  ...{ id: 'x3', at: '2026-12-08T12:00:00.000Z', language: 'de', source: 'tarjeta', sceneId: null, nodeId: null },
  ...{ mode: null, errorType: null, chosen: null, written: null, expected: 'neu' },
}
const withErrors = (...errorLog: SavedError[]): AppData => ({ ...createDefaultData(), errorLog })
const read = (log: unknown, summary: unknown = createEmptySummary()) => readErrorHistory(log, summary)

describe('lectura de los errores guardados', () => {
  it('acepta los de escena, escritura y tarjeta', () => {
    expect(read([chosen, written, card])).toEqual({ errorLog: [chosen, written, card], errorSummary: createEmptySummary(), warnings: [] })
  })

  it('lo que no aplica puede faltar', () => {
    const { id, at, language, source, expected } = card
    expect(read([{ id, at, language, source, expected }]).errorLog).toEqual([card])
  })

  it.each([
    ['no es un objeto', null],
    ['es un texto', 'error'],
    ['sin id', { ...chosen, id: undefined }],
    ['fecha ilegible', { ...chosen, at: 'ayer' }],
    ['idioma desconocido', { ...chosen, language: 'fr' }],
    ['origen desconocido', { ...chosen, source: 'juego' }],
    ['modo desconocido', { ...chosen, mode: 4 }],
    ['tipo desconocido', { ...chosen, errorType: 'ortografia' }],
    ['sin respuesta correcta', { ...chosen, expected: '' }],
    ['elegido y escrito a la vez', { ...chosen, written: 'algo' }],
  ])('descarta solo el dañado: %s', (_case, damaged) => {
    const { errorLog, warnings } = read([written, damaged, card])
    expect(errorLog).toEqual([written, card])
    expect(warnings).toEqual(['Se descartó 1 error guardado que no se podía leer.'])
  })

  it('cuenta cuántos descartó', () => {
    expect(read([null, chosen, {}, 5]).warnings).toEqual(['Se descartaron 3 errores guardados que no se podían leer.'])
  })

  it('si un id se repite, queda el primero', () => {
    expect(read([chosen, { ...card, id: chosen.id }])).toMatchObject({ errorLog: [chosen], warnings: [] })
  })

  it('una lista o un resumen ilegibles quedan vacíos, con aviso', () => {
    expect(read('roto')).toMatchObject({ errorLog: [], warnings: [expect.stringContaining('quedó vacía')] })
    for (const summary of [null, {}, { until: 'ayer', counts: createEmptySummary().counts }, { until: null, counts: { en: {} } }]) {
      const result = read([chosen], summary)
      expect(result).toMatchObject({ errorLog: [chosen], errorSummary: createEmptySummary() })
      expect(result.warnings).toEqual([expect.stringContaining('quedó en ceros')])
    }
  })

  it('conserva los conteos del resumen', () => {
    const summary = createEmptySummary()
    summary.until = '2026-11-01T00:00:00.000Z'
    summary.counts.de['sin-tipo'] = 7
    expect(read([], summary)).toEqual({ errorLog: [], errorSummary: summary, warnings: [] })
  })
})

describe('errores en el respaldo y al abrir', () => {
  it('viajan, se unen por id y no se duplican', () => {
    const backup = parseBackup(serializeBackup(withErrors(chosen, written), NOW)).data
    expect(backup.errorLog).toEqual([chosen, written])
    const merged = applyBackup(withErrors(written, card), backup, 'merge')
    expect(merged.errorLog).toEqual([written, card, chosen])
    expect(applyBackup(merged, backup, 'merge').errorLog).toEqual(merged.errorLog)
    expect(applyBackup(withErrors(card), backup, 'replace').errorLog).toEqual([chosen, written])
  })

  it('uno dañado no impide importar lo demás', () => {
    const entry = { id: 'e1', date: '2026-12-08', language: 'en', minutes: 5, activity: 'study', source: 'manual', material: null, createdAt: 'x' }
    const data = { ...createDefaultData(), entries: [entry], errorLog: [chosen, { id: 'raro' }, 7] }
    const { data: imported, warnings } = parseBackup(JSON.stringify({ app: 'polyglot-hub', data }))
    expect(imported).toMatchObject({ entries: [entry], errorLog: [chosen] })
    expect(warnings).toEqual(['Se descartaron 2 errores guardados que no se podían leer.'])
  })

  it('uno dañado no impide abrir la app; al guardar, deja de avisar', () => {
    const values = new Map([[STORAGE_KEY, JSON.stringify({ ...createDefaultData(), errorLog: [chosen, { id: 'raro' }] })]])
    const backend = {
      read: (key: string) => values.get(key) ?? null,
      write: (key: string, value: string) => void values.set(key, value),
      remove: (key: string) => void values.delete(key),
      onExternalChange: () => {},
    }
    const store = createStore(backend)
    expect(store.getState()).toEqual({ data: withErrors(chosen), problem: null, warnings: ['Se descartó 1 error guardado que no se podía leer.'] })
    store.update((data) => ({ ...data, settings: { ...data.settings, theme: 'dark' } }))
    expect(store.getState().warnings).toHaveLength(1)
    expect(createStore(backend).getState()).toMatchObject({ data: { errorLog: [chosen] }, warnings: [] })
  })

  it('cuentan como actividad para avisar de un respaldo viejo', () => {
    expect(lastActivityAt(withErrors(card, chosen))).toBe(Date.parse(card.at))
  })
})
