import { SCENE_MODES } from '../types'
import type { ErrorType, SceneMode } from '../types'

export const MODES: Record<SceneMode, { name: string; detail: string }> = {
  leer: { name: 'Leer', detail: 'Lees y escuchas con traducción, y eliges la respuesta.' },
  escuchar: { name: 'Escuchar', detail: 'Solo audio, también en las respuestas. El texto aparece al contestar.' },
  hablar: { name: 'Hablar', detail: 'Dices la respuesta en voz alta. Sin micrófono, la eliges tocando.' },
  escribir: { name: 'Escribir', detail: 'Ves la idea en español y escribes la respuesta.' },
}

export const ERROR_NAMES: Record<ErrorType, string> = {
  gramatica: 'Gramática',
  trato: 'Trato (tú o usted)',
  significado: 'Significado',
  natural: 'Naturalidad',
}

export const findMode = (value: string | null): SceneMode | undefined => SCENE_MODES.find((mode) => mode === value)

/**
 * Las direcciones viejas decían ?level=4 en lugar de ?modo=escribir. Devuelve los parámetros al día, con
 * los demás intactos; null = la dirección ya es actual.
 */
export function updateOldSearch(params: URLSearchParams): string | null {
  const level = params.get('level')
  if (level === null) return null
  const updated = new URLSearchParams(params)
  updated.delete('level')
  const mode = SCENE_MODES[Number(level) - 1]
  if (mode && !updated.has('modo')) updated.set('modo', mode)
  return updated.toString()
}
