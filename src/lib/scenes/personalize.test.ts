import { describe, expect, it } from 'vitest'
import { DEFAULT_NAME } from '../userName'
import { findScene, SCENES } from './library'
import { matchSpoken, matchWritten } from './match'
import { NAME_MARKER, nodeTexts, personalizeScene, usesName } from './personalize'
import type { ChoiceNode, Scene } from './types'

function open(id: string, name: string): Scene {
  const scene = findScene(id)
  if (!scene) throw new Error(`Falta la escena ${id}`)
  return personalizeScene(scene, name)
}

function getChoice(scene: Scene, id: string): ChoiceNode {
  const node = scene.nodes.get(id)
  if (node?.type !== 'choice') throw new Error(`${id} no es una pregunta`)
  return node
}

const textsOf = (scene: Scene) => [...scene.nodes.values()].flatMap(nodeTexts)

describe('{nombre} en las escenas', () => {
  it('se sustituye en diálogos, traducciones, opciones y alternativas', () => {
    const scene = open('de-a1-01', 'José')
    expect(scene.nodes.get('n2')).toMatchObject({ text: 'Freut mich, José. Woher kommen Sie?', es: 'Mucho gusto, José. ¿De dónde es usted?' })
    expect(getChoice(scene, 'c1').options[0]).toMatchObject({
      text: 'Guten Morgen! Ich heiße José.',
      es: '¡Buenos días! Me llamo José.',
      accept: ['Ich heiße José.', 'Ich bin José.', 'Mein Name ist José.'],
    })
    for (const { id } of SCENES) expect(textsOf(open(id, 'José')).join()).not.toContain(NAME_MARKER)
  })

  it('no cambia la escena original', () => {
    open('de-a1-01', 'José')
    expect(SCENES.filter(usesName).map(({ id }) => id)).toContain('de-a1-01')
    expect(usesName(open('de-a1-01', 'José'))).toBe(false)
  })

  it('sin nombre usa «Alex»', () => {
    expect(DEFAULT_NAME).toBe('Alex')
    expect(open('en-b1-01', DEFAULT_NAME).nodes.get('n6')).toMatchObject({ text: 'Thank you, Alex. Do you have any questions for us?' })
  })
})

describe('respuestas con el nombre', () => {
  const write = (name: string, text: string) => matchWritten(getChoice(open('de-a1-01', name), 'c1'), text, 'de')
  const isRight = { kind: 'match', index: 0, spellingFixes: [] }

  it.each(['Ich heiße José.', 'Ich bin José.', 'ich heiße jose', 'ICH BIN JOSÉ', 'Guten Morgen! Ich bin Jose.'])(
    'José: acepta «%s»',
    (text) => {
      expect(write('José', text)).toMatchObject(isRight)
    },
  )

  it.each(['Ich heiße Ana Sofía.', 'ich bin ana sofia', 'Mein Name ist Ana  Sofia'])('Ana Sofía: acepta «%s»', (text) => {
    expect(write('Ana Sofía', text)).toMatchObject(isRight)
  })

  it('con guion, sigue avisando solo de la letra que falta', () => {
    expect(write('Jean-Paul', 'ich bin jean paul')).toMatchObject(isRight)
    expect(write('Jean-Paul', 'Guten Morgen! Ich heisse Jean-Paul')).toMatchObject({ index: 0, spellingFixes: ['heiße'] })
  })

  it('devuelve el nombre bien escrito y no acepta otro', () => {
    expect(write('José', 'ich bin jose')).toMatchObject({ phrase: 'Ich bin José.' })
    expect(write('José', 'Ich bin Guadalupe').kind).not.toBe('match')
  })

  it('también al hablar', () => {
    const choice = getChoice(open('de-a1-01', 'José'), 'c1')
    expect(matchSpoken(choice, ['ich heiße jose'], 'de')).toEqual({ index: 0, phrase: 'Ich heiße José.' })
  })
})
