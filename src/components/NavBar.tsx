import { NavLink } from 'react-router'

const LINKS: { to: string; label: string; icon: string; isWideOnly?: boolean }[] = [
  { to: '/', label: 'Panel', icon: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10.5 19v-5h3v5' },
  { to: '/scenes', label: 'Escenas', icon: 'M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-5' },
  { to: '/cards', label: 'Tarjetas', icon: 'M4 9h12v10H4zM8 9V5h12v10h-4M7.5 14h5' },
  { to: '/session', label: 'Sesión', icon: 'M12 9v4.5l2.5 1.5M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM9.5 3h5' },
  // En el celular no cabe: ahí se abre desde el Panel.
  { to: '/calendar', label: 'Calendario', icon: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4', isWideOnly: true },
  { to: '/settings', label: 'Ajustes', icon: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M15 5.5v4M9 14.5v4' },
]

/** Un solo marcado; el CSS lo convierte en barra inferior, columna de íconos o barra lateral. */
export function NavBar() {
  return (
    <nav className="nav" aria-label="Principal">
      <p className="nav-brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="40" height="40" />
        <span>Polyglot Hub</span>
      </p>
      <ul className="nav-list">
        {LINKS.map(({ to, label, icon, isWideOnly }) => (
          <li key={to} className={isWideOnly ? 'nav-wide-only' : undefined}>
            <NavLink to={to} end={to === '/'} className="nav-link">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              <span className="nav-label">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
