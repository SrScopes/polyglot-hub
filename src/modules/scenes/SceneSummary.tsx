import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { SpeakButton } from '../../components/SpeakButton'
import { SpellingNotes } from '../../components/SpellingNotes'
import { formatDuration } from '../../lib/format'
import { LANGUAGE_NAMES } from '../../lib/plan'
import type { SceneMistake } from '../../lib/scenes/engine'
import type { Phrase, Scene } from '../../lib/scenes/types'
import { toSpeakable } from '../../lib/speech/speak'
import { ERROR_TYPES, SCENE_LEVELS } from '../../lib/types'
import type { LanguageId, SceneLevel, SessionBlock } from '../../lib/types'
import { ERROR_NAMES, LEVELS } from '../../lib/scenes/levels'
import type { SceneResult } from './ScenePlayer'
import { useSceneSpeech } from './useSceneSpeech'
import type { SceneSpeech } from './useSceneSpeech'

function describeTime(result: SceneResult, language: LanguageId, block: SessionBlock | undefined): string {
  const { minutes, isCountedByBlock } = result
  if (block && isCountedByBlock) return `El tiempo quedó en el bloque «${block.title}», ahora en pausa.`
  if (isCountedByBlock) return 'El tiempo cuenta en tu bloque de sesión en curso.'
  if (block && minutes === 0) return `El bloque «${block.title}» ya está completo y registrado.`
  if (minutes === 0) return 'Duró menos de 1 min, así que no se registró tiempo.'
  return `Tiempo registrado: ${formatDuration(minutes)} de ${LANGUAGE_NAMES[language].toLowerCase()}.`
}

interface SceneSummaryProps {
  scene: Scene
  level: SceneLevel
  result: SceneResult
  /** Bloque de la sesión desde el que se abrió la escena. */
  block: SessionBlock | undefined
  onPlay: (level: SceneLevel) => void
  onExit: () => void
}

export function SceneSummary({ scene, level, result, block, onPlay, onExit }: SceneSummaryProps) {
  const speech = useSceneSpeech(scene)
  const { language } = scene
  const { mistakes, spellingFixes, revealedCount } = result.state
  // El nivel 2 necesita voz: sin ella se propone el 3.
  const suggested = SCENE_LEVELS.find((next) => next > level && (next !== 2 || speech.hasVoice))

  return (
    <>
      <PageHeader eyebrow={`Nivel ${level} · ${LEVELS[level].name}`} title="Escena terminada" />
      <Card className="summary-result">
        <p className="summary-errors">
          {mistakes.length === 0 ? 'Sin errores' : mistakes.length === 1 ? '1 error' : `${mistakes.length} errores`}
        </p>
        <p className="hint">{describeTime(result, language, block)}</p>
        {revealedCount > 0 && <p className="hint">Respuestas que pediste ver: {revealedCount}.</p>}
        <SpellingNotes words={spellingFixes} language={language} />
        {result.newCardCount > 0 && (
          <div>
            <p>
              {result.newCardCount === 1
                ? 'Se agregó 1 tarjeta nueva a tu repaso.'
                : `Se agregaron ${result.newCardCount} tarjetas nuevas a tu repaso.`}
            </p>
            <Link to={`/cards?language=${language}`} className="text-link">
              Ver tarjetas
            </Link>
          </div>
        )}
        <div className="actions">
          {block && (
            <button type="button" className="button button-primary" onClick={onExit}>
              Volver a la sesión
            </button>
          )}
          {suggested && (
            <button type="button" className={`button ${block ? '' : 'button-primary'}`} onClick={() => onPlay(suggested)}>
              Seguir con nivel {suggested}: {LEVELS[suggested].name}
            </button>
          )}
          <button type="button" className="button" onClick={() => onPlay(level)}>
            Repetir este nivel
          </button>
          {!block && (
            <button type="button" className="button" onClick={onExit}>
              Volver a la escena
            </button>
          )}
        </div>
      </Card>
      {mistakes.length > 0 && <MistakeList mistakes={mistakes} language={language} />}
      {speech.hasFailed && (
        <p className="notice notice-error" role="alert">
          No se pudo reproducir el audio. Inténtalo de nuevo o elige otra voz en Ajustes.
        </p>
      )}
      <div className="grid summary-phrases">
        <PhraseList title="Vocabulario" phrases={scene.vocabulary} language={language} speech={speech} />
        <PhraseList title="Puntos clave" phrases={scene.keyPoints} language={language} speech={speech} />
      </div>
    </>
  )
}

function MistakeList({ mistakes, language }: { mistakes: SceneMistake[]; language: LanguageId }) {
  return (
    <Card title="Tus errores por tipo">
      {ERROR_TYPES.map((type) => {
        const ofType = mistakes.filter((mistake) => mistake.type === type)
        if (ofType.length === 0) return null
        return (
          <section key={type} className="mistake-group">
            <h3 className="eyebrow">
              {ERROR_NAMES[type]} · {ofType.length}
            </h3>
            <ul>
              {ofType.map(({ said, correct, explanation }, index) => (
                <li key={index}>
                  <p>
                    ✗ <span lang={language}>{said}</span>
                  </p>
                  <p>
                    ✓ <strong lang={language}>{correct}</strong>
                  </p>
                  <p className="hint">{explanation}</p>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </Card>
  )
}

interface PhraseListProps {
  title: string
  phrases: Phrase[]
  language: LanguageId
  speech: SceneSpeech
}

function PhraseList({ title, phrases, language, speech }: PhraseListProps) {
  return (
    <Card title={title}>
      <ul className="phrase-list">
        {phrases.map(({ text, es }) => (
          <li key={text}>
            <p className="phrase">
              <strong lang={language}>{text}</strong>
              <span className="hint">{es}</span>
            </p>
            {speech.hasVoice && (
              <SpeakButton
                label={`Escuchar ${text}`}
                onClick={() => void speech.say([{ text: toSpeakable(text), speaker: null }])}
              />
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}
