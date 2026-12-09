import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { prepareAlert } from '../../lib/alert'
import { MATERIAL_NAMES } from '../../lib/plan'
import { isValidMinutes, MAX_ENTRY_MINUTES } from '../../lib/schema'
import { logBlockManually, setBlockMaterial, startBlock } from '../../lib/session'
import { getStore } from '../../lib/storage'
import type { Material, MaterialKind, SessionBlock } from '../../lib/types'

const INPUT_KINDS: MaterialKind[] = ['series', 'podcast', 'reading']
const MAX_NAME_LENGTH = 80

const toMaterial = (kind: MaterialKind, name: string): Material => ({ kind, name: name.trim() || null })

/**
 * Para estudiar con algo que no está en la app: qué es, con temporizador o con los minutos a mano.
 * Con el temporizador ya en marcha solo queda cambiar el nombre.
 */
export function MaterialForm({ block }: { block: SessionBlock }) {
  const isInput = block.activity === 'input'
  const isEditing = block.material !== null && block.status !== 'pending'
  const [kind, setKind] = useState<MaterialKind>(block.material?.kind ?? (isInput ? 'series' : 'other'))
  const [name, setName] = useState(block.material?.name ?? '')
  const [minutesText, setMinutesText] = useState(String(block.plannedMinutes))
  const [error, setError] = useState('')
  const { update } = getStore()
  const material = toMaterial(kind, name)

  /** Se guarda al escribir y no al salir del campo: cambiar de pantalla a medias perdería el nombre. */
  const save = (next: Material) => {
    if (isEditing) update((data) => setBlockMaterial(data, block.id, next))
  }
  const start = (event: FormEvent) => {
    event.preventDefault()
    if (isEditing) return
    prepareAlert()
    update((data) => startBlock(setBlockMaterial(data, block.id, material), block.id, Date.now()))
  }
  const log = (event: FormEvent) => {
    event.preventDefault()
    const minutes = Number(minutesText)
    if (!isValidMinutes(minutes)) {
      setError(`Escribe minutos enteros, de 1 a ${MAX_ENTRY_MINUTES}.`)
      return
    }
    update((data) => logBlockManually(data, block.id, minutes, material, Date.now()))
  }

  return (
    <div className="material">
      <form className="material-form" onSubmit={start}>
        {isInput && (
          <ChoiceGroup
            legend="Qué es"
            hideLegend
            inline
            value={kind}
            onChange={(next) => {
              setKind(next)
              save(toMaterial(next, name))
            }}
            choices={INPUT_KINDS.map((value) => ({ value, label: MATERIAL_NAMES[value] }))}
          />
        )}
        <label className="field">
          <span>{isInput ? 'Nombre (opcional)' : 'Con qué estudias (opcional)'}</span>
          <input
            type="text"
            maxLength={MAX_NAME_LENGTH}
            placeholder={isInput ? 'Ej. Dark, episodio 3' : 'Ej. libro, curso, otra app'}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              save(toMaterial(kind, event.target.value))
            }}
          />
        </label>
        {!isEditing && (
          <button type="submit" className="button">
            Iniciar temporizador
          </button>
        )}
      </form>
      {block.status === 'pending' && (
        <form className="material-form material-log" onSubmit={log} noValidate>
          <label className="field">
            <span>O a mano (min)</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_ENTRY_MINUTES}
              value={minutesText}
              onChange={(event) => setMinutesText(event.target.value)}
            />
          </label>
          <button type="submit" className="button">
            Registrar minutos
          </button>
          <p className="message message-error" role="status">
            {error}
          </p>
        </form>
      )}
    </div>
  )
}
