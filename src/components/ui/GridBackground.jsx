import { cn } from '@/lib/utils'

export default function GridBackground({ children, className }) {
    return (
        <div className={cn('relative w-full overflow-hidden bg-ink', className)}>
            {/* the grid lines */}
            <div
                aria-hidden
                className="absolute inset-0 [background-image:linear-gradient(to_right,#ffffff0f_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0f_1px,transparent_1px)] [background-size:48px_48px]"
            />
            {/* fades the grid out toward the edges */}
            <div
                aria-hidden
                className="absolute inset-0 bg-ink [mask-image:radial-gradient(ellipse_at_center,transparent_15%,black_75%)]"
            />
            <div className="relative z-10">{children}</div>
        </div>
    )
}