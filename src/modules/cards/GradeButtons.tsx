import { useEffect, useState } from 'react'
import { toSeconds } from '../../lib/cards/cards'
import { formatInterval } from '../../lib/cards/queue'
import { review } from '../../lib/cards/scheduler'
import { GRADES } from '../../lib/types'
import type { CardSchedule, Grade } from '../../lib/types'

const GRADE_NAMES: Record<Grade, string> = { 1: 'Otra vez', 2: 'Difícil', 3: 'Bien', 4: 'Fácil' }

interface GradeButtonsProps {
  schedule: CardSchedule | null
  suggested: Grade | null
  onGrade: (grade: Grade) => void
}

export function GradeButtons({ schedule, suggested, onGrade }: GradeButtonsProps) {
  const [now] = useState(() => toSeconds(Date.now()))

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
      const grade = GRADES.find((value) => String(value) === event.key)
      if (grade) onGrade(grade)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onGrade])

  return (
    <div className="grades" role="group" aria-label="¿Qué tan bien la recordaste?">
      {GRADES.map((grade) => (
        <button
          key={grade}
          type="button"
          className={`button grade ${grade === suggested ? 'button-primary' : ''}`}
          onClick={() => onGrade(grade)}
        >
          {GRADE_NAMES[grade]}
          <span className="grade-interval">{formatInterval(review(schedule, grade, now).dueAt - now)}</span>
        </button>
      ))}
    </div>
  )
}
