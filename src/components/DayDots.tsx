import { LANGUAGE_IDS } from '../lib/types'
import type { MinutesByLanguage } from '../lib/types'

/**
 * Un punto por idioma estudiado. Cada idioma ocupa siempre el mismo lugar, para poder
 * distinguirlos sin depender del color. El texto equivalente lo da quien lo usa.
 */
export function DayDots({ minutes }: { minutes: MinutesByLanguage | undefined }) {
  return (
    <span className="day-dots" aria-hidden="true">
      {LANGUAGE_IDS.map((language) => (
        <span key={language} data-language={language} data-filled={Boolean(minutes?.[language])} />
      ))}
    </span>
  )
}
