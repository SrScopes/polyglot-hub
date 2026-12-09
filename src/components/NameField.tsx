interface NameFieldProps {
  value: string
  onChange: (value: string) => void
}

export function NameField({ value, onChange }: NameFieldProps) {
  return (
    <label className="field">
      <span>Tu nombre</span>
      <input
        type="text"
        autoComplete="given-name"
        autoCapitalize="words"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
