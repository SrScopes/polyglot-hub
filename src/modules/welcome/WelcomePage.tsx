import { useState } from 'react'
import { Card } from '../../components/Card'
import { toDateKey } from '../../lib/dates'
import { getStore } from '../../lib/storage'
import { createDraft } from '../../lib/welcomeDraft'
import { STEPS } from './steps'
import { WelcomeFlow } from './WelcomeFlow'

/** Configuración inicial. Si quedó una a medias, primero pregunta si se continúa. */
export function WelcomePage() {
  const { getState, readDraft, clearDraft } = getStore()
  const [saved] = useState(readDraft)
  const createNew = () => createDraft(getState().data, toDateKey(new Date()))
  const [draft, setDraft] = useState(() => (saved ? null : createNew()))
  if (draft) return <WelcomeFlow initial={draft} />

  const restart = () => {
    clearDraft()
    setDraft(createNew())
  }
  return (
    <div className="welcome">
      <header>
        <p className="eyebrow">Configuración inicial</p>
        <h1>Quedó a la mitad</h1>
      </header>
      <Card>
        {saved && (
          <p>
            Te quedaste en «{STEPS[saved.step].title}». Tus respuestas están en este dispositivo, pero todavía no se
            aplican.
          </p>
        )}
        <div className="actions">
          <button type="button" className="button button-primary" onClick={() => setDraft(saved)}>
            Continuar donde te quedaste
          </button>
          <button type="button" className="button" onClick={restart}>
            Empezar de nuevo
          </button>
        </div>
      </Card>
    </div>
  )
}
