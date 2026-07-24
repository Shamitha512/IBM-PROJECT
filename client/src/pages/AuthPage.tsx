import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  Video,
  Bot,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react'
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
        <div className="auth-page__brand">
          <div className="auth-page__brand-badge">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span>ManageMe Platform</span>
          </div>
          <h1>Next-Gen Workspace Intelligence</h1>
          <p>
            Streamline tasks, record & transcribe meetings, and leverage built-in AI insights to supercharge your daily workflow.
          </p>
        </div>

        <div className="auth-page__notes">
          <div className="auth-note-card">
            <div className="auth-note-card__icon text-indigo-400">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <div>
              <strong>Smart Dashboard</strong>
              <span>Real-time metrics & work telemetry</span>
            </div>
          </div>

          <div className="auth-note-card">
            <div className="auth-note-card__icon text-cyan-400">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <strong>Task Management</strong>
              <span>Organize priorities and deadlines</span>
            </div>
          </div>

          <div className="auth-note-card">
            <div className="auth-note-card__icon text-violet-400">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <strong>Meeting Vault</strong>
              <span>Cloud storage & transcript audio processing</span>
            </div>
          </div>

          <div className="auth-note-card">
            <div className="auth-note-card__icon text-emerald-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <strong>AI Companion</strong>
              <span>Automated task signals & chat agent</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-card-container">
        <form className="auth-card" onSubmit={handleSubmit}>
          <div className="auth-card__badge">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mr-1.5 inline-block" />
            <span>Secure JWT Encryption</span>
          </div>

          <h2>{mode === 'login' ? 'Welcome Back' : 'Create Your Workspace'}</h2>
          <p className="auth-card__subtext">
            {mode === 'login'
              ? 'Enter your credentials to access your workspace.'
              : 'Fill in your details below to get started.'}
          </p>

          <div className="auth-card__header">
            <button
              type="button"
              className={mode === 'login' ? 'toggle-chip toggle-chip--active' : 'toggle-chip'}
              onClick={() => {
                setMode('login')
                setMessage(null)
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'toggle-chip toggle-chip--active' : 'toggle-chip'}
              onClick={() => {
                setMode('register')
                setMessage(null)
              }}
            >
              Register
            </button>
          </div>

          {mode === 'register' && (
            <label className="input-group">
              <span>Full Name</span>
              <div className="input-wrapper">
                <User className="input-icon" />
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Alex Rivera"
                  required
                />
              </div>
            </label>
          )}

          <label className="input-group">
            <span>Email Address</span>
            <div className="input-wrapper">
              <Mail className="input-icon" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.com"
                required
              />
            </div>
          </label>

          <label className="input-group">
            <span>Password</span>
            <div className="input-wrapper">
              <Lock className="input-icon" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••••"
                minLength={6}
                required
              />
            </div>
          </label>

          {message && <div className="auth-card__message">{message}</div>}

          <button type="submit" className="primary-action primary-action--full auth-card__submit" disabled={busy}>
            {busy ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In to Workspace' : 'Create Free Account'}</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

