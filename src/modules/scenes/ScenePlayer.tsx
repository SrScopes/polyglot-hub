import { useEffect, useRef, useState } from 'react'
import { BlockStatus } from '../../components/BlockStatus'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { addSceneCards } from '../../lib/cards/cards'
import {
  answer,
  continueScene,
  countMistakes,
  createSceneState,
  failAttempt,
  isAnswered,
  revealAnswer,
} from '../../lib/scenes/engine'
import type { SceneState } from '../../lib/scenes/engine'
import { addSceneRun } from '../../lib/scenes/progress'
import type { Scene } from '../../lib/scenes/types'
import { findRunningBlock } from '../../lib/session'
import { stopSpeaking } from '../../lib/speech/speak'
import { getStore } from '../../lib/storage'
import type { SceneLevel, SessionBlock } from '../../lib/types'
import { useBlockActivity } from '../../lib/useBlockActivity'
import { useStudyTimer } from '../../lib/useStudyTimer'
import { FeedbackPanel } from './FeedbackPanel'
import { LEVELS } from '../../lib/scenes/levels'
import { OptionList } from './OptionList'
import { SpeakReply } from './SpeakReply'
import { Transcript } from './Transcript'
import { useSceneSpeech } from './useSceneSpeech'
import { WriteReply } from './WriteReply'

export interface SceneResult {
  state: SceneState
  minutes: number
  /** El tiempo lo contó un bloque de la sesión. */
  isCountedByBlock: boolean
  /** Palabras del vocabulario que se volvieron tarjetas de repaso. */
  newCardCount: number
}

interface ScenePlayerProps {
  scene: Scene
  level: SceneLevel
  /** Bloque de la sesión desde el que se abrió la escena. */
  block: SessionBlock | undefined
  onExit: () => void
  onFinish: (result: SceneResult) => void
}

export function ScenePlayer({ scene, level, block, onExit, onFinish }: ScenePlayerProps) {
  const [state, setState] = useState(() => createSceneState(scene))
  const [isLeaving, setIsLeaving] = useState(false)
  const speech = useSceneSpeech(scene)
  const logTime = useStudyTimer('scene', scene.language)
  useBlockActivity(block?.id, scene.language)
  const panelRef = useRef<HTMLElement>(null)
  const { choice, turn, feedback } = state
  const { language } = scene

  // Al empezar cada turno se oyen las líneas nuevas. La referencia evita repetirlas al cambiar la velocidad.
  const playTurnRef = useRef(() => {})
  useEffect(() => {
    playTurnRef.current = () => {
      const lines = state.transcript.flatMap((item) =>
        item.kind === 'line' && item.turn === turn ? [{ text: item.line.text, speaker: item.line.speaker }] : [],
      )
      void speech.say(lines)
    }
  })
  useEffect(() => playTurnRef.current(), [turn])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || (turn === 1 && !feedback)) return
    // El botón tocado desaparece o se desactiva: sin esto, el teclado perdería su lugar.
    if (!panel.contains(document.activeElement) || document.activeElement?.matches(':disabled')) {
      panel.focus({ preventScroll: true })
    }
    panel.scrollIntoView({ block: 'nearest' })
  }, [turn, feedback])

  /** Guarda la respuesta y la dice en voz alta, salvo que el usuario la acabe de decir. */
  const applyAnswer = (next: SceneState, isSpoken = false) => {
    setState(next)
    const reply = next.transcript.at(-1)
    if (isAnswered(next) && reply?.kind === 'reply' && !isSpoken) {
      void speech.say([{ text: reply.said, speaker: null }])
    } else {
      stopSpeaking()
    }
  }

  const finish = (finalState: SceneState) => {
    const { getState, update } = getStore()
    const isCountedByBlock = findRunningBlock(getState().data) !== undefined
    const minutes = logTime()
    const errors = countMistakes(finalState.mistakes)
    update((data) => addSceneRun(data, { sceneId: scene.id, level, errors }, Date.now()))
    const cardsBefore = getState().data.cards.length
    if (level === 1) update((data) => addSceneCards(data, [scene], Date.now()))
    const newCardCount = getState().data.cards.length - cardsBefore
    onFinish({ state: finalState, minutes, isCountedByBlock, newCardCount })
  }

  const goOn = () => {
    const next = continueScene(scene, state)
    // Si un personaje se despide, se ve antes de pasar al resumen.
    const hasNewLines = next.transcript.length > state.transcript.length
    if (next.choice || hasNewLines) setState(next)
    else finish(next)
  }

  return (
    <div className="player">
      <header className="player-header">
        <div>
          <p className="eyebrow">
            Nivel {level} · {LEVELS[level].name}
          </p>
          <h1>{scene.titleEs}</h1>
        </div>
        <button type="button" className="button" onClick={() => (turn > 1 ? setIsLeaving(true) : onExit())}>
          Salir
        </button>
      </header>
      {block && <BlockStatus block={block} />}
      {speech.hasVoice && (
        <ChoiceGroup
          legend="Velocidad de la voz"
          hideLegend
          inline
          value={speech.isSlow ? 'slow' : 'normal'}
          onChange={(speed) => speech.setIsSlow(speed === 'slow')}
          choices={[
            { value: 'normal', label: 'Velocidad normal' },
            { value: 'slow', label: 'Lenta' },
          ]}
        />
      )}
      {speech.hasFailed && (
        <p className="notice notice-error" role="alert">
          No se pudo reproducir el audio. Toca el altavoz para repetirlo o elige otra voz en Ajustes.
        </p>
      )}

      <Transcript scene={scene} level={level} state={state} speech={speech} />

      <section className="card reply-panel" ref={panelRef} tabIndex={-1} aria-label="Tu turno">
        <div className="feedback-region" role="status">
          {feedback && <FeedbackPanel feedback={feedback} language={language} />}
        </div>
        {!choice && (
          <button type="button" className="button button-primary" autoFocus onClick={() => finish(state)}>
            Ver resumen
          </button>
        )}
        {choice && isAnswered(state) && (
          <button type="button" className="button button-primary" autoFocus onClick={goOn}>
            Continuar
          </button>
        )}
        {choice && !isAnswered(state) && (
          <>
            <h2 className="eyebrow">Tu turno</h2>
            {level === 3 && (
              <SpeakReply
                key={turn}
                choice={choice}
                language={language}
                onMatch={({ index, phrase }) => applyAnswer(answer(state, index, { said: phrase }), true)}
              />
            )}
            {level === 4 ? (
              <WriteReply
                key={turn}
                choice={choice}
                language={language}
                failedAttempts={state.failedAttempts}
                onMatch={({ index, phrase, spellingFixes }) =>
                  applyAnswer(answer(state, index, { said: phrase, spellingFixes }))
                }
                onFail={() => setState(failAttempt(state))}
                onReveal={() => applyAnswer(revealAnswer(state))}
              />
            ) : (
              <OptionList
                state={state}
                language={language}
                mode={level === 1 ? 'translated' : level === 2 ? 'audio' : 'text'}
                speech={speech}
                onChoose={(index) => applyAnswer(answer(state, index))}
              />
            )}
          </>
        )}
      </section>

      {isLeaving && (
        <ConfirmDialog
          title="¿Salir de la escena?"
          confirmLabel="Salir"
          onConfirm={onExit}
          onCancel={() => setIsLeaving(false)}
        >
          <p>
            La próxima vez empezará desde el principio.{' '}
            {block && block.status !== 'done'
              ? `El bloque «${block.title}» quedará en pausa con su tiempo guardado.`
              : 'El tiempo de estudio se registra si pasó de 1 minuto.'}
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
