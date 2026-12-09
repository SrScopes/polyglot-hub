import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { LanguageFilter, useLanguageScope } from '../../components/LanguageFilter'
import { PageHeader } from '../../components/PageHeader'
import { addCard, addSceneCards, finishedScenes } from '../../lib/cards/cards'
import { buildQueue, describeQueue } from '../../lib/cards/queue'
import { toDateKey } from '../../lib/dates'
import { useAppData, useNow } from '../../lib/hooks'
import { currentPhase } from '../../lib/plan'
import { SCENES } from '../../lib/scenes/library'
import { normalize } from '../../lib/scenes/match'
import { getStore } from '../../lib/storage'
import { LANGUAGE_IDS } from '../../lib/types'
import type { AppData, Flashcard } from '../../lib/types'
import { CardForm } from './CardForm'
import { CardItem } from './CardItem'

const PAGE_SIZE = 40

/** Sin acentos, para encontrar «später» escribiendo «spater». */
const toSearchable = (text: string) => normalize(text).normalize('NFD').replace(/\p{M}/gu, '')

const addFinishedScenes = (data: AppData) => addSceneCards(data, finishedScenes(SCENES, data.sceneRuns), Date.now())

export function CardsPage() {
  const data = useAppData()
  const { cards, settings, plan } = data
  const now = useNow(30_000)
  const today = toDateKey(new Date(now))
  const languages = LANGUAGE_IDS.filter((language) => cards.some((card) => card.language === language))
  const [scope, setScope] = useLanguageScope(languages)
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const queue = buildQueue(cards, settings.cards, scope, now)
  const missingCount = addFinishedScenes(data).cards.length - cards.length
  const query = toSearchable(search)
  const found = cards
    .filter((card) => scope === 'all' || card.language === scope)
    .filter((card) => toSearchable(`${card.text} ${card.es} ${card.note ?? ''}`).includes(query))
    // Las más recientes arriba: son las que más se revisan o corrigen.
    .reverse()
  const visible = found.filter((card, index) => index < visibleCount || card.id === editingId)

  /** Quita los filtros que pudieran esconder la tarjeta. */
  const openExisting = (card: Flashcard) => {
    setScope('all')
    setSearch('')
    setEditingId(card.id)
  }

  return (
    <>
      <PageHeader eyebrow="Repaso espaciado" title="Tarjetas" />
      <Card className="cards-today">
        <p className="cards-today-count" role="status">
          {describeQueue(queue)}
        </p>
        {queue.heldBackCount > 0 && (
          <p className="hint">Por tu límite diario, {queue.heldBackCount} más quedan para otros días.</p>
        )}
        {queue.cards.length > 0 && (
          <div className="actions">
            <Link
              to={scope === 'all' ? '/cards/review' : `/cards/review?language=${scope}`}
              className="button button-primary"
            >
              Repasar
            </Link>
          </div>
        )}
      </Card>

      {missingCount > 0 && (
        <div className="notice cards-missing">
          <p>
            {missingCount === 1
              ? 'Falta 1 palabra de las escenas que ya terminaste.'
              : `Faltan ${missingCount} palabras de las escenas que ya terminaste.`}
          </p>
          <button type="button" className="button" onClick={() => getStore().update(addFinishedScenes)}>
            Agregar como tarjetas
          </button>
        </div>
      )}

      <details className="card new-card">
        <summary>Nueva tarjeta</summary>
        <CardForm
          defaultLanguage={scope === 'all' ? currentPhase(plan, today).main : scope}
          submitLabel="Agregar tarjeta"
          onOpenExisting={openExisting}
          onSave={(content) => {
            getStore().update((current) => addCard(current, content, Date.now()))
            setMessage(`Agregada: ${content.text} = ${content.es}.`)
          }}
        />
        <p className="message" role="status">
          {message}
        </p>
      </details>

      {cards.length === 0 ? (
        <div>
          <p className="hint">
            Todavía no tienes tarjetas. Al terminar una escena en modo Leer se agrega su vocabulario.
          </p>
          <Link to="/scenes" className="text-link">
            Ver escenas
          </Link>
        </div>
      ) : (
        <>
          <LanguageFilter languages={languages} value={scope} onChange={setScope} />
          <label className="field">
            <span>Buscar</span>
            <input
              type="search"
              autoComplete="off"
              placeholder="Palabra, traducción o nota"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <p className="hint" role="status">
            {found.length === 1 ? '1 tarjeta' : `${found.length} tarjetas`}
          </p>
          <ul className="card-list">
            {visible.map((card) => (
              <CardItem
                key={card.id}
                card={card}
                today={today}
                isEditing={card.id === editingId}
                onEdit={(target) => {
                  if (target && target.id !== card.id) openExisting(target)
                  else setEditingId(target?.id ?? null)
                }}
              />
            ))}
          </ul>
          {found.length > visibleCount && (
            <button
              type="button"
              className="button button-wide"
              onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}
            >
              Mostrar más
            </button>
          )}
        </>
      )}
    </>
  )
}
