import { LanguageLabel } from '../../components/LanguageLabel'
import { SelectField } from '../../components/SelectField'
import { assignRole } from '../../lib/phases'
import { ROLE_NAMES } from '../../lib/plan'
import type { LanguageRole } from '../../lib/plan'
import { withLanguageAnswers } from '../../lib/setup'
import { LEVEL_OPTIONS } from './options'
import type { StepProps } from './steps'

const ROLE_OPTIONS = (Object.keys(ROLE_NAMES) as LanguageRole[]).map((value) => ({ value, label: ROLE_NAMES[value] }))

export function PlanStep({ answers, onChange }: StepProps) {
  const { languages, roles, byLanguage } = answers
  const hasSeveral = languages.length > 1
  return (
    <>
      <p className="hint">
        {hasSeveral && 'El principal recibe más tiempo. Para cambiarlo, elige «Principal» en otro idioma. '}
        Sin fecha de inicio, el idioma empieza desde ahora.
      </p>
      {languages.map((language) => {
        const { startDate, targetDate, targetLevel } = byLanguage[language]
        return (
          <section key={language} className="welcome-section">
            <h2>
              <LanguageLabel language={language} />
            </h2>
            <div className="welcome-fields">
              {hasSeveral && (
                <SelectField
                  label="Prioridad"
                  options={ROLE_OPTIONS}
                  value={roles[language]}
                  disabled={roles[language] === 'main'}
                  onChange={(role) => role && onChange({ ...answers, roles: assignRole(roles, language, role) })}
                />
              )}
              <label className="field">
                <span>Inicio (opcional)</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) =>
                    onChange(withLanguageAnswers(answers, language, { startDate: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Fecha meta (opcional)</span>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(event) =>
                    onChange(withLanguageAnswers(answers, language, { targetDate: event.target.value }))
                  }
                />
              </label>
              <SelectField
                label="Nivel meta (opcional)"
                emptyLabel="Sin meta"
                options={LEVEL_OPTIONS}
                value={targetLevel}
                onChange={(next) => onChange(withLanguageAnswers(answers, language, { targetLevel: next }))}
              />
            </div>
          </section>
        )
      })}
    </>
  )
}
