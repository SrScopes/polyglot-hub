import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES, PHASES } from '../../lib/plan'
import { startSession } from '../../lib/session'
import { getStore } from '../../lib/storage'
import { ActiveSessionView } from './ActiveSessionView'
import { DayPicker } from './DayPicker'
import { ManualEntryForm } from './ManualEntryForm'

export function SessionPage() {
  const { settings, activeSession } = useAppData()
  return (
    <>
      <PageHeader
        eyebrow={`Fase ${settings.phase} · Principal: ${LANGUAGE_NAMES[PHASES[settings.phase].main]}`}
        title="Sesión de estudio"
      />
      {activeSession ? (
        <ActiveSessionView session={activeSession} />
      ) : (
        <DayPicker
          phase={settings.phase}
          onPick={(dayType) => getStore().update((data) => startSession(data, dayType, Date.now()))}
        />
      )}
      <ManualEntryForm defaultLanguage={PHASES[settings.phase].main} />
    </>
  )
}
