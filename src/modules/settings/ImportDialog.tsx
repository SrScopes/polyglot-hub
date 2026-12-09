import { useState } from 'react'
import { ChoiceGroup } from '../../components/ChoiceGroup'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { findNewEntries, oldBackupWarning } from '../../lib/backup'
import type { ImportMode } from '../../lib/backup'
import type { AppData } from '../../lib/types'

interface ImportDialogProps {
  current: AppData
  backup: AppData
  onImport: (mode: ImportMode) => void
  onCancel: () => void
}

export function ImportDialog({ current, backup, onImport, onCancel }: ImportDialogProps) {
  const [mode, setMode] = useState<ImportMode>('merge')
  const isReplacing = mode === 'replace'
  const warning = oldBackupWarning(current, backup)
  return (
    <ConfirmDialog
      title="Importar respaldo"
      confirmLabel={isReplacing ? 'Reemplazar todo' : 'Combinar'}
      danger={isReplacing}
      onConfirm={() => onImport(mode)}
      onCancel={onCancel}
    >
      {warning && <p className="notice notice-error">{warning}</p>}
      <p>
        En el archivo: {backup.entries.length} registros y {backup.cards.length} tarjetas. En este dispositivo:{' '}
        {current.entries.length} registros y {current.cards.length} tarjetas.
      </p>
      <ChoiceGroup<ImportMode>
        legend="Qué hacer con los datos"
        hideLegend
        value={mode}
        onChange={setMode}
        choices={[
          {
            value: 'merge',
            label: 'Combinar',
            detail: `Agrega los registros que faltan aquí (${findNewEntries(current, backup).length}), sin duplicar. Une las tarjetas y los repasos de ambos. Conserva los ajustes de este dispositivo.`,
          },
          {
            value: 'replace',
            label: 'Reemplazar',
            detail:
              'Borra los registros, las tarjetas, los ajustes y la sesión en curso de este dispositivo, y deja solo lo del archivo.',
          },
        ]}
      />
    </ConfirmDialog>
  )
}
