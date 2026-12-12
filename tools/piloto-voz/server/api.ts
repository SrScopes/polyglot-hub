// Rutas del banco de pruebas, solo en el servidor de desarrollo: guardan grabaciones y resultados en
// grabaciones/ (que git ignora) y listan los modelos y audios. Nada sale de este equipo.
import { appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const DEVICES = ['pc', 'celular']
const FOLDERS = [...DEVICES, 'muestras']
const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,80}$/
const MAX_WAV_BYTES = 10 * 1024 * 1024
const MAX_RESULT_BYTES = 64 * 1024

function readBody(request: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('Demasiado grande.'))
        request.destroy()
      } else chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks)))
    request.on('error', reject)
  })
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(body))
}

/**
 * `shareNatives: false` (npm run celular): los clips de Common Voice no salen de esta PC. Sus términos piden no
 * volver a compartirlos, así que con el banco abierto a la red local se rechaza toda ruta que los nombre.
 */
export function benchApi(root: string, { shareNatives }: { shareNatives: boolean }): Plugin {
  const recordings = join(root, 'grabaciones')
  const natives = join(root, 'nativos')
  const models = join(root, 'modelos')

  async function listModels() {
    const files = await readdir(models).catch(() => [])
    const notes = files.filter((file) => file.endsWith('.json'))
    return Promise.all(notes.map(async (file) => JSON.parse((await readFile(join(models, file), 'utf8')).replace(/^﻿/, ''))))
  }

  async function listAudios(folder: string) {
    const directory = folder === 'muestras' ? join(root, 'muestras') : join(recordings, folder)
    const files = await readdir(directory).catch(() => [])
    return files.filter((file) => file.endsWith('.wav')).sort()
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const [resource, folder, id] = url.pathname.split('/').filter(Boolean)

    if (request.method === 'GET' && resource === 'modelos') return send(response, 200, await listModels())
    if (request.method === 'GET' && resource === 'audios' && folder && FOLDERS.includes(folder)) {
      return send(response, 200, await listAudios(folder))
    }
    // PUT /api/grabaciones/<equipo>/<id-de-frase>: el WAV recién grabado.
    if (request.method === 'PUT' && resource === 'grabaciones' && folder && DEVICES.includes(folder) && id && SAFE_ID.test(id)) {
      const body = await readBody(request, MAX_WAV_BYTES)
      if (body.subarray(0, 4).toString('latin1') !== 'RIFF') return send(response, 400, { error: 'No es un WAV.' })
      await mkdir(join(recordings, folder), { recursive: true })
      await writeFile(join(recordings, folder, `${id}.wav`), body)
      return send(response, 200, { ok: true })
    }
    // POST /api/resultados: un intento, como una línea de JSON.
    if (request.method === 'POST' && resource === 'resultados') {
      const body = await readBody(request, MAX_RESULT_BYTES)
      const attempt: unknown = JSON.parse(body.toString('utf8'))
      if (typeof attempt !== 'object' || attempt === null) return send(response, 400, { error: 'Intento inválido.' })
      await mkdir(recordings, { recursive: true })
      await appendFile(join(recordings, 'resultados.jsonl'), JSON.stringify(attempt) + '\n')
      return send(response, 200, { ok: true })
    }
    // POST /api/nativos/resultados: un clip nativo, aparte de las grabaciones del usuario.
    if (request.method === 'POST' && resource === 'nativos' && folder === 'resultados' && !id) {
      const body = await readBody(request, MAX_RESULT_BYTES)
      const attempt: unknown = JSON.parse(body.toString('utf8'))
      if (typeof attempt !== 'object' || attempt === null) return send(response, 400, { error: 'Intento inválido.' })
      await mkdir(natives, { recursive: true })
      await appendFile(join(natives, 'resultados.jsonl'), JSON.stringify(attempt) + '\n')
      return send(response, 200, { ok: true })
    }
    // POST /api/trampas/grabaciones y /api/trampas/nativos: experimento de palabras trampa, en archivos aparte de los
    // del Paso 4 (grabaciones/resultados-trampas.jsonl y nativos/resultados-trampas.jsonl).
    if (request.method === 'POST' && resource === 'trampas' && (folder === 'grabaciones' || folder === 'nativos') && !id) {
      const body = await readBody(request, MAX_RESULT_BYTES)
      const attempt: unknown = JSON.parse(body.toString('utf8'))
      if (typeof attempt !== 'object' || attempt === null) return send(response, 400, { error: 'Intento inválido.' })
      const directory = folder === 'grabaciones' ? recordings : natives
      await mkdir(directory, { recursive: true })
      await appendFile(join(directory, 'resultados-trampas.jsonl'), JSON.stringify(attempt) + '\n')
      return send(response, 200, { ok: true })
    }
    send(response, 404, { error: 'No existe.' })
  }

  return {
    name: 'piloto-voz-api',
    configureServer(server) {
      // Va antes que todo lo de Vite. Se revisa la ruta decodificada y en minúsculas, porque Windows no distingue
      // mayúsculas: «/NATIVOS/…», «/%6eativos/…» o «/@fs/…/nativos/…» también se rechazan.
      server.middlewares.use((request, response, next) => {
        let path = request.url ?? '/'
        try {
          path = decodeURIComponent(path).toLowerCase()
        } catch {
          return send(response, 400, { error: 'Ruta inválida.' })
        }
        // Llaves (.env.mdc): nunca, en ningún modo. Vite ya las niega; esta es una segunda protección.
        if (/(^|[/\\])\.env/.test(path)) return send(response, 403, { error: 'No disponible.' })
        if (!shareNatives && path.includes('nativos')) return send(response, 403, { error: 'Los clips nativos solo se usan en la PC.' })
        next()
      })
      server.middlewares.use('/api', (request, response) => {
        handle(request, response).catch((error: unknown) => send(response, 500, { error: String(error) }))
      })
    },
  }
}
