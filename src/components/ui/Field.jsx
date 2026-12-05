import { cn } from '@/lib/utils'

export const inputClass =
    'w-full rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-white placeholder:text-muted/70 transition-colors [color-scheme:dark] focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand'

export default function Field({ label, error, required, hint, children, className }) {
    return (
        <label className={cn('block', className)}>
      <span className="mb-2 block text-sm font-medium text-white">
        {label}
          {required && <span className="text-brand-light"> *</span>}
      </span>
            {children}
            {hint && !error && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
            {error && <span className="mt-1.5 block text-xs text-brand-light">{error}</span>}
        </label>
    )
}