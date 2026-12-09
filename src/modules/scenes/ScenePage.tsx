import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAppData } from '../../lib/hooks'
import { findScene } from '../../lib/scenes/library'
import { findMode, updateOldSearch } from '../../lib/scenes/modes'
import { personalizeScene, usesName } from '../../lib/scenes/personalize'
import type { Scene } from '../../lib/scenes/types'
import type { SceneMode } from '../../lib/types'
import { DEFAULT_NAME } from '../../lib/userName'
import { NameDialog } from './NameDialog'
import { SceneIntro } from './SceneIntro'
import { ScenePlayer } from './ScenePlayer'
import type { SceneResult } from './ScenePlayer'
import { SceneSummary } from './SceneSummary'

type View =
  | { name: 'intro' }
  | { name: 'playing'; mode: SceneMode }
  | { name: 'summary'; mode: SceneMode; result: SceneResult }

/** Con ?modo= entra directo a ese modo; con ?block= el tiempo va a ese bloque y al salir se vuelve a la sesión. */
export function ScenePage() {
  const original = findScene(useParams().sceneId)
  const [params] = useSearchParams()
  const { userName } = useAppData().settings
  const scene = useMemo(() => original && personalizeScene(original, userName || DEFAULT_NAME), [original, userName])
  if (!original || !scene) return <Navigate to="/scenes" replace />
  const updatedSearch = updateOldSearch(params)
  if (updatedSearch !== null) return <Navigate to={{ search: updatedSearch }} replace />
  // Se pregunta antes de empezar, para que no corra el tiempo ni suene la primera línea.
  if (userName === null && usesName(original)) return <NameDialog sceneTitle={original.titleEs} />
  const mode = findMode(params.get('modo'))
  return <SceneFlow key={`${scene.id} ${params}`} scene={scene} startMode={mode} blockId={params.get('block')} />
}

interface SceneFlowProps {
  scene: Scene
  startMode: SceneMode | undefined
  blockId: string | null
}

function SceneFlow({ scene, startMode, blockId }: SceneFlowProps) {
  const [view, setView] = useState<View>(startMode ? { name: 'playing', mode: startMode } : { name: 'intro' })
  const navigate = useNavigate()
  // Deja de existir si la sesión ya se cerró: entonces la escena funciona por su cuenta.
  const block = useAppData().activeSession?.blocks.find(
    (candidate) => candidate.id === blockId && candidate.language === scene.language,
  )

  const show = (next: View) => {
    setView(next)
    window.scrollTo(0, 0)
  }
  const play = (mode: SceneMode) => show({ name: 'playing', mode })
  // Reemplaza la dirección para que el botón Atrás no vuelva a empezar la escena.
  const exit = () => (block ? void navigate('/session', { replace: true }) : show({ name: 'intro' }))

  switch (view.name) {
    case 'intro':
      return <SceneIntro scene={scene} onPlay={play} />
    case 'playing':
      return (
        <ScenePlayer
          scene={scene}
          mode={view.mode}
          block={block}
          onExit={exit}
          onFinish={(result) => show({ name: 'summary', mode: view.mode, result })}
        />
      )
    case 'summary':
      return (
        <SceneSummary scene={scene} mode={view.mode} result={view.result} block={block} onPlay={play} onExit={exit} />
      )
  }
}
