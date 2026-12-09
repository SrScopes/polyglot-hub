import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages sirve la app en /<repositorio>/. La vista previa muestra lo compilado, pero su `command` es 'serve'.
  base: command === 'build' || isPreview ? '/polyglot-hub/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      // Incluye las letras para que también se vean sin conexión.
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        name: 'Polyglot Hub',
        short_name: 'Polyglot',
        description: 'Panel personal para estudiar idiomas',
        lang: 'es-MX',
        display: 'standalone',
        background_color: '#0e1420',
        theme_color: '#0e1420',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Las pruebas de fechas dependen de la zona horaria del usuario.
    env: { TZ: 'America/Mexico_City' },
  },
}))
