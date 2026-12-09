import { describe, expect, it } from 'vitest'
import { compareEnglish, findConfusingWord, toFullForms } from './english'
import { findScene, SCENES } from './library'
import { matchSpoken, matchWritten, validPhrases } from './match'
import type { ChoiceNode } from './types'

function getChoice(sceneId: string, id: string): ChoiceNode {
  const node = findScene(sceneId)?.nodes.get(id)
  if (node?.type !== 'choice') throw new Error(`Falta la pregunta ${id} de ${sceneId}`)
  return node
}

describe('contracciones y formas completas', () => {
  it.each([
    ["I'm ready", 'I am ready'],
    ["We're late", 'We are late'],
    ["They're here", 'They are here'],
    ["I've finished", 'I have finished'],
    ["I'll send it", 'I will send it'],
    ["It's important", 'It is important'],
    ["That's fine", 'That is fine'],
    ["I'd like to know", 'I would like to know'],
    ["You'd better go", 'You had better go'],
    ["If we'd known earlier", 'If we had known earlier'],
    ['Thank you, José', 'Thank you, Jose'],
    ["It's been two days", 'It has been two days'],
    ["I don't know", 'I do not know'],
    ["He doesn't agree", 'He does not agree'],
    ["We can't start", 'We cannot start'],
    ["We can't start", 'We can not start'],
    ["I won't be late", 'I will not be late'],
    ["Let's start", 'Let us start'],
    ["It isn't ready", "It's not ready"],
  ])('%s = %s', (contracted, full) => {
    expect(compareEnglish(contracted, full)).toEqual([])
    expect(compareEnglish(full, contracted)).toEqual([])
  })

  it('acepta el apóstrofo curvo del celular', () => {
    expect(compareEnglish('I’m ready, don‘t worry', "I'm ready. Don't worry!")).toEqual([])
  })

  it('no confunde el posesivo con «is» ni «have» con «will»', () => {
    expect(compareEnglish('the city is code', "the city's code")).toBeNull()
    expect(compareEnglish('I have send it', "I'll send it")).toBeNull()
    expect(toFullForms("Mexico City's code")).toBe('mexico city s code')
  })
})

describe('apóstrofo faltante', () => {
  it.each([
    ['Im ready', "I'm ready", "I'm"],
    ['Ive finished', "I've finished", "I've"],
    ['I dont know', "I don't know", "don't"],
    ['Im ready', 'I am ready', "I'm"],
    ['before five oclock', "before five o'clock", "o'clock"],
  ])('«%s» se acepta y avisa', (input, phrase, fixed) => {
    expect(compareEnglish(input, phrase)).toEqual([fixed])
  })

  it.each([
    ['Were starting tomorrow', "We're starting tomorrow", "We're", 'were', 'we are'],
    ['Ill send it', 'I will send it', "I'll", 'ill', 'I will'],
    ['Its not ready', "It isn't ready", "It's", 'its', 'it is'],
  ])('«%s» avisa que cambia el significado', (input, phrase, fixed, word, fullForm) => {
    const contraction = fixed.startsWith('I\'') ? fixed : fixed.toLowerCase()
    expect(compareEnglish(input, phrase)).toEqual([contraction])
    expect(findConfusingWord(contraction)).toMatchObject({ word, fullForm })
  })

  it('«we\'d» puede ser «would» o «had»', () => {
    expect(compareEnglish('If wed known', 'If we had known')).toEqual(["we'd"])
    expect(findConfusingWord("we'd")).toMatchObject({ fullForm: 'we would / we had' })
  })

  it('avisa una sola vez por palabra', () => {
    expect(compareEnglish('Im sure Im ready', "I'm sure I'm ready")).toEqual(["I'm"])
  })

  it('no avisa si la palabra sin apóstrofo es la correcta', () => {
    expect(compareEnglish('They were ill', 'They were ill')).toEqual([])
    expect(compareEnglish('its color is fine', 'Its color is fine')).toEqual([])
    expect(compareEnglish("it's color is fine", 'Its color is fine')).toBeNull()
    expect(findConfusingWord("I'm")).toBeNull()
  })
})

describe('en las escenas de inglés', () => {
  const write = (scene: string, id: string, text: string) => matchWritten(getChoice(scene, id), text, 'en')
  const say = (scene: string, id: string, text: string) => matchSpoken(getChoice(scene, id), [text], 'en')?.index

  it('acepta la forma completa al escribir y al hablar', () => {
    const answer = 'I am a civil engineering student in my final semester'
    expect(write('en-b1-01', 'c1', answer)).toMatchObject({ kind: 'match', index: 0, spellingFixes: [] })
    expect(say('en-b1-01', 'c1', answer)).toBe(0)
    const promise =
      'Will do. I will send you the revised schedule by five and make sure the summary explains what caused the delay and how we are addressing it.'
    expect(write('en-b2-01', 'c6', promise)).toMatchObject({ index: 0, spellingFixes: [] })
    expect(say('en-b2-01', 'c6', promise)).toBe(0)
  })

  it('sin apóstrofo acepta con aviso', () => {
    expect(write('en-b1-01', 'c1', 'Im a civil engineering student in my final semester')).toMatchObject({
      index: 0,
      spellingFixes: ["I'm"],
    })
    const promise =
      'will do ill send you the revised schedule by five and make sure the summary explains what caused the delay and how were addressing it'
    expect(write('en-b2-01', 'c6', promise)).toMatchObject({ index: 0, spellingFixes: ["I'll", "we're"] })
    const report =
      'The supplier told us the fittings had been shipped, but it turned out they hadnt even left the warehouse'
    expect(write('en-b2-01', 'c2', report)).toMatchObject({ index: 0, spellingFixes: ["hadn't"] })
  })

  it('sigue distinguiendo las respuestas equivocadas', () => {
    const mistake = 'Will do. I will make sure that the summary explain what caused the delay.'
    expect(write('en-b2-01', 'c6', mistake)).toMatchObject({ index: 1 })
    expect(say('en-b2-01', 'c6', mistake)).toBe(1)
    expect(write('en-b1-01', 'c3', "Yes, I've used ETABS since two years")).toMatchObject({ index: 1 })
    expect(write('en-b1-01', 'c6', "Yes, when I'll know the results?")).toMatchObject({ index: 1 })
  })

  it('ninguna contracción hace iguales dos opciones de una pregunta', () => {
    for (const scene of SCENES.filter(({ language }) => language === 'en')) {
      for (const node of scene.nodes.values()) {
        if (node.type !== 'choice') continue
        node.options.forEach((option, index) => {
          const others = node.options.filter((_, other) => other !== index).flatMap(validPhrases)
          for (const phrase of validPhrases(option)) {
            for (const other of others) expect(compareEnglish(phrase, other), `${phrase} / ${other}`).toBeNull()
          }
        })
      }
    }
  })
})
