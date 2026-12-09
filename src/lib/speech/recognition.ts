import type { LanguageId } from '../types'
import { combineFragments } from './transcript'
import type { Fragment } from './transcript'

// TypeScript todavía no incluye esta API del navegador: aquí va solo lo que se usa.
interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

interface Recognition {
  lang: string
  maxAlternatives: number
  continuous: boolean
  interimResults: boolean
  processLocally?: boolean
  onstart: (() => void) | null
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable'

interface RecognitionConstructor {
  new (): Recognition
  available?(options: { langs: string[]; processLocally: boolean }): Promise<Availability>
  install?(options: { langs: string[]; processLocally: boolean }): Promise<boolean>
}

const RECOGNITION_CODES: Record<LanguageId, string> = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', zh: 'cmn-Hans-CN' }

function getConstructor(): RecognitionConstructor | null {
  const source = window as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return source.SpeechRecognition ?? source.webkitSpeechRecognition ?? null
}

/**
 * local: el audio no sale del equipo. online: lo procesa el proveedor del navegador.
 * downloadable: puede ser local si se descarga el idioma. online-off: solo existe por internet y
 * no está permitido. insecure: falta HTTPS. unsupported: el navegador no lo ofrece.
 * brave: Brave incluye la función, pero bloqueada.
 */
export type RecognitionStatus =
  | 'local'
  | 'online'
  | 'downloadable'
  | 'online-off'
  | 'insecure'
  | 'unsupported'
  | 'brave'

async function isBrave(): Promise<boolean> {
  const { brave } = navigator as { brave?: { isBrave?(): Promise<boolean> } }
  try {
    return (await brave?.isBrave?.()) ?? false
  } catch {
    return false
  }
}

export async function getRecognitionStatus(language: LanguageId, allowOnline: boolean): Promise<RecognitionStatus> {
  if (await isBrave()) return 'brave'
  if (!window.isSecureContext) return 'insecure'
  const constructor = getConstructor()
  if (!constructor) return 'unsupported'
  let local: Availability = 'unavailable'
  try {
    const options = { langs: [RECOGNITION_CODES[language]], processLocally: true }
    local = (await constructor.available?.(options)) ?? 'unavailable'
  } catch {
    // Navegador con la API a medias: se trata como si no tuviera reconocimiento local.
  }
  if (local === 'available') return 'local'
  if (allowOnline) return 'online'
  return local === 'unavailable' ? 'online-off' : 'downloadable'
}

/** Descarga gratuita del navegador para reconocer ese idioma dentro del equipo. */
export async function installLocalRecognition(language: LanguageId): Promise<boolean> {
  try {
    const options = { langs: [RECOGNITION_CODES[language]], processLocally: true }
    return (await getConstructor()?.install?.(options)) ?? false
  } catch {
    return false
  }
}

/** Error con un mensaje en español listo para mostrarse. */
export class ListenError extends Error {}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'El navegador no tiene permiso para usar el micrófono. Actívalo en el candado junto a la dirección.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'El reconocimiento de este navegador necesita internet.',
  'language-not-supported': 'Este navegador no reconoce ese idioma.',
}

/** Espera a la primera palabra: más larga que el silencio final, para poder pensar la respuesta. */
const FIRST_WORD_WAIT_MS = 8_000
/** Margen para que el navegador entregue el último resultado después de pedirle que pare. */
const CLOSING_WAIT_MS = 2_000

export interface ListenOptions {
  language: LanguageId
  mode: 'local' | 'online'
  /** Silencio, después de la última palabra, con el que deja de escuchar. */
  silenceMs: number
  /** Recibe la frase completa cada vez que se entiende algo más. */
  onProgress: (text: string) => void
}

export interface Listening {
  /** Lo que se entendió, de más a menos probable; vacío si no se oyó nada. */
  heard: Promise<string[]>
  /** Deja de escuchar y procesa lo que ya se dijo. */
  finish(): void
  /** Deja de escuchar y descarta todo. */
  cancel(): void
}

/** Escucha, uniendo fragmentos, hasta que se llama a finish() o hay silencio. */
export function listen({ language, mode, silenceMs, onProgress }: ListenOptions): Listening {
  const constructor = getConstructor()
  if (!constructor) throw new ListenError('Este navegador no tiene reconocimiento de voz.')
  const recognition = new constructor()
  recognition.lang = RECOGNITION_CODES[language]
  recognition.maxAlternatives = 5
  recognition.continuous = true
  recognition.interimResults = true
  // Con true, el navegador falla antes que enviar el audio a internet.
  if (mode === 'local') recognition.processLocally = true

  let resolve: (heard: string[]) => void
  let reject: (error: ListenError) => void
  const heard = new Promise<string[]>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  const separator = language === 'zh' ? '' : ' '
  /** Fragmentos de antes del último reinicio y fragmentos desde entonces. */
  let previous: Fragment[] = []
  let current: Fragment[] = []
  let lastText = ''
  let hasOpened = false
  let isFinishing = false
  let isSettled = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const combine = () => combineFragments([...previous, ...current], separator)
  const wait = (action: () => void, ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(action, ms)
  }
  const settle = (error?: ListenError) => {
    if (isSettled) return
    isSettled = true
    clearTimeout(timer)
    if (error) reject(error)
    else resolve(combine())
  }
  /** Espera el último resultado; si el navegador no confirma el cierre, termina con lo que haya. */
  const waitForClosing = () => {
    isFinishing = true
    wait(() => {
      settle()
      recognition.abort()
    }, CLOSING_WAIT_MS)
  }
  const finish = () => {
    if (isFinishing || isSettled) return
    waitForClosing()
    recognition.stop()
  }
  const open = () => {
    hasOpened = false
    try {
      recognition.start()
    } catch {
      settle(new ListenError('No se pudo iniciar el micrófono. Inténtalo de nuevo.'))
    }
  }

  recognition.onstart = () => {
    hasOpened = true
    // Empieza aquí, y no al tocar el botón, para no contar el tiempo del aviso de permiso.
    if (timer === undefined) wait(finish, FIRST_WORD_WAIT_MS)
  }
  recognition.onresult = ({ results }) => {
    if (isSettled) return
    current = Array.from(results, (result) => Array.from(result, ({ transcript }) => transcript))
    const text = combine()[0] ?? ''
    if (text === lastText) return
    lastText = text
    onProgress(text)
    if (!isFinishing) wait(finish, silenceMs)
  }
  recognition.onerror = ({ error }) => {
    if (error === 'no-speech' || isSettled) return
    // Otra pestaña tomó el micrófono: se usa lo que ya se entendió.
    if (error === 'aborted') waitForClosing()
    else settle(new ListenError(ERROR_MESSAGES[error] ?? 'No se pudo usar el micrófono. Inténtalo de nuevo.'))
  }
  recognition.onend = () => {
    if (isSettled) return
    if (isFinishing || !hasOpened) {
      settle()
      return
    }
    // El navegador se detuvo solo: se sigue escuchando sin perder lo dicho ni reiniciar la espera.
    previous = [...previous, ...current]
    current = []
    open()
  }

  open()
  return {
    heard,
    finish,
    cancel: () => {
      settle()
      recognition.abort()
    },
  }
}
