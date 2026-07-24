import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function AuthPage() {
  const { login, register, authError } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(authError)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)

    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(name, email, password)
      }

      navigate('/app/dashboard', { replace: true })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-page__hero">
        <span className="auth-page__eyebrow">ManageMe</span>
        <h1>ManageMe</h1>
        <p>Sign in to continue.</p>
        <div className="auth-page__notes">
          <div>
            <strong>Dashboard</strong>
            <span>Dashboard</span>
          </div>
          <div>
            <strong>Tasks</strong>
            <span>Tasks</span>
          </div>
          <div>
            <strong>Meetings</strong>
            <span>Meetings</span>
          </div>
          <div>
            <strong>AI</strong>
            <span>AI</span>
          </div>
        </div>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-card__header">
          <button type="button" className={mode === 'login' ? 'toggle-chip toggle-chip--active' : 'toggle-chip'} onClick={() => setMode('login')}>
            Login
          </button>
          <button type="button" className={mode === 'register' ? 'toggle-chip toggle-chip--active' : 'toggle-chip'} onClick={() => setMode('register')}>
            Register
          </button>
        </div>

        {mode === 'register' && (
          <label>
            <span>Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required />
          </label>
        )}

        <label>
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required />
        </label>

        <label>
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" minLength={6} required />
        </label>

        {message && <div className="auth-card__message">{message}</div>}

        <button type="submit" className="primary-action primary-action--full" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>
    </div>
  )
}
