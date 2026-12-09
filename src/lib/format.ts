import { LANGUAGE_NAMES } from './plan'
import { LANGUAGE_IDS } from './types'
import type { MinutesByLanguage } from './types'

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  const hoursText = `${hours.toLocaleString('es-MX')} h`
  return rest === 0 ? hoursText : `${hoursText} ${rest} min`
}

export function formatPercent(ratio: number): string {
  const percent = ratio * 100
  if (percent > 0 && percent < 0.1) return '< 0.1 %'
  // Redondeo hacia abajo: 99.97 % no debe leerse como meta cumplida.
  const shown = percent < 10 ? Math.floor(percent * 10) / 10 : Math.floor(percent)
  return `${shown.toLocaleString('es-MX')} %`
}

/** Cuenta regresiva mm:ss. Redondea hacia arriba para que solo marque 00:00 al terminar. */
export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`
}

/** Ejemplo: "35 min de inglés, 10 min de alemán". */
export function describeMinutes(minutes: MinutesByLanguage): string {
  return LANGUAGE_IDS.filter((language) => minutes[language] > 0)
    .map((language) => `${formatDuration(minutes[language])} de ${LANGUAGE_NAMES[language].toLowerCase()}`)
    .join(', ')
}
