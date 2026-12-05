import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import Button from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { ORDER_STATUS_MAP } from '@/data/orderStatus'
import { cn, formatPrice } from '@/lib/utils'

const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })

function OrderCard({ order, defaultOpen }) {
    const [open, setOpen] = useState(defaultOpen)
    const status = ORDER_STATUS_MAP[order.status] ?? ORDER_STATUS_MAP.pending
    const address = order.delivery_address

    return (
        <div className="rounded-2xl border border-line bg-surface">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="flex w-full cursor-pointer items-center gap-4 px-5 py-4 text-left"
            >
        <span className={cn('shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1', status.badge)}>
          {status.label}
        </span>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white">Order #{order.order_number}</p>
                    <p className="text-sm text-muted">{formatDate(order.created_at)}</p>
                </div>
                <span className="hidden font-display font-bold text-white sm:block">
          {order.total != null ? formatPrice(order.total) : 'To be confirmed'}
        </span>
                <svg
                    width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round"
                    className={cn('shrink-0 text-muted transition-transform', open && 'rotate-180')}
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                    >
                        <div className="space-y-5 border-t border-line px-5 py-5 text-sm">
                            <ul className="space-y-2">
                                {order.order_items.map((i) => (
                                    <li key={i.id} className="flex justify-between gap-4">
                    <span className="text-muted">
                      {i.quantity} × <span className="text-white">{i.product_name}</span>
                        {(i.size || i.color) && ` (${[i.size, i.color].filter(Boolean).join(', ')})`}
                    </span>
                                        <span className="shrink-0 text-white">
                      {i.unit_price != null ? formatPrice(i.unit_price * i.quantity) : 'On request'}
                    </span>
                                    </li>
                                ))}
                            </ul>

                            <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                                        {order.delivery_method === 'delivery' ? 'Delivery to' : 'Collection'}
                                    </p>
                                    <p className="mt-1 whitespace-pre-line text-white">
                                        {order.delivery_method === 'delivery' && address
                                            ? [address.street, address.suburb, address.city, address.province, address.postal_code]
                                                .filter(Boolean)
                                                .join('\n')
                                            : 'Collect from us'}
                                    </p>
                                </div>
                                {order.notes && (
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-widest text-muted">Your notes</p>
                                        <p className="mt-1 whitespace-pre-wrap text-white">{order.notes}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function Account() {
    const { user, profile } = useAuth()
    const [params] = useSearchParams()
    const placedRaw = params.get('placed')
    const placed = placedRaw && /^\d+$/.test(placedRaw) ? placedRaw : null

    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        let active = true
        supabase
            .from('orders')
            .select('*, order_items(*)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .then(({ data, error }) => {
                if (!active) return
                if (error) setError(error.message)
                else setOrders(data)
                setLoading(false)
            })
        return () => {
            active = false
        }
    }, [user.id])

    return (
        <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
            <div className="mx-auto max-w-4xl">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                    <p className="text-xs font-medium uppercase tracking-widest text-brand-light">My account</p>
                    <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">My orders</h1>
                    <p className="mt-2 text-muted">{profile?.full_name || user.email}</p>
                </motion.div>

                {placed && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mt-8 rounded-2xl border border-brand/40 bg-brand/10 p-6"
                    >
                        <h2 className="text-xl font-bold text-white">Thank you! Order #{placed} has been received.</h2>
                        <p className="mt-2 text-sm text-muted">
                            Our team will confirm the final price and send you a proof to approve. You can follow the status here.
                        </p>
                    </motion.div>
                )}

                {error && (
                    <p className="mt-8 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
                )}

                <div className="mt-10 space-y-3">
                    {loading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-[74px] animate-pulse rounded-2xl border border-line bg-surface" />
                        ))
                    ) : orders.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-line py-16 text-center">
                            <p className="text-white">You have not placed any orders yet.</p>
                            <Button as={Link} to="/shop" className="mt-6">
                                Browse catalogue
                            </Button>
                        </div>
                    ) : (
                        orders.map((o) => (
                            <OrderCard key={o.id} order={o} defaultOpen={placed === String(o.order_number)} />
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}