import { Card } from '../../components/Card'
import { LanguageLabel } from '../../components/LanguageLabel'
import { SelectField } from '../../components/SelectField'
import { MAX_GOAL_HOURS } from '../../lib/checks'
import { FSI_GOALS } from '../../lib/plan'
import { withLanguage } from '../../lib/planDraft'
import type { LanguageDraft, PlanDraft } from '../../lib/planDraft'
import { LANGUAGE_IDS } from '../../lib/types'
import type { LanguageId, LanguageStatus } from '../../lib/types'
import { LEVEL_OPTIONS } from '../welcome/options'

const STATUS_OPTIONS: { value: LanguageStatus; label: string }[] = [
  { value: 'activo', label: 'Lo estudio' },
  { value: 'en-pausa', label: 'En pausa' },
  { value: 'inactivo', label: 'No lo estudio' },
]

interface LanguagePlansCardProps {
  draft: PlanDraft
  onChange: (draft: PlanDraft) => void
}

export function LanguagePlansCard({ draft, onChange }: LanguagePlansCardProps) {
  return (
    <Card title="Idiomas">
      <p className="hint">
        Un idioma en pausa o con inicio en el futuro no entra en la sesión, pero conserva su progreso. Las horas del FSI
        son una referencia de clases para nivel profesional, no una promesa.
      </p>
      {LANGUAGE_IDS.map((language) => (
        <LanguageFields
          key={language}
          language={language}
          values={draft.languages[language]}
          onChange={(change) => onChange(withLanguage(draft, language, change))}
        />
      ))}
    </Card>
  )
}

interface LanguageFieldsProps {
  language: LanguageId
  values: LanguageDraft
  onChange: (change: Partial<LanguageDraft>) => void
}

function LanguageFields({ language, values, onChange }: LanguageFieldsProps) {
  const { status, currentLevel, startDate, targetDate, targetLevel, goalHours } = values
  const fsi = FSI_GOALS[language]
  return (
    <section className="welcome-section">
      <h3>
        <LanguageLabel language={language} />
      </h3>
      <div className="welcome-fields">
        <SelectField
          label="Estado"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(next) => next && onChange({ status: next })}
        />
        {/* Sin estudiarlo, lo demás no hace falta: se conserva y vuelve a aparecer al activarlo. */}
        {status !== 'inactivo' && (
          <>
            <SelectField
              label="Nivel actual (provisional)"
              emptyLabel="Sin indicar"
              options={LEVEL_OPTIONS}
              value={currentLevel}
              onChange={(next) => onChange({ currentLevel: next })}
            />
            <label className="field">
              <span>Inicio (opcional)</span>
              <input type="date" value={startDate} onChange={(event) => onChange({ startDate: event.target.value })} />
            </label>
            <label className="field">
              <span>Fecha meta (opcional)</span>
              <input type="date" value={targetDate} onChange={(event) => onChange({ targetDate: event.target.value })} />
            </label>
            <SelectField
              label="Nivel meta (opcional)"
              emptyLabel="Sin meta"
              options={LEVEL_OPTIONS}
              value={targetLevel}
              onChange={(next) => onChange({ targetLevel: next })}
            />
            <label className="field">
              <span>
                Horas meta (opcional){fsi !== null && <span className="hint"> · referencia FSI: {fsi} h</span>}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_GOAL_HOURS}
                placeholder="Sin meta"
                value={goalHours}
                onChange={(event) => onChange({ goalHours: event.target.value })}
              />
            </label>
          </>
        )}
      </div>
    </section>
  )
}
