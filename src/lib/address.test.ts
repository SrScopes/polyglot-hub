import { describe, expect, it } from 'vitest'
import { byAddress } from './address'
import type { AddressVariants } from './address'
import { ADDRESS_FORMS } from './types'

const READY: AddressVariants = {
  masculino: 'Estás listo',
  femenino: 'Estás lista',
  neutro: 'Estás liste',
  'sin-marcas': 'Todo está listo',
}

describe('textos según la forma de trato', () => {
  it.each(ADDRESS_FORMS)('con %s usa su propio texto', (address) => {
    expect(byAddress(READY, address)).toBe(READY[address])
  })

  it('sin dato usa el texto sin marcas de género', () => {
    expect(byAddress(READY, null)).toBe('Todo está listo')
    expect(byAddress(READY, undefined)).toBe('Todo está listo')
  })
})
