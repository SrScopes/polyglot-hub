import { ChoiceGroup } from '../../components/ChoiceGroup'
import { NameField } from '../../components/NameField'
import { SelectField } from '../../components/SelectField'
import { ADDRESS_NAMES, AGE_NAMES, IDENTITY_NAMES, PRACTICE_NAMES } from '../../lib/profileLabels'
import { withIdentity } from '../../lib/setup'
import { ADDRESS_FORMS, AGE_RANGES, IDENTITIES, PRACTICE_FORMS } from '../../lib/types'
import type { WelcomeAnswers } from '../../lib/welcomeDraft'
import type { StepProps } from './steps'

const MAX_TEXT_LENGTH = 60

export function ProfileStep({ answers, onChange }: StepProps) {
  const set = (change: Partial<WelcomeAnswers>) => onChange({ ...answers, ...change })
  return (
    <>
      <p className="hint">Todo es opcional y lo puedes cambiar después en Ajustes.</p>
      <NameField value={answers.name ?? ''} onChange={(name) => set({ name })} />
      <SelectField
        label="Edad"
        emptyLabel="Sin responder"
        options={AGE_RANGES.map((value) => ({ value, label: AGE_NAMES[value] }))}
        value={answers.ageRange}
        onChange={(ageRange) => set({ ageRange })}
      />
      {answers.ageRange === '<13' && (
        <p className="notice">Te recomendamos usar la app en compañía de una persona adulta. ¡Disfrútala!</p>
      )}
      <ChoiceGroup
        legend="¿Cómo te identificas?"
        value={answers.identity}
        onChange={(identity) => onChange(withIdentity(answers, identity))}
        choices={IDENTITIES.map((value) => ({ value, label: IDENTITY_NAMES[value] }))}
      />
      {answers.identity === 'otro' && (
        <div className="welcome-fields">
          <label className="field">
            <span>Cómo te identificas (opcional)</span>
            <input
              type="text"
              maxLength={MAX_TEXT_LENGTH}
              value={answers.selfDescription}
              onChange={(event) => set({ selfDescription: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Tus pronombres (opcional)</span>
            <input
              type="text"
              maxLength={MAX_TEXT_LENGTH}
              value={answers.pronouns}
              onChange={(event) => set({ pronouns: event.target.value })}
            />
          </label>
        </div>
      )}
      <ChoiceGroup
        legend="¿Cómo quieres que te hable la app?"
        value={answers.address}
        onChange={(address) => set({ address })}
        choices={ADDRESS_FORMS.map((value) => ({
          value,
          label: ADDRESS_NAMES[value].name,
          detail: ADDRESS_NAMES[value].example,
        }))}
      />
      <div>
        <ChoiceGroup
          legend="¿Qué formas gramaticales quieres practicar?"
          inline
          value={answers.practiceForms}
          onChange={(practiceForms) => set({ practiceForms })}
          choices={PRACTICE_FORMS.map((value) => ({ value, label: PRACTICE_NAMES[value] }))}
        />
        <p className="hint">
          Algunos idiomas obligan a elegir. En alemán, por ejemplo: <span lang="de">Ingenieur</span> o{' '}
          <span lang="de">Ingenieurin</span>.
        </p>
      </div>
    </>
  )
}
