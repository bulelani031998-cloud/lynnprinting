import { Link } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { motion } from 'motion/react'
import { RANGE_OPTIONS } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { COLORS } from './theme'

export function Segmented({ id, options, value, onChange }) {
    return (
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    onClick={() => onChange(o.value)}
                    className={cn(
                        'relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
                        value === o.value ? 'text-white' : 'text-muted hover:text-white'
                    )}
                >
                    {value === o.value && (
                        <motion.span
                            layoutId={`seg-${id}`}
                            className="absolute inset-0 rounded-full bg-brand"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                    )}
                    <span className="relative z-10">{o.label}</span>
                </button>
            ))}
        </div>
    )
}

const dateInput =
    'rounded-full border border-line bg-surface px-4 py-1.5 text-xs text-white [color-scheme:dark] focus:border-brand focus:outline-none'

export function RangeFilter({ rangeId, custom, onChange }) {
    return (
        <div className="flex flex-wrap items-center gap-3">
            <Segmented
                id="range"
                options={RANGE_OPTIONS.map((r) => ({ value: r.id, label: r.label }))}
                value={rangeId}
                onChange={(v) => onChange(v, custom)}
            />
            {rangeId === 'custom' && (
                <div className="flex items-center gap-2 text-xs text-muted">
                    <input
                        type="date"
                        className={dateInput}
                        value={custom.from}
                        max={custom.to || undefined}
                        onChange={(e) => onChange('custom', { ...custom, from: e.target.value })}
                    />
                    to
                    <input
                        type="date"
                        className={dateInput}
                        value={custom.to}
                        min={custom.from || undefined}
                        onChange={(e) => onChange('custom', { ...custom, to: e.target.value })}
                    />
                </div>
            )}
        </div>
    )
}

export function SelectFilter({ label, value, onChange, options }) {
    return (
        <label className="flex items-center gap-2 text-xs text-muted">
            {label}
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="cursor-pointer rounded-full border border-line bg-surface px-4 py-1.5 text-xs text-white focus:border-brand focus:outline-none"
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
        </label>
    )
}

export function ChartCard({ title, subtitle, children, className, action }) {
    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={cn('rounded-3xl border border-line bg-surface p-6', className)}
        >
            <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                    <h3 className="font-semibold text-white">{title}</h3>
                    {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
                </div>
                {action}
            </div>
            {children}
        </motion.section>
    )
}

function Delta({ value }) {
    if (value === null) return <span className="text-xs text-muted">No earlier data</span>
    const flat = value === 0
    const up = value > 0
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-xs font-semibold',
                flat ? 'text-muted' : up ? 'text-emerald-300' : 'text-brand-light'
            )}
        >
      {flat ? '→' : up ? '▲' : '▼'} {Math.abs(Math.round(value))}%
      <span className="font-normal text-muted">vs previous period</span>
    </span>
    )
}

// delta: undefined = hide, null = no earlier data, number = % change
export function KpiCard({ label, value, delta, hint, spark, to, color = COLORS.brandLight }) {
    const body = (
        <>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-white">{value}</p>
            <div className="mt-1 min-h-5">
                {delta !== undefined ? <Delta value={delta} /> : hint && <span className="text-xs text-muted">{hint}</span>}
            </div>
            {delta !== undefined && hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
            {spark && spark.length > 1 && (
                <div className="mt-3 h-10">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={spark.map((v) => ({ v }))} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                            <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.15} dot={false} isAnimationActive={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </>
    )

    const cls = 'block rounded-3xl border border-line bg-surface p-5'

    return (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            {to ? (
                <Link to={to} className={cn(cls, 'transition-colors hover:border-brand/60')}>
                    {body}
                </Link>
            ) : (
                <div className={cls}>{body}</div>
            )}
        </motion.div>
    )
}