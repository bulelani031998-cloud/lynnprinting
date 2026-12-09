import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { startPreview } from '@/lib/adminPreview'
import { cn } from '@/lib/utils'

const ICONS = {
    dashboard: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'],
    quotes: [
        'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
        'M14 2v6h6',
        'M16 13H8',
        'M16 17H8',
        'M10 9H8',
    ],
    orders: ['M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z', 'M3 6h18', 'M16 10a4 4 0 0 1-8 0'],
    products: ['M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z', 'M7 7h.01'],
    portfolio: ['M3 3h18v18H3z', 'M7 8.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'm21 15-5-5L5 21'],
    users: [
        'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
        'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
        'M23 21v-2a4 4 0 0 0-3-3.87',
        'M16 3.13a4 4 0 0 1 0 7.75',
    ],
    contact: [
        'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    ],
    globe: [
        'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
        'M2 12h20',
        'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    ],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
    menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
    close: ['M6 6l12 12', 'M18 6L6 18'],
}

function NavIcon({ name, size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {ICONS[name].map((d, i) => (
                <path key={i} d={d} />
            ))}
        </svg>
    )
}

const NAV = [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/quotes', label: 'Quotes', icon: 'quotes', badge: 'quotes' },
    { to: '/admin/orders', label: 'Orders', icon: 'orders', badge: 'orders' },
    { to: '/admin/products', label: 'Products', icon: 'products' },
    { to: '/admin/portfolio', label: 'Portfolio', icon: 'portfolio' },
    { to: '/admin/users', label: 'Users', icon: 'users' },
    { to: '/admin/contact', label: 'Contact details', icon: 'contact' },
]

// How many quotes / orders are waiting for action
function useAttentionCounts() {
    const { pathname } = useLocation()
    const [counts, setCounts] = useState({ quotes: 0, orders: 0 })

    useEffect(() => {
        let active = true

        async function load() {
            const [q, o] = await Promise.all([
                supabase.from('quotes').select('id', { count: 'exact', head: true }).eq('status', 'new'),
                supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
            ])
            if (active) setCounts({ quotes: q.count ?? 0, orders: o.count ?? 0 })
        }

        load()
        const timer = setInterval(load, 60000)
        return () => {
            active = false
            clearInterval(timer)
        }
    }, [pathname])

    return counts
}

function SidebarContent({ onNavigate }) {
    const { user, profile, signOut } = useAuth()
    const navigate = useNavigate()
    const counts = useAttentionCounts()
    const label = profile?.full_name || user?.email || 'Admin'

    async function handleSignOut() {
        await signOut()
        navigate('/')
    }

    function viewSite() {
        startPreview()
        onNavigate?.()
        navigate('/')
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center gap-3 px-5 py-6">
                <img src="/logo.jpeg" alt="LYNN" className="h-10 w-auto max-w-[110px] rounded-lg bg-white object-contain p-1" />
                <span className="rounded-full bg-brand/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-brand-light">
          Admin
        </span>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3">
                {NAV.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            cn(
                                'relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                                isActive ? 'text-white' : 'text-muted hover:text-white'
                            )
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {isActive && (
                                    <motion.span
                                        layoutId="admin-nav-pill"
                                        className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-brand/30"
                                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-3">
                  <NavIcon name={item.icon} />
                                    {item.label}
                </span>
                                {item.badge && counts[item.badge] > 0 && (
                                    <span className="relative z-10 ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                    {counts[item.badge]}
                  </span>
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="space-y-1 border-t border-line p-3">
                <button
                    onClick={viewSite}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-white"
                >
                    <NavIcon name="globe" />
                    View public site
                </button>
                <button
                    onClick={handleSignOut}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-white"
                >
                    <NavIcon name="logout" />
                    Sign out
                </button>

                <div className="flex items-center gap-3 px-4 pt-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-display text-sm font-bold text-white">
            {label.charAt(0).toUpperCase()}
          </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{label}</p>
                        <p className="truncate text-xs text-muted">{user?.email}</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function AdminLayout() {
    const { pathname } = useLocation()
    const [open, setOpen] = useState(false)

    useEffect(() => {
        setOpen(false)
        window.scrollTo(0, 0)
    }, [pathname])

    return (
        <div className="min-h-screen bg-ink">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
                <SidebarContent />
            </aside>

            {/* Mobile top bar */}
            <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
                <button
                    onClick={() => setOpen(true)}
                    aria-label="Open menu"
                    className="cursor-pointer rounded-full p-2 text-white hover:bg-white/10"
                >
                    <NavIcon name="menu" size={22} />
                </button>
                <span className="font-display text-sm font-semibold text-white">LYNN Admin</span>
                <span className="w-9" />
            </header>

            {/* Mobile drawer */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 lg:hidden"
                    >
                        <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
                        <motion.aside
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ type: 'tween', duration: 0.25 }}
                            className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface"
                        >
                            <button
                                onClick={() => setOpen(false)}
                                aria-label="Close menu"
                                className="absolute right-3 top-4 cursor-pointer rounded-full p-2 text-muted hover:bg-white/10 hover:text-white"
                            >
                                <NavIcon name="close" size={20} />
                            </button>
                            <SidebarContent onNavigate={() => setOpen(false)} />
                        </motion.aside>
                    </motion.div>
                )}
            </AnimatePresence>

            <main className="lg:pl-64">
                <div className="mx-auto max-w-7xl px-5 pb-24 pt-24 sm:px-8 lg:pt-10">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}