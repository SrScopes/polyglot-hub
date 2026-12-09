import { useState } from 'react'
import { Card } from '../../components/Card'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { LanguageSelect } from '../../components/LanguageSelect'
import { MicControl } from '../../components/MicControl'
import { normalize, similarity } from '../../lib/scenes/match'
import { useListening } from '../../lib/speech/useListening'
import { LANGUAGE_IDS, SILENCE_SECONDS } from '../../lib/types'
import type { DeviceSettings, LanguageId } from '../../lib/types'
import { SAMPLE_PHRASES } from './samplePhrases'

const GOOD_MATCH = 0.8

interface MicTestProps {
  device: DeviceSettings
  onChange: (change: Partial<DeviceSettings>) => void
}

export function MicTest({ device, onChange }: MicTestProps) {
  const [language, setLanguage] = useState<LanguageId>('de')
  const [heard, setHeard] = useState<string | null>(null)
  const mic = useListening(language, (alternatives) => setHeard(alternatives[0] ?? ''))
  const { text, es } = SAMPLE_PHRASES[language]
  const isGood = heard !== null && similarity(normalize(heard), normalize(text)) >= GOOD_MATCH

  return (
    <Card title="Prueba de micrófono">
      <LanguageSelect
        label="Idioma"
        value={language}
        options={LANGUAGE_IDS}
        onChange={(next) => {
          setLanguage(next)
          setHeard(null)
        }}
      />
      <p className="phrase">
        <span className="hint">Di esta frase:</span>
        <span lang={language}>{text}</span>
        <span className="hint">{es}</span>
      </p>
      <MicControl mic={mic} language={language} />
      <div role="status">
        {!mic.isListening && heard === '' && <p className="message">No se oyó nada. Acércate al micrófono e inténtalo de nuevo.</p>}
        {!mic.isListening && heard && (
          <p className="message">
            Entendí: «<span lang={language}>{heard}</span>». {isGood ? '✓ Coincide con la frase.' : 'No coincide del todo.'}
          </p>
        )}
      </div>
      {/* En Brave no hay reconocimiento que configurar. */}
      {mic.status !== 'brave' && (
        <div className="mic-options">
          <ChoiceGroup
            legend="Dejar de escuchar tras un silencio de"
            inline
            value={device.silenceSeconds}
            onChange={(silenceSeconds) => onChange({ silenceSeconds })}
            choices={SILENCE_SECONDS.map((seconds) => ({ value: seconds, label: `${seconds} s` }))}
          />
          <label className="choice">
            <input
              type="checkbox"
              role="switch"
              checked={device.allowOnlineRecognition}
              onChange={(event) => onChange({ allowOnlineRecognition: event.target.checked })}
            />
            <span>
              <span className="choice-label">Permitir reconocimiento por internet</span>
              <span className="choice-detail">
                Solo se usa si no hay reconocimiento en el equipo. Al hablar, tu voz se envía al proveedor del navegador
                (por ejemplo, Google en Chrome). Apagado, nada sale de aquí.
              </span>
            </span>
          </label>
        </div>
      )}
    </Card>
  )
}
