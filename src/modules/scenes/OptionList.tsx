import { SpeakButton } from '../../components/SpeakButton'
import type { SceneState } from '../../lib/scenes/engine'
import type { LanguageId } from '../../lib/types'
import type { SceneSpeech } from './useSceneSpeech'

interface OptionListProps {
  state: SceneState
  language: LanguageId
  /** text: se leen. translated: con traducción. audio: solo se escuchan. */
  mode: 'text' | 'translated' | 'audio'
  speech: SceneSpeech
  onChoose: (index: number) => void
}

export function OptionList({ state, language, mode, speech, onChoose }: OptionListProps) {
  const { choice, order, used } = state
  if (!choice) return null
  return (
    <ul className="options">
      {order.map((index, position) => {
        const option = choice.options[index]
        if (!option) return null
        const isUsed = used[choice.id]?.includes(index) ?? false
        return (
          <li key={index}>
            {mode === 'audio' && (
              <SpeakButton
                label={`Escuchar respuesta ${position + 1}`}
                onClick={() => void speech.say([{ text: option.text, speaker: null }])}
              />
            )}
            <button type="button" className="option" disabled={isUsed} onClick={() => onChoose(index)}>
              {mode === 'audio' && !isUsed ? (
                <span>Elegir respuesta {position + 1}</span>
              ) : (
                <span lang={language}>{option.text}</span>
              )}
              {mode === 'translated' && <span className="hint">{option.es}</span>}
              {isUsed && <span className="eyebrow">Ya la usaste</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
