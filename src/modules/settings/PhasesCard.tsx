import { Card } from '../../components/Card'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { SelectField } from '../../components/SelectField'
import { assignRole, phaseRoles, withPhaseRoles } from '../../lib/phases'
import { currentPhase, describePhase, LANGUAGE_NAMES, phaseCoversDate } from '../../lib/plan'
import type { LanguageRole } from '../../lib/plan'
import { addPhase, draftLanguages, draftPhases, removePhase, withPhase } from '../../lib/planDraft'
import type { PhaseDraft, PlanDraft } from '../../lib/planDraft'
import { LANGUAGE_IDS } from '../../lib/types'
import type { DateKey } from '../../lib/types'

/** En una fase, «más adelante» quiere decir que el idioma no entra en ella. */
const PHASE_ROLE_NAMES: Record<LanguageRole, string> = {
  main: 'Principal',
  secondary: 'Secundario',
  maintenance: 'Mantenimiento',
  later: 'Fuera de esta fase',
}
const ROLE_OPTIONS = (Object.keys(PHASE_ROLE_NAMES) as LanguageRole[]).map((value) => ({
  value,
  label: PHASE_ROLE_NAMES[value],
}))

interface PhasesCardProps {
  draft: PlanDraft
  today: DateKey
  onChange: (draft: PlanDraft) => void
}

export function PhasesCard({ draft, today, onChange }: PhasesCardProps) {
  const governing = currentPhase({ phases: draftPhases(draft), activePhaseId: draft.activePhaseId }, today)
  const isByDates = phaseCoversDate(governing, today)
  return (
    <Card title="Fases">
      <p className="hint">
        Las fechas son opcionales. Una fase con fechas manda en esos días; los demás días manda la que elijas a mano.
      </p>
      {draft.phases.map((phase) => (
        <PhaseFields
          key={phase.id}
          phase={phase}
          draft={draft}
          isCurrent={phase.id === governing.id}
          onChange={onChange}
        />
      ))}
      <div className="actions">
        <button type="button" className="button" onClick={() => onChange(addPhase(draft))}>
          Agregar fase
        </button>
      </div>
      <ChoiceGroup
        legend="Fase elegida a mano"
        value={draft.activePhaseId}
        onChange={(activePhaseId) => onChange({ ...draft, activePhaseId })}
        choices={draft.phases.map((phase) => ({
          value: phase.id,
          label: phase.name.trim() || 'Fase sin nombre',
          detail: describePhase(phase),
        }))}
      />
      {isByDates && (
        <p className="hint">
          Hoy manda «{governing.name}» por sus fechas. La elegida a mano vuelve a mandar cuando ninguna fecha cubra el
          día.
        </p>
      )}
    </Card>
  )
}

interface PhaseFieldsProps {
  phase: PhaseDraft
  draft: PlanDraft
  isCurrent: boolean
  onChange: (draft: PlanDraft) => void
}

function PhaseFields({ phase, draft, isCurrent, onChange }: PhaseFieldsProps) {
  const roles = phaseRoles(phase)
  // Los idiomas que se estudian, más los que la fase ya tenía aunque ya no se estudien, para poder quitarlos.
  const chosen = draftLanguages(draft)
  const languages = LANGUAGE_IDS.filter((id) => chosen.includes(id) || roles[id] !== 'later')
  const change = (fields: Partial<PhaseDraft>) => onChange(withPhase(draft, phase.id, fields))
  return (
    <section className="welcome-section" aria-label={phase.name.trim() || 'Fase sin nombre'}>
      <div className="row">
        <h3>{phase.name.trim() || 'Fase sin nombre'}</h3>
        {isCurrent && <span className="tag">Vigente hoy</span>}
      </div>
      <div className="welcome-fields">
        <label className="field">
          <span>Nombre</span>
          <input type="text" value={phase.name} onChange={(event) => change({ name: event.target.value })} />
        </label>
        <label className="field">
          <span>Inicio (opcional)</span>
          <input type="date" value={phase.start} onChange={(event) => change({ start: event.target.value })} />
        </label>
        <label className="field">
          <span>Fin (opcional)</span>
          <input type="date" value={phase.end} onChange={(event) => change({ end: event.target.value })} />
        </label>
        {languages.map((language) => (
          <SelectField
            key={language}
            label={LANGUAGE_NAMES[language]}
            options={ROLE_OPTIONS}
            value={roles[language]}
            // El principal solo cambia al elegir «Principal» en otro idioma.
            disabled={roles[language] === 'main'}
            onChange={(role) => role && change(withPhaseRoles(phase, assignRole(roles, language, role)))}
          />
        ))}
      </div>
      <div className="actions">
        <button
          type="button"
          className="button button-quiet"
          disabled={draft.phases.length === 1}
          onClick={() => onChange(removePhase(draft, phase.id))}
        >
          Borrar esta fase
        </button>
      </div>
    </section>
  )
}
