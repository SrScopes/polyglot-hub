import { matchSpoken, validPhrases } from '../../../src/lib/scenes/match'
import type { ChoiceNode } from '../../../src/lib/scenes/types'
import type { LanguageId } from '../../../src/lib/types'
import { trapsHeard } from './trampas'
import type { Trap } from './trampas'
import { toVoskWords, UNKNOWN } from './vosk'

/** Lo que haría la app: el tipo de la opción reconocida, o «repetir» si no está claro. */
export type Decision = 'correcto' | 'rama' | 'error' | 'repetir'

export type RecognitionMode = 'libre' | 'limitado'

/** La app tal cual: matchSpoken sin modificar. */
export function appDecision(choice: ChoiceNode, heard: string, language: LanguageId): Decision {
  const match = matchSpoken(choice, heard.trim() ? [heard] : [], language)
  return match ? (choice.options[match.index]?.result ?? 'repetir') : 'repetir'
}

export interface RuleDecision {
  decision: Decision
  /** Palabras de la frase más parecida que el motor no entendió (marcadas con [unk]). */
  notUnderstood: string[]
}

export interface TrapDecision {
  decision: Decision
  /** Las trampas que se oyeron: la palabra que se marcaría como mal pronunciada y sus contrastes. */
  heardTraps: Trap[]
}

/**
 * Regla de la trampa (decisión del usuario, 12 dic 2026), solo en el banco: si lo entendido contiene una palabra
 * trampa, no se acepta ni cuenta como error; se pide repetir y se marca la palabra. Si no, decide la regla [unk].
 * Se aplica a las palabras tal como las da Vosk, antes de simplify(), que igualaría «schön» y «schon».
 */
export function trapDecision(choice: ChoiceNode, heard: string, language: LanguageId, traps: Trap[]): TrapDecision {
  const heardTraps = trapsHeard(heard, traps)
  if (heardTraps.length) return { decision: 'repetir', heardTraps }
  return { decision: ruleDecision(choice, heard, language, 'limitado').decision, heardTraps }
}

/** Palabras en común, en orden (subsecuencia común más larga). Devuelve qué palabras de `phrase` entraron. */
function commonWords(phrase: string[], heard: string[]): boolean[] {
  const table = Array.from({ length: phrase.length + 1 }, () => new Array<number>(heard.length + 1).fill(0))
  for (let row = phrase.length - 1; row >= 0; row -= 1) {
    for (let column = heard.length - 1; column >= 0; column -= 1) {
      table[row]![column] =
        phrase[row] === heard[column]
          ? table[row + 1]![column + 1]! + 1
          : Math.max(table[row + 1]![column]!, table[row]![column + 1]!)
    }
  }
  const kept = new Array<boolean>(phrase.length).fill(false)
  let row = 0
  let column = 0
  while (row < phrase.length && column < heard.length) {
    if (phrase[row] === heard[column]) {
      kept[row] = true
      row += 1
      column += 1
    } else if (table[row + 1]![column]! >= table[row]![column + 1]!) row += 1
    else column += 1
  }
  return kept
}

/**
 * Regla del usuario, solo en el banco: en modo limitado, si lo entendido contiene [unk], la respuesta
 * no se acepta ni cuenta como error; se pide repetir y se marca qué parte no se entendió.
 * En cualquier otro caso decide la app tal cual.
 */
export function ruleDecision(
  choice: ChoiceNode,
  heard: string,
  language: LanguageId,
  mode: RecognitionMode,
): RuleDecision {
  const heardWords = heard.split(/\s+/).filter(Boolean)
  if (mode !== 'limitado' || !heardWords.includes(UNKNOWN)) {
    return { decision: appDecision(choice, heard, language), notUnderstood: [] }
  }
  // La frase válida con más palabras en común es la que probablemente se quiso decir.
  const known = heardWords.filter((word) => word !== UNKNOWN)
  const [best] = choice.options
    .flatMap((option) => validPhrases(option))
    .map((phrase) => {
      const words = toVoskWords(phrase).split(' ')
      const kept = commonWords(words, known)
      return { words, kept, score: kept.filter(Boolean).length }
    })
    .sort((a, b) => b.score - a.score)
  const notUnderstood = best ? best.words.filter((_, index) => !best.kept[index]) : []
  return { decision: 'repetir', notUnderstood }
}
