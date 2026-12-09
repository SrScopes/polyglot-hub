import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { currentPhase, describePhase, goalsOf, withGoals } from '../../lib/plan'
import { setName } from '../../lib/profile'
import { getStore } from '../../lib/storage'
import type { Settings, StudyPlan, Theme } from '../../lib/types'
import { CardLimitsForm } from './CardLimitsForm'
import { DataCard } from './DataCard'
import { GoalsForm } from './GoalsForm'
import { NameForm } from './NameForm'

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsPage() {
  const { settings, profile, plan, activeSession } = useAppData()
  const save = (change: Partial<Settings>) =>
    getStore().update((data) => ({ ...data, settings: { ...data.settings, ...change } }))
  const savePlan = (change: (current: StudyPlan) => StudyPlan) =>
    getStore().update((data) => ({ ...data, plan: change(data.plan) }))

  return (
    <>
      <PageHeader eyebrow="Perfil, fase, metas y respaldo" title="Ajustes" />
      <NameForm userName={profile.name} onSave={(name) => getStore().update((data) => setName(data, name))} />
      <Card title="Perfil y plan">
        <p className="hint">
          Repasa tus respuestas sobre ti, tus idiomas y tu tiempo. Nada cambia hasta que guardes al final.
        </p>
        <div className="actions">
          <Link to="/welcome" className="button">
            Repetir la configuración inicial
          </Link>
        </div>
      </Card>
      <Card title="Fase activa">
        <ChoiceGroup
          legend="Fase activa"
          hideLegend
          value={currentPhase(plan).id}
          onChange={(activePhaseId) => savePlan((current) => ({ ...current, activePhaseId }))}
          choices={plan.phases.map((phase) => ({ value: phase.id, label: phase.name, detail: describePhase(phase) }))}
        />
        {activeSession && <p className="hint">La sesión en curso conserva sus bloques; el cambio aplica a la próxima.</p>}
      </Card>
      <GoalsForm goals={goalsOf(plan)} onSave={(goals) => savePlan((current) => withGoals(current, goals))} />
      <CardLimitsForm limits={settings.cards} onSave={(cards) => save({ cards })} />
      <Card title="Tema">
        <ChoiceGroup
          legend="Tema"
          hideLegend
          inline
          value={settings.theme}
          onChange={(theme) => save({ theme })}
          choices={THEME_CHOICES}
        />
      </Card>
      <Card title="Voces y micrófono">
        <p className="hint">Elige la voz de cada idioma y prueba si la app entiende la tuya.</p>
        <div className="actions">
          <Link to="/settings/voices" className="button">
            Probar voces y micrófono
          </Link>
        </div>
      </Card>
      <DataCard />
    </>
  )
}
