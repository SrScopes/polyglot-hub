import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { WeekdayMinutesFields } from '../../components/WeekdayMinutesFields'
import { useAppData, useToday } from '../../lib/hooks'
import { applyPlanDraft, createPlanDraft, planDraftProblem } from '../../lib/planDraft'
import type { PlanDraft } from '../../lib/planDraft'
import { getStore } from '../../lib/storage'
import { LanguagePlansCard } from './LanguagePlansCard'
import { PhasesCard } from './PhasesCard'

/** Minutos por día, fases e idiomas. Nada cambia hasta tocar «Guardar plan». */
export function PlanPage() {
  const { plan, activeSession } = useAppData()
  const today = useToday()
  const [draft, setDraft] = useState(() => createPlanDraft(plan))
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  const change = (next: PlanDraft) => {
    setDraft(next)
    setMessage(null)
  }
  const save = (event: FormEvent) => {
    event.preventDefault()
    const problem = planDraftProblem(draft)
    if (problem) {
      setMessage({ text: problem, isError: true })
      return
    }
    getStore().update((data) => ({ ...data, plan: applyPlanDraft(data.plan, draft) }))
    const note = activeSession ? ' La sesión en curso conserva sus bloques; el cambio aplica a la próxima.' : ''
    setMessage({ text: `Plan guardado.${note}`, isError: false })
  }

  return (
    <>
      <PageHeader eyebrow="Ajustes" title="Plan" />
      <p>
        <Link to="/settings" className="text-link">
          ← Volver a Ajustes
        </Link>
      </p>
      <form className="form" onSubmit={save} noValidate>
        <Card title="Minutos por día">
          <WeekdayMinutesFields answers={draft} onChange={change} />
        </Card>
        <PhasesCard draft={draft} today={today} onChange={change} />
        <LanguagePlansCard draft={draft} onChange={change} />
        <p className={message?.isError ? 'message message-error' : 'message'} role="status">
          {message?.text}
        </p>
        <button type="submit" className="button button-primary">
          Guardar plan
        </button>
      </form>
    </>
  )
}
