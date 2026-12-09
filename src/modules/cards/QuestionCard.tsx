import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnswerField } from '../../components/AnswerField'
import { SpeakButton } from '../../components/SpeakButton'
import { lastReview } from '../../lib/cards/cards'
import type { WrittenAnswer } from '../../lib/errorRecords'
import { checkWritten, nextQuestion } from '../../lib/cards/questions'
import type { WrittenResult } from '../../lib/cards/questions'
import { LANGUAGE_NAMES } from '../../lib/plan'
import type { Flashcard, Grade, QuestionType } from '../../lib/types'
import { CardText } from './CardText'
import { GradeButtons } from './GradeButtons'
import { useCardSpeech } from './useCardSpeech'
import { WrittenFeedback } from './WrittenFeedback'

const QUESTION_NAMES: Record<QuestionType, string> = {
  recognize: '¿Qué significa?',
  listen: 'Escucha: ¿qué significa?',
  write: 'Escríbela en',
}

/** Un error de dedo no es olvidar la palabra; equivocar el artículo sí es no saberla completa. */
const SUGGESTED_GRADES: Record<WrittenResult['kind'], Grade> = { correct: 3, close: 2, article: 1, wrong: 1 }

interface Answer {
  question: QuestionType
  written: WrittenAnswer
}

export interface GradedAnswer extends Answer {
  grade: Grade
}

interface QuestionCardProps {
  card: Flashcard
  onGrade: (answer: GradedAnswer) => void
}

/** Una pregunta y su respuesta. Se monta de nuevo con cada tarjeta. */
export function QuestionCard({ card, onGrade }: QuestionCardProps) {
  const { language, text, es, note, pinyin, gender } = card
  const { hasVoice, hasFailed, say } = useCardSpeech(language)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [draft, setDraft] = useState('')
  const answerRef = useRef<HTMLDivElement>(null)
  const question = answer?.question ?? nextQuestion(lastReview(card), hasVoice)
  const isListening = question === 'listen' && !answer

  useEffect(() => {
    if (isListening) void say(text)
  }, [isListening, say, text])

  // El botón tocado desaparece: sin esto, el teclado y el lector de pantalla perderían su lugar.
  useEffect(() => {
    if (!answer) return
    answerRef.current?.focus({ preventScroll: true })
    answerRef.current?.scrollIntoView({ block: 'nearest' })
  }, [answer])

  const reveal = (written: Answer['written']) => {
    setAnswer({ question, written })
    if (question !== 'listen') void say(text)
  }
  const check = (event: FormEvent) => {
    event.preventDefault()
    const written = draft.trim()
    if (written) reveal({ text: written, result: checkWritten(card, written) })
  }

  return (
    <section className="card review-card" data-language={language} aria-label="Tarjeta">
      <p className="eyebrow">
        {LANGUAGE_NAMES[language]}
        {card.schedule === null && ' · Nueva'}
      </p>
      <h2>
        {QUESTION_NAMES[question]}
        {question === 'write' && ` ${LANGUAGE_NAMES[language].toLowerCase()}`}
      </h2>
      {question === 'recognize' && !answer && (
        <p className="review-prompt">
          <CardText {...card} />
        </p>
      )}
      {question === 'write' && <p className="review-prompt">{es}</p>}
      {isListening && (
        <div className="actions">
          <button type="button" className="button" onClick={() => void say(text)}>
            Repetir
          </button>
          <button type="button" className="button" onClick={() => void say(text, true)}>
            Lento
          </button>
        </div>
      )}
      {hasFailed && (
        <p className="notice notice-error" role="alert">
          No se pudo reproducir el audio. Inténtalo de nuevo o elige otra voz en Ajustes.
        </p>
      )}

      {!answer && question !== 'write' && (
        <button type="button" className="button button-primary" autoFocus onClick={() => reveal(null)}>
          Mostrar respuesta
        </button>
      )}
      {!answer && question === 'write' && (
        <form className="write-reply" onSubmit={check}>
          <AnswerField language={language} value={draft} onChange={setDraft} />
          <div className="actions">
            <button type="submit" className="button button-primary" disabled={!draft.trim()}>
              Comprobar
            </button>
            <button
              type="button"
              className="button"
              onClick={() => reveal({ text: '', result: { kind: 'wrong' } })}
            >
              No la recuerdo
            </button>
          </div>
        </form>
      )}

      {answer && (
        <div className="review-answer" ref={answerRef} tabIndex={-1}>
          {answer.written && (
            <WrittenFeedback result={answer.written.result} written={answer.written.text} language={language} />
          )}
          <div className="row">
            <div className="review-solution">
              <p className="review-prompt">
                <CardText language={language} text={text} gender={gender} />
              </p>
              {pinyin && <p lang="zh-Latn">{pinyin}</p>}
              {question !== 'write' && <p className="review-meaning">{es}</p>}
              {note && <p className="hint">{note}</p>}
            </div>
            {hasVoice && <SpeakButton label={`Escuchar ${text}`} onClick={() => void say(text)} />}
          </div>
          <GradeButtons
            schedule={card.schedule}
            suggested={answer.written && SUGGESTED_GRADES[answer.written.result.kind]}
            onGrade={(grade) => onGrade({ grade, question, written: answer.written })}
          />
        </div>
      )}
    </section>
  )
}
