import { normalize } from '../scenes/match'

/** Alternativas de un fragmento reconocido, de más a menos probable. */
export type Fragment = string[]

/**
 * Quita los fragmentos vacíos y los repetidos: Chrome en Android reenvía la frase acumulada
 * («guten», «guten Morgen», «guten Morgen ich») como si cada una fuera un fragmento nuevo.
 */
function cleanFragments(fragments: Fragment[], separator: string): Fragment[] {
  const clean: Fragment[] = []
  for (const fragment of fragments) {
    const text = normalize(fragment[0] ?? '')
    if (!text) continue
    const previous = normalize(clean.at(-1)?.[0] ?? '')
    const isAccumulated = previous !== '' && (text === previous || text.startsWith(previous + separator))
    if (isAccumulated) clean.pop()
    clean.push(fragment.map((alternative) => alternative.trim()))
  }
  return clean
}

/**
 * Une los fragmentos en frases completas. La primera es la más probable; las demás cambian un
 * solo fragmento por otra de sus alternativas.
 */
export function combineFragments(fragments: Fragment[], separator: string): string[] {
  const clean = cleanFragments(fragments, separator)
  if (clean.length === 0) return []
  const best = clean.map((fragment) => fragment[0] ?? '')
  const variants = clean.flatMap((fragment, position) =>
    fragment.slice(1).map((alternative) => best.with(position, alternative).join(separator)),
  )
  return [...new Set([best.join(separator), ...variants])]
}
