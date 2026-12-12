// Resumen del experimento de palabras trampa: conteos y porcentajes, sin transcripciones de la voz del usuario.
// Uso: node scripts/resumen-trampas.mjs [v1|v2]      (por defecto, la lista v1)
// Lee grabaciones/resultados-trampas.jsonl, nativos/resultados-trampas.jsonl y grabaciones/trampas-cobertura-*.json.
// Nunca imprime lo que entendió el motor (`entendio`) ni las palabras trampa oídas: solo cuántas veces.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONTRASTS } from '../src/trampas-lista.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const list = process.argv[2] ?? 'v1'
const GOALS = { A: 85, B: 10, C: 20, nativeAlarms: 10 }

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
const count = (part, total) => `${percent(part, total)} (${part}/${total})`
const check = (ok) => (ok ? '✅' : '❌')
const accepted = (decision) => decision === 'correcto' || decision === 'rama'
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null
}
function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
}

const hasContrast = (traps, id) => traps.some((trap) => trap.contrasts.includes(id))
/** Grupo C: ¿la gramática tenía una trampa del contraste pedido en la palabra pedida? ¿Se oyó? */
const intendedIn = (traps, intended) =>
  !!intended && traps.some((trap) => trap.replaces === intended.word && trap.contrasts.includes(intended.id))

const mine = latest(
  (await readJsonl(join(root, 'grabaciones', 'resultados-trampas.jsonl'))).filter((row) => row.lista === list),
  (row) => [row.equipo, row.carpeta, row.frase, row.condicion].join('|'),
).filter((row) => !row.tecnica)
const natives = latest(
  (await readJsonl(join(root, 'nativos', 'resultados-trampas.jsonl'))).filter((row) => row.lista === list),
  (row) => [row.equipo, row.conjunto, row.archivo, row.condicion].join('|'),
)
const coverage = {}
for (const language of ['en', 'de']) {
  const data = JSON.parse(await readFile(join(root, 'grabaciones', `trampas-cobertura-${language}.json`), 'utf8').catch(() => 'null'))
  if (data?.lista === list) coverage[language] = data
}

console.log(`# Palabras trampa · lista ${list}\n`)
console.log('A sin `en-a-02` (vocabulario técnico). Todo procesado en la PC.\n')

// ——— 1 · Grabaciones del usuario: A, B y C ———

const VARIANTS = [
  { name: 'Sin trampas (como el Paso 4)', condition: 'limitado', field: 'decisionApp' },
  { name: 'Con trampas · app sin cambios', condition: 'trampas', field: 'decisionApp' },
  { name: 'Con trampas · regla de la trampa', condition: 'trampas', field: 'decisionTrampa' },
]

console.log('## 1. Tus grabaciones: A, B y C\n')
console.log('«C con trampa»: solo las frases C cuya palabra equivocada tiene trampa del contraste pedido.\n')
const body = []
for (const folder of ['pc', 'celular']) {
  for (const language of ['en', 'de', 'todo']) {
    for (const { name, condition, field } of VARIANTS) {
      const rows = mine.filter(
        (row) => row.carpeta === folder && row.condicion === condition && (language === 'todo' || row.idioma === language),
      )
      if (!rows.length) continue
      const a = rows.filter((row) => row.grupo === 'A')
      const b = rows.filter((row) => row.grupo === 'B')
      const c = rows.filter((row) => row.grupo === 'C')
      const cTrap = c.filter((row) => intendedIn(row.trampasPregunta, row.contrasteC))
      const aOk = a.filter((row) => row[field] === 'correcto').length
      const bBad = b.filter((row) => accepted(row[field])).length
      const cBad = c.filter((row) => accepted(row[field])).length
      const cTrapBad = cTrap.filter((row) => accepted(row[field])).length
      body.push([
        folder,
        language,
        name,
        `${count(aOk, a.length)} ${check(a.length && (aOk / a.length) * 100 >= GOALS.A)}`,
        `${count(bBad, b.length)} ${check(b.length && (bBad / b.length) * 100 <= GOALS.B)}`,
        `${count(cBad, c.length)} ${check(c.length && (cBad / c.length) * 100 <= GOALS.C)}`,
        cTrap.length ? `${count(cTrapBad, cTrap.length)} ${check((cTrapBad / cTrap.length) * 100 <= GOALS.C)}` : '—',
        percent(rows.filter((row) => row[field] === 'repetir').length, rows.length),
      ])
    }
  }
}
console.log(table(['Grabó', 'Idioma', 'Variante', `A (≥ ${GOALS.A} %)`, `B (≤ ${GOALS.B} %)`, `C, las 7 (≤ ${GOALS.C} %)`, 'C con trampa', 'Repetir'], body))
console.log()

// ——— 2 · Grupo C, frase por frase (sin lo que se oyó) ———

console.log('## 2. Grupo C, frase por frase\n')
const cIds = [...new Set(mine.filter((row) => row.grupo === 'C').map((row) => row.frase))].sort()
console.log(
  table(
    ['Frase', 'Contraste pedido', 'Palabra', '¿Trampa posible?', 'Grabó', 'Aceptada sin trampas', 'Aceptada con trampas y regla', '¿Se oyó su trampa?'],
    cIds.flatMap((id) =>
      ['pc', 'celular'].flatMap((folder) => {
        const control = mine.find((row) => row.frase === id && row.carpeta === folder && row.condicion === 'limitado')
        const trap = mine.find((row) => row.frase === id && row.carpeta === folder && row.condicion === 'trampas')
        if (!trap) return []
        const intended = trap.contrasteC
        const possible = intendedIn(trap.trampasPregunta, intended)
        return [[
          id,
          intended?.id ?? '—',
          intended?.word ?? '—',
          !intended ? 'no: el error no forma palabra' : possible ? 'sí' : 'no: no está en el modelo',
          folder,
          control ? (accepted(control.decisionApp) ? 'sí' : 'no') : '—',
          accepted(trap.decisionTrampa) ? 'sí' : 'no',
          possible ? (intendedIn(trap.trampasOidas, intended) ? 'sí' : 'no') : '—',
        ]]
      }),
    ),
  ),
)
console.log()

// ——— 3 · Por contraste ———

console.log('## 3. Por contraste\n')
console.log('- **Cobertura:** preguntas de todas las escenas del idioma donde el contraste pone al menos una trampa.')
console.log('- **Falsas alarmas:** se oyó una trampa del contraste en una respuesta bien dicha (tu grupo A, o clips nativos).')
console.log('  Se cuentan solo los intentos cuya pregunta tenía una trampa de ese contraste. Una trampa que generan')
console.log('  varios contrastes cuenta en cada uno.')
console.log(`- **Nativos:** meta ${GOALS.nativeAlarms} % o menos. En contrastes de vocal (*), una falsa alarma puede venir del acento del sur de EE. UU.`)
console.log('- **Detección:** solo con los contrastes que pediste en el grupo C; los demás, «sin datos de detección».\n')
const trapsOnly = mine.filter((row) => row.condicion === 'trampas')
const nativeTraps = natives.filter((row) => row.condicion === 'trampas')
for (const language of ['en', 'de']) {
  const cov = coverage[language]
  console.log(`### ${language === 'en' ? 'Inglés' : 'Alemán'}${cov ? ` (${cov.escenas} escenas, ${cov.preguntas} preguntas)` : ''}\n`)
  const rows = CONTRASTS.filter((contrast) => contrast.language === language).map((contrast) => {
    const withIt = (rowsIn, group) =>
      rowsIn.filter((row) => row.idioma === language && (!group || row.grupo === group) && hasContrast(row.trampasPregunta, contrast.id))
    const a = withIt(trapsOnly, 'A')
    const b = withIt(trapsOnly, 'B')
    const n = withIt(nativeTraps)
    const aHit = a.filter((row) => hasContrast(row.trampasOidas, contrast.id)).length
    const bHit = b.filter((row) => hasContrast(row.trampasOidas, contrast.id)).length
    const nHit = n.filter((row) => hasContrast(row.trampasOidas, contrast.id)).length
    const c = trapsOnly.filter((row) => row.contrasteC?.id === contrast.id && intendedIn(row.trampasPregunta, row.contrasteC))
    const cHit = c.filter((row) => intendedIn(row.trampasOidas, row.contrasteC)).length
    const cAsked = trapsOnly.some((row) => row.contrasteC?.id === contrast.id)
    const covered = cov?.porContraste[contrast.id]
    return [
      `${contrast.id}${contrast.vowel ? ' *' : ''}`,
      contrast.region,
      covered ? `${covered.preguntas}/${cov.preguntas}` : '—',
      a.length ? count(aHit, a.length) : 'sin intentos',
      b.length ? count(bHit, b.length) : 'sin intentos',
      language !== 'en'
        ? 'sin clips nativos'
        : n.length
          ? `${count(nHit, n.length)} ${check((nHit / n.length) * 100 <= GOALS.nativeAlarms)}`
          : 'sin clips con esta trampa',
      c.length ? count(cHit, c.length) : cAsked ? 'pedido, sin trampa posible' : 'sin datos de detección',
    ]
  })
  console.log(table(['Contraste', 'Región', 'Cobertura', 'Falsas alarmas en tu A', 'Trampas oídas en tu B', 'Falsas alarmas en nativos', 'Detección en tu C'], rows))
  console.log()
}

// ——— 4 · Mezcla ———

console.log('## 4. Mezcla: ¿el motor devuelve frases enteras?\n')
console.log('«Mezcla»: lo entendido no es ninguna frase entera de la gramática (junta palabras de varias frases).\n')
console.log(
  table(
    ['Grupo', 'Mezcla sin trampas', 'Mezcla con trampas', 'Con trampas: trampa oída dentro de una mezcla'],
    ['A', 'B', 'C'].map((group) => {
      const control = mine.filter((row) => row.grupo === group && row.condicion === 'limitado')
      const traps = mine.filter((row) => row.grupo === group && row.condicion === 'trampas')
      const mixedTrap = traps.filter((row) => !row.fraseEntera && row.trampasOidas.length).length
      return [
        group,
        count(control.filter((row) => !row.fraseEntera).length, control.length),
        count(traps.filter((row) => !row.fraseEntera).length, traps.length),
        count(mixedTrap, traps.length),
      ]
    }),
  ),
)
const multi = trapsOnly.flatMap((row) => row.trampasOidas).filter((trap) => trap.contrasts.length > 1).length
console.log(`\nTrampas oídas que pertenecen a más de un contraste: ${multi}.\n`)

// ——— 5 · Voces nativas ———

console.log('## 5. Voces nativas (modo limitado: la frase del clip y `[unk]`)\n')
if (!natives.length) console.log('Todavía no hay resultados.\n')
else {
  const sets = [...new Set(natives.map((row) => row.conjunto))].sort()
  console.log(
    table(
      ['Conjunto', 'Clips', 'Aceptados sin trampas', 'Aceptados con trampas (app)', 'Aceptados con trampas y regla', 'Clips con alguna trampa', 'Falsas alarmas (cualquier trampa)'],
      sets.map((set) => {
        const control = natives.filter((row) => row.conjunto === set && row.condicion === 'limitado')
        const traps = natives.filter((row) => row.conjunto === set && row.condicion === 'trampas')
        const withAny = traps.filter((row) => row.trampasPregunta.length)
        const alarms = withAny.filter((row) => row.trampasOidas.length).length
        return [
          set,
          String(control.length),
          count(control.filter((row) => row.decisionApp === 'correcto').length, control.length),
          count(traps.filter((row) => row.decisionApp === 'correcto').length, traps.length),
          count(traps.filter((row) => row.decisionTrampa === 'correcto').length, traps.length),
          String(withAny.length),
          `${count(alarms, withAny.length)} ${check(withAny.length && (alarms / withAny.length) * 100 <= GOALS.nativeAlarms)}`,
        ]
      }),
    ),
  )
  console.log()
}

// ——— 6 · Latencia y tamaño de la gramática ———

console.log('## 6. Latencia y tamaño de la gramática\n')
console.log(
  table(
    ['Datos', 'Mediana sin trampas', 'Mediana con trampas', 'Sin respuesta final'],
    [
      ['Tus grabaciones', mine],
      ['Nativos', natives],
    ].map(([name, rows]) => {
      const of = (condition) => rows.filter((row) => row.condicion === condition && row.respondio).map((row) => row.latenciaMs)
      return [name, `${median(of('limitado')) ?? '—'} ms`, `${median(of('trampas')) ?? '—'} ms`, String(rows.filter((row) => !row.respondio).length)]
    }),
  ),
)
for (const language of ['en', 'de']) {
  const cov = coverage[language]
  if (cov) console.log(`\n${language}: variantes agregadas por pregunta, mediana ${cov.variantesMediana} y máximo ${cov.variantesMaximo}.`)
}
console.log()
