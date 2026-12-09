import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { modeProgress, nextMode } from '../../lib/scenes/progress'
import type { ModeProgress } from '../../lib/scenes/progress'
import type { Scene } from '../../lib/scenes/types'
import { findRunningBlock } from '../../lib/session'
import { pickVoice, useVoices } from '../../lib/speech/voices'
import { SCENE_MODES } from '../../lib/types'
import type { SceneMode } from '../../lib/types'
import { MODES } from '../../lib/scenes/modes'

function describeProgress({ timesFinished, fewestErrors }: ModeProgress): string {
  if (timesFinished === 0) return 'Sin terminar'
  const times = timesFinished === 1 ? 'Terminado 1 vez' : `Terminado ${timesFinished} veces`
  if (fewestErrors === 0) return `${times} · sin errores`
  return `${times} · mejor intento: ${fewestErrors} ${fewestErrors === 1 ? 'error' : 'errores'}`
}

interface SceneIntroProps {
  scene: Scene
  onPlay: (mode: SceneMode) => void
}

export function SceneIntro({ scene, onPlay }: SceneIntroProps) {
  const data = useAppData()
  const languageName = LANGUAGE_NAMES[scene.language]
  const hasVoice = pickVoice(useVoices(), scene.language, null) !== null
  const recommended = nextMode(data.sceneRuns, scene.id)
  const runningBlock = findRunningBlock(data)

  return (
    <>
      <PageHeader eyebrow={`${languageName} · Unidad ${scene.unit} · ${scene.level}`} title={scene.titleEs} />
      <p>
        <Link to="/scenes" className="text-link">
          ← Todas las escenas
        </Link>
      </p>
      {!hasVoice && (
        <div className="notice">
          <p>Este equipo no tiene una voz en {languageName.toLowerCase()}, así que no habrá audio.</p>
          <Link to="/settings/voices" className="text-link">
            Ver cómo agregarla
          </Link>
        </div>
      )}
      {runningBlock && (
        <p className="notice">
          {runningBlock.language === scene.language
            ? `Tienes en curso el bloque «${runningBlock.title}»: el tiempo de la escena cuenta ahí, no dos veces.`
            : `Al empezar se pausará el bloque «${runningBlock.title}», que es de otro idioma.`}
        </p>
      )}
      <div className="scene-intro">
        <Card className="scene-about">
          <h2 className="eyebrow">Objetivo</h2>
          <p>{scene.goalEs}</p>
          <h2 className="eyebrow">Personajes</h2>
          <ul className="scene-characters">
            {scene.characters.map(({ id, name, roleEs }) => (
              <li key={id}>
                <strong>{name}</strong>
                <span className="hint">{roleEs}</span>
              </li>
            ))}
          </ul>
        </Card>
        <ol className="mode-list">
          {SCENE_MODES.map((mode) => {
            const { name, detail } = MODES[mode]
            const isBlocked = mode === 'escuchar' && !hasVoice
            return (
              <li key={mode} className="card mode-card" data-language={scene.language}>
                <div>
                  <p className="eyebrow">
                    Modo
                    {mode === recommended && ' · Sigue este'}
                  </p>
                  <h2>{name}</h2>
                  <p className="hint">{detail}</p>
                  <p className="hint">
                    {isBlocked
                      ? `Necesita una voz en ${languageName.toLowerCase()}.`
                      : describeProgress(modeProgress(data.sceneRuns, scene.id, mode))}
                  </p>
                </div>
                <button
                  type="button"
                  className={`button ${mode === recommended ? 'button-primary' : ''}`}
                  aria-label={`Empezar en modo ${name}`}
                  disabled={isBlocked}
                  onClick={() => onPlay(mode)}
                >
                  Empezar
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </>
  )
}
