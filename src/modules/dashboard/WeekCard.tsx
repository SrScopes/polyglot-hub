import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { DayDots } from '../../components/DayDots'
import { formatDate, weekDays } from '../../lib/dates'
import { describeMinutes, formatDuration } from '../../lib/format'
import { minutesByDay, sumMinutes } from '../../lib/stats'
import type { DateKey, StudyEntry } from '../../lib/types'

const INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

interface WeekCardProps {
  weekEntries: StudyEntry[]
  today: DateKey
}

export function WeekCard({ weekEntries, today }: WeekCardProps) {
  const days = minutesByDay(weekEntries)
  return (
    <Card title="Esta semana" smallTitle className="stat week">
      <p className="stat-value">{formatDuration(sumMinutes(weekEntries))}</p>
      <p className="hint week-note">De lunes a domingo.</p>
      <ol className="week-strip">
        {weekDays(today).map((day, index) => {
          const minutes = days.get(day)
          return (
            <li key={day} aria-current={day === today ? 'date' : undefined}>
              <span className="visually-hidden">
                {formatDate(day)}: {minutes ? describeMinutes(minutes) : 'sin registros'}
              </span>
              <span className="eyebrow" aria-hidden="true">
                {INITIALS[index]}
              </span>
              <span className="week-number" aria-hidden="true">
                {Number(day.slice(-2))}
              </span>
              <DayDots minutes={minutes} />
            </li>
          )
        })}
      </ol>
      {/* En el celular, el calendario no está en la barra. */}
      <Link to="/calendar" className="text-link week-link">
        Ver calendario
      </Link>
    </Card>
  )
}
