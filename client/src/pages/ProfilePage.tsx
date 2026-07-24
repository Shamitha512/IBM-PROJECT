import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Key,
  Mail,
  Layers,
  Sparkles,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function ProfilePage() {
  const { user, token, logout, refreshSession } = useAuth()
  const navigate = useNavigate()
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  function handleSignOut() {
    logout()
    navigate('/auth', { replace: true })
  }

  async function handleRefresh() {
    setRefreshing(true)
    setNotice(null)
    try {
      await refreshSession()
      setNotice('Session token and profile telemetry refreshed.')
    } catch {
      setNotice('Failed to refresh session.')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <User className="w-4 h-4 text-indigo-400 mr-1.5" />
            <span>Identity & Security</span>
          </div>
          <h3>User Profile & Session Telemetry</h3>
          <p>Manage your account preferences, active authentication token, and workspace access.</p>
        </div>
      </div>

      {notice && (
        <div className="page-card page-card--notice flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid-2col">
        <section className="page-card">
          <div className="profile-hero-badge mb-6">
            <div className="avatar-glow">
              {user?.name?.slice(0, 2).toUpperCase() ?? 'ME'}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-100">{user?.name ?? 'Authenticated User'}</h3>
              <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1">
                <Mail className="w-3.5 h-3.5 text-indigo-400" />
                <span>{user?.email ?? 'active_session@manageme.app'}</span>
              </p>
            </div>
          </div>

          <div className="profile-details-grid">
            <div className="profile-detail-item">
              <div className="flex items-center gap-2 text-slate-400 text-xs uppercase tracking-wider mb-1 font-semibold">
                <Key className="w-3.5 h-3.5 text-cyan-400" />
                <span>Bearer Token Status</span>
              </div>
              <strong className="text-emerald-400 text-sm flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{token ? 'Active & Validated in Local Storage' : 'No Active Session'}</span>
              </strong>
            </div>

            <div className="profile-detail-item">
              <div className="flex items-center gap-2 text-slate-400 text-xs uppercase tracking-wider mb-1 font-semibold">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Workspace Access Tier</span>
              </div>
              <strong className="text-slate-200 text-sm">ManageMe Enterprise Edition</strong>
            </div>
          </div>
        </section>

        <section className="page-card page-card--accent">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-300" />
              <h3>Session Operations</h3>
            </div>
            <span className="badge badge-emerald">Encrypted</span>
          </div>

          <p className="text-sm text-slate-300 mb-6">
            If your backend token expires or data out-of-sync occurs, trigger a session sync below or log out safely.
          </p>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="primary-action flex items-center justify-center gap-2"
              onClick={() => void handleRefresh()}
              disabled={refreshing || !token}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing Token...' : 'Refresh Active Session'}</span>
            </button>

            <button
              type="button"
              className="danger-action danger-action--full flex items-center justify-center gap-2 py-3"
              onClick={handleSignOut}
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Workspace</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

