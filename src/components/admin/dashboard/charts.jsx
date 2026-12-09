import { useId } from 'react'
import {
    Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
    Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { AXIS, COLORS } from './theme'

export function ChartTooltip({ active, payload, label, valueFormatter = (v) => v }) {
    if (!active || !payload?.length) return null

    return (
        <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-xl">
            {label && <p className="mb-1 font-semibold text-white">{label}</p>}
            {payload.map((p, i) => (
                <p key={`${p.dataKey ?? p.name}-${i}`} className="flex items-center gap-2 text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
                    {p.name}: <span className="text-white">{valueFormatter(p.value, p)}</span>
                </p>
            ))}
        </div>
    )
}

export function ChartEmpty({ text = 'No data for this selection.' }) {
    return <div className="flex h-40 items-center justify-center text-sm text-muted">{text}</div>
}

const legend = (
    <Legend
        iconType="circle"
        wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
        formatter={(value) => <span style={{ color: COLORS.muted }}>{value}</span>}
    />
)

const hasData = (data, series) => data.some((row) => series.some((s) => row[s.key] > 0))

export function TimeAreaChart({ data, series, height = 280, valueFormatter, yFormatter }) {
    const uid = useId().replace(/:/g, '')
    if (!hasData(data, series)) return <ChartEmpty />

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                    {series.map((s) => (
                        <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={s.color} stopOpacity={0.45} />
                            <stop offset="95%" stopColor={s.color} stopOpacity={0} />
                        </linearGradient>
                    ))}
                </defs>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} allowDecimals={false} tickFormatter={yFormatter} width={52} />
                <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} cursor={{ stroke: COLORS.grid }} />
                {series.map((s) => (
                    <Area
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.name}
                        stroke={s.color}
                        strokeWidth={2}
                        fill={`url(#${uid}-${s.key})`}
                    />
                ))}
                {series.length > 1 && legend}
            </AreaChart>
        </ResponsiveContainer>
    )
}

export function TimeBarChart({ data, series, stacked = false, height = 280, valueFormatter, yFormatter }) {
    if (!hasData(data, series)) return <ChartEmpty />

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" {...AXIS} minTickGap={16} />
                <YAxis {...AXIS} allowDecimals={false} tickFormatter={yFormatter} width={52} />
                <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} cursor={{ fill: '#ffffff0d' }} />
                {series.map((s) => (
                    <Bar
                        key={s.key}
                        dataKey={s.key}
                        name={s.name}
                        fill={s.color}
                        stackId={stacked ? 'stack' : undefined}
                        radius={stacked ? 0 : [4, 4, 0, 0]}
                        maxBarSize={32}
                    />
                ))}
                {series.length > 1 && legend}
            </BarChart>
        </ResponsiveContainer>
    )
}

export function TimeLineChart({ data, series, height = 280, valueFormatter, yFormatter }) {
    if (!hasData(data, series)) return <ChartEmpty />

    return (
        <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} tickFormatter={yFormatter} width={52} />
                <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} cursor={{ stroke: COLORS.grid }} />
                {series.map((s) => (
                    <Line
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.name}
                        stroke={s.color}
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5 }}
                    />
                ))}
                {series.length > 1 && legend}
            </LineChart>
        </ResponsiveContainer>
    )
}

// data: [{ name, value, fill }]
export function DonutChart({ data, valueFormatter = (v) => v, centerLabel = 'Total', centerValue }) {
    const visible = data.filter((d) => d.value > 0)
    const total = visible.reduce((s, d) => s + d.value, 0)
    if (!total) return <ChartEmpty />

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={visible} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={2} stroke="none">
                            {visible.map((d) => (
                                <Cell key={d.name} fill={d.fill} />
                            ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} />
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-2xl font-bold text-white">{centerValue ?? total}</span>
                    <span className="text-[11px] uppercase tracking-widest text-muted">{centerLabel}</span>
                </div>
            </div>

            <ul className="w-full space-y-2 text-sm">
                {visible.map((d) => (
                    <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.fill }} />
                {d.name}
            </span>
                        <span className="text-white">
              {valueFormatter(d.value)} <span className="text-muted">({Math.round((d.value / total) * 100)}%)</span>
            </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

// data: [{ name, value }] or [{ name, a, b }] with series
export function HBarChart({
                              data,
                              series = [{ key: 'value', name: 'Count', color: COLORS.brandLight }],
                              valueFormatter,
                          }) {
    if (!data.length || !data.some((row) => series.some((s) => row[s.key] > 0))) return <ChartEmpty />

    const height = Math.max(160, data.length * (series.length > 1 ? 52 : 38) + 32)

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" {...AXIS} allowDecimals={false} />
                <YAxis
                    type="category"
                    dataKey="name"
                    {...AXIS}
                    width={150}
                    tick={{ fill: '#e5e5e5', fontSize: 12 }}
                    tickFormatter={(v) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)}
                />
                <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} cursor={{ fill: '#ffffff0d' }} />
                {series.map((s) => (
                    <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[0, 6, 6, 0]} barSize={series.length > 1 ? 14 : 18} />
                ))}
                {series.length > 1 && legend}
            </BarChart>
        </ResponsiveContainer>
    )
}