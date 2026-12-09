import { findConfusingWord } from '../lib/scenes/english'
import type { LanguageId } from '../lib/types'

interface SpellingNotesProps {
  /** Palabras bien escritas a las que les faltó una letra especial o el apóstrofo. */
  words: string[]
  language: LanguageId
}

export function SpellingNotes({ words, language }: SpellingNotesProps) {
  if (words.length === 0) return null
  const list = <strong lang={language}>{words.join(', ')}</strong>
  if (language !== 'en') return <p>Cuida las letras especiales: {list}.</p>
  return (
    <>
      <p>Cuida el apóstrofo: {list}.</p>
      {words.map((contraction) => {
        const confusing = findConfusingWord(contraction)
        return (
          confusing && (
            <p key={contraction}>
              ⚠ Sin apóstrofo cambia el significado: <strong lang="en">{confusing.word}</strong> = {confusing.meaning};{' '}
              <strong lang="en">{contraction}</strong> = <span lang="en">{confusing.fullForm}</span>.
            </p>
          )
        )
      })}
    </>
  )
}
