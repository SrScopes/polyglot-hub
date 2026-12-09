import { useRef } from 'react'
import { SPECIAL_LETTERS } from '../lib/scenes/match'
import type { LanguageId } from '../lib/types'

interface AnswerFieldProps {
  language: LanguageId
  value: string
  onChange: (text: string) => void
}

/** Campo para escribir en otro idioma, con botones para las letras que faltan en un teclado en español. */
export function AnswerField({ language, value, onChange }: AnswerFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  /** Escribe la letra donde está el cursor. */
  const insertLetter = (letter: string) => {
    const input = inputRef.current
    if (!input) return
    input.focus()
    input.setRangeText(letter, input.selectionStart ?? value.length, input.selectionEnd ?? value.length, 'end')
    onChange(input.value)
  }

  return (
    <>
      <label className="field">
        <span>Tu respuesta</span>
        <input
          ref={inputRef}
          type="text"
          lang={language}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="sentences"
          spellCheck={false}
          // En el celular no, porque el teclado taparía la pregunta.
          autoFocus={window.matchMedia('(pointer: fine)').matches}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="letter-keys">
        {SPECIAL_LETTERS[language]?.map((letter) => (
          <button
            key={letter}
            type="button"
            className="icon-button"
            aria-label={`Escribir ${letter}`}
            onClick={() => insertLetter(letter)}
          >
            {letter}
          </button>
        ))}
      </div>
    </>
  )
}
