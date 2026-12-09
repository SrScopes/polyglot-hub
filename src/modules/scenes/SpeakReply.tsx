import { useState } from 'react'
import { MicControl } from '../../components/MicControl'
import { matchSpoken } from '../../lib/scenes/match'
import type { SpokenMatch } from '../../lib/scenes/match'
import type { ChoiceNode } from '../../lib/scenes/types'
import { useListening } from '../../lib/speech/useListening'
import type { LanguageId } from '../../lib/types'

interface SpeakReplyProps {
  choice: ChoiceNode
  language: LanguageId
  onMatch: (match: SpokenMatch) => void
}

export function SpeakReply({ choice, language, onMatch }: SpeakReplyProps) {
  /** Lo que se entendió sin reconocer ninguna opción; '' si no se oyó nada. */
  const [unclear, setUnclear] = useState<string | null>(null)
  const mic = useListening(language, (heard) => {
    const match = matchSpoken(choice, heard, language)
    setUnclear(match ? null : (heard[0] ?? ''))
    if (match) onMatch(match)
  })
  return (
    <div className="speak-reply">
      <MicControl mic={mic} language={language} showSettingsLink />
      <p className="message" role="status">
        {!mic.isListening && unclear === '' && 'No se oyó nada. Inténtalo de nuevo; no cuenta como error.'}
        {!mic.isListening && unclear && (
          <>
            Entendí «<span lang={language}>{unclear}</span>» y no sé cuál opción es. Repítela; no cuenta como error.
          </>
        )}
      </p>
    </div>
  )
}
