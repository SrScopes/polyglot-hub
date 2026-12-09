import { MonthCalendar } from '../../components/MonthCalendar'
import { PageHeader } from '../../components/PageHeader'
import { formatDate, greetingFor, toDateKey } from '../../lib/dates'
import { useNow, useStore } from '../../lib/hooks'
import { currentPhase, getRole, languagesByRole } from '../../lib/plan'
import { endSession } from '../../lib/session'
import { setupPrompt } from '../../lib/setup'
import { calculateStreak, entriesOfWeek, minutesByLanguage } from '../../lib/stats'
import { LanguageCard } from './LanguageCard'
import { ProfileNotice } from './ProfileNotice'
import { RecentActivity } from './RecentActivity'
import { StreakCard } from './StreakCard'
import { TodayCard } from './TodayCard'
import { WeekCard } from './WeekCard'

/** El orden del marcado es el del celular; en pantallas anchas el CSS lo acomoda en cuadrícula. */
export function DashboardPage() {
  const { data, problem } = useStore()
  const now = useNow(30_000)
  const today = toDateKey(new Date(now))
  const { name } = data.profile
  const phase = currentPhase(data.plan)
  const greeting = greetingFor(new Date(now))
  // Suma también los bloques en curso o en pausa, como si la sesión se cerrara ahora. No guarda nada.
  const { entries } = endSession(data, now)

  const streak = calculateStreak(entries, today)
  const weekEntries = entriesOfWeek(entries, today)
  const totals = minutesByLanguage(entries)
  const weekTotals = minutesByLanguage(weekEntries)

  return (
    <>
      {setupPrompt({ data, problem }) && <ProfileNotice />}
      <div className="dashboard">
        <PageHeader eyebrow={`${formatDate(today)} · ${phase.name}`} title={name ? `${greeting}, ${name}` : greeting} />
        <TodayCard phase={phase} minutesToday={streak.minutesToday} />
        <StreakCard streak={streak} />
        <section className="languages" aria-labelledby="languages-title">
          <h2 className="visually-hidden" id="languages-title">
            Mis idiomas
          </h2>
          <ul className="language-list" data-has-secondary={phase.secondary !== null}>
            {languagesByRole(phase).map((language) => (
              <LanguageCard
                key={language}
                language={language}
                role={getRole(phase, language)}
                totalMinutes={totals[language]}
                weekMinutes={weekTotals[language]}
                goalHours={data.plan.languages[language].goalHours}
              />
            ))}
          </ul>
        </section>
        <WeekCard weekEntries={weekEntries} today={today} />
        <MonthCalendar entries={entries} today={today} />
        <RecentActivity entries={data.entries} today={today} />
      </div>
    </>
  )
}
