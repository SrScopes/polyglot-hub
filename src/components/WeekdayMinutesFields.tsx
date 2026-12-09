import { MAX_ENTRY_MINUTES } from '../lib/checks'
import { formatDuration } from '../lib/format'
import { MINUTES_GROUPS, weeklyMinutes, withPattern } from '../lib/setup'
import type { MinutesAnswers } from '../lib/setup'
import { MINUTES_PATTERNS } from '../lib/welcomeDraft'
import type { MinutesPattern } from '../lib/welcomeDraft'
import { ChoiceGroup } from './ChoiceGroup'

const PATTERN_NAMES: Record<MinutesPattern, string> = {
  igual: 'Igual todos los días',
  'fin-de-semana': 'Fines de semana distinto',
  'por-dia': 'Cada día distinto',
}

/** Un nombre por campo, en el orden de MINUTES_GROUPS. */
const GROUP_NAMES: Record<MinutesPattern, string[]> = {
  igual: ['Minutos al día'],
  'fin-de-semana': ['Lunes a viernes', 'Sábado y domingo'],
  'por-dia': ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
}

interface WeekdayMinutesFieldsProps<T extends MinutesAnswers> {
  answers: T
  onChange: (answers: T) => void
}

/** Minutos de lunes a domingo, con atajos para agrupar días. Lo usan la bienvenida y Ajustes → Plan. */
export function WeekdayMinutesFields<T extends MinutesAnswers>({ answers, onChange }: WeekdayMinutesFieldsProps<T>) {
  const { minutesPattern: pattern, minutes } = answers
  const total = weeklyMinutes(answers)
  return (
    <>
      <p className="hint">
        Son los minutos en total de cada día, entre todos tus idiomas. Escribe 0 en los días de descanso.
      </p>
      <ChoiceGroup
        legend="Cómo repartes la semana"
        hideLegend
        value={pattern}
        onChange={(next) => onChange(withPattern(answers, next))}
        choices={MINUTES_PATTERNS.map((value) => ({ value, label: PATTERN_NAMES[value] }))}
      />
      <div className="welcome-fields">
        {MINUTES_GROUPS[pattern].map((days, index) => (
          <label key={GROUP_NAMES[pattern][index]} className="field">
            <span>{GROUP_NAMES[pattern][index]}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_ENTRY_MINUTES}
              value={minutes[days[0] ?? 0]}
              onChange={(event) =>
                onChange({
                  ...answers,
                  minutes: minutes.map((text, day) => (days.includes(day) ? event.target.value : text)),
                })
              }
            />
          </label>
        ))}
      </div>
      {total !== null && <p>Total: {formatDuration(total)} por semana.</p>}
    </>
  )
}
