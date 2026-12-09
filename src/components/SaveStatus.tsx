import { useStore } from '../lib/hooks'

export function SaveStatus() {
  const isSaving = useStore().problem !== 'unavailable'
  return (
    <p className="save-status" data-saving={isSaving}>
      {isSaving ? 'Guardado en este equipo' : 'No se está guardando'}
    </p>
  )
}
