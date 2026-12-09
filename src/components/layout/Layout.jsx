import { useEffect } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import Navbar from './Navbar'
import Footer from './Footer'
import ContactIcon from '@/components/ui/ContactIcon'
import { useAuth } from '@/context/AuthContext'
import { useContact, whatsappUrl } from '@/lib/contact'
import { isPreviewing, stopPreview } from '@/lib/adminPreview'

function ScrollToTop() {
    const { pathname } = useLocation()
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [pathname])
    return null
}

function WhatsAppButton() {
    const { contact } = useContact()
    const { pathname } = useLocation()
    const url = whatsappUrl(contact.whatsapp)

    if (!url || pathname.startsWith('/admin')) return null

    return (
        <motion.a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat on WhatsApp"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1, type: 'spring', stiffness: 260, damping: 18 }}
            className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/40 transition-transform hover:scale-110"
        >
            <ContactIcon name="chat" size={26} />
        </motion.a>
    )
}

function BackToDashboard() {
    const { isAdmin } = useAuth()
    if (!isAdmin) return null

    return (
        <Link
            to="/admin"
            onClick={stopPreview}
            className="fixed bottom-6 left-6 z-40 flex items-center gap-2 rounded-full border border-brand/50 bg-surface/90 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-black/40 backdrop-blur transition-colors hover:bg-brand"
        >
            ← Back to dashboard
        </Link>
    )
}

export default function Layout() {
    const { isAdmin, loading } = useAuth()
    const { pathname } = useLocation()

    // Admins land on the dashboard instead of the home page
    if (!loading && isAdmin && pathname === '/' && !isPreviewing()) {
        return <Navigate to="/admin" replace />
    }

    return (
        <div className="flex min-h-screen flex-col bg-ink">
            <ScrollToTop />
            <Navbar />
            <main className="flex-1">
                <Outlet />
            </main>
            <Footer />
            <WhatsAppButton />
            <BackToDashboard />
        </div>
    )
}