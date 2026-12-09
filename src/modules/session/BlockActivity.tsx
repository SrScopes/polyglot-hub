import { Link } from 'react-router'
import { describeStep } from '../../lib/activities'
import type { Activity, SceneStep } from '../../lib/activities'
import type { SessionBlock } from '../../lib/types'
import { MaterialForm } from './MaterialForm'
import { ReviewLinks } from './ReviewLinks'

interface BlockActivityProps {
  block: SessionBlock
  activity: Activity
  onOpen: (activity: Activity) => void
}

/** Lo que toca hacer en un bloque sin terminar y el botón para abrirlo. */
export function BlockActivity({ block, activity, onOpen }: BlockActivityProps) {
  const openStep = (step: SceneStep) => onOpen({ kind: 'scene', ...step })
  switch (activity.kind) {
    case 'review':
      return <ReviewLinks block={block} />
    case 'chooseLanguage':
      return <p className="hint">Elige un idioma para ver qué sigue.</p>
    case 'scene':
      return (
        <>
          <StepOffer step={activity} isMain isStarted={block.status !== 'pending'} onOpen={openStep} />
          {block.activity === 'input' && (
            <details className="material-option">
              <summary>O una serie, un podcast o una lectura</summary>
              <MaterialForm block={block} />
            </details>
          )}
        </>
      )
    case 'material':
      return (
        <>
          <MaterialForm key={String(block.status === 'pending')} block={block} />
          {activity.option && <StepOffer step={activity.option} onOpen={openStep} />}
        </>
      )
    case 'empty':
      return (
        <>
          <div className="notice">
            <p>{activity.reason}</p>
            {activity.firstStep && (
              <Link to={`/scenes/${activity.firstStep.scene.id}`} className="text-link">
                Ir a «{activity.firstStep.scene.titleEs}»
              </Link>
            )}
          </div>
          {/* Ya iniciado (por ejemplo, al acabarse las tarjetas) basta con el temporizador. */}
          {block.status === 'pending' && <MaterialForm block={block} />}
        </>
      )
  }
}

interface StepOfferProps {
  step: SceneStep
  isMain?: boolean
  isStarted?: boolean
  onOpen: (step: SceneStep) => void
}

function StepOffer({ step, isMain = false, isStarted = false, onOpen }: StepOfferProps) {
  const { scene, isReplay } = step
  return (
    <div className="step-offer">
      <div>
        <p className="eyebrow">
          {isMain ? (isReplay ? 'Todo terminado: repite' : 'Sigue') : 'O una escena'} · Unidad {scene.unit} · {scene.level}
        </p>
        <p>{describeStep(step)}</p>
      </div>
      <button type="button" className={`button ${isMain ? 'button-primary' : ''}`} onClick={() => onOpen(step)}>
        {isReplay ? 'Repetir escena' : isStarted ? 'Seguir' : 'Empezar'}
        <span className="visually-hidden">: {describeStep(step)}</span>
      </button>
    </div>
  )
}
