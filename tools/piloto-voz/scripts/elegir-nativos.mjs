// Elige los clips nativos de un conjunto de Common Voice descargado y los copia a nativos/<conjunto>/ (git lo ignora).
// Uso: node scripts/elegir-nativos.mjs <archivo-descargado> <conjunto> <en|de|ru|zh> [--espontaneo]
//
// Common Voice es CC0, pero sus términos prohíben volver a compartir los conjuntos, intentar identificar a los
// hablantes y crear sistemas de clonación de voz: estos clips solo sirven para medir reconocimiento.
//
// Regla (aprobada por el usuario): de los clips validados, los que tienen 0 votos en contra y 2 o más a favor, cuya
// frase no lleva dígitos; un clip por hablante; en un orden mezclado fijo (SHA-256 del nombre), los primeros 50.
// El mismo archivo da siempre los mismos clips. El id del hablante solo se usa para elegir: no se guarda.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const CLIPS = 50
const ORDER_SALT = 'piloto-voz'
const LANGUAGES = ['en', 'de', 'ru', 'zh']
// El tar de Windows (bsdtar): abre .tar.gz y .zip. El de Git Bash es otro programa, con otras opciones.
const TAR = join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe')

const [archive, set, language, ...flags] = process.argv.slice(2)
const isSpontaneous = flags.includes('--espontaneo')
if (!archive || !set || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(set) || !LANGUAGES.includes(language ?? '')) {
  console.error('Uso: node scripts/elegir-nativos.mjs <archivo-descargado> <conjunto> <en|de|ru|zh> [--espontaneo]')
  console.error('  <conjunto>: minúsculas, números y guiones; por ejemplo en-southern o de-espontaneo.')
  process.exit(1)
}

const root = fileURLToPath(new URL('..', import.meta.url))
const output = join(root, 'nativos', set)
const scratch = join(root, 'nativos', `_tmp-${set}`)

// Antes de copiar nada: la carpeta debe estar ignorada por git.
const ignored = spawnSync('git', ['check-ignore', '-q', join(output, 'x')], { cwd: root })
if (ignored.status !== 0) {
  console.error('nativos/ no está en .gitignore: no copio nada.')
  process.exit(1)
}

function runTar(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(TAR, args, { stdio: ['ignore', 'inherit', 'inherit'] })
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`tar terminó con código ${code}`))))
  })
}

async function sha256(file) {
  const hash = createHash('sha256')
  const { size } = await stat(file)
  let read = 0
  let shown = 0
  for await (const chunk of createReadStream(file, { highWaterMark: 8 * 1024 * 1024 })) {
    hash.update(chunk)
    read += chunk.length
    if (read - shown > 2 * 1024 ** 3) {
      shown = read
      console.log(`  SHA-256: ${((read / size) * 100).toFixed(0)} %`)
    }
  }
  return { sha256: hash.digest('hex'), bytes: size }
}

async function findFiles(directory, ending) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(ending)).map((entry) => join(entry.parentPath, entry.name))
}

/** Lee un TSV de Common Voice fila por fila (pueden ser cientos de MB). */
async function readTsv(file, onRow) {
  let header = null
  for await (const line of createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })) {
    const cells = line.split('\t')
    if (!header) header = cells.map((cell) => cell.replace(/^\uFEFF/, '').trim())
    else if (line.trim()) onRow(Object.fromEntries(header.map((name, index) => [name, cells[index] ?? ''])))
  }
  return header ?? []
}

const orderKey = (path) => createHash('sha256').update(`${ORDER_SALT}|${path}`).digest('hex')

await rm(scratch, { recursive: true, force: true })
await mkdir(scratch, { recursive: true })
try {
  console.log(`Archivo: ${archive}`)
  const download = await sha256(archive)
  console.log(`SHA-256 ${download.sha256} · ${(download.bytes / 1024 ** 2).toFixed(1)} MB`)

  console.log('Extrayendo las tablas (.tsv)… En un archivo grande tarda varios minutos.')
  await runTar(['-xf', archive, '-C', scratch, '--include', '*.tsv'])
  const tables = await findFiles(scratch, '.tsv')
  if (tables.length === 0) throw new Error('El archivo no trae tablas .tsv.')

  if (isSpontaneous) {
    // La regla de Spontaneous Speech se define con sus columnas reales: aquí solo se muestran.
    for (const table of tables) {
      const header = await readTsv(table, () => {})
      console.log(`${relative(scratch, table)}: ${header.join(' · ')}`)
    }
    throw new Error('Falta definir la regla de Spontaneous Speech con estas columnas.')
  }

  const validated = tables.filter((table) => basename(table) === 'validated.tsv')
  const sources = validated.length ? validated : tables
  console.log(`Tablas usadas: ${sources.map((table) => relative(scratch, table)).join(', ')}`)

  const candidates = new Map()
  let rows = 0
  for (const table of sources) {
    const header = await readTsv(table, (row) => {
      rows += 1
      const up = Number(row.up_votes)
      const down = Number(row.down_votes)
      const sentence = row.sentence?.trim() ?? ''
      if (!row.path || !sentence || down !== 0 || !(up >= 2) || /\d/.test(sentence)) return
      if (!candidates.has(row.path)) {
        candidates.set(row.path, { path: row.path, sentence, speaker: row.client_id, member: dirname(relative(scratch, table)) })
      }
    })
    for (const column of ['path', 'sentence', 'up_votes', 'down_votes', 'client_id']) {
      if (!header.includes(column)) throw new Error(`${basename(table)} no tiene la columna ${column}.`)
    }
  }

  const speakers = new Set()
  const chosen = []
  for (const clip of [...candidates.values()].sort((a, b) => (orderKey(a.path) < orderKey(b.path) ? -1 : 1))) {
    if (speakers.has(clip.speaker)) continue
    speakers.add(clip.speaker)
    chosen.push(clip)
    if (chosen.length === CLIPS) break
  }
  console.log(`Filas leídas: ${rows} · cumplen la regla: ${candidates.size} · elegidos: ${chosen.length} (un hablante cada uno)`)
  if (chosen.length === 0) throw new Error('Ningún clip cumple la regla.')
  if (chosen.length < CLIPS) console.log(`Aviso: solo hay ${chosen.length} hablantes que cumplen la regla.`)

  // Los clips están en <carpeta de la tabla>/clips/<path>.
  const members = chosen.map((clip) => `${clip.member}/clips/${clip.path}`.replaceAll('\\', '/').replace(/^\.\//, ''))
  const memberList = join(scratch, 'clips-elegidos.txt')
  await writeFile(memberList, members.join('\n') + '\n')
  console.log('Extrayendo los clips elegidos…')
  await runTar(['-xf', archive, '-C', scratch, '-q', '-T', memberList])

  await rm(output, { recursive: true, force: true })
  await mkdir(output, { recursive: true })
  for (const [index, clip] of chosen.entries()) {
    await rename(join(scratch, members[index]), join(output, basename(clip.path)))
  }
  const list = {
    conjunto: set,
    idioma: language,
    tipo: 'leida',
    origen: basename(archive),
    bytes: download.bytes,
    sha256: download.sha256,
    regla: `validados · 0 en contra y 2+ a favor · sin dígitos · 1 por hablante · orden SHA-256("${ORDER_SALT}|path") · ${CLIPS}`,
    cumplenRegla: candidates.size,
    clips: chosen.map((clip) => ({ archivo: basename(clip.path), frase: clip.sentence })),
  }
  await writeFile(join(output, 'lista.json'), JSON.stringify(list, null, 2) + '\n')
  console.log(`Listo: ${chosen.length} clips en nativos/${set}/`)
} finally {
  // Las tablas llevan el id de cada hablante: no se quedan.
  await rm(scratch, { recursive: true, force: true })
}
