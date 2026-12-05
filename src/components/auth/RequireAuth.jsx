import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function RequireAuth({ children }) {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-ink">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-brand" />
            </div>
        )
    }

    if (!user) {
        return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace />
    }

    return children
}