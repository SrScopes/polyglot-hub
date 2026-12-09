import { useState } from 'react'
import type { FormEvent } from 'react'
import { AnswerField } from '../../components/AnswerField'
import { correctOption } from '../../lib/scenes/engine'
import { matchWritten } from '../../lib/scenes/match'
import type { WrittenMatch } from '../../lib/scenes/match'
import type { ChoiceNode } from '../../lib/scenes/types'
import type { LanguageId } from '../../lib/types'

const ATTEMPTS_BEFORE_REVEAL = 2

interface WriteReplyProps {
  choice: ChoiceNode
  language: LanguageId
  failedAttempts: number
  /** written: el texto tal como se escribió, para guardarlo si es un error. */
  onMatch: (match: Extract<WrittenMatch, { kind: 'match' }>, written: string) => void
  onFail: (written: string) => void
  onReveal: () => void
}

export function WriteReply({ choice, language, failedAttempts, onMatch, onFail, onReveal }: WriteReplyProps) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')

  const check = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) {
      setMessage('Escribe tu respuesta.')
      return
    }
    const match = matchWritten(choice, text, language)
    if (match.kind === 'match') {
      setMessage('')
      onMatch(match, text)
      return
    }
    setMessage(
      match.kind === 'close'
        ? 'Muy cerca: revisa la ortografía o si falta una palabra.'
        : 'No reconozco esa respuesta. Puede ser válida, pero la escena espera la idea de arriba.',
    )
    onFail(text)
  }

  return (
    <form className="write-reply" onSubmit={check}>
      <p className="write-cue">
        <span className="eyebrow">Escribe esta idea</span>
        {correctOption(choice).es}
      </p>
      <AnswerField language={language} value={text} onChange={setText} />
      <p className="message" role="status">
        {message}
      </p>
      <div className="actions">
        <button type="submit" className="button button-primary">
          Comprobar
        </button>
        {failedAttempts >= ATTEMPTS_BEFORE_REVEAL && (
          <button type="button" className="button" onClick={onReveal}>
            Ver respuesta
          </button>
        )}
      </div>
    </form>
  )
}
