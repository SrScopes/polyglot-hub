import { useCallback, useEffect, useRef } from 'react'
import { getStore } from './storage'
import { addStudyTime, logStudyTime, pendingMinutes } from './studyTime'
import type { LanguageId, TimedActivity } from './types'

const TICK_MS = 5_000
const IDLE_LIMIT_MS = 2 * 60_000

/**
 * Cuenta el tiempo de una escena o un repaso mientras la app está a la vista y hay actividad.
 * Se guarda cada 5 segundos, así que cerrar la app de golpe no pierde los minutos.
 * El idioma puede cambiar a medio repaso: cada uno acumula su propio tiempo.
 * Devuelve una función que registra lo acumulado e informa cuántos minutos fueron.
 */
export function useStudyTimer(activity: TimedActivity, language: LanguageId): () => number {
  const languageRef = useRef(language)
  const lastTickRef = useRef(0)
  const lastActivityRef = useRef(0)

  const tick = useCallback(() => {
    const now = Date.now()
    const elapsed = now - lastTickRef.current
    lastTickRef.current = now
    const isIdle = now - lastActivityRef.current > IDLE_LIMIT_MS
    // Un salto largo significa que el equipo se suspendió: ese tiempo no fue de estudio.
    if (isIdle || elapsed > TICK_MS * 3) return
    getStore().update((data) => addStudyTime(data, activity, languageRef.current, elapsed, now))
  }, [activity])

  const log = useCallback(() => {
    if (!document.hidden) tick()
    const { getState, update } = getStore()
    const minutes = pendingMinutes(getState().data)
    update((data) => logStudyTime(data, Date.now()))
    return minutes
  }, [tick])

  useEffect(() => {
    languageRef.current = language
    // Al cambiar de idioma, lo transcurrido es del anterior.
    return () => {
      if (!document.hidden) tick()
    }
  }, [language, tick])

  useEffect(() => {
    lastTickRef.current = Date.now()
    lastActivityRef.current = Date.now()
    const markActivity = () => {
      lastActivityRef.current = Date.now()
    }
    const handleVisibility = () => {
      if (document.hidden) {
        tick()
      } else {
        lastTickRef.current = Date.now()
        markActivity()
      }
    }
    const timer = setInterval(() => {
      if (!document.hidden) tick()
    }, TICK_MS)
    const activityEvents = ['pointerdown', 'keydown', 'scroll'] as const
    activityEvents.forEach((name) => window.addEventListener(name, markActivity, { passive: true }))
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearInterval(timer)
      activityEvents.forEach((name) => window.removeEventListener(name, markActivity))
      document.removeEventListener('visibilitychange', handleVisibility)
      log()
    }
  }, [tick, log])

  return log
}
