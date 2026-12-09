import { useId } from 'react'

interface Choice<T> {
  value: T
  label: string
  detail?: string
  disabled?: boolean
}

interface ChoiceGroupProps<T> {
  legend: string
  /** Oculta el título a la vista cuando la tarjeta ya lo muestra. */
  hideLegend?: boolean
  inline?: boolean
  choices: Choice<T>[]
  /** null = sin responder. */
  value: T | null
  onChange: (value: T) => void
}

export function ChoiceGroup<T extends string | number>(props: ChoiceGroupProps<T>) {
  const { legend, hideLegend, inline, choices, value, onChange } = props
  const name = useId()
  return (
    <fieldset className={`choices ${inline ? 'choices-inline' : ''}`}>
      <legend className={hideLegend ? 'visually-hidden' : undefined}>{legend}</legend>
      {choices.map((choice) => (
        <label key={choice.value} className="choice">
          <input
            type="radio"
            name={name}
            checked={choice.value === value}
            disabled={choice.disabled}
            onChange={() => onChange(choice.value)}
          />
          <span>
            <span className="choice-label">{choice.label}</span>
            {choice.detail && <span className="choice-detail">{choice.detail}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
