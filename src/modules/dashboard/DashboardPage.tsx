import { MonthCalendar } from '../../components/MonthCalendar'
import { PageHeader } from '../../components/PageHeader'
import { formatDate, greetingFor, toDateKey } from '../../lib/dates'
import { useAppData, useNow } from '../../lib/hooks'
import { getRole, languagesByRole, PHASES } from '../../lib/plan'
import { endSession } from '../../lib/session'
import { calculateStreak, entriesOfWeek, minutesByLanguage } from '../../lib/stats'
import { LanguageCard } from './LanguageCard'
import { RecentActivity } from './RecentActivity'
import { StreakCard } from './StreakCard'
import { TodayCard } from './TodayCard'
import { WeekCard } from './WeekCard'

/** El orden del marcado es el del celular; en pantallas anchas el CSS lo acomoda en cuadrícula. */
export function DashboardPage() {
  const data = useAppData()
  const now = useNow(30_000)
  const today = toDateKey(new Date(now))
  const { userName, phase, goals } = data.settings
  const greeting = greetingFor(new Date(now))
  // Suma también los bloques en curso o en pausa, como si la sesión se cerrara ahora. No guarda nada.
  const { entries } = endSession(data, now)

  const streak = calculateStreak(entries, today)
  const weekEntries = entriesOfWeek(entries, today)
  const totals = minutesByLanguage(entries)
  const weekTotals = minutesByLanguage(weekEntries)

  return (
    <div className="dashboard">
      <PageHeader eyebrow={`${formatDate(today)} · Fase ${phase}`} title={userName ? `${greeting}, ${userName}` : greeting} />
      <TodayCard phase={phase} minutesToday={streak.minutesToday} />
      <StreakCard streak={streak} />
      <section className="languages" aria-labelledby="languages-title">
        <h2 className="visually-hidden" id="languages-title">
          Mis idiomas
        </h2>
        <ul className="language-list" data-has-secondary={PHASES[phase].secondary !== null}>
          {languagesByRole(phase).map((language) => (
            <LanguageCard
              key={language}
              language={language}
              role={getRole(phase, language)}
              totalMinutes={totals[language]}
              weekMinutes={weekTotals[language]}
              goalHours={goals[language]}
            />
          ))}
        </ul>
      </section>
      <WeekCard weekEntries={weekEntries} today={today} />
      <MonthCalendar entries={entries} today={today} />
      <RecentActivity entries={data.entries} today={today} />
    </div>
  )
}
