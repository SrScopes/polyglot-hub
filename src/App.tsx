import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { NavBar } from './components/NavBar'
import { useAutoFinish, useStore } from './lib/hooks'
import { getStore } from './lib/storage'
import type { StorageProblem } from './lib/storage'
import { logStudyTime } from './lib/studyTime'
import { applyTheme } from './lib/theme'
import { CalendarPage } from './modules/calendar/CalendarPage'
import { CardsPage } from './modules/cards/CardsPage'
import { ReviewPage } from './modules/cards/ReviewPage'
import { DashboardPage } from './modules/dashboard/DashboardPage'
import { ScenePage } from './modules/scenes/ScenePage'
import { ScenesPage } from './modules/scenes/ScenesPage'
import { SessionPage } from './modules/session/SessionPage'
import { SettingsPage } from './modules/settings/SettingsPage'
import { VoicesPage } from './modules/settings/VoicesPage'

const PROBLEM_MESSAGES: Record<StorageProblem, string> = {
  damaged:
    'No se pudieron leer los datos guardados, así que la app empezó de cero. Se conservó una copia en este navegador. Si tienes un respaldo, impórtalo en Ajustes.',
  unavailable:
    'El navegador no está dejando guardar. Exporta un respaldo en Ajustes antes de cerrar para no perder lo de hoy.',
}

export function App() {
  const { data, problem, warnings } = useStore()
  const { theme } = data.settings
  useAutoFinish()
  useEffect(() => applyTheme(theme), [theme])
  // Registra los minutos de una escena o un repaso que quedó abierto al cerrar la app.
  useEffect(() => getStore().update((current) => logStudyTime(current, Date.now())), [])

  return (
    <HashRouter>
      <NavBar />
      <main className="page">
        {problem && (
          <p className="notice notice-error" role="alert">
            {PROBLEM_MESSAGES[problem]}
          </p>
        )}
        {warnings.length > 0 && (
          <p className="notice" role="status">
            {warnings.join(' ')} Lo demás está completo.
          </p>
        )}
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/scenes" element={<ScenesPage />} />
          <Route path="/scenes/:sceneId" element={<ScenePage />} />
          <Route path="/cards" element={<CardsPage />} />
          <Route path="/cards/review" element={<ReviewPage />} />
          <Route path="/session" element={<SessionPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/voices" element={<VoicesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </HashRouter>
  )
}
