import { createDefaultData, parseAppData } from './schema'
import type { AppData } from './types'

// Único punto de acceso a los datos guardados. Para sincronizar con la nube más adelante se
// cambia lo que hay aquí: los componentes solo conocen getState, update, clear y subscribe.

export const STORAGE_KEY = 'polyglot-hub'
export const DAMAGED_KEY = 'polyglot-hub:damaged'

export interface StorageBackend {
  read(key: string): string | null
  write(key: string, value: string): void
  remove(key: string): void
  /** Avisa cuando otra pestaña cambia los datos. */
  onExternalChange(listener: () => void): void
}

/** damaged: lo guardado era ilegible. unavailable: el navegador no deja leer o guardar. */
export type StorageProblem = 'damaged' | 'unavailable'

export interface StoreState {
  data: AppData
  problem: StorageProblem | null
  /** Lo que se descartó al leer, aunque lo demás esté bien. */
  warnings: string[]
}

export function createStore(backend: StorageBackend) {
  const listeners = new Set<() => void>()
  let lastRaw: string | null = null
  let state: StoreState = { data: createDefaultData(), problem: null, warnings: [] }

  function setState(next: StoreState) {
    state = next
    listeners.forEach((listener) => listener())
  }

  function parse(raw: string | null): StoreState {
    if (raw === null) return { data: createDefaultData(), problem: null, warnings: [] }
    try {
      return { ...parseAppData(JSON.parse(raw)), problem: null }
    } catch {
      // Copia de lo ilegible antes de empezar de cero, para poder rescatarlo.
      backend.write(DAMAGED_KEY, raw)
      return { data: createDefaultData(), problem: 'damaged', warnings: [] }
    }
  }

  /** Relee lo guardado solo si cambió, para no pisar lo que haya escrito otra pestaña. */
  function refresh() {
    try {
      const raw = backend.read(STORAGE_KEY)
      if (raw === lastRaw) return
      const next = parse(raw)
      lastRaw = raw
      setState(next)
    } catch {
      if (state.problem !== 'unavailable') setState({ ...state, problem: 'unavailable' })
    }
  }

  function update(change: (data: AppData) => AppData) {
    refresh()
    const data = change(state.data)
    if (data === state.data) return
    try {
      const raw = JSON.stringify(data)
      backend.write(STORAGE_KEY, raw)
      lastRaw = raw
      setState({ ...state, data, problem: state.problem === 'unavailable' ? null : state.problem })
    } catch {
      setState({ ...state, data, problem: 'unavailable' })
    }
  }

  function clear() {
    try {
      backend.remove(STORAGE_KEY)
      backend.remove(DAMAGED_KEY)
      lastRaw = null
      setState({ data: createDefaultData(), problem: null, warnings: [] })
    } catch {
      setState({ data: createDefaultData(), problem: 'unavailable', warnings: [] })
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  refresh()
  backend.onExternalChange(refresh)

  return { getState: () => state, update, clear, subscribe }
}

const localStorageBackend: StorageBackend = {
  read: (key) => localStorage.getItem(key),
  write: (key, value) => localStorage.setItem(key, value),
  remove: (key) => localStorage.removeItem(key),
  onExternalChange: (listener) => {
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY || event.key === null) listener()
    })
  },
}

export type Store = ReturnType<typeof createStore>

let browserStore: Store | null = null

/** Se crea al primer uso para que las pruebas puedan importar este módulo sin navegador. */
export function getStore(): Store {
  browserStore ??= createStore(localStorageBackend)
  return browserStore
}
