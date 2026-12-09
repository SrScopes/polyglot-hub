import { describe, expect, it } from 'vitest'
import type { Character } from '../scenes/types'
import { castVoices, pickVoice, voicesFor } from './voices'
import type { VoiceInfo } from './voices'

const voice = (name: string, lang: string, localService = true): VoiceInfo => ({ voiceURI: name, name, lang, localService })
const katja = voice('Katja', 'de-DE')
const stefan = voice('Stefan', 'de_DE')
const online = voice('Alemán en línea', 'de-DE', false)
const character = (id: string, pitch: number): Character => ({ id, name: id, roleEs: '', lang: 'de-DE', pitch, rate: 0.9 })
const characters = [character('becker', 1.1), character('jonas', 0.85)]

describe('voces', () => {
  it('filtra por idioma y pone primero las que funcionan sin conexión', () => {
    const voices = [online, voice('Viena', 'de-AT'), stefan, voice('Zira', 'en-US'), katja, voice('Huihui', 'zh-CN')]
    expect(voicesFor(voices, 'de')).toEqual([katja, stefan, online])
    expect(voicesFor(voices, 'zh')).toHaveLength(1)
    expect(voicesFor(voices, 'ru')).toEqual([])
  })

  it('usa la preferida y, si ya no existe, la primera', () => {
    expect(pickVoice([katja, stefan], 'de', 'Stefan')).toBe(stefan)
    expect(pickVoice([katja, stefan], 'de', 'Desinstalada')).toBe(katja)
    expect(pickVoice([], 'de', null)).toBeNull()
  })

  it('da una voz distinta a cada personaje', () => {
    const cast = castVoices(characters, [katja, stefan], 'de', 'Stefan')
    expect(cast.get('becker')).toEqual({ voice: stefan, pitch: 1, rate: 0.9 })
    expect(cast.get('jonas')).toEqual({ voice: katja, pitch: 1, rate: 0.9 })
  })

  it('con una sola voz sin conexión, los distingue por el tono', () => {
    const cast = castVoices(characters, [katja, online], 'de', null)
    expect([...cast.values()].map(({ voice: used, pitch }) => [used.name, pitch])).toEqual([
      ['Katja', 1.1],
      ['Katja', 0.85],
    ])
  })

  it('sin voces no asigna ninguna', () => {
    expect(castVoices(characters, [], 'de', null).size).toBe(0)
  })
})
