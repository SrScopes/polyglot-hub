import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { PageHeader } from '../../components/PageHeader'
import { countErrorHistory } from '../../lib/errorLog'
import { useAppData, useToday } from '../../lib/hooks'
import { currentPhase, describePhase } from '../../lib/plan'
import { setName } from '../../lib/profile'
import { getStore } from '../../lib/storage'
import type { Settings, Theme } from '../../lib/types'
import { CardLimitsForm } from './CardLimitsForm'
import { DataCard } from './DataCard'
import { NameForm } from './NameForm'

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsPage() {
  const { settings, profile, plan, errorLog, errorSummary } = useAppData()
  const phase = currentPhase(plan, useToday())
  const errorCount = countErrorHistory({ errorLog, errorSummary }).total
  const save = (change: Partial<Settings>) =>
    getStore().update((data) => ({ ...data, settings: { ...data.settings, ...change } }))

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
      <Card title="Plan">
        <p>
          <strong>{phase.name}</strong>
          <span className="choice-detail">{describePhase(phase)}</span>
        </p>
        <p className="hint">Minutos por día, fases, idiomas en pausa y metas.</p>
        <div className="actions">
          <Link to="/settings/plan" className="button">
            Editar el plan
          </Link>
        </div>
      </Card>
      <Card title="Mis errores">
        <p className="hint">
          {errorCount === 0
            ? 'Todavía no hay errores guardados.'
            : `${errorCount === 1 ? '1 error guardado' : `${errorCount} errores guardados`}, por tipo y por idioma.`}
        </p>
        <div className="actions">
          <Link to="/settings/errors" className="button">
            Ver mis errores
          </Link>
        </div>
      </Card>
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
