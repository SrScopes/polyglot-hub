import { useId } from 'react'
import { Card } from '../../components/Card'
import { LanguageLabel } from '../../components/LanguageLabel'
import { SpeakButton } from '../../components/SpeakButton'
import { speak } from '../../lib/speech/speak'
import { pickVoice, voicesFor } from '../../lib/speech/voices'
import type { LanguageId } from '../../lib/types'
import { SAMPLE_PHRASES } from './samplePhrases'

interface VoicePickerProps {
  language: LanguageId
  voices: SpeechSynthesisVoice[]
  preferredUri: string | null
  onPrefer: (voiceUri: string) => void
  onFail: () => void
}

export function VoicePicker({ language, voices, preferredUri, onPrefer, onFail }: VoicePickerProps) {
  const groupName = useId()
  const options = voicesFor(voices, language)
  const selected = pickVoice(voices, language, preferredUri)
  const { text, es } = SAMPLE_PHRASES[language]

  const play = async (voice: SpeechSynthesisVoice) => {
    if ((await speak([{ text, voice, pitch: 1, rate: 1 }])) === 'failed') onFail()
  }

  return (
    <Card className="voice-card">
      <h2>
        <LanguageLabel language={language} />
      </h2>
      <p className="phrase">
        <span lang={language}>{text}</span>
        <span className="hint">{es}</span>
      </p>
      {options.length === 0 ? (
        <p className="message message-error">Este equipo no tiene voces para este idioma.</p>
      ) : (
        <ul className="voice-list">
          {options.map((voice) => (
            <li key={voice.voiceURI}>
              <label className="choice">
                <input
                  type="radio"
                  name={groupName}
                  checked={voice === selected}
                  onChange={() => onPrefer(voice.voiceURI)}
                />
                <span>
                  <span className="choice-label">{voice.name}</span>
                  <span className="choice-detail">
                    {voice.lang.replace('_', '-')} · {voice.localService ? 'funciona sin conexión' : 'necesita internet'}
                  </span>
                </span>
              </label>
              <SpeakButton label={`Escuchar ${voice.name}`} onClick={() => void play(voice)} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
