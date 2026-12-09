import { useNavigate } from 'react-router'
import { activityPath, findNext, suggestActivity } from './activities'
import type { Activity, ActivityContext, NextActivity } from './activities'
import { prepareAlert } from './alert'
import { useAppData, useNow } from './hooks'
import { SCENES } from './scenes/library'
import { openTodaySession, setBlockLanguage, setBlockMaterial, startBlock } from './session'
import { pickVoice, useVoices } from './speech/voices'
import { getStore } from './storage'
import type { AppData, DayType, SessionBlock } from './types'

/** Une activities.ts con los datos, las voces de este equipo y la navegación. */
export function useActivities() {
  const data = useAppData()
  const now = useNow(30_000)
  const voices = useVoices()
  const navigate = useNavigate()
  const contextAt = (time: number): ActivityContext => ({
    scenes: SCENES,
    hasVoice: (language) => pickVoice(voices, language, null) !== null,
    now: time,
  })

  /** Pone el bloque en marcha y abre su actividad. Debe llamarse desde un toque o clic. */
  const open = ({ block, activity }: NextActivity) => {
    prepareAlert()
    getStore().update((current) => prepareBlock(current, block, activity, Date.now()))
    void navigate(activityPath(activity, block.id))
  }

  return {
    suggest: (block: SessionBlock) => suggestActivity(data, block, contextAt(now)),
    /** La sesión de hoy, o cómo quedaría al empezarla, con lo que sigue en ella. */
    preview: () => {
      const session = openTodaySession(data, 'minimum', now).activeSession
      return { session, ...findNext({ ...data, activeSession: session }, contextAt(now)) }
    },
    open,
    /** Abre lo siguiente; si no hay sesión de hoy, la empieza. */
    openNext: (dayType: DayType) => {
      const { getState, update } = getStore()
      const time = Date.now()
      update((current) => openTodaySession(current, dayType, time))
      const { next } = findNext(getState().data, contextAt(time))
      if (next) open(next)
      else void navigate('/session')
    },
  }
}

function prepareBlock(data: AppData, block: SessionBlock, activity: Activity, now: number): AppData {
  switch (activity.kind) {
    case 'chooseLanguage':
    case 'empty':
      return data
    case 'review': {
      const { scope } = activity
      return startBlock(scope === 'all' ? data : setBlockLanguage(data, block.id, scope), block.id, now)
    }
    case 'material': {
      const material = block.material ?? { kind: 'series', name: null }
      return startBlock(setBlockMaterial(data, block.id, material), block.id, now)
    }
    case 'scene':
      return startBlock(data, block.id, now)
  }
}
