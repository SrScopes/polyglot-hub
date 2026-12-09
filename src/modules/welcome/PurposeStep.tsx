import { CheckGroup } from '../../components/CheckGroup'
import { SelectField } from '../../components/SelectField'
import { withPurposes } from '../../lib/setup'
import { PURPOSE_IDS, PURPOSES, ROUTE_IDS, ROUTE_NAMES } from '../../lib/studyRoutes'
import { ProfessionPicker } from './ProfessionPicker'
import type { StepProps } from './steps'

const MAX_TEXT_LENGTH = 100
const ROUTE_OPTIONS = ROUTE_IDS.map((value) => ({ value, label: ROUTE_NAMES[value] }))

export function PurposeStep({ answers, onChange }: StepProps) {
  const { purposes, routeMain, routeSecondary } = answers
  return (
    <>
      <CheckGroup
        legend="Puedes elegir varias opciones"
        choices={PURPOSE_IDS.map((value) => ({ value, label: PURPOSES[value].name }))}
        values={purposes}
        onChange={(next) => onChange(withPurposes(answers, { purposes: next }))}
      />
      {purposes.includes('otro') && (
        <label className="field">
          <span>¿Cuál otro? (opcional)</span>
          <input
            type="text"
            maxLength={MAX_TEXT_LENGTH}
            value={answers.purposeOther}
            onChange={(event) => onChange({ ...answers, purposeOther: event.target.value })}
          />
        </label>
      )}
      {purposes.includes('trabajo') && (
        <ProfessionPicker
          value={answers.profession}
          onChange={(profession) => onChange(withPurposes(answers, { profession }))}
        />
      )}
      {(purposes.length > 0 || routeMain) && (
        <section className="welcome-section">
          <h2>Tu ruta</h2>
          <p className="hint">
            Es el tema de las escenas que verás primero. Esta es una propuesta: cámbiala si prefieres otra.
          </p>
          <div className="welcome-fields">
            <SelectField
              label="Ruta principal"
              emptyLabel="Ninguna"
              options={ROUTE_OPTIONS}
              value={routeMain}
              onChange={(next) =>
                onChange({
                  ...answers,
                  routeMain: next,
                  routeSecondary: next === null || next === routeSecondary ? null : routeSecondary,
                })
              }
            />
            {/* Lo general ya va después de las dos rutas. */}
            <SelectField
              label="Ruta secundaria (opcional)"
              emptyLabel="Ninguna"
              options={ROUTE_OPTIONS.filter(({ value }) => value !== routeMain && value !== 'general')}
              value={routeSecondary}
              disabled={routeMain === null}
              onChange={(next) => onChange({ ...answers, routeSecondary: next })}
            />
          </div>
        </section>
      )}
    </>
  )
}
