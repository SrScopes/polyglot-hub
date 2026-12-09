import { CEFR_LEVELS } from '../types'
import type { CefrLevel, LanguageId, Profile } from '../types'
import type { Scene } from './types'

// En qué orden propone la sesión las escenas de un idioma, según el nivel y las rutas de la persona.

/** 0 = su nivel; luego los de arriba, del más cercano al más lejano; al final los de abajo, del más cercano. */
function levelRank(scene: CefrLevel, own: CefrLevel): number {
  const distance = CEFR_LEVELS.indexOf(scene) - CEFR_LEVELS.indexOf(own)
  return distance >= 0 ? distance : CEFR_LEVELS.length - 1 - distance
}

type Routes = Pick<Profile, 'routeMain' | 'routeSecondary'>

/** 0 = ruta principal, 1 = secundaria, 2 = general, 3 = otra ruta. */
function routeRank({ route }: Scene, { routeMain, routeSecondary }: Routes): number {
  if (route !== null && route === routeMain) return 0
  if (route !== null && route === routeSecondary) return 1
  return route === null ? 2 : 3
}

/**
 * Las escenas del idioma, primero por nivel (el suyo, luego los de arriba y al final los de abajo), luego por
 * ruta (principal, secundaria, general y otras) y luego por `order`. Sin nivel se empieza desde A1; sin rutas,
 * la ruta no cuenta.
 */
export function rankScenes(
  scenes: Scene[],
  language: LanguageId,
  routes: Routes,
  level: CefrLevel | null,
): Scene[] {
  const own = level ?? 'A1'
  const hasRoutes = routes.routeMain !== null || routes.routeSecondary !== null
  const byRoute = (scene: Scene) => (hasRoutes ? routeRank(scene, routes) : 0)
  return scenes
    .filter((scene) => scene.language === language)
    .sort(
      (a, b) =>
        levelRank(a.level, own) - levelRank(b.level, own) || byRoute(a) - byRoute(b) || a.order - b.order,
    )
}
