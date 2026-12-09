import { useCallback, useEffect, useState } from 'react'
import { useAppData } from '../../lib/hooks'
import { PHRASE_RATE, SLOW_FACTOR, speak, stopSpeaking, toSpeakable } from '../../lib/speech/speak'
import { pickVoice, useVoices } from '../../lib/speech/voices'
import type { LanguageId } from '../../lib/types'

export function useCardSpeech(language: LanguageId) {
  const voice = pickVoice(useVoices(), language, useAppData().device.voices[language])
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => stopSpeaking, [])

  const say = useCallback(
    async (text: string, isSlow = false) => {
      if (!voice) return
      const rate = PHRASE_RATE * (isSlow ? SLOW_FACTOR : 1)
      const result = await speak([{ voice, pitch: 1, rate, text: toSpeakable(text) }])
      if (result !== 'stopped') setHasFailed(result === 'failed')
    },
    [voice],
  )

  return { hasVoice: voice !== null, hasFailed, say }
}
