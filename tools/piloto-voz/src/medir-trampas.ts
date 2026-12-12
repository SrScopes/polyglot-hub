// Experimento «palabras trampa» (docs/piloto-voz-trampas.md), solo en la PC y aparte de los resultados del Paso 4.
// Cada audio se reconoce dos veces: con la gramática del Paso 4 («limitado») y con las trampas («trampas»).
import type { Model } from 'vosk-browser'
import { validPhrases } from '../../../src/lib/scenes/match'
import type { ChoiceNode } from '../../../src/lib/scenes/types'
import type { LanguageId } from '../../../src/lib/types'
import { appDecision, ruleDecision, trapDecision } from './decision'
import type { Decision } from './decision'
import { decodeClip, nativeChoice } from './natives'
import type { NativeList } from './natives'
import { choiceOf, phraseOfFile } from './phrases'
import type { Group, IntendedContrast } from './phrases'
import { choicesOf, scenesOf } from './scene'
import { addTraps, makeTrapFinder } from './trampas'
import type { Trap, TrapFinder, TrapGrammar } from './trampas'
import { CONTRASTS, LIST_VERSION } from './trampas-lista'
import { grammarFor, MODELS, recognizeRecording, toVoskWords, UNKNOWN } from './vosk'
import { readWav } from './wav'

export type TrapCondition = 'limitado' | 'trampas'
const CONDITIONS: TrapCondition[] = ['limitado', 'trampas']

/** El vocabulario del modelo, que escribe scripts/vocabulario.mjs en modelos/. */
async function loadVocabulary(language: LanguageId): Promise<(word: string) => boolean> {
  const file = `${MODELS[language]}.palabras.txt`
  const response = await fetch(`/modelos/${file}`)
  const text = await response.text()
  // Si no existe, Vite contesta con la página: se reconoce porque empieza con «<».
  if (!response.ok || text.trimStart().startsWith('<')) throw new Error(`Falta modelos/${file}: corre node scripts/vocabulario.mjs.`)
  const words = new Set(text.split('\n').filter(Boolean))
  return (word) => words.has(word)
}

export async function trapFinderFor(language: LanguageId): Promise<TrapFinder> {
  return makeTrapFinder(CONTRASTS.filter((contrast) => contrast.language === language), await loadVocabulary(language))
}

/** La gramática con trampas de una pregunta: solo las frases correctas reciben trampas. */
export function trapGrammarFor(choice: ChoiceNode, findTraps: TrapFinder): TrapGrammar {
  const correct = choice.options.filter((option) => option.result === 'correcto').flatMap(validPhrases).map(toVoskWords)
  const forbidden = new Set(choice.options.flatMap(validPhrases).flatMap((phrase) => toVoskWords(phrase).split(' ')))
  return addTraps(grammarFor(choice), [...new Set(correct)], forbidden, findTraps, UNKNOWN)
}

/** ¿Lo entendido es una frase entera de la gramática? Si no, el motor mezcló palabras de varias frases. */
const isWhole = (heard: string, grammar: string[]) => grammar.includes(heard.trim())

const post = (path: string, row: unknown) => fetch(path, { method: 'POST', body: JSON.stringify(row) })

// ——— Grabaciones del usuario ———

export interface TrapAttempt {
  fecha: string
  equipo: string
  lista: string
  idioma: LanguageId
  carpeta: string
  archivo: string
  frase: string
  grupo: Group
  tecnica: boolean
  /** Grupo C: el contraste y la palabra del error pedido, o null si no puede tener trampa. */
  contrasteC: IntendedContrast | null
  condicion: TrapCondition
  entendio: string
  fraseEntera: boolean
  decisionApp: Decision
  decisionRegla: Decision
  decisionTrampa: Decision
  trampasOidas: Trap[]
  /** Las trampas de esta pregunta (las mismas en las dos condiciones): sirven para la cobertura por contraste. */
  trampasPregunta: Trap[]
  latenciaMs: number
  respondio: boolean
  audioMs: number
}

export async function processTrapFolder(
  model: Model,
  language: LanguageId,
  folder: string,
  device: string,
  onStatus: (text: string) => void,
): Promise<TrapAttempt[]> {
  const findTraps = await trapFinderFor(language)
  const files: string[] = await (await fetch(`/api/audios/${folder}`)).json()
  const pending = files.flatMap((file) => {
    const phrase = phraseOfFile(file)
    return phrase?.language === language && phrase.group !== 'X' && !phrase.id.startsWith('demo') ? [{ file, phrase }] : []
  })
  const rows: TrapAttempt[] = []
  for (const [index, { file, phrase }] of pending.entries()) {
    const audio = readWav(await (await fetch(`/grabaciones/${folder}/${file}`)).arrayBuffer())
    const choice = choiceOf(phrase)
    const withTraps = trapGrammarFor(choice, findTraps)
    for (const condition of CONDITIONS) {
      onStatus(`${index + 1} de ${pending.length} · ${file} · ${condition}`)
      const grammar = condition === 'limitado' ? grammarFor(choice) : withTraps.grammar
      const heard = await recognizeRecording(model, audio.samples, audio.sampleRate, grammar)
      const trap = trapDecision(choice, heard.text, language, withTraps.traps)
      const row: TrapAttempt = {
        fecha: new Date().toISOString(),
        equipo: device,
        lista: LIST_VERSION,
        idioma: language,
        carpeta: folder,
        archivo: file,
        frase: phrase.id,
        grupo: phrase.group,
        tecnica: phrase.technical ?? false,
        contrasteC: phrase.contrast ?? null,
        condicion: condition,
        entendio: heard.text,
        fraseEntera: isWhole(heard.text, grammar),
        decisionApp: appDecision(choice, heard.text, language),
        decisionRegla: ruleDecision(choice, heard.text, language, 'limitado').decision,
        decisionTrampa: trap.decision,
        trampasOidas: trap.heardTraps,
        trampasPregunta: withTraps.traps,
        latenciaMs: Math.round(heard.latencyMs),
        respondio: heard.answered,
        audioMs: Math.round((audio.samples.length / audio.sampleRate) * 1000),
      }
      await post('/api/trampas/grabaciones', row)
      rows.push(row)
    }
  }
  return rows
}

// ——— Voces nativas: control de falsas alarmas ———

export interface TrapNativeAttempt {
  fecha: string
  equipo: string
  lista: string
  conjunto: string
  idioma: LanguageId
  archivo: string
  condicion: TrapCondition
  entendio: string
  fraseEntera: boolean
  decisionApp: Decision
  decisionTrampa: Decision
  trampasOidas: Trap[]
  trampasPregunta: Trap[]
  latenciaMs: number
  respondio: boolean
}

export async function processTrapNatives(
  model: Model,
  list: NativeList,
  device: string,
  onStatus: (text: string) => void,
): Promise<TrapNativeAttempt[]> {
  const findTraps = await trapFinderFor(list.idioma)
  const rows: TrapNativeAttempt[] = []
  for (const [index, clip] of list.clips.entries()) {
    const audio = await decodeClip(
      await (await fetch(`/nativos/${encodeURIComponent(list.conjunto)}/${encodeURIComponent(clip.archivo)}`)).arrayBuffer(),
    )
    // La frase del clip es la única opción: la gramática es esa frase y [unk] (más sus trampas).
    const choice = nativeChoice(clip.frase)
    const withTraps = trapGrammarFor(choice, findTraps)
    for (const condition of CONDITIONS) {
      onStatus(`${index + 1} de ${list.clips.length} · ${clip.archivo} · ${condition}`)
      const grammar = condition === 'limitado' ? grammarFor(choice) : withTraps.grammar
      const heard = await recognizeRecording(model, audio.samples, audio.sampleRate, grammar)
      const trap = trapDecision(choice, heard.text, list.idioma, withTraps.traps)
      const row: TrapNativeAttempt = {
        fecha: new Date().toISOString(),
        equipo: device,
        lista: LIST_VERSION,
        conjunto: list.conjunto,
        idioma: list.idioma,
        archivo: clip.archivo,
        condicion: condition,
        entendio: heard.text,
        fraseEntera: isWhole(heard.text, grammar),
        decisionApp: appDecision(choice, heard.text, list.idioma),
        decisionTrampa: trap.decision,
        trampasOidas: trap.heardTraps,
        trampasPregunta: withTraps.traps,
        latenciaMs: Math.round(heard.latencyMs),
        respondio: heard.answered,
      }
      await post('/api/trampas/nativos', row)
      rows.push(row)
    }
  }
  return rows
}

// ——— Cobertura: en cuántas preguntas de todas las escenas tiene trampas cada contraste ———

export interface Coverage {
  lista: string
  idioma: LanguageId
  escenas: number
  preguntas: number
  /** Preguntas con al menos una trampa de cualquier contraste. */
  conTrampa: number
  /** Variantes agregadas a la gramática: mediana y máximo por pregunta. */
  variantesMediana: number
  variantesMaximo: number
  porContraste: Record<string, { preguntas: number; trampas: number }>
}

export function coverage(language: LanguageId, findTraps: TrapFinder): Coverage {
  const scenes = scenesOf(language)
  const perContrast: Coverage['porContraste'] = Object.fromEntries(
    CONTRASTS.filter((contrast) => contrast.language === language).map((contrast) => [contrast.id, { preguntas: 0, trampas: 0 }]),
  )
  const added: number[] = []
  let questions = 0
  let withAny = 0
  for (const scene of scenes) {
    for (const choice of choicesOf(scene)) {
      questions += 1
      const { grammar, traps } = trapGrammarFor(choice, findTraps)
      added.push(grammar.length - grammarFor(choice).length)
      if (traps.length) withAny += 1
      const seen = new Set<string>()
      for (const trap of traps) {
        for (const id of trap.contrasts) {
          perContrast[id]!.trampas += 1
          if (!seen.has(id)) perContrast[id]!.preguntas += 1
          seen.add(id)
        }
      }
    }
  }
  const sorted = [...added].sort((a, b) => a - b)
  return {
    lista: LIST_VERSION,
    idioma: language,
    escenas: scenes.length,
    preguntas: questions,
    conTrampa: withAny,
    variantesMediana: sorted[Math.floor(sorted.length / 2)] ?? 0,
    variantesMaximo: sorted.at(-1) ?? 0,
    porContraste: perContrast,
  }
}
