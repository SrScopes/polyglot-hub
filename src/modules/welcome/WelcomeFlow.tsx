import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Card } from '../../components/Card'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useAppData, useToday } from '../../lib/hooks'
import { applyAnswers, moveTo, stepProblem, stepsFor, validAnswers } from '../../lib/setup'
import { getStore } from '../../lib/storage'
import { createAnswers, isNewPerson } from '../../lib/welcomeDraft'
import type { WelcomeAnswers, WelcomeDraft, WelcomeStep } from '../../lib/welcomeDraft'
import { STEPS } from './steps'

const pathOf = (step: WelcomeStep) => `/welcome?paso=${step}`

/** La pantalla sale de la dirección, para que el botón Atrás del celular regrese una. */
export function WelcomeFlow({ initial }: { initial: WelcomeDraft }) {
  const data = useAppData()
  const today = useToday()
  const navigate = useNavigate()
  const isFromFlow = useLocation().state === 'bienvenida'
  const param = useSearchParams()[0].get('paso')
  const [draft, setDraft] = useState(initial)
  const [isAligned, setIsAligned] = useState(false)
  const [error, setError] = useState('')
  const [isLeaving, setIsLeaving] = useState(false)
  // No cambia al guardar, mientras se abre el Panel.
  const [isNew] = useState(() => isNewPerson(data))
  const titleRef = useRef<HTMLHeadingElement>(null)

  const { current } = draft
  const steps = stepsFor(current)
  const step = steps.find((candidate) => candidate === param)

  // Abrirla sin responder nada no deja un borrador.
  useEffect(() => {
    if (draft !== initial) getStore().saveDraft(draft)
  }, [draft, initial])

  useEffect(() => {
    if (!isAligned) return
    window.scrollTo(0, 0)
    titleRef.current?.focus()
  }, [isAligned, draft.step])

  // La dirección puede traer una pantalla de otra vez: al abrir manda el borrador y después, la dirección.
  if (!step || (!isAligned && step !== draft.step)) return <Navigate to={pathOf(draft.step)} replace />
  if (!isAligned) setIsAligned(true)
  if (step !== draft.step) {
    setDraft(moveTo(draft, step, today))
    setError('')
  }

  const index = steps.indexOf(step)
  const isLast = step === 'final'
  const { title, Content } = STEPS[step]

  const change = (answers: WelcomeAnswers) => {
    setDraft({ ...draft, current: answers })
    setError('')
  }
  const goNext = (answers: WelcomeAnswers) => {
    change(answers)
    const list = stepsFor(answers)
    void navigate(pathOf(list[list.indexOf(step) + 1] ?? 'final'), { state: 'bienvenida' })
  }
  const goBack = () => {
    if (isFromFlow) void navigate(-1)
    else void navigate(pathOf(steps[index - 1] ?? 'pais'), { replace: true })
  }
  const leave = () => {
    getStore().clearDraft()
    void navigate('/', { replace: true })
  }
  const finish = (answers: WelcomeAnswers) => {
    getStore().update((latest) => applyAnswers(latest, answers, today))
    leave()
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const problem = stepProblem(step, current, today)
    if (problem) setError(problem)
    else if (isLast) finish(current)
    // Dejar el nombre vacío y avanzar es una respuesta: las escenas ya no lo preguntan.
    else goNext(step === 'perfil' ? { ...current, name: current.name ?? '' } : current)
  }
  const quit = () => {
    if (isNew) finish(validAnswers(draft, today))
    else if (JSON.stringify(current) === JSON.stringify(createAnswers(data, today))) leave()
    else setIsLeaving(true)
  }

  return (
    <div className="welcome">
      <header>
        <div className="row">
          <p className="eyebrow">
            Paso {index + 1} de {steps.length}
          </p>
          {!(isLast && isNew) && (
            <button type="button" className="button button-quiet" onClick={quit}>
              {isNew ? 'Omitir lo demás' : 'Salir'}
            </button>
          )}
        </div>
        <progress className="welcome-progress" aria-label="Avance" max={steps.length} value={index + 1} />
        {index === 0 && isNew && <p className="welcome-greeting">Te damos la bienvenida a Polyglot Hub</p>}
        <h1 ref={titleRef} tabIndex={-1}>
          {title}
        </h1>
      </header>
      <form className="welcome-form" onSubmit={submit} noValidate>
        <Card>
          <Content answers={current} data={data} onChange={change} />
        </Card>
        <p className="message message-error" role="alert">
          {error}
        </p>
        <div className="welcome-actions">
          <button type="button" className="button" disabled={index === 0} onClick={goBack}>
            Atrás
          </button>
          {!isLast && (
            <button type="button" className="button" onClick={() => goNext(draft.entry)}>
              Omitir
            </button>
          )}
          <button type="submit" className="button button-primary">
            {isLast ? 'Guardar y entrar' : 'Siguiente'}
          </button>
        </div>
      </form>
      {isLeaving && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          confirmLabel="Salir sin guardar"
          cancelLabel="Seguir aquí"
          danger
          onConfirm={leave}
          onCancel={() => setIsLeaving(false)}
        >
          <p>Se borran las respuestas de esta configuración. Tu perfil y tu plan se quedan como estaban.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
