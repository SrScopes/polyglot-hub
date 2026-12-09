import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatDate } from '../../lib/dates'
import { formatDuration } from '../../lib/format'
import { useToday } from '../../lib/hooks'
import { endSession } from '../../lib/session'
import { getStore } from '../../lib/storage'
import type { ActiveSession } from '../../lib/types'
import { BlockItem } from './BlockItem'

export function ActiveSessionView({ session }: { session: ActiveSession }) {
  const [isConfirming, setIsConfirming] = useState(false)
  const today = useToday()
  const { blocks, startedOn } = session
  const doneCount = blocks.filter((block) => block.status === 'done').length
  const isComplete = doneCount === blocks.length
  const loggedMinutes = blocks.reduce((total, block) => total + block.loggedMinutes, 0)
  const plannedMinutes = blocks.reduce((total, block) => total + block.plannedMinutes, 0)

  const end = () => getStore().update((data) => endSession(data, Date.now()))

  return (
    <>
      <div className="row session-summary">
        <p>
          <strong>
            {startedOn === today ? 'Sesión de hoy' : 'Sesión'} · {formatDuration(plannedMinutes)}
          </strong>
          {startedOn !== today && <span className="choice-detail">Iniciada el {formatDate(startedOn)}</span>}
        </p>
        <p className="hint" role="status">
          {doneCount} de {blocks.length} bloques · {formatDuration(loggedMinutes)}
        </p>
      </div>

      <ol className="blocks">
        {blocks.map((block) => (
          <BlockItem key={block.id} block={block} />
        ))}
      </ol>

      <button
        type="button"
        className={`button button-wide ${isComplete ? 'button-primary' : ''}`}
        onClick={() => (isComplete ? end() : setIsConfirming(true))}
      >
        Finalizar sesión
      </button>

      {isConfirming && (
        <ConfirmDialog
          title="¿Finalizar la sesión?"
          confirmLabel="Finalizar"
          onConfirm={end}
          onCancel={() => setIsConfirming(false)}
        >
          <p>
            Quedan {blocks.length - doneCount} de {blocks.length} bloques sin terminar. Si alguno ya tiene 1 min o más,
            se registra ese tiempo; el resto se descarta.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
