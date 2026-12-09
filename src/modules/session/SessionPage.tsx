import { PageHeader } from '../../components/PageHeader'
import { useAppData, useToday } from '../../lib/hooks'
import { currentPhase, dayMinutes, describeToday, todayRoles } from '../../lib/plan'
import { startSession } from '../../lib/session'
import { getStore } from '../../lib/storage'
import { ActiveSessionView } from './ActiveSessionView'
import { ManualEntryForm } from './ManualEntryForm'
import { TodayPlan } from './TodayPlan'

export function SessionPage() {
  const { plan, activeSession } = useAppData()
  const today = useToday()
  const phase = currentPhase(plan, today)
  const roles = todayRoles(plan, today)
  const minutes = dayMinutes(plan, today)
  return (
    <>
      <PageHeader eyebrow={`${phase.name} · ${describeToday(minutes, roles)}`} title="Sesión de estudio" />
      {activeSession ? (
        <ActiveSessionView session={activeSession} />
      ) : (
        <TodayPlan
          roles={roles}
          minutes={minutes}
          onStart={(chosen) => getStore().update((data) => startSession(data, Date.now(), chosen))}
        />
      )}
      <ManualEntryForm defaultLanguage={roles?.main ?? phase.main} />
    </>
  )
}
