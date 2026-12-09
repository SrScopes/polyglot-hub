import type { ErrorCounts, ErrorType } from '../types'
import type { ChoiceNode, LineNode, Scene, SceneOption } from './types'

// Motor de la conversación: funciones puras, sin voz ni pantalla.

export type TranscriptItem =
  | { kind: 'line'; turn: number; line: LineNode }
  | { kind: 'reply'; turn: number; option: SceneOption; said: string }

export interface SceneMistake {
  type: ErrorType
  said: string
  explanation: string
  correct: string
}

export interface Feedback {
  option: SceneOption
  /** Palabras aceptadas a las que les faltó una letra especial o el apóstrofo, ya bien escritas. */
  spellingFixes: string[]
  wasRevealed: boolean
}

export interface SceneState {
  /** null cuando ya no hay más preguntas. */
  choice: ChoiceNode | null
  /** Aumenta cada vez que el usuario vuelve a tener la palabra. */
  turn: number
  transcript: TranscriptItem[]
  /** Posiciones de choice.options en el orden en que se muestran. */
  order: number[]
  /** Opciones ya usadas en cada pregunta. */
  used: Record<string, number[]>
  feedback: Feedback | null
  /** Intentos fallidos en el turno actual. */
  failedAttempts: number
  mistakes: SceneMistake[]
  spellingFixes: string[]
  revealedCount: number
}

type Random = () => number

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other] as T, result[index] as T]
  }
  return result
}

/** Agrega las líneas de los personajes hasta la siguiente pregunta o el final. */
function advance(scene: Scene, state: SceneState, nodeId: string, random: Random): SceneState {
  const turn = state.turn + 1
  const transcript = [...state.transcript]
  let node = scene.nodes.get(nodeId)
  while (node?.type === 'line') {
    transcript.push({ kind: 'line', turn, line: node })
    node = scene.nodes.get(node.next)
  }
  const choice = node?.type === 'choice' ? node : null
  return {
    ...state,
    turn,
    transcript,
    choice,
    order: choice ? shuffle([...choice.options.keys()], random) : [],
    feedback: null,
    failedAttempts: 0,
  }
}

export function createSceneState(scene: Scene, random: Random = Math.random): SceneState {
  const empty: SceneState = {
    choice: null,
    turn: 0,
    transcript: [],
    order: [],
    used: {},
    feedback: null,
    failedAttempts: 0,
    mistakes: [],
    spellingFixes: [],
    revealedCount: 0,
  }
  return advance(scene, empty, scene.start, random)
}

export function correctOption(choice: ChoiceNode): SceneOption {
  const option = choice.options.find((candidate) => candidate.result === 'correcto')
  if (!option) throw new Error(`La pregunta ${choice.id} no tiene opción correcta`)
  return option
}

/** true si la respuesta ya se dio y solo falta continuar. */
export function isAnswered(state: SceneState): boolean {
  return state.feedback !== null && state.feedback.option.result !== 'error'
}

interface AnswerDetails {
  /** Variante de "accept" que se dijo o escribió, si no fue la frase de la opción. */
  said?: string
  spellingFixes?: string[]
  wasRevealed?: boolean
}

export function answer(state: SceneState, index: number, details: AnswerDetails = {}): SceneState {
  const { choice } = state
  const option = choice?.options[index]
  if (!choice || !option || isAnswered(state)) return state

  const { said = option.text, spellingFixes = [], wasRevealed = false } = details
  const usedHere = state.used[choice.id] ?? []
  const next: SceneState = {
    ...state,
    used: { ...state.used, [choice.id]: usedHere.includes(index) ? usedHere : [...usedHere, index] },
    feedback: { option, spellingFixes, wasRevealed },
  }
  if (option.result === 'error') {
    const { errorType: type, explanation } = option
    return {
      ...next,
      failedAttempts: state.failedAttempts + 1,
      mistakes: [...state.mistakes, { type, said, explanation, correct: correctOption(choice).text }],
    }
  }
  return {
    ...next,
    transcript: [...state.transcript, { kind: 'reply', turn: state.turn, option, said }],
    spellingFixes: [...new Set([...state.spellingFixes, ...spellingFixes])],
    revealedCount: state.revealedCount + (wasRevealed ? 1 : 0),
  }
}

/** La frase escrita no corresponde a ninguna opción: cuenta como intento, pero no como error. */
export function failAttempt(state: SceneState): SceneState {
  if (!state.choice || isAnswered(state)) return state
  return { ...state, feedback: null, failedAttempts: state.failedAttempts + 1 }
}

export function revealAnswer(state: SceneState): SceneState {
  if (!state.choice) return state
  return answer(state, state.choice.options.indexOf(correctOption(state.choice)), { wasRevealed: true })
}

export function continueScene(scene: Scene, state: SceneState, random: Random = Math.random): SceneState {
  const option = state.feedback?.option
  if (!option || option.result === 'error') return state
  return advance(scene, state, option.next, random)
}

export function countMistakes(mistakes: SceneMistake[]): ErrorCounts {
  const counts: ErrorCounts = { gramatica: 0, trato: 0, significado: 0, natural: 0 }
  for (const { type } of mistakes) counts[type] += 1
  return counts
}
