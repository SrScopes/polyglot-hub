import type { AddressForm } from './types'

// Textos que no se pueden redactar sin marcas de género (sección 11.3 de la especificación). Lo demás de la
// interfaz se escribe sin marcas y no pasa por aquí.

/** Un texto por cada forma de trato. */
export type AddressVariants = Record<AddressForm, string>

/** El texto en la forma de trato elegida; sin dato, el que no tiene marcas de género. */
export function byAddress(variants: AddressVariants, address: AddressForm | null | undefined): string {
  return variants[address ?? 'sin-marcas']
}
