import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { SpeakButton } from '../../components/SpeakButton'
import { deleteCard, editCard } from '../../lib/cards/cards'
import { formatRelativeDate, toDateKey } from '../../lib/dates'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { getStore } from '../../lib/storage'
import type { DateKey, Flashcard } from '../../lib/types'
import { CardForm } from './CardForm'
import { CardText } from './CardText'
import { useCardSpeech } from './useCardSpeech'

function describeNext({ schedule }: Flashcard, today: DateKey): string {
  if (!schedule) return 'Nueva'
  const date = toDateKey(new Date(schedule.dueAt * 1000))
  return date <= today ? 'Toca hoy' : `Próximo repaso: ${formatRelativeDate(date, today)}`
}

interface CardItemProps {
  card: Flashcard
  today: DateKey
  isEditing: boolean
  onEdit: (card: Flashcard | null) => void
}

export function CardItem({ card, today, isEditing, onEdit }: CardItemProps) {
  const { hasVoice, say } = useCardSpeech(card.language)
  const [isDeleting, setIsDeleting] = useState(false)
  const itemRef = useRef<HTMLLIElement>(null)
  const { update } = getStore()

  useEffect(() => {
    if (!isEditing) return
    itemRef.current?.querySelector('input')?.focus()
    itemRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isEditing])

  return (
    <li ref={itemRef} className="card card-item" data-language={card.language}>
      <div className="row">
        <div className="card-item-text">
          <p className="card-item-title">
            <CardText {...card} />
          </p>
          {card.pinyin && <p lang="zh-Latn">{card.pinyin}</p>}
          <p>{card.es}</p>
          {card.note && <p className="hint">{card.note}</p>}
          <p className="hint">
            {LANGUAGE_NAMES[card.language]} · {describeNext(card, today)}
          </p>
        </div>
        <div className="card-item-actions">
          {hasVoice && <SpeakButton label={`Escuchar ${card.text}`} onClick={() => void say(card.text)} />}
          <button
            type="button"
            className="icon-button"
            aria-label={`Editar ${card.text}`}
            aria-expanded={isEditing}
            onClick={() => onEdit(isEditing ? null : card)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 19l.8-3.6L15.5 5.7a1.5 1.5 0 0 1 2.1 0l.7.7a1.5 1.5 0 0 1 0 2.1L8.6 18.2ZM13.5 7.7l2.8 2.8" />
            </svg>
          </button>
        </div>
      </div>
      {isEditing && (
        <CardForm
          card={card}
          defaultLanguage={card.language}
          submitLabel="Guardar cambios"
          onOpenExisting={onEdit}
          onSave={(content) => {
            update((data) => editCard(data, card.id, content, Date.now()))
            onEdit(null)
          }}
        >
          <button type="button" className="button button-danger-quiet" onClick={() => setIsDeleting(true)}>
            Borrar
          </button>
        </CardForm>
      )}
      {isDeleting && (
        <ConfirmDialog
          title="¿Borrar la tarjeta?"
          confirmLabel="Borrar"
          danger
          onConfirm={() => update((data) => deleteCard(data, card.id, Date.now()))}
          onCancel={() => setIsDeleting(false)}
        >
          <p>
            Se borra <strong lang={card.language}>{card.text}</strong> con su historial de repasos. No volverá aunque
            repitas su escena; solo si la creas a mano.
          </p>
        </ConfirmDialog>
      )}
    </li>
  )
}
