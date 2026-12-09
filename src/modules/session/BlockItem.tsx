import { LanguageLabel } from '../../components/LanguageLabel'
import { LanguageSelect } from '../../components/LanguageSelect'
import { Timer } from '../../components/Timer'
import { prepareAlert } from '../../lib/alert'
import { describeMaterial, LANGUAGE_NAMES } from '../../lib/plan'
import { finishBlock, pauseBlock, setBlockLanguage, startBlock } from '../../lib/session'
import { getStore } from '../../lib/storage'
import type { SessionBlock } from '../../lib/types'
import { useActivities } from '../../lib/useActivities'
import { BlockActivity } from './BlockActivity'

export function BlockItem({ block }: { block: SessionBlock }) {
  const { update } = getStore()
  const { suggest, open } = useActivities()
  const activity = suggest(block)
  const isDone = block.status === 'done'
  const isOpen = block.status === 'running' || block.status === 'paused'
  const canChooseLanguage = block.status === 'pending' && block.languageOptions.length > 1

  const resume = () => {
    prepareAlert()
    update((data) => startBlock(data, block.id, Date.now()))
  }

  return (
    <li className="card block" data-status={block.status}>
      <div className="row">
        <div>
          <h2>{block.title}</h2>
          {block.language && !canChooseLanguage && <LanguageLabel language={block.language} />}
          {isDone && block.material && <p className="hint">{describeMaterial(block.material)}</p>}
        </div>
        <span className="tag">{isDone ? `✓ ${block.loggedMinutes} min registrados` : `${block.plannedMinutes} min`}</span>
      </div>

      {isOpen && (
        <Timer
          block={block}
          // Una escena se reanuda al abrirla, con el botón de la actividad.
          onStart={activity.kind === 'scene' ? undefined : resume}
          onPause={() => update((data) => pauseBlock(data, block.id, Date.now()))}
          onFinish={() => update((data) => finishBlock(data, block.id, Date.now()))}
        />
      )}

      {canChooseLanguage && (
        <div className="block-start">
          <LanguageSelect
            label="Idioma"
            value={block.language}
            options={block.languageOptions}
            onChange={(language) => update((data) => setBlockLanguage(data, block.id, language))}
          />
          {activity.kind === 'review' && (
            <button type="button" className="button button-primary" onClick={() => open({ block, activity })}>
              {activity.scope === 'all' || activity.scope === block.language
                ? 'Iniciar'
                : `Repasar ${LANGUAGE_NAMES[activity.scope].toLowerCase()}`}
            </button>
          )}
        </div>
      )}

      {!isDone && <BlockActivity block={block} activity={activity} onOpen={(chosen) => open({ block, activity: chosen })} />}
    </li>
  )
}
