import { Link } from 'react-router'
import type { RecognitionStatus } from '../lib/speech/recognition'
import type { useListening } from '../lib/speech/useListening'
import type { LanguageId } from '../lib/types'

const STATUS_MESSAGES: Record<RecognitionStatus, string> = {
  local: 'El reconocimiento funciona dentro de este equipo: tu voz no sale de aquí.',
  online: 'Tu voz se envía al proveedor del navegador para reconocerla. Necesita internet.',
  downloadable: 'Este navegador puede reconocer tu voz sin internet, pero antes debe descargar el idioma (es gratis).',
  'online-off': 'Este navegador solo reconoce la voz por internet, y esa opción está apagada.',
  insecure: 'El micrófono necesita una conexión segura (HTTPS). Por wifi, en el celular, todavía no funciona.',
  unsupported: 'Este navegador no tiene reconocimiento de voz.',
  brave: 'Brave no permite reconocimiento de voz; abre la app en Chrome o responde tocando',
}

interface MicControlProps {
  mic: ReturnType<typeof useListening>
  language: LanguageId
  /** Enlace a Ajustes cuando se usa fuera de esa pantalla. */
  showSettingsLink?: boolean
}

export function MicControl({ mic, language, showSettingsLink }: MicControlProps) {
  const { status, isListening, liveText, isInstalling, error, start, finish, install } = mic
  const canListen = status === 'local' || status === 'online'
  return (
    <div className="mic">
      {canListen && (
        <button
          type="button"
          className="button button-primary mic-button"
          data-listening={isListening}
          onClick={() => (isListening ? finish() : void start())}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM6 11.5a6 6 0 0 0 12 0M12 17.5V21" />
          </svg>
          {isListening ? 'Escuchando… toca al terminar' : 'Hablar'}
        </button>
      )}
      {/* Sin role="status": un lector de pantalla interrumpiría al usuario con cada palabra. */}
      {isListening && (
        <p className="live-text" lang={liveText ? language : undefined}>
          {liveText || 'Habla ahora…'}
        </p>
      )}
      {status === 'downloadable' && (
        <button type="button" className="button" disabled={isInstalling} onClick={() => void install()}>
          {isInstalling ? 'Descargando… puede tardar' : 'Descargar reconocimiento sin internet'}
        </button>
      )}
      {error && (
        <p className="message message-error" role="alert">
          {error}
        </p>
      )}
      <p className={status === 'brave' ? 'notice' : 'hint'}>
        {status ? STATUS_MESSAGES[status] : 'Revisando el micrófono…'}{' '}
        {showSettingsLink && status === 'online-off' && <Link to="/settings/voices">Ver opciones</Link>}
      </p>
    </div>
  )
}
