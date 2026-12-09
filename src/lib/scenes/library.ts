import { LANGUAGE_IDS } from '../types'
import { parseScene, SceneFormatError } from './parse'
import type { Scene } from './types'

// Vite incluye estos archivos al compilar: las escenas funcionan sin conexión.
const FILES = import.meta.glob<string>('/docs/escenas/*.json', { eager: true, query: '?raw', import: 'default' })

export interface SceneProblem {
  file: string
  message: string
}

function loadScenes(files: Record<string, string>) {
  const scenes: Scene[] = []
  const problems: SceneProblem[] = []
  for (const [path, content] of Object.entries(files)) {
    const file = path.split('/').at(-1) ?? path
    try {
      const scene = parseScene(JSON.parse(content))
      if (scenes.some((other) => other.id === scene.id)) throw new SceneFormatError(`El id ${scene.id} está repetido.`)
      scenes.push(scene)
    } catch (error) {
      const message = error instanceof SceneFormatError ? error.message : `No es un JSON válido (${String(error)}).`
      problems.push({ file, message })
    }
  }
  scenes.sort(
    (a, b) =>
      LANGUAGE_IDS.indexOf(a.language) - LANGUAGE_IDS.indexOf(b.language) ||
      a.order - b.order,
  )
  return { scenes, problems }
}

export const { scenes: SCENES, problems: SCENE_PROBLEMS } = loadScenes(FILES)

export function findScene(id: string | undefined): Scene | undefined {
  return SCENES.find((scene) => scene.id === id)
}
