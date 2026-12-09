import { PageHeader } from '../../components/PageHeader'
import { useAppData } from '../../lib/hooks'
import { currentPhase, LANGUAGE_NAMES } from '../../lib/plan'
import { startSession } from '../../lib/session'
import { getStore } from '../../lib/storage'
import { ActiveSessionView } from './ActiveSessionView'
import { DayPicker } from './DayPicker'
import { ManualEntryForm } from './ManualEntryForm'

export function SessionPage() {
  const { plan, activeSession } = useAppData()
  const phase = currentPhase(plan)
  return (
    <>
      <PageHeader
        eyebrow={`${phase.name} · Principal: ${LANGUAGE_NAMES[phase.main]}`}
        title="Sesión de estudio"
      />
      {activeSession ? (
        <ActiveSessionView session={activeSession} />
      ) : (
        <DayPicker
          phase={phase}
          onPick={(dayType) => getStore().update((data) => startSession(data, dayType, Date.now()))}
        />
      )}
      <ManualEntryForm defaultLanguage={phase.main} />
    </>
  )
}
