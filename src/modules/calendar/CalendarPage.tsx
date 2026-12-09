import { MonthCalendar } from '../../components/MonthCalendar'
import { PageHeader } from '../../components/PageHeader'
import { useAppData, useToday } from '../../lib/hooks'

export function CalendarPage() {
  const { entries } = useAppData()
  return (
    <div className="calendar-page">
      <PageHeader eyebrow="Historial de estudio" title="Calendario" />
      <MonthCalendar entries={entries} today={useToday()} />
    </div>
  )
}
