// Resumen del Paso 4: porcentajes y tiempos, sin transcripciones de la voz del usuario.
// Uso: node scripts/resumen.mjs
// Lee grabaciones/resultados.jsonl (grabaciones del usuario) y nativos/resultados.jsonl (Common Voice), por separado.
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const GOALS = { A: 85, B: 10, C: 20, latencyMs: 2000, modelMb: 60 }
const NAMES = ['alex', 'jonas', 'mexiko']

async function readJsonl(file) {
  const text = await readFile(file, 'utf8').catch(() => '')
  return text.split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line))
}

/** De cada clave, la fila más reciente: al repetir una corrida, cuenta la última. */
function latest(rows, keyOf) {
  const kept = new Map()
  for (const row of rows) {
    const key = keyOf(row)
    if (!kept.has(key) || kept.get(key).fecha < row.fecha) kept.set(key, row)
  }
  return [...kept.values()]
}

const percent = (part, total) => (total ? `${Math.round((part / total) * 100)} %` : '—')
const check = (ok) => (ok ? '✅' : '❌')
function quantile(values, fraction) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil(fraction * sorted.length) - 1)]
}
const accepted = (decision) => decision === 'correcto' || decision === 'rama'

function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
}

// ——— Grabaciones del usuario ———

const mine = latest(
  (await readJsonl(join(root, 'grabaciones', 'resultados.jsonl'))).filter(
    (row) => row.fuente === 'archivo' && ['pc', 'celular'].includes(row.carpeta) && !row.frase.startsWith('demo'),
  ),
  (row) => [row.equipo, row.carpeta, row.frase, row.modo].join('|'),
)

function rates(rows, field) {
  const of = (group) => rows.filter((row) => row.grupo === group && !row.tecnica)
  const a = of('A')
  const b = of('B')
  const c = of('C')
  return {
    a: [a.filter((row) => row[field] === 'correcto').length, a.length],
    b: [b.filter((row) => accepted(row[field])).length, b.length],
    c: [c.filter((row) => accepted(row[field])).length, c.length],
    repeat: [rows.filter((row) => !row.tecnica && row[field] === 'repetir').length, rows.filter((row) => !row.tecnica).length],
  }
}

const combos = []
for (const carpeta of ['pc', 'celular']) {
  for (const equipo of ['pc', 'celular']) {
    for (const modo of ['libre', 'limitado']) {
      const rows = mine.filter((row) => row.carpeta === carpeta && row.equipo === equipo && row.modo === modo)
      if (rows.length) combos.push({ carpeta, equipo, modo, rows })
    }
  }
}

console.log('# Paso 4 · Resultados\n')
console.log('## Grabaciones del usuario\n')
console.log('«Grabó» es el micrófono; «procesó», el equipo que reconoció. A, B y C: % aceptado (A sin `en-a-02`).\n')
for (const field of ['decisionApp', 'decisionRegla']) {
  console.log(field === 'decisionApp' ? '### Decisión de la app (`matchSpoken` sin cambios)\n' : '### Con la regla `[unk]` (solo en el banco)\n')
  const body = []
  for (const { carpeta, equipo, modo, rows } of combos) {
    for (const language of ['en', 'de', 'todo']) {
      const subset = language === 'todo' ? rows : rows.filter((row) => row.idioma === language)
      if (!subset.length) continue
      const { a, b, c, repeat } = rates(subset, field)
      body.push([
        carpeta,
        equipo,
        modo,
        language,
        `${percent(...a)} (${a[0]}/${a[1]}) ${check(a[1] && (a[0] / a[1]) * 100 >= GOALS.A)}`,
        `${percent(...b)} (${b[0]}/${b[1]}) ${check(b[1] && (b[0] / b[1]) * 100 <= GOALS.B)}`,
        `${percent(...c)} (${c[0]}/${c[1]}) ${check(c[1] && (c[0] / c[1]) * 100 <= GOALS.C)}`,
        percent(...repeat),
      ])
    }
  }
  console.log(table(['Grabó', 'Procesó', 'Modo', 'Idioma', `A (≥ ${GOALS.A} %)`, `B (≤ ${GOALS.B} %)`, `C (≤ ${GOALS.C} %)`, 'Repetir'], body))
  console.log()
}

console.log('### Latencia (desde que termina el audio hasta el resultado)\n')
console.log(
  table(
    ['Grabó', 'Procesó', 'Modo', 'Mediana', 'Percentil 90', `Meta (< ${GOALS.latencyMs} ms en el celular)`, 'Sin respuesta final'],
    combos.map(({ carpeta, equipo, modo, rows }) => {
      const answered = rows.filter((row) => row.respondio).map((row) => row.latenciaMs)
      const p90 = quantile(answered, 0.9)
      return [
        carpeta,
        equipo,
        modo,
        `${quantile(answered, 0.5) ?? '—'} ms`,
        `${p90 ?? '—'} ms`,
        equipo === 'celular' ? check(p90 !== null && p90 < GOALS.latencyMs) : '(PC)',
        String(rows.length - answered.length),
      ]
    }),
  ),
)
console.log()

console.log('### Vocabulario técnico (`en-a-02`, fuera del porcentaje)\n')
console.log(
  table(
    ['Grabó', 'Procesó', 'Modo', 'App', 'Regla [unk]'],
    combos.flatMap(({ carpeta, equipo, modo, rows }) =>
      rows.filter((row) => row.tecnica).map((row) => [carpeta, equipo, modo, row.decisionApp, row.decisionRegla]),
    ),
  ),
)
console.log()

console.log('### Nombres marcados como no entendidos (`[unk]`, modo limitado)\n')
const limited = mine.filter((row) => row.modo === 'limitado')
console.log(
  table(
    ['Nombre', 'Intentos donde no se entendió', 'Frases'],
    NAMES.map((name) => {
      const hits = limited.filter((row) => row.noEntendido.some((word) => word.toLowerCase() === name))
      return [name, String(hits.length), [...new Set(hits.map((row) => row.frase))].join(', ') || '—']
    }),
  ),
)
console.log()

// ——— Modelos ———

const notes = await Promise.all(
  (await readdir(join(root, 'modelos')).catch(() => []))
    .filter((file) => file.endsWith('.json'))
    .map(async (file) => JSON.parse((await readFile(join(root, 'modelos', file), 'utf8')).replace(/^﻿/, ''))),
)
console.log('## Modelos\n')
console.log(
  table(
    ['Modelo', 'MB', `Meta (≤ ${GOALS.modelMb} MB)`, 'SHA-256 del .zip oficial', 'SHA-256 del .tar.gz'],
    notes.map((note) => {
      const mb = note.tarBytes / 1024 ** 2
      return [note.modelo, mb.toFixed(1), check(mb <= GOALS.modelMb), `\`${note.zipSha256}\``, `\`${note.tarSha256}\``]
    }),
  ),
)
console.log()

// ——— Prueba de bloqueo (scripts/probar-bloqueo.mjs) ———

const block = JSON.parse(await readFile(join(root, 'nativos', 'bloqueo.json'), 'utf8').catch(() => 'null'))
console.log('## Prueba de bloqueo: la llave y los clips nativos\n')
if (!block) console.log('Todavía no se corre `node scripts/probar-bloqueo.mjs`.\n')
else {
  const failed = block.filas.filter((row) => !row.ok).length
  console.log(`Corrida: ${block.fecha.slice(0, 16).replace('T', ' ')} UTC · llave usada: ${block.llave} · ${failed ? `❌ ${failed} fallaron` : `✅ las ${block.filas.length} pasaron`}\n`)
  console.log(
    table(
      ['Modo', 'Ruta', 'Respuesta', 'Esperado', ''],
      block.filas.map((row) => [row.modo, `\`${row.ruta}\``, String(row.estado), row.esperado, check(row.ok)]),
    ),
  )
  console.log()
}

// ——— Voces nativas (Common Voice), aparte ———

const natives = latest(await readJsonl(join(root, 'nativos', 'resultados.jsonl')), (row) => [row.equipo, row.conjunto, row.archivo].join('|'))
console.log('## Voces nativas (Common Voice, modo libre, procesadas en la PC)\n')
if (!natives.length) console.log('Todavía no hay resultados.\n')
else {
  const sets = [...new Set(natives.map((row) => row.conjunto))].sort()
  console.log(
    table(
      ['Conjunto', 'Tipo', 'Idioma', 'Clips', 'Tasa de error', 'La app lo aceptaría', 'Latencia mediana', 'Sin respuesta final'],
      sets.map((set) => {
        const rows = natives.filter((row) => row.conjunto === set)
        const errors = rows.reduce((sum, row) => sum + row.errores, 0)
        const total = rows.reduce((sum, row) => sum + row.total, 0)
        const unit = rows[0].unidad === 'caracter' ? 'CER' : 'WER'
        const answered = rows.filter((row) => row.respondio).map((row) => row.latenciaMs)
        return [
          set,
          rows[0].tipo === 'espontanea' ? 'espontánea' : 'leída',
          rows[0].idioma,
          String(rows.length),
          `${unit} ${((errors / Math.max(1, total)) * 100).toFixed(1)} %`,
          `${percent(rows.filter((row) => row.decisionApp === 'correcto').length, rows.length)}`,
          `${quantile(answered, 0.5) ?? '—'} ms`,
          String(rows.length - answered.length),
        ]
      }),
    ),
  )
  console.log()
}
