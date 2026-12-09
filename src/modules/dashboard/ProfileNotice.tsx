import { Link } from 'react-router'
import { dismissSetup } from '../../lib/setup'
import { getStore } from '../../lib/storage'

/** Ofrece la configuración inicial a quien ya usaba la app. «Ahora no» lo quita; en Ajustes sigue disponible. */
export function ProfileNotice() {
  return (
    <section className="notice profile-notice" aria-labelledby="profile-notice-title">
      <div>
        <h2 id="profile-notice-title">Completa tu perfil</h2>
        <p className="hint">Di para qué estudias y cuánto tiempo tienes. Tu plan y tu progreso se conservan.</p>
      </div>
      <div className="actions">
        <Link to="/welcome" className="button">
          Completar
        </Link>
        <button type="button" className="button button-quiet" onClick={() => getStore().update(dismissSetup)}>
          Ahora no
        </button>
      </div>
    </section>
  )
}
