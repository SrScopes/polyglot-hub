import { describe, expect, it } from 'vitest'
import { createDefaultData } from './schema'
import { startBlock, startSession } from './session'
import { addStudyTime, logStudyTime, pauseOtherLanguage, pendingMinutes } from './studyTime'

const NOW = new Date(2026, 11, 6, 20, 0).getTime()
const MINUTE = 60_000

const withRunningBlock = (index: number) => {
  const data = startSession(createDefaultData(), 'minimum', NOW)
  return startBlock(data, data.activeSession?.blocks[index]?.id ?? '', NOW)
}

describe('tiempo fuera de los bloques', () => {
  it('acumula el tiempo y lo registra una sola vez', () => {
    let data = addStudyTime(createDefaultData(), 'scene', 'de', 2 * MINUTE, NOW)
    data = logStudyTime(addStudyTime(data, 'scene', 'de', 1.6 * MINUTE, NOW), NOW)
    expect(data.entries).toMatchObject([{ minutes: 4, language: 'de', activity: 'scene', date: '2026-12-06' }])
    expect(logStudyTime(data, NOW)).toBe(data)
  })

  it('descarta menos de un minuto', () => {
    const data = logStudyTime(addStudyTime(createDefaultData(), 'scene', 'de', 50_000, NOW), NOW)
    expect(data).toMatchObject({ entries: [], pendingTimes: [] })
  })

  it('en un repaso con idiomas mezclados, cada uno suma lo suyo', () => {
    let data = createDefaultData()
    for (let round = 0; round < 4; round += 1) {
      data = addStudyTime(data, 'srs', 'en', 30_000, NOW)
      data = addStudyTime(data, 'srs', 'de', 20_000, NOW)
    }
    expect(pendingMinutes(data)).toBe(3)
    expect(logStudyTime(data, NOW).entries).toMatchObject([
      { language: 'en', activity: 'srs', minutes: 2 },
      { language: 'de', activity: 'srs', minutes: 1 },
    ])
  })

  it('no cuenta doble con un bloque del mismo idioma y pausa uno de otro', () => {
    const german = withRunningBlock(2)
    expect(pauseOtherLanguage(german, 'de', NOW)).toBe(german)
    expect(addStudyTime(german, 'scene', 'de', MINUTE, NOW)).toBe(german)

    const english = pauseOtherLanguage(withRunningBlock(1), 'de', NOW + MINUTE)
    expect(english.activeSession?.blocks[1]).toMatchObject({ status: 'paused', accumulatedMs: MINUTE })
    expect(addStudyTime(english, 'scene', 'de', MINUTE, NOW).pendingTimes).toMatchObject([{ ms: MINUTE }])
  })
})
