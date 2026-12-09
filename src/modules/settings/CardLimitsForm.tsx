import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card } from '../../components/Card'
import { isValidCardLimit, MAX_CARDS_PER_DAY } from '../../lib/checks'
import type { CardLimits } from '../../lib/types'

const FIELDS: { key: keyof CardLimits; label: string }[] = [
  { key: 'newPerDay', label: 'Tarjetas nuevas al día' },
  { key: 'reviewsPerDay', label: 'Repasos al día' },
]

interface CardLimitsFormProps {
  limits: CardLimits
  onSave: (limits: CardLimits) => void
}

export function CardLimitsForm({ limits, onSave }: CardLimitsFormProps) {
  const [drafts, setDrafts] = useState<Partial<Record<keyof CardLimits, string>>>({})
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  const save = (event: FormEvent) => {
    event.preventDefault()
    const next = { ...limits }
    for (const { key, label } of FIELDS) {
      const text = (drafts[key] ?? String(limits[key])).trim()
      const value = text === '' ? null : Number(text)
      if (!isValidCardLimit(value)) {
        setMessage({ text: `${label}: escribe un número entero, de 0 a ${MAX_CARDS_PER_DAY}.`, isError: true })
        return
      }
      next[key] = value
    }
    onSave(next)
    setDrafts({})
    setMessage({ text: 'Límites guardados.', isError: false })
  }

  return (
    <Card title="Tarjetas de repaso">
      <p className="hint">
        Son el total del día entre todos los idiomas. Cada tarjeta nueva trae varios repasos en los días siguientes: si
        se te acumulan, baja las nuevas.
      </p>
      <form className="form" onSubmit={save} noValidate>
        {FIELDS.map(({ key, label }) => (
          <label key={key} className="field">
            <span>{label}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_CARDS_PER_DAY}
              value={drafts[key] ?? String(limits[key])}
              onChange={(event) => {
                setDrafts({ ...drafts, [key]: event.target.value })
                setMessage(null)
              }}
            />
          </label>
        ))}
        <button type="submit" className="button button-primary">
          Guardar límites
        </button>
      </form>
      <p className={message?.isError ? 'message message-error' : 'message'} role="status">
        {message?.text}
      </p>
    </Card>
  )
}
