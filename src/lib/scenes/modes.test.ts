import { describe, expect, it } from 'vitest'
import { findMode, updateOldSearch } from './modes'

const update = (search: string) => updateOldSearch(new URLSearchParams(search))

describe('direcciones de las escenas', () => {
  it('reconoce los modos', () => {
    expect(findMode('escribir')).toBe('escribir')
    expect(findMode('4')).toBeUndefined()
    expect(findMode(null)).toBeUndefined()
  })

  it.each([
    ['level=1', 'modo=leer'],
    ['level=2', 'modo=escuchar'],
    ['level=3', 'modo=hablar'],
    ['level=4', 'modo=escribir'],
  ])('la vieja ?%s pasa a ?%s', (old, current) => {
    expect(update(old)).toBe(current)
  })

  it('conserva el bloque de la sesión', () => {
    expect(update('level=4&block=b1')).toBe('block=b1&modo=escribir')
  })

  it.each(['level=9', 'level=0', 'level=', 'level=x', 'level=1.5'])('con ?%s abre la portada', (old) => {
    expect(update(old)).toBe('')
  })

  it('si vienen los dos, gana el modo', () => {
    expect(update('level=4&modo=leer')).toBe('modo=leer')
  })

  it('no toca las actuales, para no redirigir sin fin', () => {
    expect(update('modo=escribir&block=b1')).toBeNull()
    expect(update('')).toBeNull()
  })
})
