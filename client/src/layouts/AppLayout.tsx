import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard' },
  { to: '/app/tasks', label: 'Tasks' },
  { to: '/app/meetings', label: 'Meetings' },
  { to: '/app/ai', label: 'AI Workspace' },
  { to: '/app/profile', label: 'Profile' },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/auth', { replace: true })
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div>
          <span className="sidebar__eyebrow">ManageMe</span>
          <h1 className="sidebar__title">ManageMe</h1>
        </div>

        <nav className="sidebar__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'sidebar__link sidebar__link--active' : 'sidebar__link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__profile">
          <div className="sidebar__avatar">{user?.name?.slice(0, 2).toUpperCase() ?? 'U'}</div>
          <div>
            <strong>{user?.name ?? 'User'}</strong>
            <p>{user?.email ?? 'Signed in session'}</p>
          </div>
        </div>

        <button type="button" className="secondary-action secondary-action--full" onClick={handleLogout}>
          Sign out
        </button>
      </aside>

      <main className="workspace">
        <header className="workspace__topbar">
          <div>
            <span className="workspace__eyebrow">ManageMe</span>
            <h2>Workspace</h2>
          </div>
          <div className="workspace__badge">Live</div>
        </header>

        <section className="workspace__content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}
