import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '@/lib/supabase'
import { getArtworkUrl } from '@/lib/media'
import { cn, formatPrice } from '@/lib/utils'
import { inputClass } from '@/components/ui/Field'
import SendQuotePanel from './SendQuotePanel'

const STATUSES = [
    { value: 'new', label: 'New', badge: 'bg-brand/20 text-brand-light ring-brand/40' },
    { value: 'contacted', label: 'Contacted', badge: 'bg-amber-500/15 text-amber-300 ring-amber-500/30' },
    { value: 'quoted', label: 'Quoted', badge: 'bg-sky-500/15 text-sky-300 ring-sky-500/30' },
    { value: 'won', label: 'Won', badge: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' },
    { value: 'lost', label: 'Lost', badge: 'bg-white/10 text-muted ring-white/10' },
]
const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.value, s]))

function formatDate(iso) {
    return new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })
}

// South African numbers starting with 0 become +27 for WhatsApp links
function waLink(phone) {
    let digits = (phone || '').replace(/\D/g, '')
    if (!digits) return null
    if (digits.startsWith('0')) digits = '27' + digits.slice(1)
    return `https://wa.me/${digits}`
}

function QuoteRow({ quote, onStatus, onDelete, onArtwork, onUpdated }) {
    const [open, setOpen] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const status = STATUS_MAP[quote.status] ?? STATUS_MAP.new
    const wa = waLink(quote.phone)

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
                        {quote.name}
                        {quote.company && <span className="font-normal text-muted"> · {quote.company}</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                        {quote.service || quote.products?.name || 'General enquiry'}
                        {quote.quantity ? ` · ${quote.quantity} units` : ''}
                    </p>
                </div>
                {quote.quote_amount != null && (
                    <span className="hidden shrink-0 font-display font-bold text-white sm:block">
            {formatPrice(quote.quote_amount)}
          </span>
                )}
                <span className="hidden shrink-0 text-xs text-muted md:block">{formatDate(quote.created_at)}</span>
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
                        <div className="space-y-6 border-t border-line px-5 py-6">
                            <p className="text-xs text-muted md:hidden">{formatDate(quote.created_at)}</p>

                            <div>
                                <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Request</h4>
                                <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">
                                    {quote.description || 'No details provided.'}
                                </p>
                            </div>

                            <div>
                                <h4 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Contact</h4>
                                <div className="flex flex-wrap gap-3 text-sm">
                                    <a href={`mailto:${quote.email}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                        {quote.email}
                                    </a>
                                    {quote.phone && (
                                        <a href={`tel:${quote.phone}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                            {quote.phone}
                                        </a>
                                    )}
                                    {wa && (
                                        <a href={wa} target="_blank" rel="noreferrer" className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                                            WhatsApp
                                        </a>
                                    )}
                                    {quote.artwork_url && (
                                        <button
                                            type="button"
                                            onClick={() => onArtwork(quote.artwork_url)}
                                            className="cursor-pointer rounded-full bg-brand px-4 py-2 font-medium text-white transition-colors hover:bg-accent"
                                        >
                                            View artwork
                                        </button>
                                    )}
                                </div>
                            </div>

                            <SendQuotePanel quote={quote} onUpdated={(patch) => onUpdated(quote.id, patch)} />

                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">Status</span>
                                    <select
                                        className={cn(inputClass, 'w-auto min-w-40')}
                                        value={quote.status}
                                        onChange={(e) => onStatus(quote.id, e.target.value)}
                                    >
                                        {STATUSES.map((s) => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </select>
                                </label>

                                {confirming ? (
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-muted">Delete this request?</span>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(quote.id)}
                                            className="cursor-pointer rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-accent"
                                        >
                                            Yes, delete
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConfirming(false)}
                                            className="cursor-pointer rounded-full px-4 py-2 text-sm text-muted hover:text-white"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setConfirming(true)}
                                        className="cursor-pointer rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-brand-light"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function QuotesManager() {
    const [quotes, setQuotes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [filter, setFilter] = useState('all')
    const [search, setSearch] = useState('')

    const load = useCallback(async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('quotes')
            .select('*, products(name)')
            .order('created_at', { ascending: false })
            .limit(500)

        if (error) setError(error.message)
        else {
            setError(null)
            setQuotes(data)
        }
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    function applyPatch(id, patch) {
        setQuotes((list) => list.map((q) => (q.id === id ? { ...q, ...patch } : q)))
    }

    async function updateStatus(id, status) {
        const previous = quotes
        applyPatch(id, { status })

        const { data, error } = await supabase.from('quotes').update({ status }).eq('id', id).select('id')
        if (error || !data?.length) {
            setQuotes(previous)
            setError(error?.message || 'Could not update the status.')
        }
    }

    async function deleteQuote(id) {
        const { data, error } = await supabase.from('quotes').delete().eq('id', id).select('id')
        if (error || !data?.length) {
            setError(error?.message || 'Could not delete this request.')
            return
        }
        setQuotes((q) => q.filter((x) => x.id !== id))
    }

    async function openArtwork(path) {
        // Open the tab first so the browser does not block it as a popup
        const tab = window.open('', '_blank')
        try {
            const url = await getArtworkUrl(path)
            if (tab) tab.location.href = url
            else window.open(url, '_blank')
        } catch (err) {
            tab?.close()
            setError('Could not open the artwork: ' + err.message)
        }
    }

    const counts = useMemo(() => {
        const c = { all: quotes.length }
        STATUSES.forEach((s) => (c[s.value] = 0))
        quotes.forEach((q) => {
            c[q.status] = (c[q.status] || 0) + 1
        })
        return c
    }, [quotes])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        return quotes.filter((x) => {
            if (filter !== 'all' && x.status !== filter) return false
            if (!q) return true
            return [x.name, x.email, x.company, x.service, x.description]
                .filter(Boolean)
                .some((v) => v.toLowerCase().includes(q))
        })
    }, [quotes, filter, search])

    return (
        <div>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                    {[{ value: 'all', label: 'All' }, ...STATUSES].map((s) => (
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
                        placeholder="Search name, email, company..."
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
                        {quotes.length === 0 ? 'No quote requests yet.' : 'No requests match your filters.'}
                    </div>
                ) : (
                    filtered.map((q) => (
                        <QuoteRow
                            key={q.id}
                            quote={q}
                            onStatus={updateStatus}
                            onDelete={deleteQuote}
                            onArtwork={openArtwork}
                            onUpdated={applyPatch}
                        />
                    ))
                )}
            </div>
        </div>
    )
}