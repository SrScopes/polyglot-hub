import type { LanguageId } from '../../../src/lib/types'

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

/** Las frases del piloto. Se llenan en el Paso 3. */
export const PHRASES: TestPhrase[] = []

export const ALL_PHRASES = [...PHRASES, ...DEMO_PHRASES]
