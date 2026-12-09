import { SpellingNotes } from '../../components/SpellingNotes'
import type { WrittenResult } from '../../lib/cards/questions'
import type { LanguageId } from '../../lib/types'

const TITLES: Record<WrittenResult['kind'], string> = {
  correct: '✓ Correcto',
  article: '✗ Solo falló el artículo',
  close: '≈ Casi: revisa la ortografía',
  wrong: '✗ No coincide',
}

interface WrittenFeedbackProps {
  result: WrittenResult
  written: string
  language: LanguageId
}

export function WrittenFeedback({ result, written, language }: WrittenFeedbackProps) {
  return (
    <div className="feedback" data-result={result.kind === 'correct' ? 'correcto' : 'error'}>
      <p className="feedback-title">{written ? TITLES[result.kind] : 'Esta era la respuesta'}</p>
      {written && result.kind !== 'correct' && (
        <p>
          Escribiste: <span lang={language}>{written}</span>
        </p>
      )}
      {written && result.kind === 'wrong' && <p>Si era un sinónimo válido, califícala como creas justo.</p>}
      {result.kind === 'correct' && <SpellingNotes words={result.spellingFixes} language={language} />}
    </div>
  )
}
