import { useSyncExternalStore } from 'react'
import type { Character } from '../scenes/types'
import type { LanguageId } from '../types'

/** Variantes aceptadas por idioma. El chino mandarín aparece con varios códigos según el sistema. */
const VOICE_CODES: Record<LanguageId, string[]> = {
  de: ['de-de'],
  en: ['en-us', 'en-gb'],
  ru: ['ru-ru'],
  zh: ['zh-cn', 'cmn-cn', 'zh-hans-cn', 'cmn-hans-cn'],
}

export type VoiceInfo = Pick<SpeechSynthesisVoice, 'voiceURI' | 'name' | 'lang' | 'localService'>

/** Voces de un idioma; primero las que funcionan sin conexión. */
export function voicesFor<V extends VoiceInfo>(voices: readonly V[], language: LanguageId): V[] {
  return voices
    .filter((voice) => VOICE_CODES[language].includes(voice.lang.replace(/_/g, '-').toLowerCase()))
    .sort((a, b) => Number(b.localService) - Number(a.localService) || a.name.localeCompare(b.name))
}

export function pickVoice<V extends VoiceInfo>(
  voices: readonly V[],
  language: LanguageId,
  preferredUri: string | null,
): V | null {
  const options = voicesFor(voices, language)
  return options.find((voice) => voice.voiceURI === preferredUri) ?? options[0] ?? null
}

export interface SpeakerVoice<V extends VoiceInfo = SpeechSynthesisVoice> {
  voice: V
  pitch: number
  rate: number
}

/**
 * Reparte voces entre los personajes, empezando por la preferida. Si no alcanzan para que todas
 * sean distintas, se diferencian con el tono (pitch) que indica la escena.
 */
export function castVoices<V extends VoiceInfo>(
  characters: Character[],
  voices: readonly V[],
  language: LanguageId,
  preferredUri: string | null,
): Map<string, SpeakerVoice<V>> {
  const preferred = pickVoice(voices, language, preferredUri)
  if (!preferred) return new Map()
  // Con una voz local no se mezclan voces de internet: la escena fallaría a medias sin conexión.
  const others = voicesFor(voices, language).filter(
    (voice) => voice.voiceURI !== preferred.voiceURI && (voice.localService || !preferred.localService),
  )
  const available = [preferred, ...others]
  const hasEnough = available.length >= characters.length
  return new Map(
    characters.map(({ id, pitch, rate }, index) => [
      id,
      { voice: available[index % available.length] ?? preferred, pitch: hasEnough ? 1 : pitch, rate },
    ]),
  )
}

const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
let cachedVoices: SpeechSynthesisVoice[] = []

function refreshVoices(): SpeechSynthesisVoice[] {
  const voices = isSupported ? window.speechSynthesis.getVoices() : []
  const hasChanged =
    voices.length !== cachedVoices.length ||
    voices.some((voice, index) => voice.voiceURI !== cachedVoices[index]?.voiceURI)
  if (hasChanged) cachedVoices = voices
  return cachedVoices
}

/** Los navegadores cargan las voces un momento después de abrir la página. */
function subscribe(listener: () => void) {
  if (!isSupported) return () => {}
  window.speechSynthesis.addEventListener?.('voiceschanged', listener)
  return () => window.speechSynthesis.removeEventListener?.('voiceschanged', listener)
}

export function useVoices(): SpeechSynthesisVoice[] {
  return useSyncExternalStore(subscribe, refreshVoices)
}
