import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES, PHASES } from '../../lib/plan'
import { getStore } from '../../lib/storage'
import { PHASE_IDS } from '../../lib/types'
import type { PhaseId, Settings, Theme } from '../../lib/types'
import { CardLimitsForm } from './CardLimitsForm'
import { DataCard } from './DataCard'
import { GoalsForm } from './GoalsForm'
import { NameForm } from './NameForm'

function describePhase(phaseId: PhaseId): string {
  const { main, secondary, maintenance } = PHASES[phaseId]
  const parts = [`Principal: ${LANGUAGE_NAMES[main]}`]
  if (secondary) parts.push(`Secundario: ${LANGUAGE_NAMES[secondary]}`)
  if (maintenance.length > 0) {
    parts.push(`Mantenimiento: ${maintenance.map((language) => LANGUAGE_NAMES[language]).join(', ')}`)
  }
  return parts.join(' · ')
}

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsPage() {
  const { settings, activeSession } = useAppData()
  const save = (change: Partial<Settings>) =>
    getStore().update((data) => ({ ...data, settings: { ...data.settings, ...change } }))

  return (
    <>
      <PageHeader eyebrow="Nombre, fase, metas y respaldo" title="Ajustes" />
      <NameForm userName={settings.userName} onSave={(userName) => save({ userName })} />
      <Card title="Fase activa">
        <ChoiceGroup
          legend="Fase activa"
          hideLegend
          value={settings.phase}
          onChange={(phase) => save({ phase })}
          choices={PHASE_IDS.map((id) => ({ value: id, label: `Fase ${id}`, detail: describePhase(id) }))}
        />
        {activeSession && <p className="hint">La sesión en curso conserva sus bloques; el cambio aplica a la próxima.</p>}
      </Card>
      <GoalsForm goals={settings.goals} onSave={(goals) => save({ goals })} />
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
