import { describe, expect, it } from 'vitest'
import { SCENES } from '../scenes/library'
import { parseScene } from '../scenes/parse'
import type { Gender, LanguageId } from '../types'
import { splitArticle } from './german'
import { checkWritten, nextQuestion } from './questions'

const card = (language: LanguageId, text: string, gender: Gender | null = null) => ({ language, text, gender })
const correct = (...spellingFixes: string[]) => ({ kind: 'correct', spellingFixes })

describe('artículo alemán', () => {
  it('lo separa del sustantivo', () => {
    expect(splitArticle('der Bauingenieur')).toEqual({ article: 'der', written: 'der', noun: 'Bauingenieur' })
    expect(splitArticle('Die Rechnung, bitte')).toMatchObject({ article: 'die', written: 'Die' })
    expect(splitArticle('das neue Haus')).toMatchObject({ article: 'das', noun: 'neue Haus' })
  })

  it.each(['Das ist gut', 'das ist gut', 'dieser Mann', 'derselbe', 'die', 'wohnen in'])('no lo ve en «%s»', (text) => {
    expect(splitArticle(text)).toBeNull()
  })
})

describe('tipo de pregunta', () => {
  it('avanza al acertar y da la vuelta', () => {
    expect(nextQuestion(null, true)).toBe('recognize')
    expect(nextQuestion({ question: 'recognize', grade: 3 }, true)).toBe('listen')
    expect(nextQuestion({ question: 'listen', grade: 2 }, true)).toBe('write')
    expect(nextQuestion({ question: 'write', grade: 4 }, true)).toBe('recognize')
  })

  it('repite el mismo con «Otra vez»', () => {
    expect(nextQuestion({ question: 'write', grade: 1 }, true)).toBe('write')
  })

  it('omite escuchar si no hay voz', () => {
    expect(nextQuestion({ question: 'recognize', grade: 3 }, false)).toBe('write')
    expect(nextQuestion({ question: 'listen', grade: 1 }, false)).toBe('write')
  })
})

describe('respuesta escrita', () => {
  it('acepta la ß y los puntos que faltan, con aviso', () => {
    expect(checkWritten(card('de', 'heißen'), 'heißen')).toEqual(correct())
    expect(checkWritten(card('de', 'heißen'), 'heissen')).toEqual(correct('heißen'))
    expect(checkWritten(card('de', 'Bis später'), 'bis spater')).toEqual(correct('später'))
  })

  it('en alemán el artículo cuenta, y avisa si es lo único que falla', () => {
    const engineer = card('de', 'der Bauingenieur')
    expect(checkWritten(engineer, 'der bauingenieur')).toEqual(correct())
    expect(checkWritten(engineer, 'die Bauingenieur')).toEqual({ kind: 'article', article: 'der' })
    expect(checkWritten(engineer, 'Bauingenieur')).toEqual({ kind: 'article', article: 'der' })
    expect(checkWritten(engineer, 'der')).toEqual({ kind: 'wrong' })
  })

  it('usa el género guardado si el texto no lleva artículo', () => {
    const house = card('de', 'Haus', 'das')
    expect(checkWritten(house, 'das Haus')).toEqual(correct())
    expect(checkWritten(house, 'Haus')).toEqual(correct())
    expect(checkWritten(house, 'der Haus')).toEqual({ kind: 'article', article: 'das' })
  })

  it('en inglés el «to» y los paréntesis son opcionales', () => {
    for (const input of ['to recover (time)', 'to recover time', 'to recover', 'recover']) {
      expect(checkWritten(card('en', 'to recover (time)'), input)).toEqual(correct())
    }
    expect(checkWritten(card('en', 'update'), 'to update')).not.toEqual(correct())
  })

  it('en inglés valen las contracciones y avisa del apóstrofo', () => {
    expect(checkWritten(card('en', "I'm late"), 'I am late')).toEqual(correct())
    expect(checkWritten(card('en', "I'm late"), 'Im late')).toEqual(correct("I'm"))
  })

  it('compara ruso y chino', () => {
    expect(checkWritten(card('ru', 'Доброе утро!'), 'доброе утро')).toEqual(correct())
    expect(checkWritten(card('zh', '你好，我是学生。'), '你好我是学生')).toEqual(correct())
  })

  it('distingue un error de dedo de otra palabra', () => {
    expect(checkWritten(card('en', 'supplier'), 'suplier')).toEqual({ kind: 'close' })
    expect(checkWritten(card('en', 'supplier'), 'crew')).toEqual({ kind: 'wrong' })
    expect(checkWritten(card('en', 'supplier'), ' . ')).toEqual({ kind: 'wrong' })
  })

  it('cada palabra de las escenas se acepta tal como está escrita', () => {
    for (const { language, vocabulary } of SCENES) {
      for (const { text, gender } of vocabulary) expect(checkWritten({ language, text, gender }, text)).toEqual(correct())
    }
  })
})

describe('vocabulario de las escenas', () => {
  const build = (item: object) =>
    parseScene({
      ...{ id: 'x', language: 'zh', order: 1, level: 'A1', unit: 1, route: null },
      ...{ title: 'x', titleEs: 'x', goalEs: 'x', start: 'end' },
      ...{ characters: [], keyPoints: [], nodes: [{ id: 'end', type: 'end' }], vocabulary: [item] },
    }).vocabulary[0]

  it('pinyin, género y nota son opcionales', () => {
    expect(build({ zh: '你好', es: 'hola' })).toEqual({ text: '你好', es: 'hola', pinyin: null, gender: null, note: null })
    expect(build({ zh: '你好', es: 'hola', pinyin: 'nǐ hǎo', note: 'saludo' })).toMatchObject({ pinyin: 'nǐ hǎo', note: 'saludo' })
  })

  it('rechaza un género que no existe', () => {
    expect(() => build({ zh: '你好', es: 'hola', gender: 'el' })).toThrow('"gender" debe ser der, die, das')
  })
})
