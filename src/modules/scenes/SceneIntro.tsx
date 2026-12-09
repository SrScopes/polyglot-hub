import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { levelProgress, nextLevel } from '../../lib/scenes/progress'
import type { LevelProgress } from '../../lib/scenes/progress'
import type { Scene } from '../../lib/scenes/types'
import { findRunningBlock } from '../../lib/session'
import { pickVoice, useVoices } from '../../lib/speech/voices'
import { SCENE_LEVELS } from '../../lib/types'
import type { SceneLevel } from '../../lib/types'
import { LEVELS } from '../../lib/scenes/levels'

function describeProgress({ timesFinished, fewestErrors }: LevelProgress): string {
  if (timesFinished === 0) return 'Sin terminar'
  const times = timesFinished === 1 ? 'Terminado 1 vez' : `Terminado ${timesFinished} veces`
  if (fewestErrors === 0) return `${times} · sin errores`
  return `${times} · mejor intento: ${fewestErrors} ${fewestErrors === 1 ? 'error' : 'errores'}`
}

interface SceneIntroProps {
  scene: Scene
  onPlay: (level: SceneLevel) => void
}

export function SceneIntro({ scene, onPlay }: SceneIntroProps) {
  const data = useAppData()
  const languageName = LANGUAGE_NAMES[scene.language]
  const hasVoice = pickVoice(useVoices(), scene.language, null) !== null
  const recommended = nextLevel(data.sceneRuns, scene.id)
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
        <ol className="level-list">
          {SCENE_LEVELS.map((level) => {
            const { name, detail } = LEVELS[level]
            const isBlocked = level === 2 && !hasVoice
            return (
              <li key={level} className="card level-card" data-language={scene.language}>
                <div>
                  <p className="eyebrow">
                    Nivel {level}
                    {level === recommended && ' · Sigue este'}
                  </p>
                  <h2>{name}</h2>
                  <p className="hint">{detail}</p>
                  <p className="hint">
                    {isBlocked
                      ? `Necesita una voz en ${languageName.toLowerCase()}.`
                      : describeProgress(levelProgress(data.sceneRuns, scene.id, level))}
                  </p>
                </div>
                <button
                  type="button"
                  className={`button ${level === recommended ? 'button-primary' : ''}`}
                  aria-label={`Empezar nivel ${level}: ${name}`}
                  disabled={isBlocked}
                  onClick={() => onPlay(level)}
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
