import type { Phrase } from '../../lib/scenes/types'
import type { LanguageId } from '../../lib/types'

export const SAMPLE_PHRASES: Record<LanguageId, Phrase> = {
  en: { text: 'Good morning! I study a little every day.', es: '¡Buenos días! Estudio un poco todos los días.' },
  de: { text: 'Guten Morgen! Ich lerne jeden Tag ein bisschen.', es: '¡Buenos días! Estudio un poco todos los días.' },
  ru: { text: 'Доброе утро! Я учусь каждый день.', es: '¡Buenos días! Estudio todos los días.' },
  zh: { text: '早上好！我每天学习一点中文。', es: '¡Buenos días! Estudio un poco de chino todos los días.' },
}
