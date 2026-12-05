import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '@/lib/supabase'
import { whatsappUrl } from '@/lib/contact'
import { invokeFunction } from '@/lib/functions'
import { ORDER_STATUSES, ORDER_STATUS_MAP } from '@/data/orderStatus'
import { cn, formatPrice } from '@/lib/utils'
import { inputClass } from '@/components/ui/Field'

const formatDate = (iso) =>
    new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })

function TotalEditor({ order, onSave }) {
    const initial = order.total == null ? '' : String(order.total)
    const [value, setValue] = useState(initial)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        setValue(initial)
    }, [initial])

    const dirty = value.trim() !== initial

    async function save() {
        if (!dirty || saving) return
        const text = value.trim().replace(',', '.')
        if (text !== '' && !/^\d{1,8}(\.\d{1,2})?$/.test(text)) return setError('Invalid amount')
        setError(null)
        setSaving(true)
        const message = await onSave(order.id, { total: text === '' ? null : Number(text) })
        setSaving(false)
        if (message) setError(message)
    }

    return (
        <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">Final total (R)</span>
            <div className="flex items-center gap-2">
                <input
                    inputMode="decimal"
                    value={value}
                    placeholder="To be confirmed"
                    onChange={(e) => {
                        setValue(e.target.value)
                        setError(null)
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && save()}
                    className={cn(inputClass, 'w-44')}
                />
                {dirty && (
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="cursor-pointer rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-accent disabled:opacity-60"
                    >
                        {saving ? '...' : 'Save'}
                    </button>
                )}
            </div>
            {error && <p className="mt-1 text-xs text-brand-light">{error}</p>}
        </div>
    )
}

function EmailUpdateButton({ order }) {
    const [state, setState] = useState('idle') // idle | sending | sent | error
    const [message, setMessage] = useState(null)

    async function send() {
        setState('sending')
        setMessage(null)

        const result = await invokeFunction('send-quote', {
            kind: 'order',
            id: order.id,
            siteUrl: window.location.origin,
        })

        if (result.ok) {
            setState('sent')
            setMessage(`Emailed to ${order.contact_email}.`)
        } else {
            setState('error')
            setMessage(
                result.code === 'no_email'
                    ? 'Email is not set up yet. Use the email or WhatsApp buttons above.'
                    : result.message
            )
        }
    }

    if (!order.contact_email) return null

    return (
        <div>
            <button
                type="button"
                onClick={send}
                disabled={state === 'sending'}
                className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-60"
            >
                {state === 'sending' ? 'Sending...' : 'Email update to customer'}
            </button>
            {message && (
                <p className={cn('mt-2 max-w-xs text-xs', state === 'sent' ? 'text-emerald-300' : 'text-brand-light')}>
                    {message}
                </p>
            )}
        </div>
    )
}

function OrderRow({ order, onPatch }) {
    const [open, setOpen] = useState(false)
    const status = ORDER_STATUS_MAP[order.status] ?? ORDER_STATUS_MAP.pending
    const address = order.delivery_address
    const wa = whatsappUrl(order.contact_phone)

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
                    <p className="truncate font-semibold text-white">
                        #{order.order_number}
                        <span className="font-normal text-muted"> · {order.contact_name || 'Customer'}</span>
                    </p>
                    <p className="truncate text-sm text-muted">
                        {order.order_items.length} item{order.order_items.length === 1 ? '' : 's'} ·{' '}
                        {order.delivery_method === 'delivery' ? 'Delivery' : 'Collection'}
                    </p>
                </div>
                <span className="hidden shrink-0 font-display font-bold text-white sm:block">
          {order.total != null ? formatPrice(order.total) : 'TBC'}
        </span>
                <span className="hidden shrink-0 text-xs text-muted md:block">{formatDate(order.created_at)}</span>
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
                        <div className="space-y-6 border-t border-line px-5 py-6 text-sm">
                            <div>
                                <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Items</h4>
                                <ul className="space-y-2">
                                    {order.order_items.map((i) => (
                                        <li key={i.id} className="flex justify-between gap-4">
                      <span className="text-muted">
                        {i.quantity} × <span className="text-white">{i.product_name}</span>
                          {(i.size || i.color) && ` (${[i.size, i.color].filter(Boolean).join(', ')})`}
                      </span>
                                            <span className="shrink-0 text-white">
                        {i.unit_price != null ? formatPrice(i.unit_price * i.quantity) : 'Price on request'}
                      </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                                <div>
                                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Customer</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {order.contact_email && (
                                            <a href={`mailto:${order.contact_email}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                                {order.contact_email}
                                            </a>
                                        )}
                                        {order.contact_phone && (
                                            <a href={`tel:${order.contact_phone}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                                {order.contact_phone}
                                            </a>
                                        )}
                                        {wa && (
                                            <a href={wa} target="_blank" rel="noreferrer" className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                                WhatsApp
                                            </a>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">
                                        {order.delivery_method === 'delivery' ? 'Deliver to' : 'Collection'}
                                    </h4>
                                    <p className="whitespace-pre-line text-white">
                                        {order.delivery_method === 'delivery' && address
                                            ? [address.street, address.suburb, address.city, address.province, address.postal_code]
                                                .filter(Boolean)
                                                .join('\n')
                                            : 'Customer collects'}
                                    </p>
                                </div>
                            </div>

                            {order.notes && (
                                <div>
                                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Customer notes</h4>
                                    <p className="whitespace-pre-wrap text-white">{order.notes}</p>
                                </div>
                            )}

                            <div className="flex flex-wrap items-end gap-6 border-t border-line pt-6">
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">Status</span>
                                    <select
                                        className={cn(inputClass, 'w-auto min-w-44')}
                                        value={order.status}
                                        onChange={(e) => onPatch(order.id, { status: e.target.value })}
                                    >
                                        {ORDER_STATUSES.map((s) => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </select>
                                </label>
                                <TotalEditor order={order} onSave={onPatch} />
                                <EmailUpdateButton order={order} />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function OrdersManager() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [filter, setFilter] = useState('all')
    const [search, setSearch] = useState('')

    const load = useCallback(async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('orders')
            .select('*, order_items(*)')
            .order('created_at', { ascending: false })
            .limit(500)
        if (error) setError(error.message)
        else {
            setError(null)
            setOrders(data)
        }
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    // Returns an error message, or null when it worked
    async function patchOrder(id, patch) {
        const { data, error } = await supabase.from('orders').update(patch).eq('id', id).select('id')
        if (error || !data?.length) {
            const message = error?.message || 'Could not save.'
            setError(message)
            return message
        }
        setError(null)
        setOrders((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)))
        return null
    }

    const counts = useMemo(() => {
        const c = { all: orders.length }
        ORDER_STATUSES.forEach((s) => (c[s.value] = 0))
        orders.forEach((o) => {
            c[o.status] = (c[o.status] || 0) + 1
        })
        return c
    }, [orders])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase().replace('#', '')
        return orders.filter((o) => {
            if (filter !== 'all' && o.status !== filter) return false
            if (!q) return true
            return [String(o.order_number), o.contact_name, o.contact_email, o.contact_phone]
                .filter(Boolean)
                .some((v) => v.toLowerCase().includes(q))
        })
    }, [orders, filter, search])

    return (
        <div>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                    {[{ value: 'all', label: 'All' }, ...ORDER_STATUSES].map((s) => (
                        <button
                            key={s.value}
                            onClick={() => setFilter(s.value)}
                            className={cn(
                                'cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                                filter === s.value
                                    ? 'border-brand bg-brand text-white'
                                    : 'border-line text-muted hover:border-brand/50 hover:text-white'
                            )}
                        >
                            {s.label} <span className="opacity-70">({counts[s.value] ?? 0})</span>
                        </button>
                    ))}
                </div>

                <div className="flex gap-3">
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search order #, name, email..."
                        className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none lg:w-72"
                    />
                    <button
                        onClick={load}
                        className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:border-brand/50 hover:text-white"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {error && (
                <p className="mt-6 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
            )}

            <div className="mt-8 space-y-3">
                {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-[74px] animate-pulse rounded-2xl border border-line bg-surface" />
                    ))
                ) : filtered.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-line py-16 text-center text-muted">
                        {orders.length === 0 ? 'No orders yet.' : 'No orders match your filters.'}
                    </div>
                ) : (
                    filtered.map((o) => <OrderRow key={o.id} order={o} onPatch={patchOrder} />)
                )}
            </div>
        </div>
    )
}