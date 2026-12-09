import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAppData } from '../../lib/hooks'
import { findScene } from '../../lib/scenes/library'
import { personalizeScene, usesName } from '../../lib/scenes/personalize'
import type { Scene } from '../../lib/scenes/types'
import { SCENE_LEVELS } from '../../lib/types'
import type { SceneLevel } from '../../lib/types'
import { DEFAULT_NAME } from '../../lib/userName'
import { NameDialog } from './NameDialog'
import { SceneIntro } from './SceneIntro'
import { ScenePlayer } from './ScenePlayer'
import type { SceneResult } from './ScenePlayer'
import { SceneSummary } from './SceneSummary'

type View =
  | { name: 'intro' }
  | { name: 'playing'; level: SceneLevel }
  | { name: 'summary'; level: SceneLevel; result: SceneResult }

/** Con ?level= entra directo a ese nivel; con ?block= el tiempo va a ese bloque y al salir se vuelve a la sesión. */
export function ScenePage() {
  const original = findScene(useParams().sceneId)
  const [params] = useSearchParams()
  const { userName } = useAppData().settings
  const scene = useMemo(() => original && personalizeScene(original, userName || DEFAULT_NAME), [original, userName])
  if (!original || !scene) return <Navigate to="/scenes" replace />
  // Se pregunta antes de empezar, para que no corra el tiempo ni suene la primera línea.
  if (userName === null && usesName(original)) return <NameDialog sceneTitle={original.titleEs} />
  const level = SCENE_LEVELS.find((candidate) => String(candidate) === params.get('level'))
  return <SceneFlow key={`${scene.id} ${params}`} scene={scene} startLevel={level} blockId={params.get('block')} />
}

interface SceneFlowProps {
  scene: Scene
  startLevel: SceneLevel | undefined
  blockId: string | null
}

function SceneFlow({ scene, startLevel, blockId }: SceneFlowProps) {
  const [view, setView] = useState<View>(startLevel ? { name: 'playing', level: startLevel } : { name: 'intro' })
  const navigate = useNavigate()
  // Deja de existir si la sesión ya se cerró: entonces la escena funciona por su cuenta.
  const block = useAppData().activeSession?.blocks.find(
    (candidate) => candidate.id === blockId && candidate.language === scene.language,
  )

  const show = (next: View) => {
    setView(next)
    window.scrollTo(0, 0)
  }
  const play = (level: SceneLevel) => show({ name: 'playing', level })
  // Reemplaza la dirección para que el botón Atrás no vuelva a empezar la escena.
  const exit = () => (block ? void navigate('/session', { replace: true }) : show({ name: 'intro' }))

  switch (view.name) {
    case 'intro':
      return <SceneIntro scene={scene} onPlay={play} />
    case 'playing':
      return (
        <ScenePlayer
          scene={scene}
          level={view.level}
          block={block}
          onExit={exit}
          onFinish={(result) => show({ name: 'summary', level: view.level, result })}
        />
      )
    case 'summary':
      return (
        <SceneSummary scene={scene} level={view.level} result={view.result} block={block} onPlay={play} onExit={exit} />
      )
  }
}
