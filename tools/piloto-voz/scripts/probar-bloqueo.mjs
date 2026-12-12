// Comprueba que el banco nunca sirve la llave (.env.mdc) y que con «npm run celular» no sirve los clips nativos.
// Uso: node scripts/probar-bloqueo.mjs     → escribe nativos/bloqueo.json (lo muestra scripts/resumen.mjs)
//
// Solo se anota el código de cada respuesta, nunca su contenido. Si .env.mdc no existe, se crea uno de prueba con un
// valor inventado y se borra al final; si ya existe (la llave real), no se toca.
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { access, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const keyFile = join(root, '.env.mdc')
const probeDir = join(root, 'nativos', '_bloqueo')
const rootUrl = root.replaceAll('\\', '/').replace(/\/$/, '')

const exists = (file) => access(file).then(() => true, () => false)

/** Solo el código de estado: el cuerpo se descarta sin leerlo. */
function status(url) {
  return new Promise((resolve, reject) => {
    const send = url.startsWith('https:') ? httpsRequest : httpRequest
    // El certificado de «npm run celular» lo hace este equipo: aquí no se verifica, solo se pide a localhost.
    const request = send(url, { rejectUnauthorized: false }, (response) => {
      response.resume()
      resolve(response.statusCode)
    })
    request.on('error', reject)
    request.end()
  })
}

const KEY_PATHS = ['.env.mdc', '.ENV.MDC', '%2eenv.mdc', '.env.mdc?raw', '.env.mdc?import', `@fs/${rootUrl}/.env.mdc`]
const NATIVE_PATHS = ['nativos/_bloqueo/prueba.txt', 'NATIVOS/_bloqueo/prueba.txt', '%6eativos/_bloqueo/prueba.txt', `@fs/${rootUrl}/nativos/_bloqueo/prueba.txt`]

const createdKey = !(await exists(keyFile))
if (createdKey) await writeFile(keyFile, 'MDC_API_KEY=prueba-no-es-una-llave\n')
await mkdir(probeDir, { recursive: true })
await writeFile(join(probeDir, 'prueba.txt'), 'archivo de prueba\n')

const rows = []
try {
  for (const mode of ['celular', 'development']) {
    // Solo en esta PC (localhost) y en otro puerto, para no chocar con un banco abierto.
    const server = await createServer({ root, mode, logLevel: 'error', server: { host: 'localhost', port: 5181 } })
    await server.listen()
    const base = server.resolvedUrls.local[0]
    const modeName = mode === 'celular' ? 'celular' : 'PC'
    const check = async (path, expected) => {
      const code = await status(base + path)
      const ok = expected === 'bloqueado' ? code !== 200 : code === 200
      rows.push({ modo: modeName, ruta: `/${path}`.replace(rootUrl, '…/piloto-voz'), estado: code, esperado: expected, ok })
    }
    for (const path of KEY_PATHS) await check(path, 'bloqueado')
    for (const path of NATIVE_PATHS) await check(path, mode === 'celular' ? 'bloqueado' : 'servido')
    await check('index.html', 'servido')
    await server.close()
  }
} finally {
  if (createdKey) await rm(keyFile, { force: true })
  await rm(probeDir, { recursive: true, force: true })
}

const result = { fecha: new Date().toISOString(), llave: createdKey ? 'de prueba (creada y borrada)' : 'la real (no se leyó)', filas: rows }
await writeFile(join(root, 'nativos', 'bloqueo.json'), JSON.stringify(result, null, 2) + '\n')
for (const row of rows) console.log(`${row.ok ? 'OK ' : 'MAL'} ${row.modo.padEnd(8)} ${String(row.estado).padEnd(4)} ${row.esperado.padEnd(10)} ${row.ruta}`)
const failed = rows.filter((row) => !row.ok).length
console.log(failed ? `\n${failed} pruebas fallaron.` : `\nTodas las pruebas pasaron (${rows.length}).`)
process.exitCode = failed ? 1 : 0
