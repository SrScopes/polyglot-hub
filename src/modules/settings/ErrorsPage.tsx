import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { LanguageSymbol } from '../../components/LanguageSymbol'
import { PageHeader } from '../../components/PageHeader'
import { formatDateTime } from '../../lib/dates'
import { countErrorHistory, latestErrors } from '../../lib/errorLog'
import { useAppData } from '../../lib/hooks'
import { LANGUAGE_NAMES } from '../../lib/plan'
import { findScene } from '../../lib/scenes/library'
import { ERROR_NAMES, MODES } from '../../lib/scenes/modes'
import { LANGUAGE_IDS, SUMMARY_TYPES } from '../../lib/types'
import type { SavedError, SummaryType } from '../../lib/types'

const VISIBLE_COUNT = 20

const TYPE_NAMES: Record<SummaryType, string> = { ...ERROR_NAMES, 'sin-tipo': 'Sin tipo' }

/** «Escena "Primer día en la obra", modo Escribir» o «Tarjeta». */
function describeOrigin({ source, sceneId, mode }: SavedError): string {
  if (source === 'tarjeta') return 'Tarjeta'
  if (source === 'examen') return 'Examen'
  const title = findScene(sceneId ?? undefined)?.titleEs
  return `Escena${title ? ` «${title}»` : ''}${mode ? `, modo ${MODES[mode].name}` : ''}`
}

/** Lo que hizo la persona: la opción elegida, lo escrito o lo que entendió el micrófono. */
function describeAnswer({ source, chosen, written }: SavedError): { label: string; text: string | null } | null {
  if (chosen !== null) return { label: 'Elegiste', text: chosen }
  if (written !== null) return { label: source === 'habla' ? 'Se entendió' : 'Escribiste', text: written }
  return source === 'tarjeta' ? { label: 'La calificaste «Otra vez» varias veces', text: null } : null
}

/** Vista previa de los errores guardados. El repaso de refuerzo llega más adelante. */
export function ErrorsPage() {
  const { errorLog, errorSummary } = useAppData()
  const totals = countErrorHistory({ errorLog, errorSummary })
  const latest = latestErrors(errorLog, VISIBLE_COUNT)
  return (
    <>
      <PageHeader eyebrow="Solo en este equipo y en tus respaldos" title="Mis errores" />
      <p>
        <Link to="/settings" className="text-link">
          ← Volver a Ajustes
        </Link>
      </p>
      {totals.total === 0 ? (
        <Card>
          <p>Todavía no hay errores guardados. Aparecerán al fallar en una escena o en una tarjeta.</p>
        </Card>
      ) : (
        <>
          <p className="hint">
            {totals.total === 1 ? '1 error guardado' : `${totals.total} errores guardados`}. Más adelante, la app los
            usará para un repaso de refuerzo.
          </p>
          <div className="grid">
            <Card title="Por tipo" smallTitle>
              <dl className="error-counts">
                {SUMMARY_TYPES.filter((type) => totals.byType[type] > 0).map((type) => (
                  <div key={type}>
                    <dt>{TYPE_NAMES[type]}</dt>
                    <dd>{totals.byType[type]}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card title="Por idioma" smallTitle>
              <dl className="error-counts">
                {LANGUAGE_IDS.filter((id) => totals.byLanguage[id] > 0).map((id) => (
                  <div key={id}>
                    <dt>{LANGUAGE_NAMES[id]}</dt>
                    <dd>{totals.byLanguage[id]}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>
          <Card title={latest.length === 1 ? 'El último' : `Los últimos ${latest.length}`} smallTitle>
            <ul className="recent-list">
              {latest.map((error) => {
                const answer = describeAnswer(error)
                return (
                  <li key={error.id}>
                    <span className="language-tile" data-language={error.language}>
                      <LanguageSymbol language={error.language} />
                    </span>
                    <span className="recent-text">
                      <strong>{describeOrigin(error)}</strong>
                      {answer && (
                        <span>
                          {answer.label}
                          {answer.text !== null && (
                            <>
                              : <span lang={error.language}>{answer.text}</span>
                            </>
                          )}
                        </span>
                      )}
                      <span>
                        Correcto: <span lang={error.language}>{error.expected}</span>
                      </span>
                      <span className="hint">
                        {TYPE_NAMES[error.errorType ?? 'sin-tipo']} · {formatDateTime(Date.parse(error.at))}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </Card>
        </>
      )}
    </>
  )
}
