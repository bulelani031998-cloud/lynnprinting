import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '@/context/AuthContext'

function UserIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    )
}

export default function AccountMenu() {
    const { user, profile, isAdmin, signOut } = useAuth()
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const ref = useRef(null)

    useEffect(() => {
        function onDown(e) {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        return () => document.removeEventListener('mousedown', onDown)
    }, [])

    if (!user) {
        return (
            <Link
                to="/auth"
                className="flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-white/10 hover:text-white"
            >
                <UserIcon />
                <span className="hidden md:block">Sign in</span>
            </Link>
        )
    }

    const label = profile?.full_name || user.email
    const initial = label.charAt(0).toUpperCase()

    async function handleSignOut() {
        await signOut()
        setOpen(false)
        navigate('/')
    }

    const itemClass =
        'block w-full cursor-pointer rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-white/10'

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((o) => !o)}
                aria-label="Account menu"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-brand font-display text-sm font-bold text-white transition-shadow hover:shadow-[0_0_24px_-4px_var(--color-brand)]"
            >
                {initial}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-3 w-64 rounded-2xl border border-line bg-surface p-2 shadow-2xl"
                    >
                        <div className="border-b border-line px-3 pb-3 pt-2">
                            <p className="truncate text-sm font-semibold text-white">{profile?.full_name || 'Your account'}</p>
                            <p className="truncate text-xs text-muted">{user.email}</p>
                        </div>

                        <Link to="/account" onClick={() => setOpen(false)} className={`${itemClass} mt-2 text-white`}>
                            My orders
                        </Link>

                        {isAdmin && (
                            <Link to="/admin" onClick={() => setOpen(false)} className={`${itemClass} text-white`}>
                                Admin dashboard
                            </Link>
                        )}

                        <button onClick={handleSignOut} className={`${itemClass} mt-1 text-muted hover:text-white`}>
                            Sign out
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}