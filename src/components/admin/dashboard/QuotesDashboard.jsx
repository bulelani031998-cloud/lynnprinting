import { useMemo, useState } from 'react'
import { buildSeries, countBy, formatCompact, inRange, sum } from '@/lib/analytics'
import { formatPrice } from '@/lib/utils'
import { ChartCard, KpiCard, SelectFilter } from './ui'
import { DonutChart, HBarChart, TimeBarChart, TimeLineChart } from './charts'
import { COLORS, QUOTE_STATUSES } from './theme'

const serviceOf = (q) => q.service || q.products?.name || 'General enquiry'

export default function QuotesDashboard({ data, range, granularity }) {
    const [service, setService] = useState('all')
    const [status, setStatus] = useState('all')

    const serviceOptions = useMemo(
        () => [
            { value: 'all', label: 'All services' },
            ...[...new Set(data.quotes.map(serviceOf))].sort().map((s) => ({ value: s, label: s })),
        ],
        [data]
    )

    const filtered = useMemo(
        () =>
            data.quotes.filter(
                (q) =>
                    inRange(q.created_at, range) &&
                    (service === 'all' || serviceOf(q) === service) &&
                    (status === 'all' || q.status === status)
            ),
        [data, range, service, status]
    )

    const m = useMemo(() => {
        const sent = filtered.filter((q) => q.quote_sent_at)
        const accepted = filtered.filter((q) => q.accepted_at)
        return {
            sent,
            accepted,
            quotedValue: sum(sent, (q) => Number(q.quote_amount)),
            wonValue: sum(accepted, (q) => Number(q.quote_amount)),
        }
    }, [filtered])

    const byStatus = useMemo(
        () =>
            buildSeries(
                range,
                granularity,
                QUOTE_STATUSES.map((s) => ({
                    key: s.value,
                    items: filtered.filter((q) => q.status === s.value),
                    getDate: (q) => q.created_at,
                }))
            ),
        [filtered, range, granularity]
    )

    // Value by the date it was sent / accepted, within this period and these filters
    const valueSeries = useMemo(() => {
        const scoped = data.quotes.filter(
            (q) => (service === 'all' || serviceOf(q) === service) && (status === 'all' || q.status === status)
        )
        return buildSeries(range, granularity, [
            {
                key: 'quoted',
                items: scoped.filter((q) => q.quote_sent_at && q.quote_amount != null),
                getDate: (q) => q.quote_sent_at,
                value: (q) => Number(q.quote_amount),
            },
            {
                key: 'won',
                items: scoped.filter((q) => q.accepted_at && q.quote_amount != null),
                getDate: (q) => q.accepted_at,
                value: (q) => Number(q.quote_amount),
            },
        ])
    }, [data, range, granularity, service, status])

    const funnel = [
        { name: 'Requests', value: filtered.length },
        { name: 'Quote sent', value: m.sent.length },
        { name: 'Accepted', value: m.accepted.length },
    ]

    const statusDonut = QUOTE_STATUSES.map((s) => ({
        name: s.label,
        value: filtered.filter((q) => q.status === s.value).length,
        fill: s.color,
    }))

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
                <SelectFilter label="Service" value={service} onChange={setService} options={serviceOptions} />
                <SelectFilter
                    label="Status"
                    value={status}
                    onChange={setStatus}
                    options={[{ value: 'all', label: 'All statuses' }, ...QUOTE_STATUSES.map((s) => ({ value: s.value, label: s.label }))]}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
                <KpiCard label="Requests" value={filtered.length} />
                <KpiCard label="Quotes sent" value={m.sent.length} />
                <KpiCard label="Accepted" value={m.accepted.length} color={COLORS.emerald} />
                <KpiCard
                    label="Win rate"
                    value={m.sent.length ? `${Math.round((m.accepted.length / m.sent.length) * 100)}%` : '—'}
                    hint="Accepted of quotes sent"
                />
                <KpiCard label="Quoted value" value={formatPrice(m.quotedValue)} />
                <KpiCard label="Won value" value={formatPrice(m.wonValue)} color={COLORS.emerald} />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Requests over time" subtitle="Stacked by current status" className="lg:col-span-2">
                    <TimeBarChart
                        stacked
                        data={byStatus}
                        series={QUOTE_STATUSES.map((s) => ({ key: s.value, name: s.label, color: s.color }))}
                    />
                </ChartCard>

                <ChartCard title="Status" subtitle="Where requests stand today">
                    <DonutChart data={statusDonut} centerLabel="Requests" />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Quoted vs won value" subtitle="By the date sent / accepted" className="lg:col-span-2">
                    <TimeLineChart
                        data={valueSeries}
                        valueFormatter={(v) => formatPrice(v)}
                        yFormatter={(v) => `R${formatCompact(v)}`}
                        series={[
                            { key: 'quoted', name: 'Quoted', color: COLORS.sky },
                            { key: 'won', name: 'Won', color: COLORS.emerald },
                        ]}
                    />
                </ChartCard>

                <ChartCard title="Conversion funnel" subtitle="From request to accepted quote">
                    <HBarChart data={funnel} />
                </ChartCard>
            </div>

            <ChartCard title="Requests by service" subtitle="Top 8 in this selection">
                <HBarChart data={countBy(filtered, serviceOf, { limit: 8 })} />
            </ChartCard>
        </div>
    )
}