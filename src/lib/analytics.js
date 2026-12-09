const DAY = 86400000

export const RANGE_OPTIONS = [
    { id: '7d', label: '7 days', days: 7 },
    { id: '30d', label: '30 days', days: 30 },
    { id: '90d', label: '90 days', days: 90 },
    { id: '12m', label: '12 months', days: 365 },
    { id: 'all', label: 'All time', days: null },
    { id: 'custom', label: 'Custom', days: null },
]

export const GRANULARITY_OPTIONS = [
    { value: 'auto', label: 'Auto' },
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
]

export const startOfDay = (d) => {
    const x = new Date(d)
    x.setHours(0, 0, 0, 0)
    return x
}

export const endOfDay = (d) => {
    const x = new Date(d)
    x.setHours(23, 59, 59, 999)
    return x
}

function finish(start, end) {
    return { start, end, days: Math.max(1, Math.round((end - start) / DAY)) }
}

const parseLocalDate = (s) => (s ? new Date(`${s}T00:00:00`) : null)

export function getRange(rangeId, custom, earliest) {
    const today = new Date()
    const end = endOfDay(today)

    if (rangeId === 'custom') {
        const from = parseLocalDate(custom?.from)
        const to = parseLocalDate(custom?.to)
        if (from && to && !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && from <= to) {
            return finish(startOfDay(from), endOfDay(to))
        }
        rangeId = '30d'
    }

    let start
    if (rangeId === 'all') {
        start = earliest ? startOfDay(earliest) : startOfDay(new Date(today.getTime() - 29 * DAY))
    } else {
        const days = RANGE_OPTIONS.find((r) => r.id === rangeId)?.days ?? 30
        start = startOfDay(new Date(today.getTime() - (days - 1) * DAY))
    }

    return finish(start, end)
}

// The period immediately before this one, same length (for "vs previous period")
export function previousRange(range) {
    const length = range.end.getTime() - range.start.getTime() + 1
    const end = new Date(range.start.getTime() - 1)
    const start = new Date(end.getTime() - length + 1)
    return finish(start, end)
}

const SIZE = { day: 1, week: 7, month: 30 }

export function effectiveGranularity(range, chosen) {
    let g =
        !chosen || chosen === 'auto'
            ? range.days <= 31
                ? 'day'
                : range.days <= 180
                    ? 'week'
                    : 'month'
            : chosen

    // Never draw more than about 120 points
    while (range.days / SIZE[g] > 120) g = g === 'day' ? 'week' : 'month'
    return g
}

function bucketStart(date, g) {
    const d = startOfDay(date)
    if (g === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // Monday
    if (g === 'month') d.setDate(1)
    return d
}

const keyOf = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function nextBucket(d, g) {
    const n = new Date(d)
    if (g === 'day') n.setDate(n.getDate() + 1)
    else if (g === 'week') n.setDate(n.getDate() + 7)
    else n.setMonth(n.getMonth() + 1)
    return n
}

function labelOf(d, g) {
    return g === 'month'
        ? d.toLocaleDateString('en-ZA', { month: 'short', year: '2-digit' })
        : d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })
}

export function buildBuckets(range, g) {
    const out = []
    let cursor = bucketStart(range.start, g)
    while (cursor <= range.end && out.length < 400) {
        out.push({ key: keyOf(cursor), label: labelOf(cursor, g) })
        cursor = nextBucket(cursor, g)
    }
    return out
}

/**
 * Turns lists of records into chart rows.
 * defs = [{ key, items, getDate: item => iso string, value?: item => number }]
 * Returns [{ label, [key]: total, ... }] with zeros filled in.
 */
export function buildSeries(range, g, defs) {
    const buckets = buildBuckets(range, g)
    const index = new Map(buckets.map((b, i) => [b.key, i]))
    const rows = buckets.map((b) => ({
        label: b.label,
        ...Object.fromEntries(defs.map((d) => [d.key, 0])),
    }))

    for (const def of defs) {
        for (const item of def.items) {
            const raw = def.getDate(item)
            if (!raw) continue
            const when = new Date(raw)
            if (when < range.start || when > range.end) continue
            const i = index.get(keyOf(bucketStart(when, g)))
            if (i === undefined) continue
            rows[i][def.key] += def.value ? def.value(item) : 1
        }
    }

    return rows
}

export const inRange = (raw, range) => {
    if (!raw) return false
    const t = new Date(raw).getTime()
    return t >= range.start.getTime() && t <= range.end.getTime()
}

export function countBy(items, getKey, { limit = 8, value = () => 1 } = {}) {
    const map = new Map()
    for (const item of items) {
        const key = getKey(item) || 'Not specified'
        map.set(key, (map.get(key) || 0) + value(item))
    }
    return [...map.entries()]
        .map(([name, v]) => ({ name, value: v }))
        .sort((a, b) => b.value - a.value)
        .slice(0, limit)
}

export const sum = (items, get) => items.reduce((total, item) => total + (get(item) || 0), 0)

export const pctChange = (current, previous) =>
    previous === 0 ? (current === 0 ? 0 : null) : ((current - previous) / previous) * 100

export function formatCompact(n) {
    const abs = Math.abs(n)
    if (abs >= 1e6) return `${(n / 1e6).toFixed(1).replace('.0', '')}M`
    if (abs >= 1e3) return `${(n / 1e3).toFixed(1).replace('.0', '')}k`
    return String(Math.round(n))
}

export function timeAgo(iso) {
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
    const steps = [
        ['year', 31536000],
        ['month', 2592000],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ]
    for (const [unit, secs] of steps) {
        if (Math.abs(seconds) >= secs) return rtf.format(Math.round(seconds / secs), unit)
    }
    return 'just now'
}