interface SelectFieldProps<T> {
  label: string
  /** Texto de la opción vacía, que equivale a null; sin él, siempre hay algo elegido. */
  emptyLabel?: string
  options: { value: T; label: string }[]
  value: T | null
  disabled?: boolean
  onChange: (value: T | null) => void
}

export function SelectField<T extends string>(props: SelectFieldProps<T>) {
  const { label, emptyLabel, options, value, disabled, onChange } = props
  return (
    <label className="field">
      <span>{label}</span>
      <select
        value={value ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(options.find((option) => option.value === event.target.value)?.value ?? null)}
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
