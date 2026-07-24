import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function PublicRoute() {
  const { token, loading } = useAuth()

  if (loading) {
    return (
      <div className="route-splash">
        <div className="route-splash__card">
          <div className="route-splash__orb" />
          <p>Preparing workspace...</p>
        </div>
      </div>
    )
  }

  if (token) {
    return <Navigate to="/app/dashboard" replace />
  }

  return <Outlet />
}
