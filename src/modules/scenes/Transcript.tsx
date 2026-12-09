import { useState } from 'react'
import { SpeakButton } from '../../components/SpeakButton'
import { isAnswered } from '../../lib/scenes/engine'
import type { SceneState, TranscriptItem } from '../../lib/scenes/engine'
import type { Scene } from '../../lib/scenes/types'
import type { SceneMode } from '../../lib/types'
import type { SceneSpeech } from './useSceneSpeech'

interface TranscriptProps {
  scene: Scene
  mode: SceneMode
  state: SceneState
  speech: SceneSpeech
}

export function Transcript({ scene, mode, state, speech }: TranscriptProps) {
  // Modo Escuchar: el texto del turno aparece después de contestar.
  const isTurnHidden = mode === 'escuchar' && state.choice !== null && !isAnswered(state)
  return (
    <ol className="transcript" aria-label="Conversación">
      {state.transcript.map((item, index) => (
        <Bubble
          key={index}
          scene={scene}
          item={item}
          speech={speech}
          isTextHidden={isTurnHidden && item.turn === state.turn}
          isTranslationOpen={mode === 'leer' || mode === 'escuchar'}
        />
      ))}
    </ol>
  )
}

interface BubbleProps {
  scene: Scene
  item: TranscriptItem
  speech: SceneSpeech
  isTextHidden: boolean
  isTranslationOpen: boolean
}

function Bubble({ scene, item, speech, isTextHidden, isTranslationOpen }: BubbleProps) {
  const [isRequested, setIsRequested] = useState(false)
  const isReply = item.kind === 'reply'
  const speaker = isReply ? null : item.line.speaker
  const name = scene.characters.find((character) => character.id === speaker)?.name ?? 'Tú'
  const text = isReply ? item.said : item.line.text
  // Con una variante de "accept", la traducción de la opción ya no sería exacta.
  const translation = isReply ? (item.said === item.option.text ? item.option.es : null) : item.line.es

  return (
    <li className="bubble" data-own={isReply} data-language={scene.language}>
      <div className="bubble-text">
        <p className="eyebrow">{name}</p>
        {isTextHidden ? (
          <p className="hint">Escucha y elige tu respuesta.</p>
        ) : (
          <>
            <p className="bubble-line" lang={scene.language}>
              {text}
            </p>
            {translation &&
              (isTranslationOpen || isRequested ? (
                <p className="hint">{translation}</p>
              ) : (
                <button type="button" className="link-button" onClick={() => setIsRequested(true)}>
                  Ver traducción
                </button>
              ))}
          </>
        )}
      </div>
      {speech.hasVoice && (
        <SpeakButton
          label={isTextHidden ? `Repetir lo que dijo ${name}` : `Repetir: ${text}`}
          onClick={() => void speech.say([{ text, speaker }])}
        />
      )}
    </li>
  )
}
