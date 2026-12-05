import { cn } from '@/lib/utils'

export default function Button({
                                   as: Comp = 'button',
                                   variant = 'primary',
                                   className,
                                   children,
                                   ...props
                               }) {
    const base =
        'relative inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all duration-300 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-light cursor-pointer'

    const variants = {
        primary:
            'text-white bg-[linear-gradient(110deg,var(--color-brand-dark),var(--color-brand),var(--color-brand-dark))] [background-size:200%_100%] animate-shimmer shadow-[0_0_30px_-8px_var(--color-brand)] hover:shadow-[0_0_45px_-6px_var(--color-brand)] hover:-translate-y-0.5',
        ghost:
            'text-white border border-line bg-surface/60 backdrop-blur hover:border-brand hover:bg-surface-2 hover:-translate-y-0.5',
    }

    return (
        <Comp className={cn(base, variants[variant], className)} {...props}>
            {children}
        </Comp>
    )
}