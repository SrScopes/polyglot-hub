import { describe, expect, it } from 'vitest'
import type { SceneRoute } from '../studyRoutes'
import type { CefrLevel, LanguageId } from '../types'
import { SCENES } from './library'
import { rankScenes } from './ranking'
import type { Scene } from './types'

const template = SCENES[0] as Scene
const scene = (id: string, level: CefrLevel, route: SceneRoute, order: number, language: LanguageId = 'en'): Scene => ({
  ...template,
  id,
  language,
  level,
  route,
  order,
})

const ids = (scenes: Scene[]) => scenes.map(({ id }) => id)
const engineer = { routeMain: 'ingenieria-construccion', routeSecondary: 'estudios' } as const
const noRoutes = { routeMain: null, routeSecondary: null }

describe('orden de las escenas', () => {
  const scenes = [
    scene('otra', 'B1', 'salud', 1),
    scene('general', 'B1', null, 2),
    scene('estudios', 'B1', 'estudios', 3),
    scene('obra-2', 'B1', 'ingenieria-construccion', 5),
    scene('obra-1', 'B1', 'ingenieria-construccion', 4),
    scene('aleman', 'B1', null, 1, 'de'),
  ]

  it('dentro del nivel: ruta principal, secundaria, general y otras, cada grupo según order', () => {
    expect(ids(rankScenes(scenes, 'en', engineer, 'B1'))).toEqual(['obra-1', 'obra-2', 'estudios', 'general', 'otra'])
  })

  it('sin rutas elegidas solo cuenta order', () => {
    expect(ids(rankScenes(scenes, 'en', noRoutes, 'B1'))).toEqual(['otra', 'general', 'estudios', 'obra-1', 'obra-2'])
  })

  it('solo devuelve las del idioma pedido', () => {
    expect(ids(rankScenes(scenes, 'de', engineer, null))).toEqual(['aleman'])
  })
})

describe('orden por nivel', () => {
  const scenes = [
    scene('a1', 'A1', null, 1),
    scene('a2', 'A2', null, 2),
    scene('b1', 'B1', null, 3),
    scene('b2-obra', 'B2', 'ingenieria-construccion', 4),
    scene('c1', 'C1', null, 5),
  ]

  it('primero su nivel, luego los de arriba y al final los de abajo, del más cercano al más lejano', () => {
    expect(ids(rankScenes(scenes, 'en', engineer, 'B1'))).toEqual(['b1', 'b2-obra', 'c1', 'a2', 'a1'])
  })

  it('el nivel pesa más que la ruta', () => {
    expect(ids(rankScenes(scenes, 'en', engineer, 'A2'))[0]).toBe('a2')
  })

  it('sin nivel se empieza desde A1', () => {
    expect(ids(rankScenes(scenes, 'en', noRoutes, null))).toEqual(['a1', 'a2', 'b1', 'b2-obra', 'c1'])
  })
})
