export const ORDER_STATUSES = [
    { value: 'pending', label: 'Received', badge: 'bg-brand/20 text-brand-light ring-brand/40' },
    { value: 'proof_sent', label: 'Proof sent', badge: 'bg-amber-500/15 text-amber-300 ring-amber-500/30' },
    { value: 'approved', label: 'Approved', badge: 'bg-sky-500/15 text-sky-300 ring-sky-500/30' },
    { value: 'in_production', label: 'In production', badge: 'bg-violet-500/15 text-violet-300 ring-violet-500/30' },
    { value: 'ready', label: 'Ready', badge: 'bg-teal-500/15 text-teal-300 ring-teal-500/30' },
    { value: 'delivered', label: 'Delivered', badge: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' },
    { value: 'cancelled', label: 'Cancelled', badge: 'bg-white/10 text-muted ring-white/10' },
]

export const ORDER_STATUS_MAP = Object.fromEntries(ORDER_STATUSES.map((s) => [s.value, s]))

export const PROVINCES = [
    'Eastern Cape',
    'Free State',
    'Gauteng',
    'KwaZulu-Natal',
    'Limpopo',
    'Mpumalanga',
    'North West',
    'Northern Cape',
    'Western Cape',
]