import { useState } from 'react'
import { addMonths, formatDate, formatMonth, monthOf, monthWeeks } from '../lib/dates'
import { describeMinutes, formatDuration } from '../lib/format'
import { minutesByDay, sumMinutes } from '../lib/stats'
import { LANGUAGE_IDS } from '../lib/types'
import type { DateKey, MinutesByLanguage, MonthKey, StudyEntry } from '../lib/types'
import { DayDots } from './DayDots'
import { LanguageLabel } from './LanguageLabel'

const WEEKDAYS = [
  ['Lu', 'lunes'],
  ['Ma', 'martes'],
  ['Mi', 'miércoles'],
  ['Ju', 'jueves'],
  ['Vi', 'viernes'],
  ['Sá', 'sábado'],
  ['Do', 'domingo'],
] as const

interface MonthCalendarProps {
  entries: StudyEntry[]
  today: DateKey
}

export function MonthCalendar({ entries, today }: MonthCalendarProps) {
  /** null = mes actual, para que avance solo si la app queda abierta. */
  const [chosenMonth, setChosenMonth] = useState<MonthKey | null>(null)
  const [selectedDay, setSelectedDay] = useState<DateKey | null>(null)

  const currentMonth = monthOf(today)
  const month = chosenMonth ?? currentMonth
  const days = minutesByDay(entries)
  const monthMinutes = sumMinutes(entries.filter((entry) => monthOf(entry.date) === month))
  const selectedMinutes = selectedDay ? days.get(selectedDay) : undefined

  const changeMonth = (count: number) => {
    const next = addMonths(month, count)
    setChosenMonth(next === currentMonth ? null : next)
    setSelectedDay(null)
  }

  return (
    <section className="card calendar" aria-label="Calendario de estudio">
      <div className="calendar-header">
        <button type="button" className="icon-button" aria-label="Mes anterior" onClick={() => changeMonth(-1)}>
          <span aria-hidden="true">‹</span>
        </button>
        <h2 className="card-title" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Mes siguiente"
          disabled={month >= currentMonth}
          onClick={() => changeMonth(1)}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <table className="calendar-grid">
        <thead>
          <tr>
            {WEEKDAYS.map(([short, full]) => (
              <th key={short} scope="col" abbr={full}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => (
                <td key={dayIndex}>
                  {day && (
                    <CalendarDay
                      day={day}
                      today={today}
                      minutes={days.get(day)}
                      isSelected={day === selectedDay}
                      onSelect={() => setSelectedDay(day === selectedDay ? null : day)}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="calendar-legend">
        {LANGUAGE_IDS.map((language) => (
          <li key={language}>
            <LanguageLabel language={language} />
          </li>
        ))}
      </ul>

      <div className="calendar-detail" role="status">
        {selectedDay && selectedMinutes ? (
          <>
            <p className="eyebrow">{formatDate(selectedDay)}</p>
            <ul>
              {LANGUAGE_IDS.filter((language) => selectedMinutes[language] > 0).map((language) => (
                <li key={language} className="row">
                  <LanguageLabel language={language} />
                  <span>{formatDuration(selectedMinutes[language])}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="hint">
            {monthMinutes > 0
              ? `${formatDuration(monthMinutes)} en el mes. Elige un día con puntos para ver su detalle.`
              : 'Sin registros en este mes.'}
          </p>
        )}
      </div>
    </section>
  )
}

interface CalendarDayProps {
  day: DateKey
  today: DateKey
  minutes: MinutesByLanguage | undefined
  isSelected: boolean
  onSelect: () => void
}

/** Solo los días con registros son botones: los demás no tienen nada que mostrar. */
function CalendarDay({ day, today, minutes, isSelected, onSelect }: CalendarDayProps) {
  const shared = {
    className: 'calendar-day',
    'data-future': day > today,
    'aria-current': day === today ? ('date' as const) : undefined,
  }
  const number = Number(day.slice(-2))
  if (!minutes) return <span {...shared}>{number}</span>
  return (
    <button
      type="button"
      {...shared}
      aria-pressed={isSelected}
      aria-label={`${formatDate(day)}: ${describeMinutes(minutes)}`}
      onClick={onSelect}
    >
      {number}
      <DayDots minutes={minutes} />
    </button>
  )
}
