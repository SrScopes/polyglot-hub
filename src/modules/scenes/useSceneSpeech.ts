import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppData } from '../../lib/hooks'
import type { Scene } from '../../lib/scenes/types'
import { PHRASE_RATE, SLOW_FACTOR, speak, stopSpeaking } from '../../lib/speech/speak'
import { castVoices, pickVoice, useVoices } from '../../lib/speech/voices'
import type { SpeakerVoice } from '../../lib/speech/voices'

export interface SpokenLine {
  text: string
  /** null = el usuario o una frase suelta, con la voz preferida. */
  speaker: string | null
}

export function useSceneSpeech(scene: Scene) {
  const voices = useVoices()
  const preferredUri = useAppData().device.voices[scene.language]
  const [isSlow, setIsSlow] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  const { cast, ownVoice } = useMemo(() => {
    const voice = pickVoice(voices, scene.language, preferredUri)
    const own: SpeakerVoice | null = voice && { voice, pitch: 1, rate: PHRASE_RATE }
    return { cast: castVoices(scene.characters, voices, scene.language, preferredUri), ownVoice: own }
  }, [scene, voices, preferredUri])

  useEffect(() => stopSpeaking, [])

  const say = useCallback(
    async (lines: SpokenLine[]) => {
      const speeches = lines.flatMap(({ text, speaker }) => {
        const speakerVoice = (speaker !== null && cast.get(speaker)) || ownVoice
        if (!speakerVoice) return []
        return [{ ...speakerVoice, text, rate: speakerVoice.rate * (isSlow ? SLOW_FACTOR : 1) }]
      })
      if (speeches.length === 0) return
      const result = await speak(speeches)
      if (result !== 'stopped') setHasFailed(result === 'failed')
    },
    [cast, ownVoice, isSlow],
  )

  return { hasVoice: ownVoice !== null, hasFailed, isSlow, setIsSlow, say }
}

export type SceneSpeech = ReturnType<typeof useSceneSpeech>
