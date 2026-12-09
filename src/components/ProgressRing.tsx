import type { CSSProperties, ReactNode } from 'react'
import type { LanguageId } from '../lib/types'

interface ProgressRingProps {
  /** Avance de 0 a 1; lo que pase de 1 se muestra como anillo completo. */
  ratio: number
  language: LanguageId
  label: string
  valueText: string
  children: ReactNode
}

export function ProgressRing({ ratio, language, label, valueText, children }: ProgressRingProps) {
  const percent = Math.min(1, Math.max(0, ratio)) * 100
  // Un avance mínimo visible: con metas de cientos de horas, los primeros días no llegan al 1 %.
  const arc = percent > 0 ? Math.max(percent, 1.5) : 0
  return (
    <div
      className="ring"
      data-language={language}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.floor(percent)}
      aria-valuetext={valueText}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ring-track" cx="50" cy="50" r="44" />
        {arc > 0 && (
          <circle
            className="ring-value"
            cx="50"
            cy="50"
            r="44"
            pathLength="100"
            style={{ '--arc': arc } as CSSProperties}
          />
        )}
      </svg>
      <span className="ring-text" aria-hidden="true">
        {children}
      </span>
    </div>
  )
}
