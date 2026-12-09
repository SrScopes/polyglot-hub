import { Link } from 'react-router'
import { ProgressRing } from '../../components/ProgressRing'
import { describeActivity } from '../../lib/activities'
import type { NextActivity, NextStep } from '../../lib/activities'
import { buildQueue, describeQueue } from '../../lib/cards/queue'
import { formatDate } from '../../lib/dates'
import { formatClock, formatDuration } from '../../lib/format'
import { useAppData, useNow, useToday } from '../../lib/hooks'
import { CORE_MINUTES, currentPhase, describeToday, todayRoles } from '../../lib/plan'
import { endSession, remainingMs } from '../../lib/session'
import { getStore } from '../../lib/storage'
import type { ActiveSession, BlockStatus, LanguageId, SessionBlock } from '../../lib/types'
import { useActivities } from '../../lib/useActivities'

const plannedMinutes = (blocks: Pick<SessionBlock, 'plannedMinutes'>[]) =>
  blocks.reduce((total, block) => total + block.plannedMinutes, 0)

interface TodayCardProps {
  minutesToday: number
}

export function TodayCard({ minutesToday }: TodayCardProps) {
  const { activeSession, plan } = useAppData()
  const today = useToday()
  const { preview, openNext } = useActivities()
  const { session, next, skipped } = preview()
  const roles = todayRoles(plan, today)
  const main = roles?.main ?? currentPhase(plan, today).main
  // Sin vista previa es día de descanso: no hay sesión que proponer.
  if (!session) return <RestDay main={main} minutesToday={minutesToday} onStudy={() => openNext(CORE_MINUTES)} />

  const goal = plannedMinutes(session.blocks)
  // La vista previa es otra sesión cuando no hay ninguna o la que hay es de otro día.
  const isStarted = session === activeSession

  return (
    <section className="card today" data-language={main} aria-labelledby="today-title">
      <h2 className="eyebrow" id="today-title">
        {describeToday(goal, roles)}
      </h2>
      <ProgressRing
        ratio={minutesToday / goal}
        language={main}
        label="Avance de la meta de hoy"
        valueText={`${minutesToday} de ${goal} min`}
      >
        <strong>{minutesToday}</strong>
        <span>de {goal} min</span>
      </ProgressRing>
      <div className="today-text">
        <p className="today-title">{next ? next.block.title : 'No queda nada pendiente'}</p>
        {next && <p>{describeActivity(next)}</p>}
        <p className="today-detail">
          {isStarted ? <SessionProgress session={session} next={next} /> : describeDay(minutesToday, goal)}
        </p>
        <SkippedNote skipped={skipped} />
        {activeSession && !isStarted && (
          <p className="today-detail">
            Al empezar se cierra la sesión del {formatDate(activeSession.startedOn)} y se guardan sus minutos.
          </p>
        )}
      </div>
      <BlockList blocks={session?.blocks ?? []} />
      <div className="actions">
        {isStarted && session.blocks.every((block) => block.status === 'done') ? (
          <button
            type="button"
            className="button button-primary"
            onClick={() => getStore().update((data) => endSession(data, Date.now()))}
          >
            Finalizar sesión
          </button>
        ) : (
          <button type="button" className="button button-primary" onClick={() => openNext()}>
            {!next ? 'Ver la sesión' : next.block.status === 'running' ? 'Volver a la actividad' : 'Empezar lo siguiente'}
          </button>
        )}
        {isStarted && next && (
          <Link to="/session" className="button">
            Ver la sesión
          </Link>
        )}
      </div>
      <CardsToday />
    </section>
  )
}

interface RestDayProps {
  main: LanguageId
  minutesToday: number
  onStudy: () => void
}

function RestDay({ main, minutesToday, onStudy }: RestDayProps) {
  return (
    <section className="card today" data-language={main} aria-labelledby="today-title">
      <h2 className="eyebrow" id="today-title">
        {describeToday(0, null)}
      </h2>
      <ProgressRing ratio={minutesToday > 0 ? 1 : 0} language={main} label="Minutos de hoy" valueText={`${minutesToday} min`}>
        <strong>{minutesToday}</strong>
        <span>min hoy</span>
      </ProgressRing>
      <div className="today-text">
        <p className="today-title">Hoy es día de descanso</p>
        <p className="today-detail">
          Si quieres estudiar de todos modos, la sesión dura {formatDuration(CORE_MINUTES)}. Tus días se cambian en
          Ajustes → Plan.
        </p>
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={onStudy}>
          Estudiar de todos modos
        </button>
      </div>
      <CardsToday />
    </section>
  )
}

function describeDay(minutesToday: number, goal: number): string {
  const missing = goal - minutesToday
  if (missing <= 0) return 'Meta de hoy cumplida. Lo que estudies ahora es tiempo extra.'
  if (minutesToday > 0) return `Te faltan ${formatDuration(missing)} para la meta de hoy.`
  return `Hoy son ${formatDuration(goal)}. Puedes pausar cuando quieras.`
}

function SessionProgress({ session, next }: { session: ActiveSession; next: NextActivity | null }) {
  const now = useNow(1_000)
  const { blocks } = session
  const doneCount = blocks.filter((block) => block.status === 'done').length
  let time = ''
  if (next) {
    const { block } = next
    const clock = formatClock(remainingMs(block, Math.max(now, block.lastStartedAt ?? 0)))
    if (block.status === 'running') time = `En curso: quedan ${clock}. `
    else if (block.status === 'paused') time = `En pausa: quedan ${clock}. `
    else time = `Dura ${block.plannedMinutes} min. `
  }
  return `${time}${doneCount} de ${blocks.length} bloques terminados.`
}

function SkippedNote({ skipped }: Pick<NextStep, 'skipped'>) {
  return skipped.map(({ title, reason }) => (
    <p key={title} className="today-detail">
      Se salta «{title}»: {reason.charAt(0).toLowerCase() + reason.slice(1)}
    </p>
  ))
}

function CardsToday() {
  const { cards, settings } = useAppData()
  const now = useNow(30_000)
  const queue = buildQueue(cards, settings.cards, 'all', now)
  const hasCards = queue.cards.length > 0
  return (
    <div className="row today-cards">
      <p>{cards.length === 0 ? 'Aún no tienes tarjetas de repaso' : describeQueue(queue)}</p>
      <Link to={hasCards ? '/cards/review' : '/cards'} className={hasCards ? 'button' : 'text-link'}>
        {hasCards ? 'Repasar' : 'Ver tarjetas'}
      </Link>
    </div>
  )
}

const STATUS_NOTES: Record<BlockStatus, string> = { pending: '', running: 'en curso', paused: 'en pausa', done: 'listo' }

function BlockList({ blocks }: { blocks: SessionBlock[] }) {
  return (
    <ol className="today-blocks">
      {blocks.map(({ title, plannedMinutes: minutes, status }) => (
        <li key={title} data-status={status}>
          <span className="eyebrow">
            {minutes} min {STATUS_NOTES[status] && `· ${STATUS_NOTES[status]}`}
          </span>
          <span>{title}</span>
        </li>
      ))}
    </ol>
  )
}
