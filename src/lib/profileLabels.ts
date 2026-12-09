import type { AddressForm, AgeRange, Identity, PracticeForms } from './types'

// Textos de las respuestas del perfil.

export const AGE_NAMES: Record<AgeRange, string> = {
  '<13': 'Menos de 13',
  '13-17': '13 a 17',
  '18-24': '18 a 24',
  '25-34': '25 a 34',
  '35-44': '35 a 44',
  '45-54': '45 a 54',
  '55+': '55 o más',
  'prefiero-no-decir': 'Prefiero no decirlo',
}

export const IDENTITY_NAMES: Record<Identity, string> = {
  hombre: 'Hombre',
  mujer: 'Mujer',
  otro: 'Otro',
  'prefiero-no-decir': 'Prefiero no decirlo',
}

export const ADDRESS_NAMES: Record<AddressForm, { name: string; example: string }> = {
  masculino: { name: 'Formas masculinas', example: '«Bienvenido, estás listo»' },
  femenino: { name: 'Formas femeninas', example: '«Bienvenida, estás lista»' },
  neutro: { name: 'Formas neutras (lenguaje inclusivo)', example: '«Bienvenide, estás liste»' },
  'sin-marcas': { name: 'Sin marcas de género', example: '«Te damos la bienvenida. Todo está listo»' },
}

export const PRACTICE_NAMES: Record<PracticeForms, string> = {
  masculinas: 'Masculinas',
  femeninas: 'Femeninas',
  ambas: 'Ambas',
}
