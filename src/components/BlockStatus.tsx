import { prepareAlert } from '../lib/alert'
import { formatClock } from '../lib/format'
import { useAppData, useNow } from '../lib/hooks'
import { LANGUAGE_NAMES } from '../lib/plan'
import { findRunningBlock, remainingMs, startBlock } from '../lib/session'
import { getStore } from '../lib/storage'
import type { SessionBlock } from '../lib/types'

/** Durante una actividad: a qué bloque de la sesión van los minutos y cuánto le queda. */
export function BlockStatus({ block }: { block: SessionBlock | undefined }) {
  const running = findRunningBlock(useAppData())
  const now = useNow(1_000)

  if (running) {
    const time = formatClock(remainingMs(running, Math.max(now, running.lastStartedAt ?? 0)))
    const languageName = running.language ? LANGUAGE_NAMES[running.language].toLowerCase() : ''
    return (
      <p className="row review-block">
        <span>
          {running.title}: los minutos cuentan para {languageName}
        </span>
        <strong role="timer" aria-label="Tiempo restante del bloque">
          {time}
        </strong>
      </p>
    )
  }
  if (block?.status === 'paused') {
    const resume = () => {
      prepareAlert()
      getStore().update((current) => startBlock(current, block.id, Date.now()))
    }
    return (
      <div className="row review-block">
        <span>El bloque «{block.title}» está en pausa.</span>
        <button type="button" className="button" onClick={resume}>
          Reanudar
        </button>
      </div>
    )
  }
  if (block?.status === 'done') {
    return <p className="review-block">Bloque «{block.title}» terminado. Lo que sigas estudiando se registra aparte.</p>
  }
  return null
}
