import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card } from '../../components/Card'
import { FSI_GOALS, LANGUAGE_NAMES } from '../../lib/plan'
import { isValidGoal, MAX_GOAL_HOURS } from '../../lib/schema'
import { LANGUAGE_IDS } from '../../lib/types'
import type { Goals, LanguageId } from '../../lib/types'

interface GoalsFormProps {
  goals: Goals
  onSave: (goals: Goals) => void
}

const toText = (goal: number | null) => (goal === null ? '' : String(goal))

export function GoalsForm({ goals, onSave }: GoalsFormProps) {
  const [drafts, setDrafts] = useState<Partial<Record<LanguageId, string>>>({})
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const textOf = (language: LanguageId) => drafts[language] ?? toText(goals[language])

  const save = (event: FormEvent) => {
    event.preventDefault()
    const next: Goals = { ...goals }
    for (const language of LANGUAGE_IDS) {
      const text = textOf(language).trim()
      const goal = text === '' ? null : Number(text)
      if (goal !== null && !isValidGoal(goal)) {
        const text = `${LANGUAGE_NAMES[language]}: escribe horas enteras, de 1 a ${MAX_GOAL_HOURS}, o deja el campo vacío.`
        setMessage({ text, isError: true })
        return
      }
      next[language] = goal
    }
    onSave(next)
    setDrafts({})
    setMessage({ text: 'Metas guardadas.', isError: false })
  }

  return (
    <Card title="Metas de horas">
      <p className="hint">
        Las horas del FSI son una referencia de clases para nivel profesional, no una promesa. Deja vacío para no usar
        meta.
      </p>
      <form className="form" onSubmit={save} noValidate>
        {LANGUAGE_IDS.map((language) => (
          <label key={language} className="field">
            <span>
              {LANGUAGE_NAMES[language]}
              {FSI_GOALS[language] !== null && <span className="hint"> · referencia FSI: {FSI_GOALS[language]} h</span>}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GOAL_HOURS}
              placeholder="Sin meta"
              value={textOf(language)}
              onChange={(event) => {
                setDrafts({ ...drafts, [language]: event.target.value })
                setMessage(null)
              }}
            />
          </label>
        ))}
        <button type="submit" className="button button-primary">
          Guardar metas
        </button>
      </form>
      <p className={message?.isError ? 'message message-error' : 'message'} role="status">
        {message?.text}
      </p>
    </Card>
  )
}
