import { Card } from '../../components/Card'
import { formatDuration } from '../../lib/format'
import { DAY_TYPE_NAMES, LANGUAGE_NAMES, planBlocks } from '../../lib/plan'
import { DAY_TYPES } from '../../lib/types'
import type { DayType, PhaseId } from '../../lib/types'

interface DayPickerProps {
  phase: PhaseId
  onPick: (dayType: DayType) => void
}

export function DayPicker({ phase, onPick }: DayPickerProps) {
  return (
    <div className="grid">
      {DAY_TYPES.map((dayType) => {
        const blocks = planBlocks(phase, dayType)
        const total = blocks.reduce((sum, block) => sum + block.plannedMinutes, 0)
        return (
          <Card key={dayType} className="day-card">
            <div className="row">
              <h2>{DAY_TYPE_NAMES[dayType]}</h2>
              <span className="tag">{formatDuration(total)}</span>
            </div>
            <ul className="day-blocks">
              {blocks.map((block) => (
                <li key={block.title} className="row">
                  <span>
                    {block.title}
                    <span className="choice-detail">
                      {block.language ? LANGUAGE_NAMES[block.language] : 'Eliges el idioma'}
                    </span>
                  </span>
                  <span className="hint">{block.plannedMinutes} min</span>
                </li>
              ))}
            </ul>
            <button type="button" className="button button-primary" onClick={() => onPick(dayType)}>
              Empezar {DAY_TYPE_NAMES[dayType].toLowerCase()}
            </button>
          </Card>
        )
      })}
    </div>
  )
}
