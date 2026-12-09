import type { ErrorType, Gender, LanguageId } from '../types'

export interface Character {
  id: string
  name: string
  roleEs: string
  /** Código de voz, por ejemplo "de-DE". */
  lang: string
  pitch: number
  rate: number
}

/** Texto en el idioma de la escena con su traducción. */
export interface Phrase {
  text: string
  es: string
}

/** Palabra del vocabulario, con lo que hará falta en su tarjeta de repaso. */
export interface VocabularyItem extends Phrase {
  pinyin: string | null
  gender: Gender | null
  note: string | null
}

export interface LineNode extends Phrase {
  id: string
  type: 'line'
  speaker: string
  next: string
}

interface OptionBase extends Phrase {
  explanation: string
  /** Otras frases válidas al hablar o escribir. */
  accept: string[]
}

export type AdvancingOption = OptionBase & { result: 'correcto' | 'rama'; next: string }
export type ErrorOption = OptionBase & { result: 'error'; errorType: ErrorType }
export type SceneOption = AdvancingOption | ErrorOption

export interface ChoiceNode {
  id: string
  type: 'choice'
  options: SceneOption[]
}

export interface EndNode {
  id: string
  type: 'end'
}

export type SceneNode = LineNode | ChoiceNode | EndNode

export interface Scene {
  id: string
  language: LanguageId
  level: string
  unit: number
  title: string
  titleEs: string
  goalEs: string
  characters: Character[]
  keyPoints: Phrase[]
  vocabulary: VocabularyItem[]
  start: string
  nodes: Map<string, SceneNode>
}
