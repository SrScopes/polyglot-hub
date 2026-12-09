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
  /** heard: lo que entendió el reconocimiento, para guardarlo si es un error. */
  onMatch: (match: SpokenMatch, heard: string) => void
  /** Se entendió algo que no es ninguna opción. Si no se oyó nada, no se llama: no es un error. */
  onUnclear: (heard: string) => void
}

export function SpeakReply({ choice, language, onMatch, onUnclear }: SpeakReplyProps) {
  /** Lo que se entendió sin reconocer ninguna opción; '' si no se oyó nada. */
  const [unclear, setUnclear] = useState<string | null>(null)
  const mic = useListening(language, (heard) => {
    const match = matchSpoken(choice, heard, language)
    const [first = ''] = heard
    setUnclear(match ? null : first)
    if (match) onMatch(match, first || match.phrase)
    else if (first.trim()) onUnclear(first)
  })
  return (
    <div className="speak-reply">
      <MicControl mic={mic} language={language} showSettingsLink />
      <p className="message" role="status">
        {!mic.isListening && unclear === '' && 'No se oyó nada. Inténtalo de nuevo; no cuenta como error.'}
        {!mic.isListening && unclear && (
          <>
            Entendí «<span lang={language}>{unclear}</span>» y no sé cuál opción es. Repítela; no cuenta en el
            resultado de la escena.
          </>
        )}
      </p>
    </div>
  )
}
