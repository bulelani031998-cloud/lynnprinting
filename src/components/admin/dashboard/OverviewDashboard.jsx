import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { buildSeries, countBy, inRange, pctChange, previousRange, sum, timeAgo } from '@/lib/analytics'
import { formatPrice } from '@/lib/utils'
import { formatCompact } from '@/lib/analytics'
import { ChartCard, KpiCard } from './ui'
import { DonutChart, HBarChart, TimeAreaChart } from './charts'
import { COLORS, QUOTE_STATUSES } from './theme'

const paid = (orders) => orders.filter((o) => o.status !== 'cancelled' && o.total != null)

export default function OverviewDashboard({ data, range, granularity }) {
    const m = useMemo(() => {
        const prev = previousRange(range)
        const q = data.quotes.filter((x) => inRange(x.created_at, range))
        const qPrev = data.quotes.filter((x) => inRange(x.created_at, prev))
        const o = data.orders.filter((x) => inRange(x.created_at, range))
        const oPrev = data.orders.filter((x) => inRange(x.created_at, prev))
        const revenue = sum(paid(o), (x) => Number(x.total))
        const revenuePrev = sum(paid(oPrev), (x) => Number(x.total))
        const won = q.filter((x) => x.status === 'won').length
        return { q, qPrev, o, oPrev, revenue, revenuePrev, won }
    }, [data, range])

    const series = useMemo(
        () =>
            buildSeries(range, granularity, [
                { key: 'quotes', items: data.quotes, getDate: (x) => x.created_at },
                { key: 'orders', items: data.orders, getDate: (x) => x.created_at },
            ]),
        [data, range, granularity]
    )

    const revenueSpark = useMemo(
        () =>
            buildSeries(range, granularity, [
                { key: 'revenue', items: paid(data.orders), getDate: (x) => x.created_at, value: (x) => Number(x.total) },
            ]).map((r) => r.revenue),
        [data, range, granularity]
    )

    const pipeline = QUOTE_STATUSES.map((s) => ({
        name: s.label,
        value: m.q.filter((x) => x.status === s.value).length,
        fill: s.color,
    }))

    const services = countBy(m.q, (x) => x.service || x.products?.name || 'General enquiry', { limit: 6 })

    const needs = {
        quotes: data.quotes.filter((x) => x.status === 'new').length,
        orders: data.orders.filter((x) => x.status === 'pending').length,
    }

    const awaitingPrice = m.o.filter((x) => x.total == null && x.status !== 'cancelled').length

    const activity = useMemo(() => {
        const items = [
            ...data.quotes.slice(0, 8).map((x) => ({
                id: `q-${x.id}`,
                type: 'Quote',
                who: x.name,
                detail: x.service || x.products?.name || 'General enquiry',
                at: x.created_at,
                to: '/admin/quotes',
            })),
            ...data.orders.slice(0, 8).map((x) => ({
                id: `o-${x.id}`,
                type: 'Order',
                who: x.contact_name || 'Customer',
                detail: `#${x.order_number} · ${x.order_items.length} item${x.order_items.length === 1 ? '' : 's'}`,
                at: x.created_at,
                to: '/admin/orders',
            })),
        ]
        return items.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8)
    }, [data])

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <KpiCard
                    label="Quote requests"
                    value={m.q.length}
                    delta={pctChange(m.q.length, m.qPrev.length)}
                    spark={series.map((r) => r.quotes)}
                />
                <KpiCard
                    label="Orders placed"
                    value={m.o.length}
                    delta={pctChange(m.o.length, m.oPrev.length)}
                    spark={series.map((r) => r.orders)}
                    color={COLORS.white}
                />
                <KpiCard
                    label="Revenue"
                    value={formatPrice(m.revenue)}
                    delta={pctChange(m.revenue, m.revenuePrev)}
                    hint={awaitingPrice ? `${awaitingPrice} order${awaitingPrice === 1 ? '' : 's'} awaiting a price` : undefined}
                    spark={revenueSpark}
                    color={COLORS.emerald}
                />
                <KpiCard
                    label="Quote win rate"
                    value={m.q.length ? `${Math.round((m.won / m.q.length) * 100)}%` : '—'}
                    hint={`${m.won} of ${m.q.length} requests won`}
                />
                <KpiCard
                    label="Needs attention"
                    value={needs.quotes + needs.orders}
                    hint={`${needs.quotes} new quote${needs.quotes === 1 ? '' : 's'} · ${needs.orders} new order${needs.orders === 1 ? '' : 's'}`}
                    to={needs.quotes >= needs.orders ? '/admin/quotes' : '/admin/orders'}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Requests & orders over time" subtitle="New quote requests and orders placed" className="lg:col-span-2">
                    <TimeAreaChart
                        data={series}
                        series={[
                            { key: 'quotes', name: 'Quote requests', color: COLORS.brandLight },
                            { key: 'orders', name: 'Orders', color: COLORS.white },
                        ]}
                    />
                </ChartCard>

                <ChartCard title="Quote pipeline" subtitle="Requests in this period, by status">
                    <DonutChart data={pipeline} centerLabel="Requests" />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Most requested services" subtitle="Quote requests in this period" className="lg:col-span-2">
                    <HBarChart data={services} />
                </ChartCard>

                <ChartCard title="Recent activity" subtitle="Latest quotes and orders">
                    {activity.length === 0 ? (
                        <p className="py-10 text-center text-sm text-muted">Nothing yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {activity.map((a) => (
                                <li key={a.id}>
                                    <Link to={a.to} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/5">
                    <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {a.type}
                    </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-white">{a.who}</p>
                                            <p className="truncate text-xs text-muted">{a.detail}</p>
                                        </div>
                                        <span className="shrink-0 text-xs text-muted">{timeAgo(a.at)}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </ChartCard>
            </div>
        </div>
    )
}