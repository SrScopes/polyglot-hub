// Mozilla Data Collective: buscar y descargar conjuntos de Common Voice con la API oficial, sin dependencias nuevas.
// Documentación: https://mozilladatacollective.com/api-reference/docs
//
//   node scripts/mdc.mjs buscar <de|ru|en|zh>     conjuntos de Common Voice de ese idioma (con tu llave)
//   node scripts/mdc.mjs detalle <id>             versión, licencia, tamaño y checksum
//   node scripts/mdc.mjs bajar <id> [carpeta]     descarga (por defecto a tu carpeta Descargas), se reanuda si se corta
//                                                 y solo se da por buena si el SHA-256 coincide con el de la API
//
// La llave vive en tools/piloto-voz/.env.mdc («MDC_API_KEY=…»), que git ignora. Este script es lo único que la lee.
// Nunca se imprime: ni la llave ni el enlace temporal de descarga, que también sirve como credencial mientras no vence.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { readFile, rename, stat, truncate } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

const API = 'https://mozilladatacollective.com/api'
const USER_AGENT = 'piloto-voz'
const LANGUAGE_NAMES = { de: 'German', ru: 'Russian', en: 'English', zh: 'Chinese' }
const MAX_RETRIES = 5

const root = fileURLToPath(new URL('..', import.meta.url))
const keyFile = join(root, '.env.mdc')

/** Todo lo que no debe salir en pantalla. Se llena al leer la llave y al recibir enlaces. */
const secrets = new Set()
function redact(text) {
  let clean = String(text)
  for (const secret of secrets) if (secret) clean = clean.split(secret).join('[oculto]')
  return clean
}
const say = (text) => console.log(redact(text))

// ——— Llave ———

let apiKey = null
async function key() {
  if (apiKey) return apiKey
  const ignored = spawnSync('git', ['check-ignore', '-q', keyFile], { cwd: root })
  if (ignored.status !== 0) throw new Error('.env.mdc no está ignorado por git: no lo leo.')
  let text
  try {
    text = await readFile(keyFile, 'utf8')
  } catch {
    throw new Error('No encuentro tools/piloto-voz/.env.mdc.')
  }
  // Tolera un BOM al inicio (el Bloc de notas puede ponerlo), espacios, comillas y saltos de línea al final.
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const line = lines.find((item) => /^MDC_API_KEY\s*=/.test(item)) ?? (lines.length === 1 ? lines[0] : '')
  const value = line.replace(/^MDC_API_KEY\s*=/, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim()
  if (!value || /\s/.test(value)) throw new Error('.env.mdc debe tener una línea: MDC_API_KEY=tu-llave')
  secrets.add(value)
  apiKey = value
  return value
}

async function api(path, { method = 'GET' } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await key()}`, 'User-Agent': USER_AGENT, Accept: 'application/json' },
  })
  const text = await response.text()
  let body = null
  try {
    body = JSON.parse(text)
  } catch {
    body = null
  }
  if (!response.ok) {
    const reason = body?.error ?? body?.message ?? response.statusText
    const hints = {
      401: 'La llave no es válida o venció.',
      402: 'El conjunto es de pago.',
      403: 'Falta aceptar los términos en la página del conjunto, completar el perfil o que aprueben el acceso.',
      404: 'No existe (o no es visible para tu cuenta).',
      429: 'Límite alcanzado: 7 descargas al día en cuentas gratuitas (se reinicia a medianoche UTC).',
    }
    throw new Error(`La API respondió ${response.status} en ${method} ${path}: ${reason}. ${hints[response.status] ?? ''}`)
  }
  return body
}

const gib = (bytes) => `${(Number(bytes) / 1024 ** 3).toFixed(2)} GB`
const describe = (item) =>
  `${item.id}  ${item.name}\n    ${item.locale} · ${item.licenseAbbreviation ?? item.license} · ${gib(item.sizeBytes)} (${item.sizeBytes} bytes) · ${item.createdAt?.slice(0, 10)}\n    ${item.datasetUrl}`

// ——— buscar ———

async function search(language) {
  const name = LANGUAGE_NAMES[language]
  if (!name) throw new Error('Idioma: de, ru, en o zh.')
  const filters = await api('/datasets/filters')
  const locales = (filters?.locales ?? [])
    .map((locale) => (typeof locale === 'string' ? locale : (locale.code ?? locale.value ?? locale.locale ?? '')))
    .filter((code) => code === language || code.startsWith(`${language}-`))
  say(`Códigos de idioma en el catálogo para «${language}»: ${locales.join(', ') || '(ninguno)'}`)

  const found = new Map()
  const collect = async (query) => {
    for (let page = 1; page <= 20; page += 1) {
      const { items = [], total = 0 } = await api(`/datasets?${query}&limit=100&page=${page}`)
      for (const item of items) if (/common voice/i.test(item.name ?? '')) found.set(item.id, item)
      if (page * 100 >= total || items.length === 0) break
    }
  }
  for (const locale of locales) await collect(`locale=${encodeURIComponent(locale)}`)
  await collect(`q=${encodeURIComponent(`Common Voice ${name}`)}`)

  const matches = [...found.values()].filter(
    (item) => item.locale === language || item.locale?.startsWith(`${language}-`) || new RegExp(name, 'i').test(item.name ?? ''),
  )
  say(`\nConjuntos de Common Voice para ${name} visibles con tu cuenta: ${matches.length}`)
  for (const item of matches.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))) say(describe(item))
}

// ——— detalle ———

async function details(id) {
  const item = await api(`/datasets/${encodeURIComponent(id)}`)
  const metadata = await api(`/datasets/${encodeURIComponent(id)}/metadata`).catch((error) => ({ error: error.message }))
  say(describe(item))
  // La versión de Common Voice va en el nombre («Scripted Speech 26.0»); la de /metadata es la de la ficha.
  say(`    versión de la ficha: ${metadata?.version ?? '(no indicada)'} · licencia: ${item.license}`)
  say(`    archivo: ${item.filename} · checksum: ${item.checksum ?? '(no indicado)'}`)
}

// ——— bajar ———

async function sha256(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file, { highWaterMark: 8 * 1024 * 1024 })) hash.update(chunk)
  return hash.digest('hex')
}

const sizeOf = (file) => stat(file).then((info) => info.size, () => -1)

async function download(id, folder = join(homedir(), 'Downloads')) {
  let session = await api(`/datasets/${encodeURIComponent(id)}/download`, { method: 'POST' })
  const filename = basename(String(session.filename ?? ''))
  if (!filename || filename !== session.filename || !/^[\w.-]+$/.test(filename)) throw new Error('La API dio un nombre de archivo raro.')
  const expected = Number(session.sizeBytes)
  const target = join(folder, filename)
  const partial = `${target}.part`
  say(`Destino: ${target}\nTamaño: ${gib(expected)} · checksum de la API: ${session.checksum ?? '(no indicado)'}`)

  if ((await sizeOf(target)) === expected) say('Ya estaba descargado: solo lo verifico.')
  else {
    for (let attempt = 1; ; attempt += 1) {
      secrets.add(session.downloadUrl)
      secrets.add(session.downloadToken)
      let offset = Math.max(0, await sizeOf(partial))
      if (offset > expected) {
        await truncate(partial, 0)
        offset = 0
      }
      if (offset === expected) break
      try {
        const response = await fetch(session.downloadUrl, {
          headers: { 'User-Agent': USER_AGENT, ...(offset ? { Range: `bytes=${offset}-` } : {}) },
        })
        if (response.status === 416) break
        if (response.status === 200 && offset) {
          // El servidor ignoró el rango: se empieza de cero.
          await truncate(partial, 0)
          offset = 0
        } else if (!response.ok) throw new Error(`la descarga respondió ${response.status}`)
        if (offset) say(`Reanudando desde ${gib(offset)}…`)
        let received = offset
        let shown = 0
        const progress = new Transform({
          transform(chunk, _encoding, callback) {
            received += chunk.length
            const step = Math.floor((received / expected) * 100)
            if (step >= shown + 2) {
              shown = step
              process.stdout.write(`\r  ${step} % · ${gib(received)} de ${gib(expected)}   `)
            }
            callback(null, chunk)
          },
        })
        await pipeline(Readable.fromWeb(response.body), progress, createWriteStream(partial, { flags: offset ? 'a' : 'w' }))
        process.stdout.write('\n')
        if ((await sizeOf(partial)) === expected) break
        throw new Error('la conexión se cerró antes de terminar')
      } catch (error) {
        process.stdout.write('\n')
        if (attempt >= MAX_RETRIES) throw new Error(`No se pudo terminar la descarga: ${error.message}. Vuelve a correr el comando: continúa donde quedó.`)
        say(`Se cortó (${error.message}). Pido un enlace nuevo y continúo… (intento ${attempt + 1} de ${MAX_RETRIES})`)
        session = await api(`/datasets/${encodeURIComponent(id)}/download`, { method: 'POST' })
      }
    }
    await rename(partial, target)
  }

  say('Calculando el SHA-256…')
  const digest = await sha256(target)
  say(`SHA-256: ${digest}`)
  if (!session.checksum) say('La API no dio checksum para comparar.')
  else if (digest === String(session.checksum).toLowerCase()) say('Coincide con el checksum de la API ✅')
  else {
    await rename(target, `${target}.no-coincide`)
    throw new Error(`El SHA-256 no coincide con el de la API. Lo renombré a ${filename}.no-coincide para que no se use.`)
  }
}

// ——— principal ———

const [command, argument, extra] = process.argv.slice(2)
try {
  if (command === 'buscar' && argument) await search(argument)
  else if (command === 'detalle' && argument) await details(argument)
  else if (command === 'bajar' && argument) await download(argument, extra)
  else {
    console.log('Uso: node scripts/mdc.mjs buscar <de|ru|en|zh> | detalle <id> | bajar <id> [carpeta]')
    process.exitCode = 1
  }
} catch (error) {
  // Solo el mensaje, sin la pila: así nada que lleve la llave o el enlace llega a la pantalla.
  console.error(`Error: ${redact(error?.message ?? error)}`)
  process.exitCode = 1
}
