import { Card } from '../../components/Card'
import { formatDuration } from '../../lib/format'
import { CORE_MINUTES, LANGUAGE_NAMES, planBlocks } from '../../lib/plan'
import type { DayRoles } from '../../lib/plan'

interface TodayPlanProps {
  roles: DayRoles | null
  /** Meta de hoy; 0 = descanso. */
  minutes: number
  /** Sin minutos, los de hoy. */
  onStart: (minutes?: number) => void
}

/** La sesión de hoy antes de empezarla. En un día de descanso ofrece la de 60 minutos. */
export function TodayPlan({ roles, minutes, onStart }: TodayPlanProps) {
  const isRestDay = minutes === 0
  const blocks = planBlocks(roles, isRestDay ? CORE_MINUTES : minutes)
  return (
    <Card className="day-card">
      <div className="row">
        <h2>{isRestDay ? 'Hoy es día de descanso' : 'Sesión de hoy'}</h2>
        <span className="tag">{formatDuration(isRestDay ? CORE_MINUTES : minutes)}</span>
      </div>
      {isRestDay && <p className="hint">Si quieres estudiar de todos modos, esta es la sesión:</p>}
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
      <button
        type="button"
        className={isRestDay ? 'button' : 'button button-primary'}
        onClick={() => onStart(isRestDay ? CORE_MINUTES : undefined)}
      >
        {isRestDay ? 'Estudiar de todos modos' : 'Empezar la sesión'}
      </button>
    </Card>
  )
}
