import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute() {
  const { token, loading } = useAuth()

  if (loading) {
    return (
      <div className="route-splash">
        <div className="route-splash__card">
          <div className="route-splash__orb" />
          <p>Loading secure workspace...</p>
        </div>
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/auth" replace />
  }

  return <Outlet />
}
