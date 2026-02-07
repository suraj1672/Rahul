import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import './Layout.css'

export default function Layout() {
  const { user, clearUser } = useUser()
  const navigate = useNavigate()

  const handleStartOver = () => {
    clearUser()
    navigate('/')
  }

  return (
    <div className="layout">
      <header className="header">
        <NavLink to="/dashboard" className="logo">NeuroCalm</NavLink>
        <nav className="nav">
          <NavLink to="/dashboard" end>Dashboard</NavLink>
          <NavLink to="/test">Run Test</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
        <div className="header-user">
          <span className="user-name">Hi, {user?.name}</span>
          <button type="button" className="btn btn-ghost" onClick={handleStartOver}>Start over</button>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
