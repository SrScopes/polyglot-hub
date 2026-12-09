import { formatClock } from '../lib/format'
import { useNow } from '../lib/hooks'
import { loggableMinutes, remainingMs } from '../lib/session'
import type { SessionBlock } from '../lib/types'

interface TimerProps {
  block: SessionBlock
  /** Sin ella no hay botón para reanudar: el bloque se reanuda desde su actividad. */
  onStart: (() => void) | undefined
  onPause: () => void
  onFinish: () => void
}

export function Timer({ block, onStart, onPause, onFinish }: TimerProps) {
  const now = Math.max(useNow(500), block.lastStartedAt ?? 0)
  const isRunning = block.status === 'running'
  const minutes = loggableMinutes(block, now)

  return (
    <div className="timer">
      <p className="timer-clock" role="timer" aria-label="Tiempo restante">
        {formatClock(remainingMs(block, now))}
      </p>
      <div className="actions">
        {isRunning ? (
          <button type="button" className="button" onClick={onPause}>
            Pausar
          </button>
        ) : (
          onStart && (
            <button type="button" className="button button-primary" onClick={onStart}>
              Reanudar
            </button>
          )
        )}
        <button type="button" className="button" onClick={onFinish}>
          Terminar
        </button>
      </div>
      <p className="hint">
        {minutes === 0
          ? 'Con menos de 1 min no se registra nada.'
          : `Si terminas ahora se registran ${minutes} min.`}
      </p>
    </div>
  )
}
