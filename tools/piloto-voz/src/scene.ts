// Lee las escenas igual que la app: mismo formato, mismo nombre de prueba.
import { parseScene } from '../../../src/lib/scenes/parse'
import { personalizeScene } from '../../../src/lib/scenes/personalize'
import type { ChoiceNode, Scene } from '../../../src/lib/scenes/types'

const FILES = import.meta.glob<string>('../../../docs/escenas/*.json', { eager: true, query: '?raw', import: 'default' })

/** El piloto usa siempre «Alex», el nombre que la app pone si no hay otro. */
export const TEST_NAME = 'Alex'

export function loadScene(id: string): Scene {
  for (const content of Object.values(FILES)) {
    const scene = parseScene(JSON.parse(content))
    if (scene.id === id) return personalizeScene(scene, TEST_NAME)
  }
  throw new Error(`No existe la escena ${id}.`)
}

/** Todas las escenas de un idioma, ya con «Alex». */
export function scenesOf(language: Scene['language']): Scene[] {
  return Object.values(FILES)
    .map((content) => parseScene(JSON.parse(content)))
    .filter((scene) => scene.language === language)
    .map((scene) => personalizeScene(scene, TEST_NAME))
}

export function choicesOf(scene: Scene): ChoiceNode[] {
  return [...scene.nodes.values()].filter((node): node is ChoiceNode => node.type === 'choice')
}
