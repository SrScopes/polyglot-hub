import { ChoiceGroup } from '../../components/ChoiceGroup'
import { formatDuration } from '../../lib/format'
import { useToday } from '../../lib/hooks'
import type { PhasePlan } from '../../lib/phases'
import { describePhase, LANGUAGE_NAMES } from '../../lib/plan'
import { isSamePlan, planOptions, weeklyMinutes } from '../../lib/setup'
import { ROUTE_NAMES } from '../../lib/studyRoutes'
import type { LanguageId } from '../../lib/types'
import { isNewPerson } from '../../lib/welcomeDraft'
import type { StepProps } from './steps'

export function SummaryStep({ answers, data, onChange }: StepProps) {
  const options = planOptions(data, answers, useToday())
  const { routeMain, routeSecondary, planChoice } = answers
  const routes = [routeMain, routeSecondary].flatMap((route) => (route ? [ROUTE_NAMES[route]] : []))
  return (
    <>
      <div>
        <p>Tu meta: {formatDuration(weeklyMinutes(answers) ?? 0)} por semana.</p>
        {routes.length > 0 && (
          <p>
            {routes.length > 1 ? 'Tus rutas' : 'Tu ruta'}: {routes.join(' · ')}.
          </p>
        )}
      </div>
      {!isSamePlan(options) && (
        <ChoiceGroup
          legend="¿Qué plan quieres usar?"
          value={planChoice}
          onChange={(next) => onChange({ ...answers, planChoice: next })}
          choices={[
            {
              value: 'sugerido',
              label: 'Plan sugerido',
              detail: 'Una fase por idioma: cada uno pasa a ser el principal y los anteriores quedan en mantenimiento.',
            },
            {
              value: 'propio',
              label: 'Mi plan',
              detail: isNewPerson(data)
                ? 'Una sola fase, con las prioridades que elegiste.'
                : 'Tus fases de siempre, con los cambios que hiciste aquí.',
            },
          ]}
        />
      )}
      <PhasePreview plan={options[planChoice]} languages={answers.languages} />
      <p className="hint">Puedes cambiar las fases, sus fechas y tus minutos en Ajustes → Plan cuando quieras.</p>
    </>
  )
}

function PhasePreview({ plan, languages }: { plan: PhasePlan; languages: LanguageId[] }) {
  const { phases, activePhaseId } = plan
  const planned = phases.flatMap(({ main, secondary, maintenance }) => [main, secondary, ...maintenance])
  const unplanned = languages.filter((language) => !planned.includes(language))
  return (
    <section className="welcome-section">
      <h2>Así queda</h2>
      <ol className="phase-preview">
        {phases.map((phase) => (
          <li key={phase.id} aria-current={phase.id === activePhaseId ? 'step' : undefined}>
            <strong>{phase.name}</strong>
            {phase.id === activePhaseId && <span className="tag">Fase activa</span>}
            <span className="choice-detail">{describePhase(phase)}</span>
          </li>
        ))}
      </ol>
      {unplanned.length > 0 && (
        <p className="hint">Todavía sin fase: {unplanned.map((language) => LANGUAGE_NAMES[language]).join(', ')}.</p>
      )}
    </section>
  )
}
