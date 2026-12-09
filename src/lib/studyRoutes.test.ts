import { describe, expect, it } from 'vitest'
import { PROFESSIONS, PURPOSES, ROUTE_IDS } from './studyRoutes'

// Tabla «De profesión o propósito a ruta» de docs/etapa-1-perfil-y-planificador.md, escrita aparte para comparar.
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)
const BY_ROUTE = {
  negocios: [...range(1, 7), 12],
  'turismo-gastronomia': [8, 50],
  'derecho-gobierno': [9, 13, 15],
  'sociales-humanidades': [10, 14, 44, 45],
  'arte-comunicacion': [11, ...range(41, 43)],
  educacion: range(16, 18),
  salud: range(19, 25),
  'ingenieria-construccion': range(26, 37),
  tecnologia: range(38, 40),
  ciencias: range(46, 49),
}

describe('catálogo de rutas', () => {
  it('tiene las 50 profesiones del Anexo B, numeradas sin huecos ni nombres repetidos', () => {
    expect(PROFESSIONS.map(({ id }) => id)).toEqual(range(1, 50))
    expect(new Set(PROFESSIONS.map(({ name }) => name)).size).toBe(50)
  })

  it.each(Object.entries(BY_ROUTE))('a %s van las profesiones %j', (route, ids) => {
    expect(PROFESSIONS.filter((profession) => profession.route === route).map(({ id }) => id)).toEqual(ids)
  })

  it('cada propósito lleva a su ruta; el trabajo depende de la profesión', () => {
    expect(Object.entries(PURPOSES).map(([id, { route }]) => [id, route])).toEqual([
      ['trabajo', null],
      ['estudios', 'estudios'],
      ['viajes', 'viajes'],
      ['mudanza', 'viajes'],
      ['cultura', 'cultura'],
      ['pasatiempo', 'general'],
      ['conocer-gente', 'general'],
      ['otro', 'general'],
    ])
  })

  it('a todas las rutas se llega desde alguna profesión o propósito', () => {
    const reachable = new Set([...PROFESSIONS, ...Object.values(PURPOSES)].map(({ route }) => route))
    expect(ROUTE_IDS.filter((route) => !reachable.has(route))).toEqual([])
  })
})
