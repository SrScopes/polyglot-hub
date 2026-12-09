import { LANGUAGE_NAMES } from '../lib/plan'
import type { LanguageId } from '../lib/types'

export function LanguageLabel({ language }: { language: LanguageId }) {
  return (
    <span className="language-label" data-language={language}>
      {LANGUAGE_NAMES[language]}
    </span>
  )
}
