import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import './Layout.css'

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?'
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/results', label: 'More about test results' },
  { to: '/assessments', label: 'Assessments' },
  { to: '/music', label: 'Music Recommendations' },
  { to: '/adaptive-music', label: 'Adaptive Calm Music' },
  { to: '/history', label: 'History' },
  { to: '/connect', label: 'Device connection' },
  { to: '/profile', label: 'Profile' },
  { to: '/about', label: 'About' },
]

export default function Layout() {
  const { user, clearUser } = useUser()
  const navigate = useNavigate()
  const location = useLocation()

  const handleStartOver = () => {
    clearUser()
    navigate('/')
  }

  return (
    <div className="layout">
      <header className="header">
        <NavLink to="/dashboard" className="logo">
          <span className="logo-mark">⬡</span>
          <span className="logo-text">NeuroCalm</span>
        </NavLink>
        <nav className="nav">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to}>{item.label}</NavLink>
          ))}
        </nav>
        <div className="header-user">
          <div className="user-chip">
            <span className="user-avatar" aria-hidden="true">{getInitials(user?.name ?? '')}</span>
            <span className="user-name">Hi, {user?.name}</span>
          </div>
          <button type="button" className="btn btn-ghost header-btn" onClick={handleStartOver}>Start over</button>
        </div>
      </header>
      <main className="main" key={location.pathname}>
        <div className="main-inner fade-in-up">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
