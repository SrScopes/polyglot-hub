import { ROUTE_IDS } from '../studyRoutes'
import type { SceneRoute } from '../studyRoutes'
import { CEFR_LEVELS, ERROR_TYPES, GENDERS, LANGUAGE_IDS } from '../types'
import type { LanguageId } from '../types'
import { NAME_MARKER, nodeTexts } from './personalize'
import type { Character, Phrase, Scene, SceneNode, SceneOption, VocabularyItem } from './types'

const OPTIONS_PER_CHOICE = 4
const UNITS_PER_LEVEL = 12
const MAX_ORDER = 9_999

/** Error con un mensaje en español para quien escribe las escenas. */
export class SceneFormatError extends Error {}

type Json = Record<string, unknown>

function fail(message: string): never {
  throw new SceneFormatError(message)
}

function objectAt(value: unknown, where: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(`${where}: falta o no es un objeto.`)
  return value as Json
}

function listAt(source: Json, key: string, where: string): unknown[] {
  const value = source[key]
  return Array.isArray(value) ? value : fail(`${where}: "${key}" debe ser una lista.`)
}

function textAt(source: Json, key: string, where: string): string {
  const value = source[key]
  return typeof value === 'string' && value.trim() ? value : fail(`${where}: falta el texto "${key}".`)
}

const optionalTextAt = (source: Json, key: string, where: string): string | null =>
  source[key] === undefined ? null : textAt(source, key, where)

function numberAt(source: Json, key: string, where: string, min: number, max: number): number {
  const value = source[key]
  if (typeof value !== 'number' || value < min || value > max) {
    fail(`${where}: "${key}" debe ser un número entre ${min} y ${max}.`)
  }
  return value as number
}

function integerAt(source: Json, key: string, where: string, min: number, max: number): number {
  const value = numberAt(source, key, where, min, max)
  return Number.isInteger(value) ? value : fail(`${where}: "${key}" debe ser un número entero.`)
}

/** Se exige escribirla, aunque sea null, para que ninguna escena quede como general por descuido. */
function parseRoute({ route }: Json): SceneRoute {
  if (route === null) return null
  if (route === 'general') fail('Escena: para contenido general, "route" debe ser null.')
  const known = ROUTE_IDS.find((id) => id === route)
  return known && known !== 'general'
    ? known
    : fail('Escena: "route" debe ser null o un id del catálogo de src/lib/studyRoutes.ts.')
}

function parseCharacter(value: unknown): Character {
  const source = objectAt(value, 'characters')
  const id = textAt(source, 'id', 'characters')
  const where = `Personaje ${id}`
  return {
    id,
    name: textAt(source, 'name', where),
    roleEs: textAt(source, 'roleEs', where),
    lang: textAt(source, 'lang', where),
    pitch: numberAt(source, 'pitch', where, 0, 2),
    rate: numberAt(source, 'rate', where, 0.1, 2),
  }
}

/** En vocabulario y puntos clave, la clave del texto es el código del idioma ("de", "ru"…). */
function parsePhrases(source: Json, key: string, language: LanguageId): Phrase[] {
  return listAt(source, key, 'Escena').map((item, index) => {
    const where = `${key} ${index + 1}`
    const phrase = objectAt(item, where)
    return { text: textAt(phrase, language, where), es: textAt(phrase, 'es', where) }
  })
}

function parseVocabulary(source: Json, language: LanguageId): VocabularyItem[] {
  const phrases = parsePhrases(source, 'vocabulary', language)
  return listAt(source, 'vocabulary', 'Escena').map((value, index) => {
    const where = `vocabulary ${index + 1}`
    const item = objectAt(value, where)
    const gender = GENDERS.find((article) => article === item.gender) ?? null
    if (item.gender !== undefined && !gender) fail(`${where}: "gender" debe ser ${GENDERS.join(', ')}.`)
    return {
      ...(phrases[index] as Phrase),
      pinyin: optionalTextAt(item, 'pinyin', where),
      gender,
      note: optionalTextAt(item, 'note', where),
    }
  })
}

function parseOption(value: unknown, where: string): SceneOption {
  const source = objectAt(value, where)
  const accept = source.accept === undefined ? [] : listAt(source, 'accept', where)
  if (!accept.every((phrase) => typeof phrase === 'string' && phrase.trim())) {
    fail(`${where}: "accept" solo puede tener textos.`)
  }
  const base = {
    text: textAt(source, 'text', where),
    es: textAt(source, 'es', where),
    explanation: textAt(source, 'explanation', where),
    accept: accept as string[],
  }
  const { result } = source
  if (result === 'correcto' || result === 'rama') return { ...base, result, next: textAt(source, 'next', where) }
  if (result !== 'error') fail(`${where}: "result" debe ser correcto, rama o error.`)
  const errorType = ERROR_TYPES.find((type) => type === source.errorType)
  return errorType
    ? { ...base, result: 'error', errorType }
    : fail(`${where}: "errorType" debe ser ${ERROR_TYPES.join(', ')}.`)
}

function parseNode(value: unknown): SceneNode {
  const source = objectAt(value, 'nodes')
  const id = textAt(source, 'id', 'nodes')
  const where = `Nodo ${id}`
  switch (source.type) {
    case 'line':
      return {
        id,
        type: 'line',
        speaker: textAt(source, 'speaker', where),
        text: textAt(source, 'text', where),
        es: textAt(source, 'es', where),
        next: textAt(source, 'next', where),
      }
    case 'choice': {
      const options = listAt(source, 'options', where).map((option, index) =>
        parseOption(option, `${where}, opción ${index + 1}`),
      )
      if (options.length !== OPTIONS_PER_CHOICE) fail(`${where}: debe tener ${OPTIONS_PER_CHOICE} opciones.`)
      if (options.filter((option) => option.result === 'correcto').length !== 1) {
        fail(`${where}: debe tener exactamente una opción correcta.`)
      }
      return { id, type: 'choice', options }
    }
    case 'end':
      return { id, type: 'end' }
    default:
      return fail(`${where}: "type" debe ser line, choice o end.`)
  }
}

function nextIds(node: SceneNode): string[] {
  if (node.type === 'line') return [node.next]
  if (node.type === 'end') return []
  return node.options.flatMap((option) => (option.result === 'error' ? [] : [option.next]))
}

function checkPaths(start: string, nodes: Map<string, SceneNode>) {
  if (!nodes.has(start)) fail(`"start" apunta a ${start}, que no existe.`)
  for (const node of nodes.values()) {
    for (const next of nextIds(node)) {
      if (!nodes.has(next)) fail(`Nodo ${node.id}: "next" apunta a ${next}, que no existe.`)
    }
  }
  // Desde los finales hacia atrás: todo nodo debe poder llegar a uno.
  const canEnd = new Set([...nodes.values()].filter((node) => node.type === 'end').map((node) => node.id))
  let previousSize = -1
  while (canEnd.size !== previousSize) {
    previousSize = canEnd.size
    for (const node of nodes.values()) if (nextIds(node).some((next) => canEnd.has(next))) canEnd.add(node.id)
  }
  const stuck = [...nodes.keys()].find((id) => !canEnd.has(id))
  if (stuck) fail(`Nodo ${stuck}: desde ahí no se puede llegar al final.`)

  // Un círculo de puras líneas nunca le daría el turno al usuario.
  for (const node of nodes.values()) {
    if (node.type !== 'line') continue
    const seen = new Set<string>()
    let current: SceneNode | undefined = node
    while (current?.type === 'line') {
      if (seen.has(current.id)) fail(`Nodo ${node.id}: las líneas forman un círculo sin preguntas.`)
      seen.add(current.id)
      current = nodes.get(current.next)
    }
  }
}

/** El nombre solo va en los diálogos: el vocabulario se vuelve tarjetas, que no dependen del nombre. */
function checkMarkers(source: Json, nodes: SceneNode[]) {
  if (JSON.stringify({ ...source, nodes: [] }).includes(NAME_MARKER)) fail(`${NAME_MARKER} solo puede ir dentro de "nodes".`)
  for (const node of nodes) {
    const wrong = nodeTexts(node).find((text) => /[{}]/.test(text.replaceAll(NAME_MARKER, '')))
    if (wrong) fail(`Nodo ${node.id}: el único marcador válido es ${NAME_MARKER}, y aquí hay otro: «${wrong}».`)
  }
}

export function parseScene(value: unknown): Scene {
  const source = objectAt(value, 'Escena')
  const language = LANGUAGE_IDS.find((id) => id === source.language)
  if (!language) fail(`Escena: "language" debe ser ${LANGUAGE_IDS.join(', ')}.`)

  const level = CEFR_LEVELS.find((id) => id === source.level)
  if (!level) fail(`Escena: "level" debe ser ${CEFR_LEVELS.join(', ')}.`)

  const characters = listAt(source, 'characters', 'Escena').map(parseCharacter)
  const parsedNodes = listAt(source, 'nodes', 'Escena').map(parseNode)
  const nodes = new Map(parsedNodes.map((node) => [node.id, node]))
  if (nodes.size !== parsedNodes.length) fail('Hay dos nodos con el mismo "id".')
  for (const node of parsedNodes) {
    if (node.type === 'line' && !characters.some((character) => character.id === node.speaker)) {
      fail(`Nodo ${node.id}: el personaje ${node.speaker} no existe.`)
    }
  }
  checkMarkers(source, parsedNodes)
  const start = textAt(source, 'start', 'Escena')
  checkPaths(start, nodes)

  return {
    id: textAt(source, 'id', 'Escena'),
    language,
    order: integerAt(source, 'order', 'Escena', 1, MAX_ORDER),
    level,
    unit: integerAt(source, 'unit', 'Escena', 1, UNITS_PER_LEVEL),
    route: parseRoute(source),
    title: textAt(source, 'title', 'Escena'),
    titleEs: textAt(source, 'titleEs', 'Escena'),
    goalEs: textAt(source, 'goalEs', 'Escena'),
    characters,
    keyPoints: parsePhrases(source, 'keyPoints', language),
    vocabulary: parseVocabulary(source, language),
    start,
    nodes,
  }
}
