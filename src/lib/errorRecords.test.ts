import { describe, expect, it } from 'vitest'
import { addCard, answerCard } from './cards/cards'
import { sceneError } from './errorRecords'
import type { SceneErrorInput, WrittenAnswer } from './errorRecords'
import type { ChoiceNode, ErrorOption } from './scenes/types'
import { createDefaultData } from './schema'
import type { AppData, Grade } from './types'

const NOW = new Date(2026, 11, 8, 20, 0).getTime()
const MINUTE = 60_000

const wrong: ErrorOption = {
  text: 'Ich habe Bauingenieur.',
  es: 'Tengo ingeniero civil.',
  explanation: 'La profesión va con «sein».',
  accept: [],
  result: 'error',
  errorType: 'gramatica',
}
const choice: ChoiceNode = {
  id: 'c1',
  type: 'choice',
  options: [
    { text: 'Ich bin Bauingenieur.', es: 'Soy ingeniero civil.', explanation: '', accept: [], result: 'correcto', next: 'n2' },
    wrong,
  ],
}
const base: Omit<SceneErrorInput, 'mode' | 'option' | 'input'> = { scene: { id: 'de-a1-01', language: 'de' }, choice }
const make = (mode: SceneErrorInput['mode'], option: ErrorOption | null, input: string | null) =>
  sceneError({ ...base, mode, option, input }, NOW)

describe('errores de escena', () => {
  const common = { language: 'de', sceneId: 'de-a1-01', nodeId: 'c1', expected: 'Ich bin Bauingenieur.' }

  it('en Leer y Escuchar guarda la opción elegida y su tipo', () => {
    expect(make('leer', wrong, null)).toMatchObject({
      ...common,
      at: new Date(NOW).toISOString(),
      source: 'escena',
      mode: 'leer',
      errorType: 'gramatica',
      chosen: wrong.text,
      written: null,
    })
    expect(make('escuchar', wrong, null)).toMatchObject({ source: 'escena', mode: 'escuchar' })
  })

  it('al elegir tocando en el modo Hablar, la fuente es la escena', () => {
    expect(make('hablar', wrong, null)).toMatchObject({ source: 'escena', mode: 'hablar', chosen: wrong.text })
  })

  it('en Escribir guarda lo escrito, con tipo si coincide con una opción de error', () => {
    expect(make('escribir', wrong, ' Ich habe Bauingenieur ')).toMatchObject({
      ...common,
      source: 'escritura',
      errorType: 'gramatica',
      chosen: null,
      written: 'Ich habe Bauingenieur',
    })
    expect(make('escribir', null, 'Ich Bauingenieur')).toMatchObject({ errorType: null, written: 'Ich Bauingenieur' })
  })

  it('en Hablar guarda lo que entendió el reconocimiento', () => {
    expect(make('hablar', null, 'ich bin bau')).toMatchObject({ source: 'habla', errorType: null, written: 'ich bin bau' })
    expect(make('hablar', wrong, 'ich habe bauingenieur')).toMatchObject({ source: 'habla', errorType: 'gramatica' })
  })

  it('«No te oigo» no es un error, y sin opción ni texto no hay nada que guardar', () => {
    expect(make('hablar', null, '')).toBeNull()
    expect(make('hablar', null, '   ')).toBeNull()
    expect(make('leer', null, null)).toBeNull()
  })
})

describe('errores de tarjeta', () => {
  const withCard = (): AppData =>
    addCard(createDefaultData(), { language: 'de', text: 'der Tisch', es: 'la mesa', note: null, pinyin: null, gender: null }, NOW)
  const idOf = (data: AppData) => data.cards[0]?.id ?? ''
  const review = (data: AppData, grade: Grade, written: WrittenAnswer = null, minute = 0) =>
    answerCard(data, idOf(data), { grade, question: written ? 'write' : 'recognize', written }, NOW + minute * MINUTE)
  const typed = (text: string, kind: 'wrong' | 'close'): WrittenAnswer => ({ text, result: { kind } })

  it('desde la tercera «Otra vez» guarda cada una', () => {
    let data = withCard()
    data = review(data, 1, null, 1)
    data = review(data, 1, null, 2)
    expect(data.errorLog).toEqual([])
    data = review(data, 3, null, 3)
    data = review(data, 1, null, 4)
    expect(data.errorLog).toHaveLength(1)
    data = review(data, 1, null, 5)
    expect(data.errorLog).toHaveLength(2)
    expect(data.errorLog[0]).toMatchObject({
      language: 'de',
      source: 'tarjeta',
      errorType: null,
      chosen: null,
      written: null,
      expected: 'der Tisch',
    })
  })

  it('una respuesta escrita incorrecta se guarda, y un artículo equivocado es de gramática', () => {
    expect(review(withCard(), 1, typed(' der Stuhl ', 'wrong')).errorLog).toMatchObject([
      { errorType: null, written: 'der Stuhl' },
    ])
    const article: WrittenAnswer = { text: 'die Tisch', result: { kind: 'article', article: 'der' } }
    expect(review(withCard(), 1, article).errorLog).toMatchObject([{ errorType: 'gramatica', written: 'die Tisch' }])
  })

  it('un error de dedo y «No la recuerdo» no son respuestas escritas incorrectas', () => {
    expect(review(withCard(), 2, typed('der Tish', 'close')).errorLog).toEqual([])
    expect(review(withCard(), 1, typed('', 'wrong')).errorLog).toEqual([])
  })

  it('un repaso guarda un solo error, con lo escrito', () => {
    let data = withCard()
    data = review(data, 1, null, 1)
    data = review(data, 1, null, 2)
    data = review(data, 1, typed('der Stuhl', 'wrong'), 3)
    expect(data.errorLog).toMatchObject([{ written: 'der Stuhl' }])
    expect(data.cards[0]?.reviews).toHaveLength(3)
  })
})
