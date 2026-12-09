import { foldAccents } from './accents'

// Contracciones del inglés: «I'm» equivale a «I am», e «Im» se entiende como «I'm» sin apóstrofo.

const NEGATED_VERBS =
  'do does did is are was were have has had could should would must might need'.split(' ')

/** Con qué palabras se usa cada terminación. Fuera de aquí, 's es posesivo: «the city's code». */
const SUBJECTS = {
  m: 'i',
  re: 'you we they there what',
  ve: 'i you we they who could should would might must',
  ll: 'i you he she it we they that there this who what',
  d: 'i you he she it we they that there who',
  s: 'he she it that there here what who where when how everything everyone everybody something someone nothing',
}

const FULL_FORMS = new Map<string, string[]>([
  ["won't", ['will', 'not']],
  ["can't", ['can', 'not']],
  ['cannot', ['can', 'not']],
  ["let's", ['let', 'us']],
  ...NEGATED_VERBS.map((verb): [string, string[]] => [`${verb}n't`, [verb, 'not']]),
  ...Object.entries({ m: 'am', re: 'are', ve: 'have', ll: 'will', d: 'would', s: 'is' }).flatMap(([ending, verb]) =>
    SUBJECTS[ending as keyof typeof SUBJECTS]
      .split(' ')
      .map((subject): [string, string[]] => [`${subject}'${ending}`, [subject, verb]]),
  ),
])

/** Palabras que existen y significan otra cosa si a la contracción le falta el apóstrofo. */
const CONFUSING_WORDS: Record<string, { word: string; meaning: string }> = {
  "we're": { word: 'were', meaning: 'éramos, eran (pasado de «be»)' },
  "I'll": { word: 'ill', meaning: 'enfermo' },
  "it's": { word: 'its', meaning: 'su (de una cosa o animal)' },
  "we'll": { word: 'well', meaning: 'bien' },
  "we'd": { word: 'wed', meaning: 'casarse' },
  "I'd": { word: 'id', meaning: 'identificación (ID)' },
  "he'll": { word: 'hell', meaning: 'infierno' },
  "she'll": { word: 'shell', meaning: 'concha, cascarón' },
  "she'd": { word: 'shed', meaning: 'cobertizo' },
  "let's": { word: 'lets', meaning: 'permite, deja' },
}

const withoutApostrophe = (word: string) => word.replace(/'/g, '')

const CONTRACTIONS = [...FULL_FORMS.keys()].filter((word) => word.includes("'"))

/** Palabras en minúsculas y sin tildes, con su apóstrofo (recto, aunque el celular lo escriba curvo). */
function splitWords(text: string): string[] {
  const straight = foldAccents(text).toLowerCase().replace(/[‘’ʼ´`＇]/g, "'")
  return straight.match(/[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? []
}

/** «it's» → it is; pero «it's been» → it has been. «I'd» → I would; pero «I'd better» y «I'd known» → I had. */
function expandWord(word: string, next: string | undefined): string[] {
  const full = FULL_FORMS.get(word)
  if (!full) return word.split("'")
  const [subject = ''] = full
  if (word !== "let's" && word.endsWith("'s") && ['been', 'got', 'had'].includes(next ?? '')) return [subject, 'has']
  if (word.endsWith("'d") && ['been', 'better', 'known'].includes(next ?? '')) return [subject, 'had']
  return full
}

const expandWords = (words: string[]) => words.flatMap((word, index) => expandWord(word, words[index + 1]))

/** El texto sin mayúsculas ni puntuación y con todas las contracciones en su forma completa. */
export function toFullForms(text: string): string {
  return expandWords(splitWords(text)).join(' ')
}

/**
 * Compara sin distinguir contracciones de formas completas. Devuelve las palabras a las que les
 * faltó el apóstrofo, ya bien escritas, o null si las frases no coinciden.
 */
export function compareEnglish(input: string, phrase: string): string[] | null {
  const words = splitWords(input)
  const phraseWords = splitWords(phrase)
  const expected = expandWords(phraseWords)
  // Incluye las de la frase que no son contracciones, como «o'clock» o «master's».
  const withApostrophe = new Map(
    [...CONTRACTIONS, ...phraseWords.filter((word) => word.includes("'"))].map((word) => [withoutApostrophe(word), word]),
  )

  const compareFrom = (index: number, position: number): string[] | null => {
    const word = words[index]
    if (word === undefined) return position === expected.length ? [] : null
    const tryReading = (reading: string) => {
      const full = expandWord(reading, words[index + 1])
      const fits = full.every((part, offset) => part === expected[position + offset])
      return fits ? compareFrom(index + 1, position + full.length) : null
    }
    // Primero tal como se escribió: «were» solo es «we're» si la frase lo pide.
    const asWritten = tryReading(word)
    if (asWritten) return asWritten
    const corrected = withApostrophe.get(word)
    const rest = corrected === undefined ? null : tryReading(corrected)
    return corrected !== undefined && rest ? [corrected.replace(/^i'/, "I'"), ...rest] : null
  }
  const fixes = words.length > 0 ? compareFrom(0, 0) : null
  return fixes && [...new Set(fixes)]
}

export interface ConfusingWord {
  /** Lo que se escribió sin apóstrofo. */
  word: string
  meaning: string
  fullForm: string
}

/** Si a esta contracción le falta el apóstrofo, ¿queda otra palabra que existe? */
export function findConfusingWord(contraction: string): ConfusingWord | null {
  const confusing = CONFUSING_WORDS[contraction]
  if (!confusing) return null
  const fullForm = toFullForms(contraction).replace(/^i /, 'I ')
  // Suelta, «we'd» puede ser cualquiera de las dos.
  return { ...confusing, fullForm: contraction.endsWith("'d") ? `${fullForm} / ${fullForm.replace('would', 'had')}` : fullForm }
}
