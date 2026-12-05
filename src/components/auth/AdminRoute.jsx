import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/ui/Button'

export default function AdminRoute({ children }) {
    const { user, isAdmin, loading } = useAuth()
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

    if (!isAdmin) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
                <h1 className="text-4xl font-bold text-white">No access</h1>
                <p className="mt-3 max-w-md text-muted">
                    This area is for the LYNN team only. If you think you should have access, please contact the
                    site owner.
                </p>
                <Button as={Link} to="/" className="mt-8">
                    Back to home
                </Button>
            </div>
        )
    }

    return children
}