import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { countBy, inRange } from '@/lib/analytics'
import { ChartCard, KpiCard, SelectFilter } from './ui'
import { DonutChart, HBarChart, TimeBarChart } from './charts'
import { COLORS } from './theme'

export default function CatalogueDashboard({ data, range }) {
    const [category, setCategory] = useState('all')

    const options = [
        { value: 'all', label: 'All categories' },
        ...data.categories.map((c) => ({ value: c.id, label: c.name })),
        { value: 'none', label: 'No category' },
    ]

    const products = useMemo(
        () =>
            data.products.filter((p) =>
                category === 'all' ? true : category === 'none' ? !p.category_id : p.category_id === category
            ),
        [data, category]
    )

    const active = products.filter((p) => p.is_active)
    const withPrice = active.filter((p) => p.price !== null)
    const onRequest = active.filter((p) => p.price === null)

    const perCategory = useMemo(() => {
        const rows = data.categories.map((c) => ({
            label: c.name,
            products: data.products.filter((p) => p.category_id === c.id).length,
        }))
        const none = data.products.filter((p) => !p.category_id).length
        return none ? [...rows, { label: 'No category', products: none }] : rows
    }, [data])

    const portfolioRows = useMemo(
        () =>
            Object.entries(
                data.portfolio.reduce((acc, item) => {
                    const key = item.category || 'Other'
                    acc[key] = (acc[key] || 0) + 1
                    return acc
                }, {})
            ).map(([label, photos]) => ({ label, photos })),
        [data]
    )

    // Demand: quote requests and ordered units per product, in the selected period
    const demand = useMemo(() => {
        const names = new Set(products.map((p) => p.name))
        const map = new Map()
        const bump = (name, key, amount) => {
            if (!names.has(name)) return
            const row = map.get(name) ?? { name, quotes: 0, orders: 0 }
            row[key] += amount
            map.set(name, row)
        }

        data.quotes.filter((q) => inRange(q.created_at, range)).forEach((q) => q.products?.name && bump(q.products.name, 'quotes', 1))
        data.orders
            .filter((o) => inRange(o.created_at, range))
            .forEach((o) => o.order_items.forEach((i) => bump(i.product_name, 'orders', i.quantity)))

        return [...map.values()].sort((a, b) => b.quotes + b.orders - (a.quotes + a.orders)).slice(0, 8)
    }, [data, products, range])

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
                <SelectFilter label="Category" value={category} onChange={setCategory} options={options} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <KpiCard label="Active products" value={active.length} />
                <KpiCard label="Hidden" value={products.length - active.length} />
                <KpiCard label="With a price" value={withPrice.length} color={COLORS.emerald} />
                <KpiCard label="Price on request" value={onRequest.length} />
                <KpiCard label="Portfolio photos" value={data.portfolio.length} to="/admin/portfolio" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Priced vs on request" subtitle="Active products in this selection">
                    <DonutChart
                        centerLabel="Products"
                        data={[
                            { name: 'Has a price', value: withPrice.length, fill: COLORS.emerald },
                            { name: 'Price on request', value: onRequest.length, fill: COLORS.brandLight },
                        ]}
                    />
                </ChartCard>

                <ChartCard title="Products per category" className="lg:col-span-2">
                    <TimeBarChart data={perCategory} series={[{ key: 'products', name: 'Products', color: COLORS.brandLight }]} />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard title="Most requested products" subtitle="Quote requests and units ordered, in the selected period" className="lg:col-span-2">
                    <HBarChart
                        data={demand}
                        series={[
                            { key: 'quotes', name: 'Quote requests', color: COLORS.brandLight },
                            { key: 'orders', name: 'Units ordered', color: COLORS.sky },
                        ]}
                    />
                </ChartCard>

                <ChartCard
                    title="Needs a price"
                    subtitle="Active products without a price"
                    action={
                        <Link to="/admin/products" className="text-xs font-semibold text-brand-light hover:underline">
                            Set prices →
                        </Link>
                    }
                >
                    {onRequest.length === 0 ? (
                        <p className="py-10 text-center text-sm text-muted">Every active product has a price.</p>
                    ) : (
                        <ul className="space-y-2">
                            {onRequest.slice(0, 8).map((p) => (
                                <li key={p.id} className="truncate rounded-xl bg-white/5 px-3 py-2 text-sm text-white">
                                    {p.name}
                                </li>
                            ))}
                            {onRequest.length > 8 && <li className="px-1 text-xs text-muted">+ {onRequest.length - 8} more</li>}
                        </ul>
                    )}
                </ChartCard>
            </div>

            <ChartCard title="Portfolio photos by category">
                <TimeBarChart data={portfolioRows} series={[{ key: 'photos', name: 'Photos', color: COLORS.white }]} height={240} />
            </ChartCard>
        </div>
    )
}