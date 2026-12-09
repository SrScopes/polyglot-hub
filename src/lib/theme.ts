import type { Theme } from './types'

/** Con "auto" se quita el atributo y el CSS sigue la preferencia del sistema. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
  syncBrowserBar()
}

/** Pinta la barra del navegador con el mismo fondo que la página. */
function syncBrowserBar() {
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}

export function watchSystemTheme() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncBrowserBar)
}
