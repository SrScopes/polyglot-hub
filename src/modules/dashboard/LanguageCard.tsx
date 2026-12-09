import { Link } from 'react-router'
import { LanguageSymbol } from '../../components/LanguageSymbol'
import { ProgressRing } from '../../components/ProgressRing'
import { formatDuration, formatPercent } from '../../lib/format'
import { FSI_GOALS, LANGUAGE_NAMES, ROLE_NAMES } from '../../lib/plan'
import type { LanguageRole } from '../../lib/plan'
import type { LanguageId } from '../../lib/types'

interface LanguageCardProps {
  language: LanguageId
  role: LanguageRole
  totalMinutes: number
  weekMinutes: number
  goalHours: number | null
}

export function LanguageCard({ language, role, totalMinutes, weekMinutes, goalHours }: LanguageCardProps) {
  const name = LANGUAGE_NAMES[language]
  const ratio = goalHours === null ? null : totalMinutes / (goalHours * 60)
  const goalName = goalHours === FSI_GOALS[language] ? 'referencia FSI' : 'tu meta'
  const goalText = `de ${goalHours?.toLocaleString('es-MX')} h (${goalName})`

  return (
    <li className="card language-card" data-language={language} data-role={role}>
      <div className="language-cover">
        <span className="eyebrow">{ROLE_NAMES[role]}</span>
        <LanguageSymbol language={language} />
      </div>
      <div className="language-body">
        <h3>{name}</h3>
        <div className="language-progress">
          {ratio !== null && (
            <ProgressRing
              ratio={ratio}
              language={language}
              label={`Avance en ${name}`}
              valueText={`${formatPercent(ratio)} ${goalText}`}
            >
              {formatPercent(ratio).replace(/ /g, '')}
            </ProgressRing>
          )}
          <p className="language-total">{formatDuration(totalMinutes)}</p>
        </div>
        <div className="language-notes">
          {ratio === null ? (
            <Link to="/settings" className="text-link" aria-label={`Definir meta de ${name}`}>
              Definir meta
            </Link>
          ) : (
            <p className="hint">{goalText}</p>
          )}
          <p className="hint">Semana: {formatDuration(weekMinutes)}</p>
        </div>
      </div>
    </li>
  )
}
