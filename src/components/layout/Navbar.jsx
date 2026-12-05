import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { cn } from '@/lib/utils'
import AccountMenu from './AccountMenu'
import CartLink from '@/components/cart/CartLink'

const links = [
    { to: '/', label: 'Home' },
    { to: '/shop', label: 'Shop' },
    { to: '/services', label: 'Services' },
    { to: '/customise', label: 'Customise' },
    { to: '/our-work', label: 'Our Work' },
    { to: '/about', label: 'About' },
    { to: '/resellers', label: 'Resellers' },
    { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
    const { pathname } = useLocation()
    const { scrollY } = useScroll()
    const [hidden, setHidden] = useState(false)
    const [scrolled, setScrolled] = useState(false)
    const [open, setOpen] = useState(false)

    useMotionValueEvent(scrollY, 'change', (y) => {
        const prev = scrollY.getPrevious() ?? 0
        if (y > prev && y > 150) {
            setHidden(true)
            setOpen(false)
        } else {
            setHidden(false)
        }
        setScrolled(y > 20)
    })

    const isActive = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to))

    return (
        <motion.header
            animate={{ y: hidden ? -120 : 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
        >
            <nav
                className={cn(
                    'flex w-full max-w-6xl items-center justify-between rounded-full border px-4 py-2.5 backdrop-blur-xl transition-all duration-300',
                    scrolled
                        ? 'border-line bg-surface/80 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.8)]'
                        : 'border-white/10 bg-surface/40'
                )}
            >
                {/* Logo */}
                <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
                    <img
                        src="/logo.jpeg"
                        alt="LYNN Printing & Embroidery"
                        className="h-10 w-auto max-w-[120px] rounded-lg bg-white object-contain p-1"
                    />
                    <span className="hidden font-display text-sm font-semibold tracking-wide text-white xl:block">
            LYNN <span className="text-muted">Printing & Embroidery</span>
          </span>
                </Link>

                {/* Desktop links */}
                <ul className="hidden items-center gap-1 lg:flex">
                    {links.map((l) => (
                        <li key={l.to}>
                            <Link
                                to={l.to}
                                className={cn(
                                    'relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                                    isActive(l.to) ? 'text-white' : 'text-muted hover:text-white'
                                )}
                            >
                                {isActive(l.to) && (
                                    <motion.span
                                        layoutId="nav-pill"
                                        className="absolute inset-0 rounded-full bg-white/10"
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                    />
                                )}
                                <span className="relative z-10">{l.label}</span>
                            </Link>
                        </li>
                    ))}
                </ul>

                {/* Right side */}
                <div className="flex items-center gap-1.5">
                    <AccountMenu />
                    <CartLink />

                    <Link
                        to="/quote"
                        className="ml-1 hidden rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-accent hover:shadow-[0_0_30px_-6px_var(--color-brand)] sm:block"
                    >
                        Request a Quote
                    </Link>

                    {/* Mobile toggle */}
                    <button
                        onClick={() => setOpen((o) => !o)}
                        aria-label="Menu"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white hover:bg-white/10 lg:hidden"
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                        </svg>
                    </button>
                </div>
            </nav>

            {/* Mobile menu */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.98 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-[4.5rem] w-[calc(100%-2rem)] max-w-6xl rounded-3xl border border-line bg-surface/95 p-4 backdrop-blur-xl lg:hidden"
                    >
                        <ul className="flex flex-col">
                            {links.map((l, i) => (
                                <motion.li
                                    key={l.to}
                                    initial={{ opacity: 0, x: -12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.03 }}
                                >
                                    <Link
                                        to={l.to}
                                        onClick={() => setOpen(false)}
                                        className={cn(
                                            'block rounded-2xl px-4 py-3 text-base font-medium transition-colors',
                                            isActive(l.to) ? 'bg-white/10 text-white' : 'text-muted hover:text-white'
                                        )}
                                    >
                                        {l.label}
                                    </Link>
                                </motion.li>
                            ))}
                        </ul>
                        <Link
                            to="/quote"
                            onClick={() => setOpen(false)}
                            className="mt-3 block rounded-2xl bg-brand px-4 py-3 text-center font-semibold text-white"
                        >
                            Request a Quote
                        </Link>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.header>
    )
}