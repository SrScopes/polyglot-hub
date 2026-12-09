import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { LanguageSelect } from '../../components/LanguageSelect'
import { findByText, MAX_CARD_TEXT } from '../../lib/cards/cards'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_IDS } from '../../lib/types'
import type { CardContent, Flashcard, LanguageId } from '../../lib/types'

interface CardFormProps {
  /** Sin tarjeta, el formulario crea una nueva. */
  card?: Flashcard
  defaultLanguage: LanguageId
  submitLabel: string
  onSave: (content: CardContent) => void
  onOpenExisting: (card: Flashcard) => void
  /** Botones adicionales junto al de guardar. */
  children?: ReactNode
}

export function CardForm(props: CardFormProps) {
  const { card, defaultLanguage, submitLabel, onSave, onOpenExisting, children } = props
  const { cards } = useAppData()
  const [chosenLanguage, setLanguage] = useState(card?.language ?? null)
  const [text, setText] = useState(card?.text ?? '')
  const [es, setEs] = useState(card?.es ?? '')
  const [note, setNote] = useState(card?.note ?? '')
  const [message, setMessage] = useState('')
  const [existing, setExisting] = useState<Flashcard | null>(null)
  const language = chosenLanguage ?? defaultLanguage

  const save = (event: FormEvent) => {
    event.preventDefault()
    setExisting(null)
    if (!text.trim() || !es.trim()) {
      setMessage('Escribe la palabra o frase y su traducción.')
      return
    }
    const same = findByText(cards, language, text)
    if (same && same.id !== card?.id) {
      setMessage(`Ya tienes esta tarjeta: ${same.text} = ${same.es}.`)
      setExisting(same)
      return
    }
    setMessage('')
    // El pinyin y el género de la escena solo tienen sentido en su idioma.
    const isSameLanguage = card?.language === language
    onSave({
      language,
      text: text.trim(),
      es: es.trim(),
      note: note.trim() || null,
      pinyin: isSameLanguage ? card.pinyin : null,
      gender: isSameLanguage ? card.gender : null,
    })
    if (!card) {
      setText('')
      setEs('')
      setNote('')
    }
  }

  return (
    <form className="form" onSubmit={save} noValidate>
      <LanguageSelect label="Idioma" value={language} options={LANGUAGE_IDS} onChange={setLanguage} />
      <label className="field">
        <span>Palabra o frase</span>
        <input
          type="text"
          lang={language}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={MAX_CARD_TEXT}
          placeholder={language === 'de' ? 'Con artículo: der Beton' : undefined}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Traducción</span>
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          maxLength={MAX_CARD_TEXT}
          value={es}
          onChange={(event) => setEs(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Nota (opcional)</span>
        <input
          type="text"
          autoComplete="off"
          maxLength={MAX_CARD_TEXT}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <div className="form-footer">
        <p className="message message-error" role="alert">
          {message}
        </p>
        <div className="actions">
          <button type="submit" className="button button-primary">
            {submitLabel}
          </button>
          {existing && (
            <button type="button" className="button" onClick={() => onOpenExisting(existing)}>
              Abrir la que ya existe
            </button>
          )}
          {children}
        </div>
      </div>
    </form>
  )
}
