import { CheckGroup } from '../../components/CheckGroup'
import { useToday } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { withLanguages } from '../../lib/setup'
import { LANGUAGE_IDS } from '../../lib/types'
import type { StepProps } from './steps'

export function LanguagesStep({ answers, data, onChange }: StepProps) {
  const today = useToday()
  return (
    <>
      <CheckGroup
        legend="Elige de 1 a 4"
        choices={LANGUAGE_IDS.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
        values={answers.languages}
        onChange={(languages) => onChange(withLanguages(answers, languages, data, today))}
      />
      <p className="hint">
        No tienes que empezarlos todos a la vez: en un momento eliges el orden. Si después quitas uno, su progreso se
        conserva.
      </p>
    </>
  )
}
