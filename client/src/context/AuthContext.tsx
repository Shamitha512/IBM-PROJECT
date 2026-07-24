import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { requestJson } from '../lib/api'
import type { AuthResponse, User } from '../types/api'

interface AuthContextValue {
  token: string | null
  user: User | null
  loading: boolean
  authError: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  refreshSession: () => Promise<void>
}

const TOKEN_KEY = 'ai-productivity-token'

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  async function hydrateSession(savedToken: string) {
    try {
      const response = await requestJson<{ success: boolean; user: User }>('/auth/user', {}, savedToken)
      setToken(savedToken)
      setUser(response.user)
      localStorage.setItem(TOKEN_KEY, savedToken)
      setAuthError(null)
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      setToken(null)
      setUser(null)
      setAuthError('Your session expired. Please sign in again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY)

    if (!savedToken) {
      setLoading(false)
      return
    }

    void hydrateSession(savedToken)
  }, [])

  async function login(email: string, password: string) {
    const response = await requestJson<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    setToken(response.token)
    setUser(response.user)
    localStorage.setItem(TOKEN_KEY, response.token)
    setAuthError(null)
  }

  async function register(name: string, email: string, password: string) {
    const response = await requestJson<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })

    setToken(response.token)
    setUser(response.user)
    localStorage.setItem(TOKEN_KEY, response.token)
    setAuthError(null)
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setAuthError(null)
  }

  async function refreshSession() {
    if (!token) return
    await hydrateSession(token)
  }

  const value = useMemo<AuthContextValue>(() => ({
    token,
    user,
    loading,
    authError,
    login,
    register,
    logout,
    refreshSession,
  }), [token, user, loading, authError])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
