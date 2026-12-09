import type { Phrase, Scene, SceneNode } from './types'

/** Marcador que las escenas usan en lugar del nombre del usuario. */
export const NAME_MARKER = '{nombre}'

type ChangeText = (text: string) => string

const changePhrase = ({ text, es }: Phrase, change: ChangeText): Phrase => ({ text: change(text), es: change(es) })

function changeNode(node: SceneNode, change: ChangeText): SceneNode {
  if (node.type === 'end') return node
  if (node.type === 'line') return { ...node, ...changePhrase(node, change) }
  return {
    ...node,
    options: node.options.map((option) => ({
      ...option,
      ...changePhrase(option, change),
      explanation: change(option.explanation),
      accept: option.accept.map(change),
    })),
  }
}

/** Todos los textos de un nodo, para revisarlos. */
export function nodeTexts(node: SceneNode): string[] {
  const texts: string[] = []
  changeNode(node, (text) => {
    texts.push(text)
    return text
  })
  return texts
}

export const usesName = (scene: Scene) =>
  [...scene.nodes.values()].some((node) => nodeTexts(node).some((text) => text.includes(NAME_MARKER)))

/** La escena con el nombre ya puesto: se hace antes de mostrarla, decirla o comparar respuestas. */
export function personalizeScene(scene: Scene, name: string): Scene {
  const change: ChangeText = (text) => text.replaceAll(NAME_MARKER, () => name)
  return { ...scene, nodes: new Map([...scene.nodes].map(([id, node]) => [id, changeNode(node, change)])) }
}
