import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { playFinishedAlert } from './alert'
import { toDateKey } from './dates'
import { findRunningBlock, finishBlock, remainingMs } from './session'
import { getStore } from './storage'
import type { StoreState } from './storage'
import type { AppData, DateKey } from './types'

export function useStore(): StoreState {
  const store = getStore()
  return useSyncExternalStore(store.subscribe, store.getState)
}

export function useAppData(): AppData {
  return useStore().data
}

/** Hora actual, que se refresca cada intervalMs y al volver a la app. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, intervalMs)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [intervalMs])
  return now
}

/** Fecha de hoy; cambia sola si la app queda abierta al pasar la medianoche. */
export function useToday(): DateKey {
  return toDateKey(new Date(useNow(30_000)))
}

const ALERT_WINDOW_MS = 5_000

/** Termina y registra el bloque en curso al agotarse su tiempo, en cualquier pantalla. */
export function useAutoFinish() {
  const runningBlock = findRunningBlock(useAppData())
  const blockRef = useRef(runningBlock)
  blockRef.current = runningBlock
  const blockId = runningBlock?.id

  useEffect(() => {
    if (!blockId) return
    const checkTime = () => {
      const block = blockRef.current
      const now = Date.now()
      if (!block || remainingMs(block, now) > 0) return
      const endedAt = (block.lastStartedAt ?? now) + block.plannedMinutes * 60_000 - block.accumulatedMs
      getStore().update((data) => finishBlock(data, block.id, now))
      // Sin aviso si terminó hace rato, con el celular bloqueado o la app cerrada.
      if (now - endedAt < ALERT_WINDOW_MS) playFinishedAlert()
    }
    checkTime()
    const timer = setInterval(checkTime, 1_000)
    document.addEventListener('visibilitychange', checkTime)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', checkTime)
    }
  }, [blockId])
}
