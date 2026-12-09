import type { ErrorType, SceneLevel } from '../types'

export const LEVELS: Record<SceneLevel, { name: string; detail: string }> = {
  1: { name: 'Leer', detail: 'Lees y escuchas con traducción, y eliges la respuesta.' },
  2: { name: 'Escuchar', detail: 'Solo audio, también en las respuestas. El texto aparece al contestar.' },
  3: { name: 'Hablar', detail: 'Dices la respuesta en voz alta. Sin micrófono, la eliges tocando.' },
  4: { name: 'Escribir', detail: 'Ves la idea en español y escribes la respuesta.' },
}

export const ERROR_NAMES: Record<ErrorType, string> = {
  gramatica: 'Gramática',
  trato: 'Trato (tú o usted)',
  significado: 'Significado',
  natural: 'Naturalidad',
}
