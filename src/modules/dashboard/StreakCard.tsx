import { Card } from '../../components/Card'
import { STREAK_MINIMUM_MINUTES } from '../../lib/stats'
import type { Streak } from '../../lib/stats'

function describeStreak({ days, minutesToday, securedToday }: Streak): string {
  if (securedToday) return 'Hoy ya cuenta.'
  const missing = STREAK_MINIMUM_MINUTES - minutesToday
  return days > 0 ? `Estudia ${missing} min hoy para no perderla.` : `Estudia ${missing} min hoy para empezarla.`
}

export function StreakCard({ streak }: { streak: Streak }) {
  return (
    <Card title="Racha" smallTitle className="stat streak">
      <p className="stat-value">{streak.days === 1 ? '1 día' : `${streak.days} días`}</p>
      <p className="hint">{describeStreak(streak)}</p>
    </Card>
  )
}
