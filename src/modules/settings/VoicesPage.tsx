import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { stopSpeaking } from '../../lib/speech/speak'
import { useVoices } from '../../lib/speech/voices'
import { getStore } from '../../lib/storage'
import { LANGUAGE_IDS } from '../../lib/types'
import type { DeviceSettings } from '../../lib/types'
import { MicTest } from './MicTest'
import { VoicePicker } from './VoicePicker'

export function VoicesPage() {
  const { device } = useAppData()
  const voices = useVoices()
  const [hasFailed, setHasFailed] = useState(false)
  useEffect(() => stopSpeaking, [])

  const save = (change: (device: DeviceSettings) => DeviceSettings) =>
    getStore().update((data) => ({ ...data, device: change(data.device) }))

  return (
    <>
      <PageHeader eyebrow="Solo en este equipo" title="Voces y micrófono" />
      <p>
        <Link to="/settings" className="text-link">
          ← Volver a Ajustes
        </Link>
      </p>
      {hasFailed && (
        <p className="notice notice-error" role="alert">
          No se pudo reproducir la voz. Si dice «necesita internet», revisa tu conexión o elige otra.
        </p>
      )}
      <div className="grid">
        {LANGUAGE_IDS.map((language) => (
          <VoicePicker
            key={language}
            language={language}
            voices={voices}
            preferredUri={device.voices[language]}
            onPrefer={(voiceUri) =>
              save((current) => ({ ...current, voices: { ...current.voices, [language]: voiceUri } }))
            }
            onFail={() => setHasFailed(true)}
          />
        ))}
      </div>
      <Card title="¿Falta un idioma?">
        <p className="hint">Las voces las pone tu sistema. Son gratis y, ya instaladas, funcionan sin conexión.</p>
        <dl className="install-steps">
          <dt>Windows</dt>
          <dd>
            Configuración → Hora e idioma → Voz → Agregar voces. Elige alemán (Alemania), ruso o chino (simplificado,
            China). Después cierra el navegador por completo y vuelve a abrirlo.
          </dd>
          <dt>Android</dt>
          <dd>Ajustes → busca «texto a voz» → motor de Google → Instalar datos de voz → elige el idioma.</dd>
          <dt>iPhone</dt>
          <dd>Ajustes → Accesibilidad → Contenido leído → Voces → elige el idioma y descarga una.</dd>
        </dl>
      </Card>
      <MicTest device={device} onChange={(change) => save((current) => ({ ...current, ...change }))} />
    </>
  )
}
