import { createModel } from 'vosk-browser'
import type { Model } from 'vosk-browser'
import { validPhrases } from '../../../src/lib/scenes/match'
import type { ChoiceNode } from '../../../src/lib/scenes/types'
import type { LanguageId } from '../../../src/lib/types'

/** Modelos pequeños oficiales de Vosk, reempaquetados por scripts/preparar-modelo.ps1. */
export const MODELS: Record<LanguageId, string> = {
  en: 'vosk-model-small-en-us-0.15',
  de: 'vosk-model-small-de-0.15',
  ru: 'vosk-model-small-ru-0.22',
  zh: 'vosk-model-small-cn-0.22',
}

export interface LoadedModel {
  model: Model
  /** Milisegundos desde que se pidió hasta que quedó listo (descarga, descompresión y carga). */
  loadMs: number
}

export async function loadVoskModel(language: LanguageId): Promise<LoadedModel> {
  const start = performance.now()
  const model = await createModel(new URL(`/modelos/${MODELS[language]}.tar.gz`, location.href).href, -1)
  return { model, loadMs: performance.now() - start }
}

/** Palabra que Vosk usa para «nada de la lista». */
export const UNKNOWN = '[unk]'

/** Como la escribe el modelo: minúsculas, sin puntuación, con el apóstrofo de «i'm». */
export function toVoskWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .replace(/(^|\s)'+|'+(?=\s|$)/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

/** Todas las frases válidas de todas las opciones de la pregunta, más el comodín de rechazo. */
export function grammarFor(choice: ChoiceNode): string[] {
  const phrases = choice.options.flatMap((option) => validPhrases(option)).map(toVoskWords)
  return [...new Set(phrases), UNKNOWN]
}

export interface Heard {
  text: string
  /** Desde que se entregó el último pedazo de audio hasta el último resultado. */
  latencyMs: number
  /** false si el motor no respondió después del último pedazo (la latencia no es confiable). */
  answered: boolean
}

export interface Session {
  /** Audio entre -1 y 1. */
  feed(samples: Float32Array): void
  /** Ya no hay más audio: espera el resultado final. */
  finish(): Promise<Heard>
  onPartial(listener: (text: string) => void): void
}

/** Si el motor no contesta, se termina con lo que haya. */
const GIVE_UP_MS = 15_000

/**
 * Reconocimiento en curso. Sin grammar reconoce libre; con grammar, solo esas palabras y [unk].
 * El worker de vosk-browser contesta un mensaje por cada pedazo de audio (result o partialresult)
 * y uno más por retrieveFinalResult(): se cuentan para saber cuándo llegó el último.
 */
export function startSession(model: Model, sampleRate: number, grammar?: string[]): Session {
  const recognizer = new model.KaldiRecognizer(sampleRate, grammar ? JSON.stringify(grammar) : undefined)
  const texts: string[] = []
  let partialListener: (text: string) => void = () => {}
  let sent = 0
  let received = 0
  let lastMessageAt = 0
  let finishedAt = 0
  let settle: (() => void) | undefined

  const count = () => {
    received += 1
    lastMessageAt = performance.now()
    if (settle && received >= sent + 1) settle()
  }
  recognizer.on('result', (message) => {
    if (message.event !== 'result') return
    texts.push(message.result.text)
    count()
  })
  recognizer.on('partialresult', (message) => {
    if (message.event !== 'partialresult') return
    partialListener([...texts, message.result.partial].filter(Boolean).join(' '))
    count()
  })

  return {
    feed: (samples) => {
      sent += 1
      recognizer.acceptWaveformFloat(samples, sampleRate)
    },
    onPartial: (listener) => {
      partialListener = listener
    },
    finish: () =>
      new Promise<Heard>((resolve) => {
        finishedAt = performance.now()
        let isDone = false
        const giveUp = setTimeout(() => settle?.(), GIVE_UP_MS)
        settle = () => {
          if (isDone) return
          isDone = true
          clearTimeout(giveUp)
          recognizer.remove()
          const answered = received >= sent + 1
          resolve({
            text: texts.filter(Boolean).join(' '),
            latencyMs: answered ? Math.max(0, lastMessageAt - finishedAt) : GIVE_UP_MS,
            answered,
          })
        }
        recognizer.retrieveFinalResult()
      }),
  }
}

/** Tamaño de cada pedazo de audio que se entrega al motor. */
export const CHUNK = 4096

/**
 * Reconoce un audio ya grabado, entregándolo al ritmo real (como si se estuviera hablando),
 * para que la latencia se compare con la del micrófono.
 */
export async function recognizeRecording(
  model: Model,
  samples: Float32Array,
  sampleRate: number,
  grammar?: string[],
): Promise<Heard> {
  const session = startSession(model, sampleRate, grammar)
  const chunkMs = (CHUNK / sampleRate) * 1000
  const start = performance.now()
  for (let offset = 0, index = 0; offset < samples.length; offset += CHUNK, index += 1) {
    session.feed(samples.slice(offset, offset + CHUNK))
    const wait = start + (index + 1) * chunkMs - performance.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  }
  return session.finish()
}
