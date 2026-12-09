import { useId, useState } from 'react'
import { searchProfessions } from '../../lib/setup'
import { PROFESSIONS } from '../../lib/studyRoutes'

interface ProfessionPickerProps {
  /** Número de PROFESSIONS. */
  value: number | null
  onChange: (profession: number | null) => void
}

export function ProfessionPicker({ value, onChange }: ProfessionPickerProps) {
  const [query, setQuery] = useState('')
  const name = useId()
  const areas = searchProfessions(query)
  const chosen = PROFESSIONS.find(({ id }) => id === value)
  return (
    <div className="welcome-section">
      <label className="field">
        <span>Busca tu profesión o carrera</span>
        <input
          type="search"
          placeholder="Ej. ingeniería civil"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Aquí Enter solo busca; si no, pasaría a la siguiente pantalla.
            if (event.key === 'Enter') event.preventDefault()
          }}
        />
      </label>
      <div className="row profession-chosen">
        <p role="status">{chosen ? `Elegiste: ${chosen.name}` : 'Sin profesión elegida'}</p>
        {chosen && (
          <button type="button" className="button button-quiet" onClick={() => onChange(null)}>
            Quitar
          </button>
        )}
      </div>
      {areas.length === 0 ? (
        <p className="hint">No hay coincidencias. Prueba con otra palabra o sigue sin elegir.</p>
      ) : (
        <div className="profession-list">
          {areas.map((area) => (
            <fieldset key={area.name} className="choices">
              <legend className="eyebrow">{area.name}</legend>
              {area.professions.map((profession) => (
                <label key={profession.id} className="choice">
                  <input
                    type="radio"
                    name={name}
                    checked={profession.id === value}
                    onChange={() => onChange(profession.id)}
                  />
                  <span>{profession.name}</span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      )}
    </div>
  )
}
