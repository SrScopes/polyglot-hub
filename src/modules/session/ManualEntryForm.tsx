import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card } from '../../components/Card'
import { LanguageSelect } from '../../components/LanguageSelect'
import { formatDate, isDateKey } from '../../lib/dates'
import { formatDuration } from '../../lib/format'
import { useToday } from '../../lib/hooks'
import { ACTIVITY_NAMES, LANGUAGE_NAMES } from '../../lib/plan'
import { isValidMinutes, MAX_ENTRY_MINUTES } from '../../lib/schema'
import { addManualEntry } from '../../lib/session'
import { getStore } from '../../lib/storage'
import { ACTIVITY_IDS, LANGUAGE_IDS } from '../../lib/types'
import type { ActivityId, DateKey, LanguageId } from '../../lib/types'

export function ManualEntryForm({ defaultLanguage }: { defaultLanguage: LanguageId }) {
  const today = useToday()
  const [language, setLanguage] = useState(defaultLanguage)
  const [activity, setActivity] = useState<ActivityId>('study')
  /** null = hoy, para que siga siendo hoy si pasa la medianoche. */
  const [chosenDate, setChosenDate] = useState<DateKey | null>(null)
  const [minutesText, setMinutesText] = useState('')
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const date = chosenDate ?? today

  const save = (event: FormEvent) => {
    event.preventDefault()
    const minutes = Number(minutesText)
    if (!isValidMinutes(minutes)) {
      setMessage({ text: `Escribe minutos enteros, de 1 a ${MAX_ENTRY_MINUTES}.`, isError: true })
      return
    }
    if (!isDateKey(date) || date > today) {
      setMessage({ text: 'Elige una fecha válida que no sea futura.', isError: true })
      return
    }
    getStore().update((data) => addManualEntry(data, { date, language, minutes, activity }, Date.now()))
    setMinutesText('')
    setMessage({
      text: `Registrado: ${formatDuration(minutes)} de ${LANGUAGE_NAMES[language].toLowerCase()}, ${formatDate(date)}.`,
      isError: false,
    })
  }

  return (
    <Card title="Registro manual">
      <form className="form" onSubmit={save} noValidate>
        <LanguageSelect label="Idioma" value={language} options={LANGUAGE_IDS} onChange={setLanguage} />
        <label className="field">
          <span>Actividad</span>
          <select value={activity} onChange={(event) => setActivity(event.target.value as ActivityId)}>
            {ACTIVITY_IDS.map((id) => (
              <option key={id} value={id}>
                {ACTIVITY_NAMES[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Fecha</span>
          <input type="date" value={date} max={today} onChange={(event) => setChosenDate(event.target.value)} />
        </label>
        <label className="field">
          <span>Minutos</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ENTRY_MINUTES}
            placeholder="Ej. 25"
            value={minutesText}
            onChange={(event) => setMinutesText(event.target.value)}
          />
        </label>
        <button type="submit" className="button button-primary">
          Registrar minutos
        </button>
      </form>
      <p className={message?.isError ? 'message message-error' : 'message'} role="status">
        {message?.text}
      </p>
    </Card>
  )
}
