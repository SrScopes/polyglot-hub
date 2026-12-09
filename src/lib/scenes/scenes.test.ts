import { describe, expect, it } from 'vitest'
import { createDefaultData } from '../schema'
import {
  answer,
  continueScene,
  correctOption,
  countMistakes,
  createSceneState,
  failAttempt,
  revealAnswer,
  shuffle,
} from './engine'
import type { SceneState } from './engine'
import { findScene, SCENE_PROBLEMS, SCENES } from './library'
import { matchSpoken, matchWritten, normalize, similarity } from './match'
import { parseScene } from './parse'
import { personalizeScene } from './personalize'
import { addSceneRun, nextMode } from './progress'
import type { ChoiceNode, Scene } from './types'

function getScene(): Scene {
  const scene = findScene('de-a1-01')
  if (!scene) throw new Error('Falta la escena de-a1-01')
  return personalizeScene(scene, 'Marta')
}

function getChoice(id: string): ChoiceNode {
  const node = getScene().nodes.get(id)
  if (node?.type !== 'choice') throw new Error(`${id} no es una pregunta`)
  return node
}

const indexOf = (choice: ChoiceNode | null, text: string) => {
  const index = choice?.options.findIndex((option) => option.text === text) ?? -1
  if (index < 0) throw new Error(`No existe la opción ${text}`)
  return index
}

const answerCorrectly = (state: SceneState) => {
  if (!state.choice) throw new Error('La escena ya terminó')
  return answer(state, state.choice.options.indexOf(correctOption(state.choice)))
}

describe('archivos de docs/escenas', () => {
  it('están todos bien formados', () => {
    expect(SCENE_PROBLEMS).toEqual([])
    expect(SCENES.length).toBeGreaterThan(0)
  })

  it('no repiten order dentro de un idioma', () => {
    const orders = SCENES.map(({ language, order }) => `${language} ${order}`)
    expect(new Set(orders).size).toBe(orders.length)
  })

  it.each(['Alex', 'José', 'Ana Sofía', 'Jean-Paul'])('cada respuesta válida de %s lleva a su propia opción', (name) => {
    for (const scene of SCENES.map((original) => personalizeScene(original, name))) {
      for (const node of scene.nodes.values()) {
        if (node.type !== 'choice') continue
        node.options.forEach((option, index) => {
          for (const phrase of [option.text, ...option.accept]) {
            expect(matchWritten(node, phrase, scene.language), `${scene.id} ${node.id}: ${phrase}`).toEqual({
              kind: 'match',
              index,
              phrase,
              spellingFixes: [],
            })
          }
        })
      }
    }
  })
})

describe('formato', () => {
  const option = (result: string, extra = {}) => ({ text: result, es: 'x', explanation: 'x', result, ...extra })
  const errorOption = option('error', { errorType: 'trato' })
  const options = [option('correcto', { next: 'fin' }), errorOption, errorOption, errorOption]
  const build = (change = {}, nodes: unknown[] = [{ id: 'c', type: 'choice', options }, { id: 'fin', type: 'end' }]) => ({
    id: 'x', language: 'ru', order: 1, level: 'A1', unit: 1, route: null, title: 'x', titleEs: 'x', goalEs: 'x',
    characters: [], keyPoints: [], vocabulary: [{ ru: 'привет', es: 'hola' }], start: 'c', nodes, ...change,
  })
  const withOptions = (list: unknown[]) => build({}, [{ id: 'c', type: 'choice', options: list }, { id: 'fin', type: 'end' }])

  it('usa el código del idioma como clave del vocabulario', () => {
    expect(parseScene(build()).vocabulary).toMatchObject([{ text: 'привет', es: 'hola' }])
  })

  it('solo acepta {nombre}, y solo en los diálogos', () => {
    const correct = (text: string) => withOptions([option('correcto', { next: 'fin', text }), errorOption, errorOption, errorOption])
    expect(() => parseScene(correct('Я {nombre}'))).not.toThrow()
    expect(() => parseScene(correct('Я {name}'))).toThrow('el único marcador válido es {nombre}')
    expect(() => parseScene(build({ vocabulary: [{ ru: '{nombre}', es: 'x' }] }))).toThrow('solo puede ir dentro de "nodes"')
  })

  it('exige el orden, la unidad y el nivel', () => {
    expect(() => parseScene(build({ order: undefined }))).toThrow('"order" debe ser un número')
    expect(() => parseScene(build({ order: 1.5 }))).toThrow('"order" debe ser un número entero')
    for (const unit of [1, 12]) expect(parseScene(build({ unit })).unit).toBe(unit)
    for (const unit of [0, 13, undefined]) expect(() => parseScene(build({ unit }))).toThrow('entre 1 y 12')
    expect(() => parseScene(build({ unit: 2.5 }))).toThrow('"unit" debe ser un número entero')
    expect(() => parseScene(build({ level: 'B3' }))).toThrow('"level" debe ser A1')
  })

  it('la ruta es una del catálogo o null, escrito a propósito', () => {
    expect(parseScene(build({ route: 'salud' })).route).toBe('salud')
    expect(parseScene(build({ route: null })).route).toBeNull()
    for (const route of ['cocina', '', undefined]) expect(() => parseScene(build({ route }))).toThrow('id del catálogo')
    expect(() => parseScene(build({ route: 'general' }))).toThrow('"route" debe ser null')
  })

  it('explica qué está mal', () => {
    expect(() => parseScene(build({ start: 'nada' }))).toThrow('"start" apunta a nada')
    expect(() => parseScene(withOptions(options.slice(0, 3)))).toThrow('Nodo c: debe tener 4 opciones')
    expect(() => parseScene(withOptions([options[0], options[0], errorOption, errorOption]))).toThrow('una opción correcta')
    expect(() => parseScene(withOptions([options[0], option('error'), errorOption, errorOption]))).toThrow('"errorType"')
    expect(() => parseScene(withOptions([option('correcto', { next: 'c' }), errorOption, errorOption, errorOption]))).toThrow(
      'no se puede llegar al final',
    )
  })
})

describe('conversación', () => {
  it('mezcla las opciones sin perder ninguna', () => {
    expect(shuffle([0, 1, 2, 3], () => 0)).toEqual([1, 2, 3, 0])
    expect([...createSceneState(getScene()).order].sort()).toEqual([0, 1, 2, 3])
  })

  it('recorre la escena completa respondiendo bien', () => {
    let state = createSceneState(getScene())
    while (state.choice) state = continueScene(getScene(), answerCorrectly(state))
    expect(state.mistakes).toEqual([])
    expect(state.transcript.filter((item) => item.kind === 'reply')).toHaveLength(6)
    // Frau Becker presenta a Jonas y él habla enseguida, en el mismo turno.
    const jonas = state.transcript.find((item) => item.kind === 'line' && item.line.id === 'n4j')
    expect(jonas?.turn).toBe(4)
  })

  it('un error no avanza, se explica y permite reintentar', () => {
    const start = createSceneState(getScene())
    const failed = answer(start, indexOf(start.choice, 'Ich heißt Marta.'))
    expect(failed.choice?.id).toBe('c1')
    expect(failed.feedback?.option.explanation).toContain('termina en -e')
    expect(continueScene(getScene(), failed)).toBe(failed)
    const retried = continueScene(getScene(), answerCorrectly(failed))
    expect(retried.choice?.id).toBe('c2')
    expect(countMistakes(retried.mistakes)).toEqual({ gramatica: 1, trato: 0, significado: 0, natural: 0 })
  })

  it('una rama sigue su camino, regresa a la pregunta y recuerda lo usado', () => {
    let state = createSceneState(getScene())
    state = continueScene(getScene(), answerCorrectly(state))
    const branch = indexOf(state.choice, 'Ich wohne in Mexiko.')
    state = continueScene(getScene(), answer(state, branch))
    expect(state.transcript.at(-1)).toMatchObject({ kind: 'line', line: { id: 'n2b' } })
    expect(state.choice?.id).toBe('c2')
    expect(state.used.c2).toEqual([branch])
    expect(state.mistakes).toEqual([])
  })

  it('ver la respuesta la marca como vista, no como error', () => {
    const state = revealAnswer(failAttempt(failAttempt(createSceneState(getScene()))))
    expect(state).toMatchObject({ failedAttempts: 2, revealedCount: 1, mistakes: [] })
    expect(continueScene(getScene(), state).choice?.id).toBe('c2')
  })
})

describe('respuesta escrita', () => {
  const write = (id: string, text: string) => matchWritten(getChoice(id), text, 'de')
  const correctIndex = 0

  it('ignora mayúsculas, puntuación y espacios', () => {
    expect(normalize('  ¡Guten   MORGEN!! Ich heiße Marta.')).toBe('guten morgen ich heiße marta')
    expect(write('c1', 'guten morgen, ich heiße marta')).toMatchObject({ kind: 'match', index: correctIndex, spellingFixes: [] })
  })

  it('acepta las frases de "accept", con o sin el saludo', () => {
    for (const text of ['Ich bin Marta', 'mein name ist marta', 'Guten Morgen! Ich bin Marta.']) {
      expect(write('c1', text)).toMatchObject({ kind: 'match', index: correctIndex })
    }
  })

  it('acepta la profesión en femenino, al escribir y al hablar', () => {
    expect(write('c3', 'ich bin bauingenieurin')).toMatchObject({ kind: 'match', index: correctIndex, phrase: 'Ich bin Bauingenieurin.' })
    expect(matchSpoken(getChoice('c3'), ['ich bin bauingenieurin'], 'de')).toEqual({ index: 0, phrase: 'Ich bin Bauingenieurin.' })
  })

  it('devuelve la frase bien escrita, con sus mayúsculas', () => {
    expect(write('c1', 'guten morgen ich bin marta')).toMatchObject({ phrase: 'Guten Morgen! Ich bin Marta.' })
    expect(matchSpoken(getChoice('c1'), ['mein name ist marte'], 'de')).toEqual({ index: 0, phrase: 'Mein Name ist Marta.' })
  })

  it('avisa si faltan ä, ö, ü o ß', () => {
    for (const text of ['ich heisse Marta', 'ich heise Marta']) {
      expect(write('c1', text)).toMatchObject({ kind: 'match', index: correctIndex, spellingFixes: ['heiße'] })
    }
    expect(write('c6', 'bis spater jonas')).toMatchObject({ kind: 'match', index: correctIndex, spellingFixes: ['später'] })
    expect(write('c6', 'Bis spaeter, Jonas')).toMatchObject({ spellingFixes: ['später'] })
  })

  it('reconoce una opción equivocada aunque le falte la ß', () => {
    expect(write('c1', 'ich heisst marta')).toMatchObject({ kind: 'match', index: 1 })
  })

  it('distingue entre casi bien y sin relación', () => {
    expect(write('c3', 'Ich bin Bauingeniuer')).toEqual({ kind: 'close' })
    expect(write('c3', 'Guten Morgen')).toEqual({ kind: 'none' })
    expect(write('c3', ' ... ')).toEqual({ kind: 'none' })
  })
})

describe('respuesta hablada', () => {
  const say = (id: string, ...heard: string[]) => matchSpoken(getChoice(id), heard, 'de')?.index ?? null

  it('tolera pequeñas fallas del micrófono', () => {
    expect(say('c1', 'guten morgen ich heiße marte')).toBe(0)
    expect(say('c3', 'ich bin bau ingenieur')).toBe(0)
  })

  it('prefiere la respuesta correcta si está entre las alternativas', () => {
    expect(say('c2', 'ich komme in mexiko', 'ich komme aus mexiko')).toBe(0)
  })

  it('cuenta un error solo si se entendió exacto', () => {
    expect(say('c2', 'ich komme in mexiko')).toBe(1)
    expect(say('c1', 'ich heißt marte')).toBeNull()
  })

  it('pide repetir si no está claro', () => {
    expect(say('c2', 'hallo')).toBeNull()
    expect(say('c2')).toBeNull()
    expect(similarity('', '')).toBe(1)
  })
})

describe('progreso', () => {
  const NOW = new Date(2026, 11, 6, 20, 0).getTime()

  it('recomienda el primer modo sin terminar', () => {
    const errors = { gramatica: 1, trato: 0, significado: 0, natural: 0 }
    const data = addSceneRun(createDefaultData(), { sceneId: 'a', mode: 'leer', errors }, NOW)
    expect(nextMode(data.sceneRuns, 'a')).toBe('escuchar')
    expect(nextMode(data.sceneRuns, 'b')).toBe('leer')
  })
})
