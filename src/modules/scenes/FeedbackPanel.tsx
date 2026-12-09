import { SpellingNotes } from '../../components/SpellingNotes'
import type { Feedback } from '../../lib/scenes/engine'
import type { LanguageId } from '../../lib/types'
import { ERROR_NAMES } from '../../lib/scenes/levels'

const TITLES = {
  correcto: '✓ Correcto',
  rama: '↪ Válida, pero cambia la conversación',
  error: '✗ Inténtalo de nuevo',
}

interface FeedbackPanelProps {
  feedback: Feedback
  language: LanguageId
}

export function FeedbackPanel({ feedback, language }: FeedbackPanelProps) {
  const { option, spellingFixes, wasRevealed } = feedback
  return (
    <div className="feedback" data-result={option.result}>
      <p className="feedback-title">
        {wasRevealed ? 'Esta era la respuesta' : TITLES[option.result]}
        {option.result === 'error' && <span className="tag">{ERROR_NAMES[option.errorType]}</span>}
      </p>
      {option.result === 'error' && (
        <p>
          <strong lang={language}>{option.text}</strong> <span className="hint">{option.es}</span>
        </p>
      )}
      <p>{option.explanation}</p>
      <SpellingNotes words={spellingFixes} language={language} />
    </div>
  )
}
