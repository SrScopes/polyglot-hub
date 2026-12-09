import { describe, expect, it } from 'vitest'
import { planBlocks, SUGGESTED_PHASES } from './plan'
import { createDefaultData } from './schema'
import {
  endSession,
  finishBlock,
  logBlockManually,
  openTodaySession,
  pauseBlock,
  remainingMs,
  setBlockLanguage,
  setBlockMaterial,
  startBlock,
  startSession,
} from './session'
import type { AppData, DayType, Phase, SessionBlock } from './types'

const MINUTE = 60_000
const START = new Date(2026, 11, 6, 20, 0).getTime()

function begin(phase = 1, dayType: DayType = 'minimum'): AppData {
  const data = createDefaultData()
  return startSession({ ...data, plan: { ...data.plan, activePhaseId: `fase-${phase}` } }, dayType, START)
}

function blockAt(data: AppData, index: number): SessionBlock {
  const block = data.activeSession?.blocks[index]
  if (!block) throw new Error(`No existe el bloque ${index}`)
  return block
}

describe('plan del día', () => {
  it('suma 60 y 150 minutos en todas las fases', () => {
    for (const phase of SUGGESTED_PHASES) {
      const total = (dayType: DayType) => planBlocks(phase, dayType).reduce((sum, block) => sum + block.plannedMinutes, 0)
      expect([total('minimum'), total('full')]).toEqual([60, 150])
    }
  })

  it('la fase 4 pide elegir el idioma de mantenimiento', () => {
    let data = begin(4)
    const { id } = blockAt(data, 2)
    expect(blockAt(data, 2)).toMatchObject({ language: null, languageOptions: ['en', 'de', 'ru'] })
    expect(startBlock(data, id, START)).toBe(data)
    data = startBlock(setBlockLanguage(data, id, 'ru'), id, START)
    expect(blockAt(data, 2)).toMatchObject({ language: 'ru', status: 'running' })
  })

  it('con uno o dos idiomas no pide elegir y el día dura lo mismo', () => {
    const alone: Phase = { id: 'x', name: 'x', start: null, end: null, main: 'zh', secondary: null, maintenance: [] }
    const summary = (phase: Phase) => planBlocks(phase, 'minimum').map((block) => [block.language, block.plannedMinutes])
    expect(summary(alone)).toEqual([
      ['zh', 15],
      ['zh', 45],
    ])
    expect(summary({ ...alone, maintenance: ['de'] })).toEqual([
      ['zh', 15],
      ['zh', 35],
      ['de', 10],
    ])
  })
})

describe('temporizador', () => {
  it('descuenta las pausas y registra los minutos reales en el idioma elegido', () => {
    let data = begin()
    const { id } = blockAt(data, 0)
    data = startBlock(setBlockLanguage(data, id, 'de'), id, START)
    data = pauseBlock(data, id, START + 5 * MINUTE)
    data = startBlock(data, id, START + 30 * MINUTE)
    expect(remainingMs(blockAt(data, 0), START + 32 * MINUTE)).toBe(8 * MINUTE)
    data = finishBlock(data, id, START + 32 * MINUTE)
    expect(data.entries).toMatchObject([{ minutes: 7, language: 'de', activity: 'srs', date: '2026-12-06', source: 'timer' }])
  })

  it('no pasa de la duración planeada y conserva el día en que se estudió', () => {
    let data = begin()
    const { id } = blockAt(data, 1)
    data = startBlock(data, id, START)
    data = finishBlock(data, id, START + 12 * 60 * MINUTE)
    expect(data.entries).toMatchObject([{ minutes: 35, date: '2026-12-06' }])
  })

  it('terminar dos veces no duplica el registro', () => {
    let data = begin()
    const { id } = blockAt(data, 0)
    data = finishBlock(startBlock(data, id, START), id, START + 15 * MINUTE)
    expect(finishBlock(data, id, START + 16 * MINUTE)).toBe(data)
    expect(data.entries).toHaveLength(1)
  })

  it('con menos de un minuto no registra y el bloque queda pendiente', () => {
    let data = begin()
    const { id } = blockAt(data, 0)
    data = finishBlock(startBlock(data, id, START), id, START + 40_000)
    expect(data.entries).toHaveLength(0)
    expect(blockAt(data, 0)).toMatchObject({ status: 'pending', accumulatedMs: 0 })
  })

  it('iniciar otro bloque pausa el anterior', () => {
    let data = begin()
    data = startBlock(data, blockAt(data, 0).id, START)
    data = startBlock(data, blockAt(data, 1).id, START + 3 * MINUTE)
    expect(blockAt(data, 0)).toMatchObject({ status: 'paused', accumulatedMs: 3 * MINUTE })
    expect(blockAt(data, 1).status).toBe('running')
  })

  it('finalizar la sesión registra lo que quedó abierto', () => {
    let data = begin()
    data = startBlock(data, blockAt(data, 0).id, START)
    data = startBlock(data, blockAt(data, 1).id, START + 3 * MINUTE)
    data = endSession(data, START + 10 * MINUTE)
    expect(data.activeSession).toBeNull()
    expect(data.entries.map((entry) => entry.minutes)).toEqual([3, 7])
  })
})

describe('material externo y registro manual', () => {
  const series = { kind: 'series', name: 'Dark' } as const

  it('el registro lleva el nombre de lo que se vio', () => {
    let data = begin(1, 'full')
    const { id } = blockAt(data, 3)
    data = startBlock(setBlockMaterial(data, id, series), id, START)
    data = finishBlock(data, id, START + 40 * MINUTE)
    expect(data.entries).toMatchObject([{ activity: 'input', minutes: 40, material: series }])
  })

  it('registrar a mano deja el bloque listo y no se duplica', () => {
    let data = begin()
    const { id } = blockAt(data, 2)
    data = logBlockManually(data, id, 25, { kind: 'other', name: null }, START)
    expect(data.entries).toMatchObject([{ language: 'de', minutes: 25, source: 'manual', date: '2026-12-06' }])
    expect(blockAt(data, 2)).toMatchObject({ status: 'done', loggedMinutes: 25 })
    expect(logBlockManually(data, id, 25, series, START)).toBe(data)
  })

  it('no reemplaza el tiempo de un bloque ya iniciado', () => {
    const data = begin()
    const started = startBlock(data, blockAt(data, 0).id, START)
    expect(logBlockManually(started, blockAt(started, 0).id, 25, series, START)).toBe(started)
  })
})

describe('sesión de otro día', () => {
  const TOMORROW = START + 24 * 60 * MINUTE

  it('se cierra con sus minutos en su fecha y empieza la de hoy', () => {
    let data = begin(1, 'full')
    const { id } = blockAt(data, 1)
    data = pauseBlock(startBlock(data, id, START), id, START + 12 * MINUTE)
    data = openTodaySession(data, 'minimum', TOMORROW)
    expect(data.entries).toMatchObject([{ minutes: 12, date: '2026-12-06' }])
    expect(data.activeSession).toMatchObject({ dayType: 'minimum', startedOn: '2026-12-07' })
  })

  it('no toca la de hoy ni una que sigue corriendo', () => {
    const today = begin()
    expect(openTodaySession(today, 'full', START + MINUTE)).toBe(today)
    const running = startBlock(today, blockAt(today, 1).id, TOMORROW - MINUTE)
    expect(openTodaySession(running, 'minimum', TOMORROW)).toBe(running)
  })
})
