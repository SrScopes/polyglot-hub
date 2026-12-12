// Voces nativas de Common Voice (CC0): solo para medir reconocimiento, nunca para sintetizar ni clonar voces.
// Los clips viven en nativos/<conjunto>/, que git ignora; scripts/elegir-nativos.mjs los prepara.
import type { ChoiceNode } from '../../../src/lib/scenes/types'
import type { LanguageId } from '../../../src/lib/types'
import { appDecision } from './decision'
import type { Decision } from './decision'
import { toVoskWords } from './vosk'
import type { Audio } from './wav'

/** nativos/<conjunto>/lista.json */
export interface NativeList {
  conjunto: string
  idioma: LanguageId
  /** Habla leída (Scripted) o espontánea (Spontaneous): se reportan por separado. */
  tipo: 'leida' | 'espontanea'
  clips: { archivo: string; frase: string }[]
}

/** Los modelos de Vosk entienden audio de 16 kHz; el navegador decodifica el MP3 y lo convierte. */
const SAMPLE_RATE = 16000

/** MP3 (u otro formato que el navegador sepa abrir) → muestras de un canal a 16 kHz. Sin ffmpeg. */
export async function decodeClip(buffer: ArrayBuffer): Promise<Audio> {
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const decoded = await context.decodeAudioData(buffer)
  return { samples: decoded.getChannelData(0), sampleRate: decoded.sampleRate }
}

/** Unidades que se comparan: palabras, o caracteres en chino (que no separa palabras con espacios). */
export function units(text: string, language: LanguageId): string[] {
  let plain = toVoskWords(text)
  // En ruso, «ё» suele escribirse «е»: el modelo y las frases no siempre coinciden y no es error de quien habla.
  if (language === 'ru') plain = plain.replaceAll('ё', 'е')
  if (language === 'zh') return [...plain.replace(/ /g, '')]
  return plain ? plain.split(' ') : []
}

/** Distancia de edición: cuántas unidades hay que cambiar, quitar o agregar para pasar de una a otra. */
function editDistance(reference: string[], heard: string[]): number {
  let previous = Array.from({ length: heard.length + 1 }, (_, index) => index)
  for (let row = 1; row <= reference.length; row += 1) {
    const current = [row]
    for (let column = 1; column <= heard.length; column += 1) {
      const change = reference[row - 1] === heard[column - 1] ? 0 : 1
      current[column] = Math.min(previous[column]! + 1, current[column - 1]! + 1, previous[column - 1]! + change)
    }
    previous = current
  }
  return previous[heard.length]!
}

export interface ErrorCount {
  /** Unidades equivocadas, faltantes o sobrantes. */
  errores: number
  /** Unidades de la frase de referencia. */
  total: number
}

/** Para la tasa de error por palabra (WER) o por carácter (CER): errores / total, sumados sobre todos los clips. */
export function countErrors(reference: string, heard: string, language: LanguageId): ErrorCount {
  const expected = units(reference, language)
  return { errores: editDistance(expected, units(heard, language)), total: expected.length }
}

/**
 * ¿La app lo aceptaría? Una pregunta con una sola opción, la frase del clip, como respuesta correcta.
 * Es el equivalente del grupo A para una voz nativa. matchSpoken (vía appDecision) se usa sin cambios.
 */
export function nativeDecision(sentence: string, heard: string, language: LanguageId): Decision {
  return appDecision(nativeChoice(sentence), heard, language)
}

/** Una pregunta con una sola opción, la frase del clip, como respuesta correcta. */
export function nativeChoice(sentence: string): ChoiceNode {
  return {
    id: 'nativo',
    type: 'choice',
    options: [{ text: sentence, es: '', explanation: '', accept: [], result: 'correcto', next: 'fin' }],
  }
}
