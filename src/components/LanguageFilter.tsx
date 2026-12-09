import { useSearchParams } from 'react-router'
import { LANGUAGE_NAMES } from '../lib/plan'
import type { LanguageId } from '../lib/types'
import { ChoiceGroup } from './ChoiceGroup'

export type LanguageScope = LanguageId | 'all'

/** Idioma elegido, guardado en la dirección para que siga ahí al volver con el botón Atrás. */
export function useLanguageScope(languages: readonly LanguageId[]) {
  const [params, setParams] = useSearchParams()
  const scope: LanguageScope = languages.find((language) => language === params.get('language')) ?? 'all'
  const setScope = (next: LanguageScope) => setParams(next === 'all' ? {} : { language: next }, { replace: true })
  return [scope, setScope] as const
}

interface LanguageFilterProps {
  languages: readonly LanguageId[]
  value: LanguageScope
  onChange: (scope: LanguageScope) => void
}

export function LanguageFilter({ languages, value, onChange }: LanguageFilterProps) {
  if (languages.length < 2) return null
  return (
    <ChoiceGroup<LanguageScope>
      legend="Idioma"
      inline
      value={value}
      onChange={onChange}
      choices={[
        { value: 'all', label: 'Todos' },
        ...languages.map((language) => ({ value: language, label: LANGUAGE_NAMES[language] })),
      ]}
    />
  )
}
