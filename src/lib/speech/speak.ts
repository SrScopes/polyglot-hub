import type { SpeakerVoice } from './voices'

export const SLOW_FACTOR = 0.7
/** Velocidad de las frases sueltas: un poco más lenta que la normal. */
export const PHRASE_RATE = 0.95

/** «ich bin · du bist», «Sie / du»: los separadores se leen como pausas. */
export const toSpeakable = (text: string) => text.replace(/\s*[·/→]\s*/g, ', ')

export interface Speech extends SpeakerVoice {
  text: string
}

/** stopped: la interrumpió otra frase o el usuario. */
export type SpeechResult = 'finished' | 'stopped' | 'failed'

let currentRun = 0

function speakOne({ text, voice, pitch, rate }: Speech, run: number): Promise<SpeechResult> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang.replace(/_/g, '-')
    utterance.pitch = pitch
    utterance.rate = rate
    // Algunos navegadores olvidan avisar que terminaron: sin este límite, la escena se quedaría esperando.
    const limit = setTimeout(() => finish('failed'), 6_000 + (text.length * 200) / rate)
    const finish = (result: SpeechResult) => {
      clearTimeout(limit)
      resolve(run === currentRun ? result : 'stopped')
    }
    utterance.onend = () => finish('finished')
    utterance.onerror = () => finish('failed')
    window.speechSynthesis.speak(utterance)
  })
}

/** Dice varias frases seguidas. Si ya se estaba diciendo algo, lo interrumpe. */
export async function speak(speeches: Speech[]): Promise<SpeechResult> {
  stopSpeaking()
  const run = currentRun
  for (const speech of speeches) {
    const result = await speakOne(speech, run)
    if (result !== 'finished') return result
  }
  return 'finished'
}

export function stopSpeaking() {
  currentRun += 1
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
