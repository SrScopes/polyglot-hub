import { Link } from 'react-router'
import { LanguageFilter, useLanguageScope } from '../../components/LanguageFilter'
import { LanguageSymbol } from '../../components/LanguageSymbol'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { SCENE_PROBLEMS, SCENES } from '../../lib/scenes/library'
import { modeProgress, nextMode } from '../../lib/scenes/progress'
import type { Scene } from '../../lib/scenes/types'
import { LANGUAGE_IDS, SCENE_MODES } from '../../lib/types'
import type { SceneRun } from '../../lib/types'
import { MODES } from '../../lib/scenes/modes'

/** Solo los idiomas que ya tienen escenas. */
const LANGUAGES = LANGUAGE_IDS.filter((language) => SCENES.some((scene) => scene.language === language))

export function ScenesPage() {
  const { sceneRuns } = useAppData()
  const [scope, setScope] = useLanguageScope(LANGUAGES)
  const scenes = SCENES.filter((scene) => scope === 'all' || scene.language === scope)

  return (
    <>
      <PageHeader eyebrow="Conversaciones con personajes" title="Escenas" />
      {SCENE_PROBLEMS.map(({ file, message }) => (
        <p key={file} className="notice notice-error" role="alert">
          <strong>{file}</strong> no se pudo cargar. {message}
        </p>
      ))}
      <LanguageFilter languages={LANGUAGES} value={scope} onChange={setScope} />
      <ul className="scene-grid">
        {scenes.map((scene) => (
          <SceneCard key={scene.id} scene={scene} runs={sceneRuns} />
        ))}
      </ul>
    </>
  )
}

function SceneCard({ scene, runs }: { scene: Scene; runs: SceneRun[] }) {
  const recommended = nextMode(runs, scene.id)
  return (
    <li className="card scene-card" data-language={scene.language}>
      <div className="language-cover">
        <span className="eyebrow">
          Unidad {scene.unit} · {scene.level}
        </span>
        <LanguageSymbol language={scene.language} />
      </div>
      <div className="scene-card-body">
        <p className="eyebrow">{LANGUAGE_NAMES[scene.language]}</p>
        <h2>{scene.titleEs}</h2>
        <p className="hint" lang={scene.language}>
          {scene.title}
        </p>
        <ol className="mode-steps" aria-label="Modos">
          {SCENE_MODES.map((mode, index) => {
            const isDone = modeProgress(runs, scene.id, mode).timesFinished > 0
            return (
              <li key={mode} data-done={isDone}>
                <span aria-hidden="true">{isDone ? '✓' : index + 1}</span>
                <span className="visually-hidden">
                  {MODES[mode].name}: {isDone ? 'terminado' : 'pendiente'}
                </span>
              </li>
            )
          })}
        </ol>
        <Link to={`/scenes/${scene.id}`} className="button button-primary">
          {recommended === null ? 'Repasar' : recommended === 'leer' ? 'Empezar' : `Seguir en modo ${MODES[recommended].name}`}
          <span className="visually-hidden">: {scene.titleEs}</span>
        </Link>
      </div>
    </li>
  )
}
