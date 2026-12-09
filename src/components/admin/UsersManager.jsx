import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '@/lib/supabase'
import { fetchAll } from '@/lib/fetchAll'
import { downloadCsv } from '@/lib/csv'
import { useAuth } from '@/context/AuthContext'
import { whatsappUrl } from '@/lib/contact'
import { ORDER_STATUS_MAP } from '@/data/orderStatus'
import { buildSeries, effectiveGranularity, getRange, inRange } from '@/lib/analytics'
import { cn, formatPrice } from '@/lib/utils'
import { ChartCard, KpiCard, Segmented } from '@/components/admin/dashboard/ui'
import { TimeAreaChart } from '@/components/admin/dashboard/charts'
import { COLORS } from '@/components/admin/dashboard/theme'

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

function Avatar({ name, size = 'h-10 w-10' }) {
    return (
        <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-white/10 font-display text-sm font-bold text-white', size)}>
      {(name || '?').charAt(0).toUpperCase()}
    </span>
    )
}

function RoleBadge({ role }) {
    return (
        <span
            className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1',
                role === 'admin' ? 'bg-brand/20 text-brand-light ring-brand/40' : 'bg-white/10 text-muted ring-white/10'
            )}
        >
      {role === 'admin' ? 'Admin' : 'Customer'}
    </span>
    )
}

function UserDrawer({ row, isMe, onClose, onRole }) {
    const [role, setRole] = useState(row.role)
    const [confirming, setConfirming] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(null)
    const wa = whatsappUrl(row.phoneShown)

    useEffect(() => {
        const previous = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const onKey = (e) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => {
            document.body.style.overflow = previous
            window.removeEventListener('keydown', onKey)
        }
    }, [onClose])

    async function saveRole() {
        setSaving(true)
        setError(null)
        const message = await onRole(row.id, role)
        setSaving(false)
        if (message) setError(message)
        else setConfirming(false)
    }

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60]">
            <div className="absolute inset-0 bg-black/70" onClick={onClose} />

            <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.3 }}
                className="absolute right-0 top-0 h-full w-full max-w-lg overflow-y-auto border-l border-line bg-surface p-6 sm:p-8"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Avatar name={row.full_name || row.email} size="h-14 w-14 text-lg" />
                        <div className="min-w-0">
                            <h2 className="truncate text-xl font-bold text-white">{row.full_name || 'No name'}</h2>
                            <p className="truncate text-sm text-muted">{row.email}</p>
                        </div>
                    </div>
                    <button onClick={onClose} aria-label="Close" className="cursor-pointer rounded-full p-2 text-muted hover:bg-white/10 hover:text-white">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-3 text-sm">
                    {[
                        ['Joined', formatDate(row.created_at)],
                        ['Last sign-in', formatDate(row.lastSignIn)],
                        ['Orders', row.stat.orders.length],
                        ['Spend', formatPrice(row.stat.spend)],
                    ].map(([label, value]) => (
                        <div key={label} className="rounded-2xl border border-line bg-surface-2 p-4">
                            <dt className="text-xs uppercase tracking-widest text-muted">{label}</dt>
                            <dd className="mt-1 font-semibold text-white">{value}</dd>
                        </div>
                    ))}
                </dl>

                {!row.confirmed && (
                    <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
                        This user has not confirmed their email address yet.
                    </p>
                )}

                <div className="mt-6 flex flex-wrap gap-2 text-sm">
                    {row.email && (
                        <a href={`mailto:${row.email}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                            Email
                        </a>
                    )}
                    {row.phoneShown && (
                        <a href={`tel:${row.phoneShown}`} className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                            {row.phoneShown}
                        </a>
                    )}
                    {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className="rounded-full border border-line px-4 py-2 text-white transition-colors hover:border-brand">
                            WhatsApp
                        </a>
                    )}
                </div>

                {/* Role */}
                <div className="mt-8 rounded-2xl border border-line p-5">
                    <h3 className="text-sm font-semibold text-white">Role</h3>
                    {isMe ? (
                        <p className="mt-2 text-sm text-muted">This is your own account, so its role cannot be changed here.</p>
                    ) : (
                        <>
                            <p className="mt-1 text-xs text-muted">Admins can see and change everything in the dashboard.</p>
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                                <select
                                    value={role}
                                    onChange={(e) => {
                                        setRole(e.target.value)
                                        setConfirming(false)
                                        setError(null)
                                    }}
                                    className="rounded-xl border border-line bg-surface-2 px-4 py-2 text-sm text-white focus:border-brand focus:outline-none"
                                >
                                    <option value="customer">Customer</option>
                                    <option value="admin">Admin</option>
                                </select>

                                {role !== row.role && !confirming && (
                                    <button
                                        onClick={() => setConfirming(true)}
                                        className="cursor-pointer rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-accent"
                                    >
                                        Change role
                                    </button>
                                )}
                            </div>

                            {confirming && (
                                <div className="mt-4 rounded-xl border border-brand/40 bg-brand/10 p-4 text-sm">
                                    <p className="text-white">
                                        {role === 'admin'
                                            ? `Make ${row.full_name || row.email} an admin? They will get full access to quotes, orders, products and users.`
                                            : `Remove admin access from ${row.full_name || row.email}?`}
                                    </p>
                                    <div className="mt-3 flex gap-2">
                                        <button
                                            onClick={saveRole}
                                            disabled={saving}
                                            className="cursor-pointer rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-accent disabled:opacity-60"
                                        >
                                            {saving ? 'Saving...' : 'Yes, confirm'}
                                        </button>
                                        <button onClick={() => setConfirming(false)} className="cursor-pointer px-3 py-2 text-sm text-muted hover:text-white">
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}

                            {error && <p className="mt-3 text-sm text-brand-light">{error}</p>}
                        </>
                    )}
                </div>

                {/* Orders */}
                <div className="mt-8">
                    <h3 className="text-sm font-semibold text-white">Orders ({row.stat.orders.length})</h3>
                    {row.stat.orders.length === 0 ? (
                        <p className="mt-2 text-sm text-muted">No orders yet.</p>
                    ) : (
                        <ul className="mt-3 space-y-2">
                            {row.stat.orders.slice(0, 8).map((o) => {
                                const s = ORDER_STATUS_MAP[o.status] ?? ORDER_STATUS_MAP.pending
                                return (
                                    <li key={o.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm">
                                        <span className="text-white">#{o.order_number}</span>
                                        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', s.badge)}>{s.label}</span>
                                        <span className="text-muted">{o.total != null ? formatPrice(o.total) : 'TBC'}</span>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                {/* Quotes */}
                <div className="mt-8">
                    <h3 className="text-sm font-semibold text-white">Quote requests ({row.stat.quotes.length})</h3>
                    {row.stat.quotes.length === 0 ? (
                        <p className="mt-2 text-sm text-muted">No quote requests from this account.</p>
                    ) : (
                        <ul className="mt-3 space-y-2">
                            {row.stat.quotes.slice(0, 8).map((q) => (
                                <li key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm">
                                    <span className="truncate text-white">{q.service || 'General enquiry'}</span>
                                    <span className="shrink-0 text-xs capitalize text-muted">{q.status}</span>
                                    <span className="shrink-0 text-xs text-muted">{formatDate(q.created_at)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </motion.aside>
        </motion.div>
    )
}

export default function UsersManager() {
    const { user: me } = useAuth()

    const [profiles, setProfiles] = useState([])
    const [orders, setOrders] = useState([])
    const [quotes, setQuotes] = useState([])
    const [activity, setActivity] = useState(new Map())
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState('all')
    const [sort, setSort] = useState('newest')
    const [signupRange, setSignupRange] = useState('90d')
    const [selectedId, setSelectedId] = useState(null)

    useEffect(() => {
        let active = true

        async function load() {
            try {
                const [p, o, q, a] = await Promise.all([
                    fetchAll((from, to) => supabase.from('profiles').select('*').order('created_at', { ascending: false }).range(from, to)),
                    fetchAll((from, to) =>
                        supabase
                            .from('orders')
                            .select('id, user_id, order_number, total, status, created_at, contact_phone')
                            .order('created_at', { ascending: false })
                            .range(from, to)
                    ),
                    fetchAll((from, to) =>
                        supabase
                            .from('quotes')
                            .select('id, user_id, service, status, created_at')
                            .not('user_id', 'is', null)
                            .order('created_at', { ascending: false })
                            .range(from, to)
                    ),
                    supabase.rpc('admin_user_activity'),
                ])

                if (!active) return
                setProfiles(p)
                setOrders(o)
                setQuotes(q)
                setActivity(new Map((a.data ?? []).map((x) => [x.user_id, x])))
            } catch (err) {
                if (active) setError(err.message)
            } finally {
                if (active) setLoading(false)
            }
        }

        load()
        return () => {
            active = false
        }
    }, [])

    const rows = useMemo(() => {
        const stats = new Map()
        const get = (id) => {
            if (!stats.has(id)) stats.set(id, { orders: [], quotes: [], spend: 0 })
            return stats.get(id)
        }

        orders.forEach((o) => {
            const s = get(o.user_id)
            s.orders.push(o)
            if (o.status !== 'cancelled' && o.total != null) s.spend += Number(o.total)
        })
        quotes.forEach((q) => get(q.user_id).quotes.push(q))

        return profiles.map((p) => {
            const stat = stats.get(p.id) ?? { orders: [], quotes: [], spend: 0 }
            const act = activity.get(p.id)
            return {
                ...p,
                stat,
                phoneShown: p.phone || stat.orders.find((o) => o.contact_phone)?.contact_phone || '',
                lastSignIn: act?.last_sign_in_at ?? null,
                confirmed: act ? Boolean(act.email_confirmed_at) : true,
            }
        })
    }, [profiles, orders, quotes, activity])

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase()
        const list = rows.filter((r) => {
            if (roleFilter === 'admin' && r.role !== 'admin') return false
            if (roleFilter === 'customer' && r.role !== 'customer') return false
            if (roleFilter === 'buyers' && r.stat.orders.length === 0) return false
            if (!q) return true
            return [r.full_name, r.email, r.phoneShown].filter(Boolean).some((v) => v.toLowerCase().includes(q))
        })

        const sorters = {
            newest: (a, b) => (a.created_at < b.created_at ? 1 : -1),
            oldest: (a, b) => (a.created_at > b.created_at ? 1 : -1),
            name: (a, b) => (a.full_name || a.email || '').localeCompare(b.full_name || b.email || ''),
            spend: (a, b) => b.stat.spend - a.stat.spend,
            orders: (a, b) => b.stat.orders.length - a.stat.orders.length,
            active: (a, b) => (a.lastSignIn ?? '') < (b.lastSignIn ?? '') ? 1 : -1,
        }
        return list.sort(sorters[sort])
    }, [rows, search, roleFilter, sort])

    const signups = useMemo(() => {
        const range = getRange(signupRange, null, null)
        return buildSeries(range, effectiveGranularity(range, 'auto'), [
            { key: 'signups', items: profiles, getDate: (p) => p.created_at },
        ])
    }, [profiles, signupRange])

    const last30 = getRange('30d', null, null)
    const selected = rows.find((r) => r.id === selectedId)

    async function changeRole(id, role) {
        const { data, error } = await supabase.from('profiles').update({ role }).eq('id', id).select('id')
        if (error || !data?.length) return error?.message || 'Could not change the role.'
        setProfiles((list) => list.map((p) => (p.id === id ? { ...p, role } : p)))
        return null
    }

    function exportCsv() {
        downloadCsv(
            `lynn-users-${new Date().toISOString().slice(0, 10)}.csv`,
            [
                { label: 'Name', value: (r) => r.full_name },
                { label: 'Email', value: (r) => r.email },
                { label: 'Phone', value: (r) => r.phoneShown },
                { label: 'Role', value: (r) => r.role },
                { label: 'Joined', value: (r) => formatDate(r.created_at) },
                { label: 'Last sign-in', value: (r) => formatDate(r.lastSignIn) },
                { label: 'Orders', value: (r) => r.stat.orders.length },
                { label: 'Spend (ZAR)', value: (r) => r.stat.spend.toFixed(2) },
                { label: 'Quote requests', value: (r) => r.stat.quotes.length },
            ],
            visible
        )
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard label="Total users" value={profiles.length} />
                <KpiCard label="Admins" value={profiles.filter((p) => p.role === 'admin').length} />
                <KpiCard label="New (30 days)" value={profiles.filter((p) => inRange(p.created_at, last30)).length} color={COLORS.emerald} />
                <KpiCard label="Have ordered" value={rows.filter((r) => r.stat.orders.length > 0).length} hint="Users with at least one order" />
            </div>

            <ChartCard
                title="New sign-ups"
                subtitle="Accounts created over time"
                action={
                    <Segmented
                        id="signup-range"
                        value={signupRange}
                        onChange={setSignupRange}
                        options={[
                            { value: '30d', label: '30 days' },
                            { value: '90d', label: '90 days' },
                            { value: '12m', label: '12 months' },
                        ]}
                    />
                }
            >
                <TimeAreaChart height={200} data={signups} series={[{ key: 'signups', name: 'Sign-ups', color: COLORS.sky }]} />
            </ChartCard>

            {/* Filters */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <Segmented
                    id="role-filter"
                    value={roleFilter}
                    onChange={setRoleFilter}
                    options={[
                        { value: 'all', label: 'Everyone' },
                        { value: 'customer', label: 'Customers' },
                        { value: 'admin', label: 'Admins' },
                        { value: 'buyers', label: 'Have ordered' },
                    ]}
                />

                <div className="flex flex-wrap gap-3">
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, email, phone..."
                        className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none sm:w-72"
                    />
                    <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        className="cursor-pointer rounded-full border border-line bg-surface px-4 py-2.5 text-sm text-white focus:border-brand focus:outline-none"
                    >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="name">Name A–Z</option>
                        <option value="spend">Highest spend</option>
                        <option value="orders">Most orders</option>
                        <option value="active">Recently active</option>
                    </select>
                    <button
                        onClick={exportCsv}
                        disabled={!visible.length}
                        className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-brand disabled:opacity-50"
                    >
                        Export CSV
                    </button>
                </div>
            </div>

            {error && <p className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>}

            {/* List */}
            <div className="space-y-2">
                <div className="hidden grid-cols-[2.2fr_0.8fr_0.7fr_1fr_1fr] gap-4 px-5 text-xs uppercase tracking-widest text-muted md:grid">
                    <span>User</span>
                    <span>Role</span>
                    <span>Orders</span>
                    <span>Spend</span>
                    <span>Last sign-in</span>
                </div>

                {loading ? (
                    Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-[72px] animate-pulse rounded-2xl border border-line bg-surface" />)
                ) : visible.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-line py-16 text-center text-muted">No users match your filters.</div>
                ) : (
                    visible.map((r) => (
                        <button
                            key={r.id}
                            onClick={() => setSelectedId(r.id)}
                            className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 text-left transition-colors hover:border-brand/50 md:grid-cols-[2.2fr_0.8fr_0.7fr_1fr_1fr]"
                        >
                            <div className="flex min-w-0 items-center gap-4">
                                <Avatar name={r.full_name || r.email} />
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-white">
                                        {r.full_name || 'No name'}
                                        {r.id === me?.id && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                                    </p>
                                    <p className="truncate text-sm text-muted">{r.email}</p>
                                </div>
                            </div>
                            <div>
                                <RoleBadge role={r.role} />
                            </div>
                            <span className="hidden text-white md:block">{r.stat.orders.length}</span>
                            <span className="hidden text-white md:block">{r.stat.spend ? formatPrice(r.stat.spend) : '—'}</span>
                            <span className="hidden text-sm text-muted md:block">{formatDate(r.lastSignIn)}</span>
                        </button>
                    ))
                )}
            </div>

            <AnimatePresence>
                {selected && (
                    <UserDrawer
                        key={selected.id}
                        row={selected}
                        isMe={selected.id === me?.id}
                        onClose={() => setSelectedId(null)}
                        onRole={changeRole}
                    />
                )}
            </AnimatePresence>
        </div>
    )
}