import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { useAuth } from '@/context/AuthContext'
import { GRANULARITY_OPTIONS, effectiveGranularity, getRange } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { useDashboardData } from '@/components/admin/dashboard/useDashboardData'
import { RangeFilter, Segmented } from '@/components/admin/dashboard/ui'
import OverviewDashboard from '@/components/admin/dashboard/OverviewDashboard'
import QuotesDashboard from '@/components/admin/dashboard/QuotesDashboard'
import OrdersDashboard from '@/components/admin/dashboard/OrdersDashboard'
import CatalogueDashboard from '@/components/admin/dashboard/CatalogueDashboard'

const TABS = [
    { id: 'overview', label: 'Overview', Component: OverviewDashboard },
    { id: 'quotes', label: 'Quotes', Component: QuotesDashboard },
    { id: 'orders', label: 'Orders & revenue', Component: OrdersDashboard },
    { id: 'catalogue', label: 'Catalogue', Component: CatalogueDashboard },
]

export default function Dashboard() {
    const { profile, user } = useAuth()
    const { loading, error, data, reload, updatedAt } = useDashboardData()

    const [tab, setTab] = useState('overview')
    const [rangeId, setRangeId] = useState('30d')
    const [custom, setCustom] = useState({ from: '', to: '' })
    const [grouping, setGrouping] = useState('auto')

    const earliest = useMemo(() => {
        if (!data) return null
        const dates = [...data.quotes.map((q) => q.created_at), ...data.orders.map((o) => o.created_at)]
        return dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : null
    }, [data])

    const range = useMemo(() => getRange(rangeId, custom, earliest), [rangeId, custom, earliest])
    const granularity = effectiveGranularity(range, grouping)

    const Active = TABS.find((t) => t.id === tab).Component
    const firstName = (profile?.full_name || user?.email || '').split(/[\s@]/)[0]

    return (
        <div>
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="flex flex-wrap items-end justify-between gap-4"
            >
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
                    <p className="mt-1 text-muted">Welcome back{firstName ? `, ${firstName}` : ''}. Here is how the business is doing.</p>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted">
                    {updatedAt && <span>Updated {updatedAt.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}</span>}
                    <button
                        onClick={reload}
                        disabled={loading}
                        className="cursor-pointer rounded-full border border-line px-4 py-2 font-medium text-white transition-colors hover:border-brand disabled:opacity-60"
                    >
                        {loading ? 'Loading...' : 'Refresh'}
                    </button>
                </div>
            </motion.div>

            {/* Tabs */}
            <div className="mt-8 flex gap-2 overflow-x-auto border-b border-line">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={cn(
                            'relative shrink-0 cursor-pointer px-5 pb-3 text-sm font-medium transition-colors',
                            tab === t.id ? 'text-white' : 'text-muted hover:text-white'
                        )}
                    >
                        {t.label}
                        {tab === t.id && <motion.span layoutId="dash-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-brand" />}
                    </button>
                ))}
            </div>

            {/* Shared filters */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <RangeFilter
                    rangeId={rangeId}
                    custom={custom}
                    onChange={(id, next) => {
                        setRangeId(id)
                        setCustom(next)
                    }}
                />
                {tab !== 'catalogue' && (
                    <div className="flex items-center gap-2 text-xs text-muted">
                        Group by
                        <Segmented id="grouping" options={GRANULARITY_OPTIONS} value={grouping} onChange={setGrouping} />
                    </div>
                )}
            </div>

            <div className="mt-8">
                {error ? (
                    <p className="rounded-2xl border border-brand/40 bg-brand/10 p-4 text-sm text-brand-light">{error}</p>
                ) : loading && !data ? (
                    <div className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-36 animate-pulse rounded-3xl border border-line bg-surface" />
                            ))}
                        </div>
                        <div className="h-80 animate-pulse rounded-3xl border border-line bg-surface" />
                    </div>
                ) : (
                    data && <Active key={tab} data={data} range={range} granularity={granularity} />
                )}
            </div>
        </div>
    )
}