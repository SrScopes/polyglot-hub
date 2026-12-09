import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getRecognitionStatus, listen } from './recognition'
import { combineFragments } from './transcript'

describe('unir fragmentos', () => {
  const combine = (...fragments: string[][]) => combineFragments(fragments, ' ')

  it('une las partes de una frase con pausas', () => {
    expect(combine(['Guten Morgen'], [' ich lerne jeden Tag'], [' ein bisschen '])).toEqual([
      'Guten Morgen ich lerne jeden Tag ein bisschen',
    ])
    expect(combineFragments([['早上好'], ['我每天学习']], '')).toEqual(['早上好我每天学习'])
  })

  it('no repite la frase acumulada que reenvía Chrome en Android', () => {
    expect(combine(['guten'], ['guten Morgen'], [''], ['Guten Morgen ich'], ['lerne'])).toEqual(['Guten Morgen ich lerne'])
    expect(combine(['ja'], ['januar'])).toEqual(['ja januar'])
  })

  it('ofrece alternativas de la frase completa', () => {
    expect(combine(['nein', 'fein'], ['ich lerne', 'ich lehne'])).toEqual([
      'nein ich lerne',
      'fein ich lerne',
      'nein ich lehne',
    ])
    expect(combine([''])).toEqual([])
  })
})

class FakeRecognition {
  static last: FakeRecognition
  /** false: imita un navegador que nunca confirma el cierre. */
  static confirmsStop = true
  continuous = false
  interimResults = false
  processLocally = false
  starts = 0
  aborts = 0
  onstart: (() => void) | null = null
  onresult: ((event: { results: { transcript: string }[][] }) => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  constructor() {
    FakeRecognition.last = this
  }
  start() {
    this.starts += 1
  }
  stop() {
    if (FakeRecognition.confirmsStop) this.onend?.()
  }
  abort() {
    this.aborts += 1
  }
  hear(...texts: string[]) {
    this.onresult?.({ results: texts.map((transcript) => [{ transcript }]) })
  }
}

describe('escuchar', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('window', { SpeechRecognition: FakeRecognition, isSecureContext: true })
    FakeRecognition.confirmsStop = true
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function begin(silenceMs = 3_000) {
    const progress: string[] = []
    const done = vi.fn()
    const failed = vi.fn()
    const listening = listen({ language: 'de', mode: 'local', silenceMs, onProgress: (text) => progress.push(text) })
    listening.heard.then(done, failed)
    const mic = FakeRecognition.last
    mic.onstart?.()
    return { listening, mic, progress, done, failed, pass: (ms: number) => vi.advanceTimersByTimeAsync(ms) }
  }

  it('sigue tras una pausa, muestra el avance y termina con el silencio', async () => {
    const { mic, progress, done, pass } = begin()
    expect(mic).toMatchObject({ continuous: true, interimResults: true, processLocally: true })
    mic.hear('Guten Morgen')
    await pass(2_900)
    mic.hear('Guten Morgen', 'ich lerne')
    await pass(2_900)
    expect(done).not.toHaveBeenCalled()
    await pass(100)
    expect(done).toHaveBeenCalledWith(['Guten Morgen ich lerne'])
    expect(progress).toEqual(['Guten Morgen', 'Guten Morgen ich lerne'])
  })

  it.each([2_000, 3_000, 4_000])('respeta un silencio de %i ms', async (silenceMs) => {
    const { mic, done, pass } = begin(silenceMs)
    mic.hear('hallo')
    await pass(silenceMs - 1)
    expect(done).not.toHaveBeenCalled()
    await pass(1)
    expect(done).toHaveBeenCalledWith(['hallo'])
  })

  it('repetir el mismo resultado no alarga la espera', async () => {
    const { mic, done, pass } = begin()
    mic.hear('hallo')
    await pass(2_000)
    mic.hear('hallo')
    await pass(1_000)
    expect(done).toHaveBeenCalled()
  })

  it('espera 8 segundos a la primera palabra', async () => {
    const { done, pass } = begin(2_000)
    await pass(7_900)
    expect(done).not.toHaveBeenCalled()
    await pass(100)
    expect(done).toHaveBeenCalledWith([])
  })

  it('termina al tocar de nuevo el botón', async () => {
    const { listening, mic, done, pass } = begin()
    mic.hear('hallo')
    listening.finish()
    await pass(0)
    expect(done).toHaveBeenCalledWith(['hallo'])
  })

  it('si el navegador se detiene solo, sigue y conserva lo dicho', async () => {
    const { mic, done, pass } = begin()
    mic.hear('Guten Morgen')
    await pass(1_000)
    mic.onerror?.({ error: 'no-speech' })
    mic.onend?.()
    expect(mic).toMatchObject({ starts: 2, processLocally: true })
    mic.onstart?.()
    mic.hear('ich lerne')
    await pass(3_000)
    expect(done).toHaveBeenCalledWith(['Guten Morgen ich lerne'])
  })

  it('un reinicio no alarga el silencio', async () => {
    const { mic, done, pass } = begin()
    mic.hear('hallo')
    await pass(2_000)
    mic.onend?.()
    mic.onstart?.()
    await pass(1_000)
    expect(done).toHaveBeenCalledWith(['hallo'])
  })

  it('termina aunque el navegador no confirme el cierre u otra pestaña tome el micrófono', async () => {
    FakeRecognition.confirmsStop = false
    const first = begin()
    first.mic.hear('hallo')
    first.listening.finish()
    await first.pass(2_000)
    expect(first.done).toHaveBeenCalledWith(['hallo'])
    expect(first.mic.aborts).toBe(1)

    const second = begin()
    second.mic.hear('tschüss')
    second.mic.onerror?.({ error: 'aborted' })
    second.mic.onend?.()
    await second.pass(0)
    expect(second.done).toHaveBeenCalledWith(['tschüss'])
    expect(second.mic.starts).toBe(1)
  })

  it('explica la falta de permiso y no reintenta', async () => {
    const { mic, failed, pass } = begin()
    mic.onerror?.({ error: 'not-allowed' })
    mic.onend?.()
    await pass(0)
    expect(failed.mock.calls[0]?.[0].message).toContain('no tiene permiso')
    expect(mic.starts).toBe(1)
  })

  it('al cancelar cierra el micrófono y no vuelve a abrirlo', async () => {
    const { listening, mic, pass } = begin()
    listening.cancel()
    mic.onend?.()
    await pass(20_000)
    expect(mic).toMatchObject({ starts: 1, aborts: 1 })
  })

  it('detecta Brave aunque la función exista y se permita internet', async () => {
    vi.stubGlobal('navigator', { brave: { isBrave: () => Promise.resolve(true) } })
    expect(await getRecognitionStatus('de', true)).toBe('brave')
    vi.stubGlobal('navigator', {})
    expect(await getRecognitionStatus('de', true)).toBe('online')
  })
})
