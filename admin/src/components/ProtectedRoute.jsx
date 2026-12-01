import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'
import { canAccessPath } from '../services/mockAuth'

export function RequireAuth() {
    const { user } = useAuth()
    return user ? <Outlet /> : <Navigate to="/login" replace />
}

export function RequireAuthPage({ children }) {
    const { user } = useAuth()
    return user ? children : <Navigate to="/login" replace />
}

export function RequireRole({ path, children }) {
    const { user } = useAuth()
    if (!user) return <Navigate to="/login" replace />
    return canAccessPath(user.role, path) ? children : <Navigate to="/dashboard" replace />
}
