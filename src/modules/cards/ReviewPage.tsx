import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BlockStatus } from '../../components/BlockStatus'
import { useLanguageScope } from '../../components/LanguageFilter'
import type { LanguageScope } from '../../components/LanguageFilter'
import { gradeCard } from '../../lib/cards/cards'
import { buildQueue, describeQueue } from '../../lib/cards/queue'
import type { DayQueue } from '../../lib/cards/queue'
import { useAppData, useNow } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { getStore } from '../../lib/storage'
import { pauseForReview } from '../../lib/studyTime'
import { LANGUAGE_IDS } from '../../lib/types'
import type { Flashcard, Grade, QuestionType, SessionBlock } from '../../lib/types'
import { useStudyTimer } from '../../lib/useStudyTimer'
import { QuestionCard } from './QuestionCard'
import { ReviewDone } from './ReviewDone'

function findNextId(scope: LanguageScope): string | null {
  const { cards, settings } = getStore().getState().data
  return buildQueue(cards, settings.cards, scope, Date.now()).cards[0]?.id ?? null
}

export function ReviewPage() {
  const { cards, settings, activeSession } = useAppData()
  const now = useNow(30_000)
  const [scope, setScope] = useLanguageScope(LANGUAGE_IDS)
  // La tarjeta en pantalla se fija: si la cola cambia con el reloj, no debe cambiar a media respuesta.
  const [currentId, setCurrentId] = useState(() => findNextId(scope))
  const [reviewedCount, setReviewedCount] = useState(0)
  const queue = buildQueue(cards, settings.cards, scope, now)
  const card = cards.find(({ id }) => id === currentId) ?? queue.cards[0]
  const reviewBlock = activeSession?.blocks.find((block) => block.activity === 'srs')
  const hasReviewBlock = reviewBlock !== undefined

  const changeScope = (next: LanguageScope) => {
    setScope(next)
    setCurrentId(findNextId(next))
  }
  const grade = (graded: Flashcard, answer: { grade: Grade; question: QuestionType }) => {
    getStore().update((data) => gradeCard(data, graded.id, answer, Date.now()))
    setReviewedCount((count) => count + 1)
    setCurrentId(findNextId(scope))
    window.scrollTo(0, 0)
  }

  return (
    <div className="player">
      <header className="player-header">
        <div>
          <p className="eyebrow" role="status">
            {describeQueue(queue)}
          </p>
          <h1>Repaso</h1>
        </div>
        <Link to={hasReviewBlock ? '/session' : '/cards'} className="button">
          Salir
        </Link>
      </header>
      <label className="field review-scope">
        <span className="visually-hidden">Idioma del repaso</span>
        <select value={scope} onChange={(event) => changeScope(event.target.value as LanguageScope)}>
          <option value="all">Todos los idiomas</option>
          {LANGUAGE_IDS.filter((language) => language === scope || cards.some((item) => item.language === language)).map(
            (language) => (
              <option key={language} value={language}>
                Solo {LANGUAGE_NAMES[language].toLowerCase()}
              </option>
            ),
          )}
        </select>
      </label>
      {card ? (
        <ReviewRound card={card} scope={scope} reviewBlock={reviewBlock} onGrade={(answer) => grade(card, answer)} />
      ) : (
        <ReviewDone
          queue={queue}
          reviewedCount={reviewedCount}
          otherCount={countCards(buildQueue(cards, settings.cards, 'all', now))}
          hasReviewBlock={hasReviewBlock}
          onReviewAll={() => changeScope('all')}
        />
      )}
    </div>
  )
}

const countCards = ({ reviewCount, newCount }: DayQueue) => reviewCount + newCount

interface ReviewRoundProps {
  card: Flashcard
  scope: LanguageScope
  reviewBlock: SessionBlock | undefined
  onGrade: (answer: { grade: Grade; question: QuestionType }) => void
}

/** Solo existe mientras hay una tarjeta en pantalla, y así solo entonces cuenta el tiempo. */
function ReviewRound({ card, scope, reviewBlock, onGrade }: ReviewRoundProps) {
  useStudyTimer('srs', card.language)
  useEffect(() => getStore().update((data) => pauseForReview(data, scope, Date.now())), [scope])
  return (
    <>
      <BlockStatus block={reviewBlock} />
      <QuestionCard key={`${card.id} ${card.reviews.length}`} card={card} onGrade={onGrade} />
    </>
  )
}
