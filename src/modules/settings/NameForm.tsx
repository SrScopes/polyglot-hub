import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card } from '../../components/Card'
import { NameField } from '../../components/NameField'
import { cleanUserName, DEFAULT_NAME, isValidUserName, NAME_HELP } from '../../lib/userName'

interface NameFormProps {
  userName: string | null
  onSave: (userName: string) => void
}

export function NameForm({ userName, onSave }: NameFormProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  const save = (event: FormEvent) => {
    event.preventDefault()
    const name = cleanUserName(draft ?? userName ?? '')
    if (name && !isValidUserName(name)) {
      setMessage({ text: NAME_HELP, isError: true })
      return
    }
    onSave(name)
    setDraft(null)
    setMessage({ text: name ? 'Nombre guardado.' : `Sin nombre: las escenas usarán «${DEFAULT_NAME}».`, isError: false })
  }

  return (
    <Card title="Tu nombre">
      <p className="hint">
        Así te llaman los personajes de las escenas. Se guarda solo en este dispositivo y en los respaldos que exportes.
      </p>
      <form className="form" onSubmit={save} noValidate>
        <NameField
          value={draft ?? userName ?? ''}
          onChange={(text) => {
            setDraft(text)
            setMessage(null)
          }}
        />
        <button type="submit" className="button button-primary">
          Guardar nombre
        </button>
      </form>
      <p className={message?.isError ? 'message message-error' : 'message'} role="status">
        {message?.text}
      </p>
    </Card>
  )
}
