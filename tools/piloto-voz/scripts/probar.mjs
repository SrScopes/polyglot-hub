// Abre el banco en Chrome con un perfil temporal, procesa una carpeta sin intervención y muestra el resultado.
// Registra toda petición de red: cualquiera que no sea a localhost se reporta como salida a internet.
// Uso: node scripts/probar.mjs [muestras|pc|celular|carga] [en|de|ru|zh]
//      node scripts/probar.mjs nativos <conjunto>      (clips de nativos/<conjunto>/, modo libre)
//   «carga» solo carga el modelo, dos veces: la primera con descarga y la segunda desde el navegador.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

/** La página se recargó sin que este script lo pidiera: la corrida quedó incompleta. */
class ReloadError extends Error {
  constructor(files) {
    super('La página se recargó a mitad de la medición.')
    this.files = files
  }
}

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const folder = process.argv[2] ?? 'muestras'
const language = process.argv[3] ?? 'en'
const pagePath =
  folder === 'nativos'
    ? `index.html?auto=nativos&conjunto=${encodeURIComponent(language)}`
    : `index.html?auto=${encodeURIComponent(folder)}&idioma=${encodeURIComponent(language)}`
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

const server = await createServer({ root, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
const profile = await mkdtemp(join(tmpdir(), 'piloto-voz-'))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  userDataDir: profile,
  headless: true,
  // La página procesa el audio al ritmo real: una carpeta completa tarda varios minutos (el valor por defecto son 3).
  protocolTimeout: 40 * 60_000,
  // Ningún nombre fuera de localhost se resuelve: si algo intenta salir, falla y queda registrado.
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--no-first-run'],
})

const outside = []
const logs = []
try {
  const page = await browser.newPage()
  const check = (url) => {
    const { protocol, hostname } = new URL(url)
    if (['http:', 'https:', 'ws:', 'wss:'].includes(protocol) && hostname !== 'localhost') outside.push(url)
  }
  page.on('request', (request) => check(request.url()))
  page.on('console', (message) => logs.push(`[página] ${message.text()}`))
  page.on('pageerror', (error) => logs.push(`[error de página] ${error.message}`))
  page.on('workercreated', (worker) => {
    logs.push(`[worker creado] ${worker.url().slice(0, 80)}`)
    worker.on?.('console', (message) => logs.push(`[worker] ${message.text()}`))
  })

  // Si alguien edita el banco a mitad de la medición, Vite recarga la página y la corrida queda a medias (y la página
  // recargada empezaría otra vez desde cero). Se detecta la navegación que no pidió este script y se detiene todo.
  const changed = new Set()
  const isData = (file) => /[\\/](grabaciones|nativos|modelos|muestras|node_modules)[\\/]/.test(file)
  for (const event of ['change', 'add', 'unlink']) {
    server.watcher.on(event, (file) => {
      if (!isData(file)) changed.add(relative(root, file).replaceAll('\\', '/'))
    })
  }
  let ownNavigation = false
  let stopReload
  const reloaded = new Promise((_resolve, reject) => (stopReload = reject))
  reloaded.catch(() => {})
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame() && !ownNavigation) stopReload(new ReloadError([...changed]))
  })

  const run = async () => {
    ownNavigation = true
    await page.goto(new URL(pagePath, base).href, { waitUntil: 'load' })
    ownNavigation = false
    // El audio se entrega al ritmo real: cada archivo tarda lo que dura (dos veces con mis grabaciones: libre y limitado).
    const work = (async () => {
      await page.waitForFunction(() => window.__result !== undefined, { timeout: 30 * 60_000 })
      return page.evaluate(() => window.__result)
    })()
    work.catch(() => {})
    try {
      return await Promise.race([work, reloaded])
    } catch (error) {
      if (error instanceof ReloadError) throw error
      if (/Execution context was destroyed|navigation/i.test(String(error?.message))) throw new ReloadError([...changed])
      throw error
    }
  }
  const result = await run()
  if (result.error) console.log(`Error: ${result.error}`)
  else if (result.natives) {
    console.log(`Modelo cargado en ${result.loadMs} ms. crossOriginIsolated: ${result.crossOriginIsolated}. Clips: ${result.natives.length}`)
    const errors = result.natives.reduce((sum, row) => sum + row.errores, 0)
    const total = result.natives.reduce((sum, row) => sum + row.total, 0)
    const accepted = result.natives.filter((row) => row.decisionApp === 'correcto').length
    const unit = result.natives[0]?.unidad === 'caracter' ? 'CER' : 'WER'
    console.log(`${unit}: ${((errors / Math.max(1, total)) * 100).toFixed(1)} % · la app aceptaría ${accepted} de ${result.natives.length}`)
  } else {
    console.log(`Modelo cargado en ${result.loadMs} ms. crossOriginIsolated: ${result.crossOriginIsolated}. Intentos: ${result.rows.length}`)
    if (folder === 'carga') {
      // Mismo perfil: la segunda vez el modelo sale de la caché del navegador.
      const again = await run()
      console.log(again.error ? `Segunda carga: error ${again.error}` : `Segunda carga (desde el navegador): ${again.loadMs} ms`)
    }
    for (const row of result.rows) {
      console.log(`${row.archivo.padEnd(26)} ${row.modo.padEnd(9)} app=${row.decisionApp.padEnd(9)} regla=${row.decisionRegla.padEnd(9)} ${String(row.latenciaMs).padStart(5)} ms${row.respondio ? '' : ' (sin respuesta final)'}  «${row.entendio}»${row.noEntendido.length ? `  no se entendió: ${row.noEntendido.join(', ')}` : ''}`)
    }
  }
} catch (error) {
  if (!(error instanceof ReloadError)) throw error
  console.log(`\n${error.message}`)
  console.log(
    error.files.length
      ? `Archivos que cambiaron mientras medía: ${error.files.join(', ')}`
      : 'No se registró qué archivo cambió (pudo ser un cambio que reinició Vite).',
  )
  console.log('Esta corrida quedó incompleta: vuelve a correrla cuando nadie esté editando tools/piloto-voz.')
  process.exitCode = 2
} finally {
  await browser.close()
  await server.close()
  await rm(profile, { recursive: true, force: true })
}

const vocabulary = logs.filter((line) => /vocabulary|missing|warning|error/i.test(line))
console.log(`\nAvisos del motor (${vocabulary.length}):`)
for (const line of vocabulary.slice(0, 40)) console.log('  ' + line)
console.log(`\nPeticiones fuera de localhost: ${outside.length}`)
for (const url of outside) console.log('  ' + url)
