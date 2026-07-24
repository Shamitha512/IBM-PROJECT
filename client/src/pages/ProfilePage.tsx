import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProfilePage() {
  const { user, token, logout, refreshSession } = useAuth()
  const navigate = useNavigate()

  function handleSignOut() {
    logout()
    navigate('/auth', { replace: true })
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div>
          <span className="page-card__eyebrow">Profile</span>
          <h3>Account</h3>
          <p>Session details.</p>
        </div>
      </div>

      <div className="split-grid">
        <section className="page-card">
          <div className="session-profile session-profile--large">
            <div className="avatar-circle avatar-circle--large">{user?.name?.slice(0, 2).toUpperCase() ?? 'U'}</div>
            <div>
              <strong>{user?.name ?? 'Guest user'}</strong>
              <p>{user?.email ?? 'No profile loaded'}</p>
            </div>
          </div>

          <div className="profile-list">
            <div>
              <span>Session token</span>
              <strong>{token ? 'Stored locally' : 'Missing'}</strong>
            </div>
          </div>
        </section>

        <section className="page-card page-card--accent">
          <div className="page-card__header">
            <h3>Session</h3>
            <span>Active</span>
          </div>
          <div className="form-actions">
            <button type="button" className="primary-action" onClick={() => void refreshSession()} disabled={!token}>
              Refresh session
            </button>
            <button type="button" className="danger-action danger-action--full" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
