import { LANGUAGE_NAMES } from '../lib/plan'
import type { LanguageId } from '../lib/types'

interface LanguageSelectProps {
  label: string
  value: LanguageId | null
  options: readonly LanguageId[]
  onChange: (language: LanguageId) => void
}

export function LanguageSelect({ label, value, options, onChange }: LanguageSelectProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(event) => onChange(event.target.value as LanguageId)}>
        {value === null && (
          <option value="" disabled>
            Elige un idioma
          </option>
        )}
        {options.map((language) => (
          <option key={language} value={language}>
            {LANGUAGE_NAMES[language]}
          </option>
        ))}
      </select>
    </label>
  )
}
