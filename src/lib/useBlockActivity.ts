import { useEffect } from 'react'
import { pauseBlock, startBlock } from './session'
import { getStore } from './storage'
import { pauseOtherLanguage } from './studyTime'
import type { LanguageId } from './types'

/**
 * El bloque corre mientras la actividad está en pantalla y se pausa al cerrarla, ya sea por terminar,
 * salir o cambiar de pantalla. Sin bloque (o con uno ya terminado) solo evita mezclar idiomas.
 */
export function useBlockActivity(blockId: string | undefined, language: LanguageId) {
  useEffect(() => {
    const { update } = getStore()
    update((data) => {
      const now = Date.now()
      return pauseOtherLanguage(blockId ? startBlock(data, blockId, now) : data, language, now)
    })
    if (!blockId) return
    return () => update((data) => pauseBlock(data, blockId, Date.now()))
  }, [blockId, language])
}
