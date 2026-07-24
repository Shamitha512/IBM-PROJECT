import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  Video,
  Sparkles,
  User,
  LogOut,
  Zap,
  Activity,
  Flame,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/app/meetings', label: 'Meetings', icon: Video },
  { to: '/app/ai', label: 'AI Workspace', icon: Sparkles },
  { to: '/app/analytics', label: 'Activity Tracker', icon: Flame },
  { to: '/app/profile', label: 'Profile', icon: User },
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
      <div className="app-background-glows">
        <div className="glow-orb glow-orb--1" />
        <div className="glow-orb glow-orb--2" />
        <div className="glow-orb glow-orb--3" />
      </div>

      <aside className="sidebar">
        <div className="sidebar__brand">
          <div className="sidebar__brand-icon">
            <Zap className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <span className="sidebar__eyebrow">Enterprise Hub</span>
            <h1 className="sidebar__title">ManageMe</h1>
          </div>
        </div>

        <nav className="sidebar__nav">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }: { isActive: boolean }) => (isActive ? 'sidebar__link sidebar__link--active' : 'sidebar__link')}
              >
                <Icon className="sidebar__link-icon" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__profile">
            <div className="sidebar__avatar">
              {user?.name?.slice(0, 2).toUpperCase() ?? 'ME'}
            </div>
            <div className="sidebar__user-info">
              <strong>{user?.name ?? 'User'}</strong>
              <p>{user?.email ?? 'active_session'}</p>
            </div>
          </div>

          <button type="button" className="secondary-action secondary-action--full sidebar__logout-btn" onClick={handleLogout}>
            <LogOut className="w-4 h-4 inline-block mr-2" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace__topbar">
          <div className="workspace__topbar-title">
            <span className="workspace__eyebrow">ManageMe Workspace</span>
            <h2>Productivity Control Center</h2>
          </div>

          <div className="workspace__topbar-actions">
            <div className="workspace__badge">
              <Activity className="w-3.5 h-3.5 mr-1.5 animate-pulse text-emerald-400" />
              <span>Live Engine</span>
            </div>
          </div>
        </header>

        <section className="workspace__content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}
