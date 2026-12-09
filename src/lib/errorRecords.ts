import type { WrittenResult } from './cards/questions'
import { createId } from './id'
import { correctOption } from './scenes/engine'
import type { ChoiceNode, ErrorOption } from './scenes/types'
import type { ErrorSource, Flashcard, Grade, LanguageId, SavedError, SceneMode } from './types'

// Arma el detalle de cada error para guardarlo con addErrors() (errorLog.ts). Funciones puras, salvo el id.

export interface SceneErrorInput {
  scene: { id: string; language: LanguageId }
  mode: SceneMode
  choice: ChoiceNode
  /** La opción de error elegida, escrita o dicha; null = lo escrito o dicho no corresponde a ninguna. */
  option: ErrorOption | null
  /** Lo que se escribió o dijo tal cual; null = se eligió tocando una opción. */
  input: string | null
}

/** Al elegir tocando, aunque sea en el modo Hablar, la fuente es la escena. */
function sceneSource(mode: SceneMode, input: string | null): ErrorSource {
  if (input === null) return 'escena'
  return mode === 'escribir' ? 'escritura' : 'habla'
}

/** null = no hay nada que guardar: sin opción ni texto, o un texto vacío («No te oigo»). */
export function sceneError({ scene, mode, choice, option, input }: SceneErrorInput, now: number): SavedError | null {
  const written = input?.trim() ?? null
  if (written === '' || (option === null && written === null)) return null
  return {
    id: createId(),
    at: new Date(now).toISOString(),
    language: scene.language,
    source: sceneSource(mode, written),
    sceneId: scene.id,
    nodeId: choice.id,
    mode,
    errorType: option?.errorType ?? null,
    chosen: written === null ? (option?.text ?? null) : null,
    written,
    expected: correctOption(choice).text,
  }
}

/** Desde cuántas «Otra vez» en la historia de una tarjeta se guarda cada una como error. */
export const AGAIN_THRESHOLD = 3

/** Lo que se escribió en la tarjeta; null = se respondió mentalmente. «No la recuerdo» llega con texto vacío. */
export type WrittenAnswer = { text: string; result: WrittenResult } | null

/**
 * Un repaso guarda como máximo un error: la respuesta escrita incorrecta (un artículo equivocado es de
 * gramática; un error de dedo no cuenta) o, desde la tercera, cada «Otra vez». `card` es la tarjeta antes de
 * este repaso.
 */
export function cardError(card: Flashcard, grade: Grade, written: WrittenAnswer, now: number): SavedError | null {
  const kind = written && written.text.trim() !== '' ? written.result.kind : null
  const isWrittenWrong = kind === 'wrong' || kind === 'article'
  const againCount = card.reviews.filter(([, previous]) => previous === 1).length + (grade === 1 ? 1 : 0)
  const isRepeatedAgain = grade === 1 && againCount >= AGAIN_THRESHOLD
  if (!isWrittenWrong && !isRepeatedAgain) return null
  return {
    id: createId(),
    at: new Date(now).toISOString(),
    language: card.language,
    source: 'tarjeta',
    sceneId: null,
    nodeId: null,
    mode: null,
    errorType: kind === 'article' ? 'gramatica' : null,
    chosen: null,
    written: isWrittenWrong ? (written?.text.trim() ?? null) : null,
    expected: card.text,
  }
}
