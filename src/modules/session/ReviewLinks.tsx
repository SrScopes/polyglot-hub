import { Link } from 'react-router'
import { buildQueue, describeQueue } from '../../lib/cards/queue'
import { useAppData, useNow } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import type { SessionBlock } from '../../lib/types'

/** Dentro del bloque de repaso: cuántas tarjetas tocan y, si ya corre, los botones para abrirlas. */
export function ReviewLinks({ block }: { block: SessionBlock }) {
  const { cards, settings } = useAppData()
  const now = useNow(30_000)
  const { language } = block
  if (!language || block.status === 'done') return null
  const own = buildQueue(cards, settings.cards, language, now)
  const all = buildQueue(cards, settings.cards, 'all', now)
  const name = LANGUAGE_NAMES[language].toLowerCase()
  const hasOwn = own.cards.length > 0
  const hasOthers = all.cards.some((card) => card.language !== language)

  return (
    <div className="review-links">
      <p className="hint">
        {hasOwn ? `${describeQueue(own)}, en ${name}.` : `Sin tarjetas de ${name} por repasar hoy.`}
        {!hasOwn && hasOthers && ' Hay en otros idiomas.'}
      </p>
      {block.status !== 'pending' && (hasOwn || hasOthers) && (
        <div className="actions">
          {hasOwn && (
            <Link to={`/cards/review?language=${language}`} className="button button-primary">
              Repasar {name}
            </Link>
          )}
          {hasOthers && (
            <Link to="/cards/review" className="button">
              Todos los idiomas
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
