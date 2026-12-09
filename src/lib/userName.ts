export const MAX_NAME_LENGTH = 30

/** Nombre para las escenas si el usuario no dio el suyo. Funciona en los cuatro idiomas. */
export const DEFAULT_NAME = 'Alex'

/** Sin espacios sobrantes y con cada tilde unida a su letra, como la escriben los teclados. */
export const cleanUserName = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ')

/** Letras de cualquier idioma, con espacios o guiones sueltos solo entre ellas. */
export function isValidUserName(value: unknown): value is string {
  if (typeof value !== 'string' || [...value].length > MAX_NAME_LENGTH) return false
  return /^(?:\p{L}\p{M}*)+(?:[ -](?:\p{L}\p{M}*)+)*$/u.test(value)
}

export const NAME_HELP = `Usa solo letras, espacios y guiones, hasta ${MAX_NAME_LENGTH} caracteres.`
