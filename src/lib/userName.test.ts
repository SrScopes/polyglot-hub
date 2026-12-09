import { describe, expect, it } from 'vitest'
import { cleanUserName, isValidUserName } from './userName'

describe('nombre del usuario', () => {
  it.each(['Alex', 'José', 'Ana Sofía', 'Jean-Paul', 'Íñigo', 'Ñ', 'Анна', 'a'.repeat(30)])('acepta «%s»', (name) => {
    expect(isValidUserName(name)).toBe(true)
  })

  it.each(['', ' ', '-', 'Ana ', '-Ana', 'Ana--Sofía', 'Ana3', 'Ana!', '{nombre}', '<b>Ana', 'a'.repeat(31), null, 5])(
    'rechaza «%s»',
    (name) => {
      expect(isValidUserName(name)).toBe(false)
    },
  )

  it('quita espacios sobrantes y une las tildes sueltas', () => {
    expect(cleanUserName('  Ana   Sofi\u0301a ')).toBe('Ana Sofía')
  })
})
