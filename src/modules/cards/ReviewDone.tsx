import { Link } from 'react-router'
import { Card } from '../../components/Card'
import type { DayQueue } from '../../lib/cards/queue'

interface ReviewDoneProps {
  queue: DayQueue
  reviewedCount: number
  /** Tarjetas que aún tocan hoy en cualquier idioma. */
  otherCount: number
  hasReviewBlock: boolean
  onReviewAll: () => void
}

export function ReviewDone({ queue, reviewedCount, otherCount, hasReviewBlock, onReviewAll }: ReviewDoneProps) {
  const { heldBackCount } = queue
  return (
    <Card className="summary-result">
      <p className="summary-errors">{reviewedCount > 0 ? 'Repaso terminado' : 'Nada por repasar'}</p>
      {reviewedCount > 0 && (
        <p>
          {reviewedCount === 1
            ? '1 respuesta calificada y guardada.'
            : `${reviewedCount} respuestas calificadas y guardadas.`}
        </p>
      )}
      {heldBackCount > 0 && (
        <p className="hint">
          {heldBackCount === 1 ? 'Queda 1 tarjeta' : `Quedan ${heldBackCount} tarjetas`} para los próximos días por tu
          límite diario. Puedes cambiarlo en Ajustes.
        </p>
      )}
      <div className="actions">
        {otherCount > 0 && (
          <button type="button" className="button button-primary" onClick={onReviewAll}>
            Repasar todos los idiomas
            <span className="button-note">{otherCount}</span>
          </button>
        )}
        {hasReviewBlock && (
          <Link to="/session" className={`button ${otherCount > 0 ? '' : 'button-primary'}`}>
            Volver a la sesión
          </Link>
        )}
        <Link to="/cards" className="button">
          Ver mis tarjetas
        </Link>
      </div>
    </Card>
  )
}
