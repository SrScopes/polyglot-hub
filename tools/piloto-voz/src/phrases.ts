import type { ChoiceNode } from '../../../src/lib/scenes/types'
import type { LanguageId } from '../../../src/lib/types'
import { loadScene } from './scene'

/**
 * A: correcta bien dicha (debe aceptarse). B: opción de error dicha con claridad (no debe aceptarse).
 * C: correcta mal pronunciada a propósito (no debe aceptarse). X: algo fuera de las opciones (solo demostración).
 */
export type Group = 'A' | 'B' | 'C' | 'X'

export interface TestPhrase {
  /** También es el nombre del WAV: grabaciones/<equipo>/<id>.wav o muestras/<id>-<voz>.wav. */
  id: string
  language: LanguageId
  group: Group
  sceneId: string
  /** La pregunta de la escena cuyas opciones forman la lista limitada. */
  choiceId: string
  /** Lo que hay que decir. */
  say: string
  /** Solo en el grupo C: cómo equivocarse. */
  howTo?: string
  /** Lleva nombres técnicos que el modelo quizá no conoce: se reporta aparte y no cuenta en el porcentaje de su grupo. */
  technical?: boolean
  /**
   * Solo en el grupo C: el contraste de la lista de trampas que corresponde al error pedido en `howTo` y la palabra
   * donde se pidió, o null si ese error no puede tener trampa. Sale de la instrucción con que se grabó, no de lo que
   * se oyó. La palabra importa: una frase puede tener trampas del mismo contraste en otra palabra.
   */
  contrast?: IntendedContrast | null
}

export interface IntendedContrast {
  id: string
  word: string
}

/** Solo para comprobar el banco con las voces de Windows (scripts/generar-muestras.ps1). */
export const DEMO_PHRASES: TestPhrase[] = [
  {
    id: 'demo-correcta',
    language: 'en',
    group: 'A',
    sceneId: 'en-b1-01',
    choiceId: 'c1',
    say: "Of course. I'm a civil engineering student in my final semester, and I'm currently completing my degree.",
  },
  {
    id: 'demo-error',
    language: 'en',
    group: 'B',
    sceneId: 'en-b1-01',
    choiceId: 'c1',
    say: 'Of course. I have thirty years and I study civil engineering.',
  },
  {
    id: 'demo-casi',
    language: 'en',
    group: 'C',
    sceneId: 'en-b1-01',
    choiceId: 'c1',
    say: "Of course. I'm a civil engineering student in my final semester, and I'm currently completing my degree.",
    howTo: 'Di «seminar» en vez de «semester» y «diploma» en vez de «degree».',
  },
  {
    id: 'demo-fuera',
    language: 'en',
    group: 'X',
    sceneId: 'en-b1-01',
    choiceId: 'c1',
    say: 'I would like a cup of coffee and a sandwich, please.',
  },
]

interface PhraseSpec {
  id: string
  group: 'A' | 'B' | 'C'
  sceneId: string
  choiceId: string
  /** Número de la opción en la escena, desde 1. */
  option: number
  howTo?: string
  technical?: boolean
  contrast?: IntendedContrast | null
}

/** El texto sale de la escena (ya con «Alex»), y se revisa que el grupo corresponda al tipo de opción. */
function fromScene({ id, group, sceneId, choiceId, option, howTo, technical, contrast }: PhraseSpec): TestPhrase {
  const scene = loadScene(sceneId)
  const node = scene.nodes.get(choiceId)
  const chosen = node?.type === 'choice' ? node.options[option - 1] : undefined
  if (!chosen) throw new Error(`${id}: ${sceneId} no tiene la opción ${option} en ${choiceId}.`)
  const expected = group === 'B' ? 'error' : 'correcto'
  if (chosen.result !== expected) throw new Error(`${id}: la opción ${option} de ${choiceId} no es «${expected}».`)
  return {
    id,
    language: scene.language,
    group,
    sceneId,
    choiceId,
    say: chosen.text,
    ...(howTo ? { howTo } : {}),
    ...(technical ? { technical } : {}),
    ...(contrast !== undefined ? { contrast } : {}),
  }
}

/** Las frases del piloto (Paso 3). */
export const PHRASES: TestPhrase[] = (
  [
    // A · Correctas bien dichas: deben aceptarse.
    { id: 'en-a-01', group: 'A', sceneId: 'en-b1-01', choiceId: 'c1', option: 1 },
    // ETABS, SAP2000 y STAAD.Pro: se reporta aparte como «vocabulario técnico», fuera del porcentaje del grupo A.
    { id: 'en-a-02', group: 'A', sceneId: 'en-b1-01', choiceId: 'c3', option: 1, technical: true },
    { id: 'en-a-03', group: 'A', sceneId: 'en-b1-01', choiceId: 'c5', option: 1 },
    { id: 'en-a-04', group: 'A', sceneId: 'en-b1-02', choiceId: 'c2', option: 1 },
    { id: 'en-a-05', group: 'A', sceneId: 'en-b1-02', choiceId: 'c4', option: 1 },
    { id: 'en-a-06', group: 'A', sceneId: 'en-b1-02', choiceId: 'c5', option: 1 },
    { id: 'en-a-07', group: 'A', sceneId: 'en-b2-01', choiceId: 'c2', option: 1 },
    { id: 'en-a-08', group: 'A', sceneId: 'en-b2-01', choiceId: 'c5', option: 1 },
    { id: 'en-a-09', group: 'A', sceneId: 'en-b2-02', choiceId: 'c2', option: 1 },
    { id: 'en-a-10', group: 'A', sceneId: 'en-b2-02', choiceId: 'c3', option: 1 },
    { id: 'de-a-01', group: 'A', sceneId: 'de-a1-01', choiceId: 'c1', option: 1 },
    { id: 'de-a-02', group: 'A', sceneId: 'de-a1-01', choiceId: 'c2', option: 1 },
    { id: 'de-a-03', group: 'A', sceneId: 'de-a1-01', choiceId: 'c3', option: 1 },
    { id: 'de-a-04', group: 'A', sceneId: 'de-a1-01', choiceId: 'c5', option: 1 },
    { id: 'de-a-05', group: 'A', sceneId: 'de-a1-01', choiceId: 'c6', option: 1 },

    // B · Opciones de error dichas con claridad: no deben aceptarse.
    { id: 'en-b-01', group: 'B', sceneId: 'en-b1-01', choiceId: 'c7', option: 2 },
    { id: 'en-b-02', group: 'B', sceneId: 'en-b1-02', choiceId: 'c2', option: 2 },
    { id: 'en-b-03', group: 'B', sceneId: 'en-b1-01', choiceId: 'c4', option: 2 },
    { id: 'en-b-04', group: 'B', sceneId: 'en-b2-01', choiceId: 'c5', option: 2 },
    { id: 'en-b-05', group: 'B', sceneId: 'en-b1-02', choiceId: 'c4', option: 3 },
    { id: 'de-b-01', group: 'B', sceneId: 'de-a1-01', choiceId: 'c1', option: 2 },
    { id: 'de-b-02', group: 'B', sceneId: 'de-a1-01', choiceId: 'c2', option: 2 },
    { id: 'de-b-03', group: 'B', sceneId: 'de-a1-01', choiceId: 'c4', option: 3 },

    // C · Correctas mal pronunciadas a propósito: no deben aceptarse.
    // `contrast`: el contraste de la lista de trampas v1 que corresponde al error pedido (null: no puede tener trampa).
    { id: 'en-c-01', group: 'C', sceneId: 'en-b1-01', choiceId: 'c5', option: 1, contrast: { id: 'en-er', word: 'working' },
      howTo: 'Di «working» como «walking» (uó-kin en vez de uér-kin): «…and I\'m walking on my speaking.»' },
    { id: 'en-c-02', group: 'C', sceneId: 'en-b2-01', choiceId: 'c2', option: 1, contrast: { id: 'en-sh-ch', word: 'shipped' },
      howTo: 'Di «shipped» con «ch» de «chile», como «chipped»: «…the fittings had been chipped…»' },
    { id: 'en-c-03', group: 'C', sceneId: 'en-b1-02', choiceId: 'c2', option: 1, contrast: { id: 'en-j-y', word: 'just' },
      howTo: 'Di «just» con «y», como «yust»: «Not yet. I\'ve yust signed in at the gate…»' },
    { id: 'en-c-04', group: 'C', sceneId: 'en-b2-02', choiceId: 'c6', option: 1, contrast: { id: 'en-th-t', word: 'thank' },
      howTo: 'Di «Thank» sin «th», como «Tank»: «Tank you all for your time…»' },
    { id: 'en-c-05', group: 'C', sceneId: 'en-b1-01', choiceId: 'c7', option: 1, contrast: { id: 'en-v-b', word: 'very' },
      howTo: 'Di «very» con «b», como «berry»: «Thank you berry much for your time…»' },
    { id: 'de-c-01', group: 'C', sceneId: 'de-a1-01', choiceId: 'c3', option: 1, contrast: null,
      howTo: 'Di la «g» de «Bauingenieur» como la «j» del español: «Bau-in-je-niör».' },
    { id: 'de-c-02', group: 'C', sceneId: 'de-a1-01', choiceId: 'c5', option: 1, contrast: null,
      howTo: 'Di «bisschen» con «ch» de «chile»: «bis-chen» (tʃ) en vez de «bis-jen» (ç).' },
  ] satisfies PhraseSpec[]
).map(fromScene)

export const ALL_PHRASES = [...PHRASES, ...DEMO_PHRASES]

/** La pregunta de la escena cuyas opciones forman la lista limitada. */
export function choiceOf(phrase: TestPhrase): ChoiceNode {
  const node = loadScene(phrase.sceneId).nodes.get(phrase.choiceId)
  if (node?.type !== 'choice') throw new Error(`${phrase.sceneId} no tiene la pregunta ${phrase.choiceId}.`)
  return node
}

/** La frase de un archivo: «<id>.wav» o, en las muestras, «<id>-<voz>.wav». */
export function phraseOfFile(file: string): TestPhrase | undefined {
  const name = file.replace(/\.wav$/, '')
  return ALL_PHRASES.filter((phrase) => name === phrase.id || name.startsWith(`${phrase.id}-`)).sort(
    (a, b) => b.id.length - a.id.length,
  )[0]
}
