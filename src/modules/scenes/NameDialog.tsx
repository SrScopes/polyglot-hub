import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { NameField } from '../../components/NameField'
import { PageHeader } from '../../components/PageHeader'
import { setName } from '../../lib/profile'
import { getStore } from '../../lib/storage'
import { cleanUserName, DEFAULT_NAME, isValidUserName, NAME_HELP } from '../../lib/userName'

/** Al guardar u omitir, el nombre deja de ser null y esta pregunta no vuelve a salir. */
const saveName = (name: string) => getStore().update((data) => setName(data, name))

export function NameDialog({ sceneTitle }: { sceneTitle: string }) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  const confirm = () => {
    const name = cleanUserName(draft)
    if (isValidUserName(name)) saveName(name)
    else setError(name ? NAME_HELP : 'Escribe tu nombre o toca «Omitir».')
  }

  return (
    <>
      <PageHeader eyebrow="Antes de empezar" title={sceneTitle} />
      <ConfirmDialog
        title="¿Cómo te llamas?"
        confirmLabel="Guardar"
        cancelLabel="Omitir"
        onConfirm={confirm}
        onCancel={() => saveName('')}
      >
        <p>
          Los personajes te llamarán por tu nombre. Se guarda solo en este dispositivo. Si lo omites, serás «
          {DEFAULT_NAME}»; puedes cambiarlo en Ajustes.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            confirm()
          }}
        >
          <NameField
            value={draft}
            onChange={(text) => {
              setDraft(text)
              setError('')
            }}
          />
        </form>
        <p className="message message-error" role="alert">
          {error}
        </p>
      </ConfirmDialog>
    </>
  )
}
