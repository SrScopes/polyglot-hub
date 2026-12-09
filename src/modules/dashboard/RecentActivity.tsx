import { Card } from '../../components/Card'
import { LanguageSymbol } from '../../components/LanguageSymbol'
import { formatRelativeDate } from '../../lib/dates'
import { formatDuration } from '../../lib/format'
import { ACTIVITY_NAMES, describeMaterial, LANGUAGE_NAMES } from '../../lib/plan'
import { recentEntries } from '../../lib/stats'
import type { DateKey, StudyEntry } from '../../lib/types'

const VISIBLE_COUNT = 5

interface RecentActivityProps {
  entries: StudyEntry[]
  today: DateKey
}

export function RecentActivity({ entries, today }: RecentActivityProps) {
  const recent = recentEntries(entries, VISIBLE_COUNT)
  return (
    <Card title="Actividad reciente" smallTitle className="recent">
      {recent.length === 0 ? (
        <p className="hint">Aquí aparecerá cada bloque que termines.</p>
      ) : (
        <ul className="recent-list">
          {recent.map((entry) => (
            <li key={entry.id}>
              <span className="language-tile" data-language={entry.language}>
                <LanguageSymbol language={entry.language} />
              </span>
              <span className="recent-text">
                <strong>{entry.material ? describeMaterial(entry.material) : ACTIVITY_NAMES[entry.activity]}</strong>
                <span className="hint">
                  {LANGUAGE_NAMES[entry.language]} · {formatRelativeDate(entry.date, today)}
                </span>
              </span>
              <span className="recent-minutes">{formatDuration(entry.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
