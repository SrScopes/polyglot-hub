// Vocabulario de cada modelo de Vosk y revisión de la lista de palabras trampa.
// Los modelos pequeños no traen words.txt, pero graph/Gr.fst (OpenFst) guarda dentro su tabla de símbolos.
// Uso: node scripts/vocabulario.mjs [--pares]
//   Escribe modelos/<modelo>.palabras.txt (una palabra por línea; git lo ignora) si aún no existe,
//   y dice qué pares de src/trampas-lista.ts existen en el modelo. Con --pares, los lista todos.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CONTRASTS, LIST_VERSION, NOT_POSSIBLE } from '../src/trampas-lista.ts'
import { expandPairs, isCodaSwap } from '../src/trampas.ts'

const MODELS = { en: 'vosk-model-small-en-us-0.15', de: 'vosk-model-small-de-0.15' }
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const FST_MAGIC = 2125659606
const SYMBOLS_MAGIC = 2125658996

/** Las palabras de salida (osymbols) de un .fst de OpenFst. */
function readSymbols(buffer) {
  let at = 0
  const int32 = () => ((at += 4), buffer.readInt32LE(at - 4))
  const int64 = () => ((at += 8), buffer.readBigInt64LE(at - 8))
  const string = () => {
    const length = int32()
    return ((at += length), buffer.toString('utf8', at - length, at))
  }
  const table = () => {
    if (int32() !== SYMBOLS_MAGIC) throw new Error('Tabla de símbolos dañada.')
    string()
    int64()
    const size = Number(int64())
    const words = []
    for (let index = 0; index < size; index += 1) {
      words.push(string())
      int64()
    }
    return words
  }
  if (int32() !== FST_MAGIC) throw new Error('No es un archivo de OpenFst.')
  string() // tipo de fst
  string() // tipo de arco
  int32() // versión
  const flags = int32()
  at += 8 * 4 // propiedades, inicio, estados, arcos
  if (flags & 1) table()
  if (!(flags & 2)) throw new Error('El modelo no trae su tabla de palabras.')
  return table()
}

/** Palabras reales: sin <eps>, !SIL, #0, <s>, [unk] ni las que empiezan con apóstrofo. */
const isWord = (word) => /^\p{L}[\p{L}'-]*$/u.test(word)

export function vocabularyFile(language) {
  return join(root, 'modelos', `${MODELS[language]}.palabras.txt`)
}

function ensureVocabulary(language) {
  const file = vocabularyFile(language)
  if (existsSync(file)) return
  const model = MODELS[language]
  const temp = mkdtempSync(join(tmpdir(), 'piloto-voz-fst-'))
  try {
    execFileSync('tar', ['-xf', join(root, 'modelos', `${model}.zip`), '-C', temp, `${model}/graph/Gr.fst`])
    const words = readSymbols(readFileSync(join(temp, model, 'graph', 'Gr.fst'))).filter(isWord)
    writeFileSync(file, words.join('\n') + '\n')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

export function loadVocabulary(language) {
  ensureVocabulary(language)
  return new Set(readFileSync(vocabularyFile(language), 'utf8').split('\n').filter(Boolean))
}

if (import.meta.url === `file:///${process.argv[1]?.replaceAll('\\', '/')}`) {
  const full = process.argv.includes('--pares')
  console.log(`Lista ${LIST_VERSION}`)
  for (const language of ['en', 'de']) {
    const vocabulary = loadVocabulary(language)
    const known = (word) => vocabulary.has(word)
    console.log(`\n═══ ${language} · ${MODELS[language]} · ${vocabulary.size} palabras ═══`)
    for (const contrast of CONTRASTS.filter((item) => item.language === language)) {
      const pairs = expandPairs(contrast, known)
      const listed = contrast.pairs.flatMap(([a, b]) => (contrast.bothWays ? [[a, b], [b, a]] : [[a, b]]))
      const missing = [...new Set(listed.flat())].filter((word) => !known(word))
      const notCoda = contrast.codaOnly
        ? listed.filter(([a, b]) => !isCodaSwap(a, b, contrast.language)).map(([a, b]) => `${a}→${b}`)
        : []
      const own = pairs.filter((pair) => pair.origin === 'par')
      const forms = pairs.filter((pair) => pair.origin === 'forma')
      console.log(
        `${contrast.id.padEnd(15)} ${contrast.name.padEnd(19)} reglas ${String(contrast.rules.length).padStart(1)} · ` +
          `pares ${String(own.length).padStart(2)}/${listed.length}` +
          (forms.length ? ` (+${forms.length} formas)` : '') +
          `${contrast.vowel ? ' · vocal' : ''} · ${contrast.region}` +
          (missing.length ? `\n${' '.repeat(16)}NO POSIBLE, no está en el modelo: ${missing.join(', ')}` : '') +
          (notCoda.length ? `\n${' '.repeat(16)}FUERA, no cierra sílaba: ${notCoda.join(', ')}` : ''),
      )
      if (full) console.log(`${' '.repeat(16)}${pairs.map((pair) => `${pair.correct}→${pair.trap}`).join(', ')}`)
    }
    console.log(`No posibles por diseño: ${NOT_POSSIBLE.filter((item) => item.language === language).length}`)
  }
}
