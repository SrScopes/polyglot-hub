import { useRef, useState } from 'react'
import { Card } from '../../components/Card'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import {
  applyBackup,
  backupFileName,
  findNewEntries,
  markExported,
  parseBackup,
  serializeBackup,
} from '../../lib/backup'
import type { ImportMode } from '../../lib/backup'
import { DataFormatError } from '../../lib/checks'
import { useAppData } from '../../lib/hooks'
import type { ParsedData } from '../../lib/schema'
import { getStore } from '../../lib/storage'
import type { AppData } from '../../lib/types'
import { DevicesNote } from './DevicesNote'
import { ImportDialog } from './ImportDialog'

function downloadText(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Algunos navegadores móviles leen el archivo un momento después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function DataCard() {
  const data = useAppData()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<ParsedData | null>(null)
  const [isErasing, setIsErasing] = useState(false)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  const exportData = () => {
    const now = new Date()
    downloadText(backupFileName(now), serializeBackup(data, now))
    getStore().update((current) => markExported(current, now))
    setMessage({ text: `Respaldo creado: ${backupFileName(now)}`, isError: false })
  }

  const readFile = async (file: File) => {
    setMessage(null)
    try {
      setBackup(parseBackup(await file.text()))
    } catch (error) {
      const reason = error instanceof DataFormatError ? error.message : 'No se pudo leer el archivo.'
      setMessage({ text: `${reason} Tus datos no cambiaron.`, isError: true })
    }
  }

  const importBackup = (imported: AppData, mode: ImportMode) => {
    const addedCount = findNewEntries(data, imported).length
    getStore().update((current) => applyBackup(current, imported, mode))
    // Una configuración a medias era del perfil que se acaba de reemplazar.
    if (mode === 'replace') getStore().clearDraft()
    const cardCount = getStore().getState().data.cards.length
    setBackup(null)
    const text =
      mode === 'merge'
        ? `Respaldo combinado. Registros agregados: ${addedCount}. Tarjetas en total: ${cardCount}.`
        : `Datos reemplazados. Registros: ${imported.entries.length}. Tarjetas: ${cardCount}.`
    setMessage({ text, isError: false })
  }

  const eraseData = () => {
    getStore().clear()
    setIsErasing(false)
    setMessage({ text: 'Se borraron todos los datos de este dispositivo.', isError: false })
  }

  return (
    <Card title="Datos">
      <DevicesNote lastExportAt={data.device.lastExportAt} />
      <div className="actions">
        <button type="button" className="button" onClick={exportData}>
          Exportar respaldo
        </button>
        <button type="button" className="button" onClick={() => fileInputRef.current?.click()}>
          Importar respaldo
        </button>
        <button type="button" className="button button-danger-quiet" onClick={() => setIsErasing(true)}>
          Borrar todos los datos
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Permite volver a elegir el mismo archivo.
          event.target.value = ''
          if (file) void readFile(file)
        }}
      />
      <p className={message?.isError ? 'message message-error' : 'message'} role="status">
        {message?.text}
      </p>

      {backup && (
        <ImportDialog
          current={data}
          backup={backup.data}
          warnings={backup.warnings}
          onImport={(mode) => importBackup(backup.data, mode)}
          onCancel={() => setBackup(null)}
        />
      )}
      {isErasing && (
        <ConfirmDialog
          title="¿Borrar todos los datos?"
          confirmLabel="Borrar todo"
          danger
          onConfirm={eraseData}
          onCancel={() => setIsErasing(false)}
        >
          <p>
            Se borrarán los registros ({data.entries.length}), las tarjetas con su historial ({data.cards.length}), la
            sesión en curso, tu perfil, tu plan y tus metas de este dispositivo. No se puede deshacer: si quieres conservarlos, cancela y exporta un respaldo primero.
          </p>
        </ConfirmDialog>
      )}
    </Card>
  )
}
