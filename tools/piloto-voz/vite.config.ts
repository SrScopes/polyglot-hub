import basicSsl from '@vitejs/plugin-basic-ssl'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { benchApi } from './server/api'

const here = fileURLToPath(new URL('.', import.meta.url))
const fromRepo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

// «npm run celular»: HTTPS con un certificado hecho en este equipo y abierto a la red local,
// porque el celular solo da el micrófono por HTTPS. «npm run dev»: solo esta PC, sin certificado.
export default defineConfig(({ mode }) => {
  const isPhone = mode === 'celular'
  return {
    plugins: [benchApi(here, { shareNatives: !isPhone }), ...(isPhone ? [basicSsl()] : [])],
    server: {
      host: isPhone ? true : 'localhost',
      port: 5180,
      strictPort: true,
      // Solo lo necesario fuera de esta carpeta: la comparación de la app y las escenas.
      // Así, en la red local nadie puede pedir otros archivos del repositorio (como CLAUDE.local.md).
      fs: { strict: true, allow: [here, fromRepo('src/lib'), fromRepo('docs/escenas')] },
    },
  }
})
