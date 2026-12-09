interface CheckGroupProps<T> {
  legend: string
  choices: { value: T; label: string }[]
  values: T[]
  /** Los elegidos, siempre en el orden de choices. */
  onChange: (values: T[]) => void
}

/** Selección múltiple. Para elegir una sola opción está ChoiceGroup. */
export function CheckGroup<T extends string>({ legend, choices, values, onChange }: CheckGroupProps<T>) {
  const toggle = (toggled: T) =>
    onChange(
      choices
        .map(({ value }) => value)
        .filter((value) => (value === toggled ? !values.includes(value) : values.includes(value))),
    )
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      {choices.map(({ value, label }) => (
        <label key={value} className="choice">
          <input type="checkbox" checked={values.includes(value)} onChange={() => toggle(value)} />
          <span className="choice-label">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
