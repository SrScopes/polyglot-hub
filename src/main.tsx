import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { getStore } from './lib/storage'
import { applyTheme, watchSystemTheme } from './lib/theme'
import './styles/index.css'

// Antes del primer dibujo, para que no parpadee el tema equivocado.
applyTheme(getStore().getState().data.settings.theme)
watchSystemTheme()

const root = document.getElementById('root')
if (!root) throw new Error('Falta el elemento #root en index.html')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
