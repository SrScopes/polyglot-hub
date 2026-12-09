import { ChoiceGroup } from '../../components/ChoiceGroup'
import { LanguageLabel } from '../../components/LanguageLabel'
import { SelectField } from '../../components/SelectField'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { withLanguageAnswers } from '../../lib/setup'
import { LEVEL_OPTIONS } from './options'
import type { StepProps } from './steps'

export function ExperienceStep({ answers, onChange }: StepProps) {
  return answers.languages.map((language) => {
    const { studiedBefore, level } = answers.byLanguage[language]
    return (
      <section key={language} className="welcome-section">
        <h2>
          <LanguageLabel language={language} />
        </h2>
        <ChoiceGroup
          legend={`¿Has estudiado ${LANGUAGE_NAMES[language].toLowerCase()} antes?`}
          hideLegend
          inline
          value={studiedBefore === null ? null : studiedBefore ? 'si' : 'no'}
          onChange={(value) => {
            const isYes = value === 'si'
            onChange(withLanguageAnswers(answers, language, { studiedBefore: isYes, level: isYes ? null : 'A1' }))
          }}
          choices={[
            { value: 'no', label: 'No' },
            { value: 'si', label: 'Sí' },
          ]}
        />
        {studiedBefore === false && <p className="hint">Empiezas en A1, desde cero.</p>}
        {studiedBefore && (
          <>
            <SelectField
              label="Nivel aproximado"
              emptyLabel="No lo sé"
              options={LEVEL_OPTIONS}
              value={level}
              onChange={(next) => onChange(withLanguageAnswers(answers, language, { level: next }))}
            />
            <p className="hint">Es provisional hasta el examen de ubicación, que llegará más adelante.</p>
          </>
        )}
      </section>
    )
  })
}
