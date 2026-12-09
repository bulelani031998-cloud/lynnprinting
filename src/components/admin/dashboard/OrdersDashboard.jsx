import { useMemo, useState } from 'react'
import { buildSeries, countBy, formatCompact, inRange, sum } from '@/lib/analytics'
import { ORDER_STATUSES } from '@/data/orderStatus'
import { cn, formatPrice } from '@/lib/utils'
import { ChartCard, KpiCard, SelectFilter } from './ui'
import { DonutChart, HBarChart, TimeAreaChart, TimeBarChart } from './charts'
import { COLORS, ORDER_STATUS_COLORS } from './theme'

const DEFAULT_STATUSES = ORDER_STATUSES.filter((s) => s.value !== 'cancelled').map((s) => s.value)
const counted = (orders) => orders.filter((o) => o.status !== 'cancelled' && o.total != null)

export default function OrdersDashboard({ data, range, granularity }) {
    const [statuses, setStatuses] = useState(DEFAULT_STATUSES)
    const [delivery, setDelivery] = useState('all')

    const toggle = (value) =>
        setStatuses((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]))

    const filtered = useMemo(
        () =>
            data.orders.filter(
                (o) =>
                    inRange(o.created_at, range) &&
                    statuses.includes(o.status) &&
                    (delivery === 'all' || o.delivery_method === delivery)
            ),
        [data, range, statuses, delivery]
    )

    const m = useMemo(() => {
        const priced = counted(filtered)
        const revenue = sum(priced, (o) => Number(o.total))
        return {
            priced,
            revenue,
            average: priced.length ? revenue / priced.length : 0,
            awaiting: filtered.filter((o) => o.total == null && o.status !== 'cancelled').length,
            units: sum(filtered, (o) => sum(o.order_items, (i) => i.quantity)),
        }
    }, [filtered])

    const revenueSeries = useMemo(
        () =>
            buildSeries(range, granularity, [
                { key: 'revenue', items: m.priced, getDate: (o) => o.created_at, value: (o) => Number(o.total) },
            ]),
        [m.priced, range, granularity]
    )

    const countSeries = useMemo(
        () => buildSeries(range, granularity, [{ key: 'orders', items: filtered, getDate: (o) => o.created_at }]),
        [filtered, range, granularity]
    )

    const statusDonut = ORDER_STATUSES.map((s) => ({
        name: s.label,
        value: filtered.filter((o) => o.status === s.value).length,
        fill: ORDER_STATUS_COLORS[s.value],
    }))

    const deliveryDonut = [
        { name: 'Collection', value: filtered.filter((o) => o.delivery_method === 'collection').length, fill: COLORS.sky },
        { name: 'Delivery', value: filtered.filter((o) => o.delivery_method === 'delivery').length, fill: COLORS.brandLight },
    ]

    const topProducts = countBy(
        filtered.flatMap((o) => o.order_items),
        (i) => i.product_name,
        { limit: 8, value: (i) => i.quantity }
    )

    const provinces = countBy(
        filtered.filter((o) => o.delivery_method === 'delivery'),
        (o) => o.delivery_address?.province,
        { limit: 9 }
    )

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted">Status</span>
                    {ORDER_STATUSES.map((s) => {
                        const on = statuses.includes(s.value)
                        return (
                            <button
                                key={s.value}
                                type="button"
                                onClick={() => toggle(s.value)}
                                className={cn(
                                    'flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                                    on ? 'border-white/30 bg-white/10 text-white' : 'border-line text-muted hover:text-white'
                                )}
                            >
                <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: on ? ORDER_STATUS_COLORS[s.value] : '#404040' }}
                />
                                {s.label}
                            </button>
                        )
                    })}
                    <button
                        type="button"
                        onClick={() => setStatuses(DEFAULT_STATUSES)}
                        className="cursor-pointer text-xs text-muted underline-offset-2 hover:text-white hover:underline"
                    >
                        Reset
                    </button>
                </div>

                <SelectFilter
                    label="Fulfilment"
                    value={delivery}
                    onChange={setDelivery}
                    options={[
                        { value: 'all', label: 'Collection & delivery' },
                        { value: 'collection', label: 'Collection only' },
                        { value: 'delivery', label: 'Delivery only' },
                    ]}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <KpiCard label="Orders" value={filtered.length} />
                <KpiCard label="Revenue" value={formatPrice(m.revenue)} hint="Confirmed totals, excl. cancelled" color={COLORS.emerald} />
                <KpiCard label="Average order" value={m.priced.length ? formatPrice(m.average) : '—'} />
                <KpiCard label="Awaiting a price" value={m.awaiting} hint="Total still to be confirmed" />
                <KpiCard label="Units ordered" value={m.units} />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Revenue over time" subtitle="By order date" className="lg:col-span-2">
                    <TimeAreaChart
                        data={revenueSeries}
                        series={[{ key: 'revenue', name: 'Revenue', color: COLORS.emerald }]}
                        valueFormatter={(v) => formatPrice(v)}
                        yFormatter={(v) => `R${formatCompact(v)}`}
                    />
                </ChartCard>

                <ChartCard title="Orders by status">
                    <DonutChart data={statusDonut} centerLabel="Orders" />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Orders per period" className="lg:col-span-2">
                    <TimeBarChart data={countSeries} series={[{ key: 'orders', name: 'Orders', color: COLORS.brandLight }]} />
                </ChartCard>

                <ChartCard title="Collection vs delivery">
                    <DonutChart data={deliveryDonut} centerLabel="Orders" />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="Top products" subtitle="By units ordered">
                    <HBarChart data={topProducts} series={[{ key: 'value', name: 'Units', color: COLORS.brandLight }]} />
                </ChartCard>

                <ChartCard title="Deliveries by province">
                    <HBarChart data={provinces} series={[{ key: 'value', name: 'Orders', color: COLORS.sky }]} />
                </ChartCard>
            </div>
        </div>
    )
}