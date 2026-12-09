import { describe, expect, it } from 'vitest'
import { activityPath, findNext, pickReplay, suggestActivity } from './activities'
import type { ActivityContext } from './activities'
import { addCard } from './cards/cards'
import { SCENES } from './scenes/library'
import type { Scene } from './scenes/types'
import { createDefaultData } from './schema'
import { pauseBlock, setBlockMaterial, startBlock, startSession } from './session'
import { SCENE_MODES } from './types'
import type { AppData, LanguageId, SceneMode, SceneRun, SessionBlock } from './types'

const NOW = new Date(2026, 11, 6, 20, 0).getTime()
const MINUTE = 60_000

const template = SCENES[0] as Scene
const makeScene = (language: LanguageId, order: number): Scene => ({ ...template, id: `${language}-${order}`, language, order })
const scenes = [makeScene('en', 1), makeScene('en', 2), makeScene('de', 1)]
const context: ActivityContext = { scenes, hasVoice: () => true, now: NOW }
const mute: ActivityContext = { ...context, hasVoice: () => false }

/** Un intento terminado; minute ordena los intentos en el tiempo. */
function run(sceneId: string, mode: SceneMode, errorCount = 0, minute = 0): SceneRun {
  return {
    id: `${sceneId}-${mode}-${minute}`,
    sceneId,
    mode,
    date: '2026-12-06',
    finishedAt: new Date(NOW + minute * MINUTE).toISOString(),
    errors: { gramatica: errorCount, trato: 0, significado: 0, natural: 0 },
  }
}
const finished = (sceneId: string) => SCENE_MODES.map((mode) => run(sceneId, mode))

function begin(sceneRuns: SceneRun[] = [], phase = 1): AppData {
  const data = createDefaultData()
  return startSession({ ...data, sceneRuns, plan: { ...data.plan, activePhaseId: `fase-${phase}` } }, NOW, 150)
}
function blockAt(data: AppData, index: number): SessionBlock {
  const block = data.activeSession?.blocks[index]
  if (!block) throw new Error(`No existe el bloque ${index}`)
  return block
}
/** Bloques del día completo. */
const [SRS, MAIN, SECONDARY, INPUT, OUTPUT] = [0, 1, 2, 3, 4] as const
const suggest = (data: AppData, index: number, where = context) => suggestActivity(data, blockAt(data, index), where)
const step = (sceneId: string, mode: SceneMode, isReplay = false) => ({ kind: 'scene', scene: { id: sceneId }, mode, isReplay })

describe('idioma principal y secundario', () => {
  it('siguen el orden de las escenas y, dentro de cada una, el de los modos', () => {
    expect(suggest(begin(), MAIN)).toMatchObject(step('en-1', 'leer'))
    expect(suggest(begin([run('en-1', 'leer')]), MAIN)).toMatchObject(step('en-1', 'escuchar'))
    expect(suggest(begin(finished('en-1')), MAIN)).toMatchObject(step('en-2', 'leer'))
    expect(suggest(begin(finished('en-1')), SECONDARY)).toMatchObject(step('de-1', 'leer'))
  })

  it('sin voz se saltan el modo Escuchar', () => {
    expect(suggest(begin([run('en-1', 'leer')]), MAIN, mute)).toMatchObject(step('en-1', 'hablar'))
  })

  it('con todo terminado repiten lo que tuvo más errores en el último intento', () => {
    const runs = [...finished('en-1'), ...finished('en-2'), run('en-2', 'hablar', 4, 5), run('en-1', 'escribir', 9, 1), run('en-1', 'escribir', 1, 6)]
    expect(suggest(begin(runs), MAIN)).toMatchObject(step('en-2', 'hablar', true))
    // El último intento es el de fecha mayor, aunque los datos estén en desorden.
    expect(suggest(begin([...runs].reverse()), MAIN)).toMatchObject(step('en-2', 'hablar', true))
  })

  it('sin escenas lo dicen', () => {
    expect(suggest(begin([], 2), SECONDARY)).toMatchObject({ kind: 'empty', reason: 'Aún no hay escenas de ruso en la app.' })
  })

  it('proponen primero las de su nivel y su ruta principal', () => {
    const byRoute = [
      { ...makeScene('en', 1), level: 'B1', route: 'estudios' },
      { ...makeScene('en', 2), level: 'B2', route: 'ingenieria-construccion' },
      { ...makeScene('en', 3), level: 'B1', route: 'ingenieria-construccion' },
    ] satisfies Scene[]
    const data = begin()
    const profiled: AppData = {
      ...data,
      profile: { ...data.profile, routeMain: 'ingenieria-construccion', routeSecondary: 'estudios' },
      plan: { ...data.plan, languages: { ...data.plan.languages, en: { ...data.plan.languages.en, currentLevel: 'B1' } } },
    }
    expect(suggest(profiled, MAIN, { ...context, scenes: byRoute })).toMatchObject(step('en-3', 'leer'))
  })
})

describe('qué repetir', () => {
  const candidate = (order: number, errorCount: number, minute: number) => {
    const scene = makeScene('en', order)
    return { scene, mode: 'leer' as const, lastRun: run(scene.id, 'leer', errorCount, minute) }
  }
  const pickedOrder = (...candidates: ReturnType<typeof candidate>[]) => pickReplay(candidates)?.scene.order

  it('primero más errores, luego más tiempo sin practicar y luego el menor order', () => {
    expect(pickedOrder(candidate(1, 1, 0), candidate(2, 3, 9))).toBe(2)
    expect(pickedOrder(candidate(1, 2, 9), candidate(2, 2, 0))).toBe(2)
    expect(pickedOrder(candidate(2, 2, 5), candidate(1, 2, 5))).toBe(1)
    expect(pickReplay([])).toBeNull()
  })
})

describe('escuchar', () => {
  it('propone el modo Escuchar, primero de escenas ya leídas', () => {
    expect(suggest(begin(), INPUT)).toMatchObject(step('en-1', 'escuchar'))
    expect(suggest(begin([run('en-2', 'leer')]), INPUT)).toMatchObject(step('en-2', 'escuchar'))
  })

  it('sin pendientes pasa a material externo y deja repetir una escena', () => {
    const all = suggest(begin([run('en-1', 'escuchar', 1), run('en-2', 'escuchar', 3)]), INPUT)
    expect(all).toMatchObject({ kind: 'material', option: { scene: { id: 'en-2' }, mode: 'escuchar', isReplay: true } })
    expect(suggest(begin(), INPUT, mute)).toEqual({ kind: 'material', option: null })
  })

  it('a media serie sigue con la serie', () => {
    let data = begin()
    const { id } = blockAt(data, INPUT)
    data = startBlock(setBlockMaterial(data, id, { kind: 'series', name: 'Dark' }), id, NOW)
    expect(suggest(data, INPUT)).toMatchObject({ kind: 'material', option: { mode: 'escuchar' } })
  })
})

describe('hablar y escribir', () => {
  it('solo usa escenas pasadas en modo Leer', () => {
    expect(suggest(begin(), OUTPUT)).toMatchObject({ kind: 'empty', firstStep: { scene: { id: 'en-1' }, mode: 'leer' } })
    expect(suggest(begin([run('en-2', 'leer')]), OUTPUT)).toMatchObject(step('en-2', 'hablar'))
    expect(suggest(begin([run('en-2', 'leer'), run('en-2', 'hablar')]), OUTPUT)).toMatchObject(step('en-2', 'escribir'))
  })

  it('con todo terminado repite el modo Hablar o Escribir con más errores', () => {
    const runs = [run('en-1', 'leer', 9), run('en-1', 'hablar', 1), run('en-1', 'escribir', 2)]
    expect(suggest(begin(runs), OUTPUT)).toMatchObject(step('en-1', 'escribir', true))
  })
})

describe('repaso', () => {
  const card = (language: LanguageId) =>
    ({ language, text: 'neu', es: 'nuevo', note: null, pinyin: null, gender: null }) as const

  it('abre el idioma del bloque o, si no tiene tarjetas, el que sí', () => {
    const german = addCard(begin(), card('de'), NOW)
    expect(suggest(german, SRS)).toMatchObject({ kind: 'review', scope: 'de' })
    expect(suggest(addCard(german, card('en'), NOW), SRS)).toMatchObject({ kind: 'review', scope: 'en' })
    // Ya iniciado no puede cambiar de idioma.
    expect(suggest(startBlock(german, blockAt(german, SRS).id, NOW), SRS)).toMatchObject({ scope: 'all' })
  })
})

describe('lo que sigue en la sesión', () => {
  it('salta lo que no tiene contenido y dice por qué', () => {
    const { next, skipped } = findNext(begin(), context)
    expect(next?.block.title).toBe('Idioma principal')
    expect(skipped).toEqual([{ title: 'Repaso SRS', reason: 'No hay tarjetas por repasar hoy.' }])
  })

  it('continúa el último bloque que se pausó', () => {
    let data = begin()
    const [first, second] = [blockAt(data, MAIN).id, blockAt(data, SECONDARY).id]
    data = startBlock(startBlock(data, first, NOW), second, NOW + MINUTE)
    data = pauseBlock(data, second, NOW + 2 * MINUTE)
    expect(findNext(data, context).next?.block.id).toBe(second)
  })

  it('no inventa nada si no queda contenido', () => {
    const { next, skipped } = findNext(begin([], 3), { ...context, scenes: [] })
    // Escuchar siempre se puede con material externo.
    expect(next?.activity.kind).toBe('material')
    expect(skipped.map(({ title }) => title)).toEqual(['Repaso SRS', 'Idioma principal', 'Idioma secundario'])
    expect(findNext(createDefaultData(), context)).toEqual({ next: null, skipped: [] })
  })

  it('en la fase 4 pide elegir el idioma de mantenimiento', () => {
    const { next } = findNext(begin([], 4), context)
    expect(next?.activity).toEqual({ kind: 'chooseLanguage' })
  })

  it('la dirección indica modo y bloque', () => {
    const data = begin()
    expect(activityPath(suggest(data, MAIN), 'b1')).toBe('/scenes/en-1?modo=leer&block=b1')
    expect(activityPath(suggest(data, SRS), 'b1')).toBe('/session')
  })
})
