import { cn } from '@/lib/utils'

export default function Marquee({ children, className }) {
    return (
        <div
            className={cn(
                'group relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]',
                className
            )}
        >
            <div className="flex w-max animate-marquee gap-6 group-hover:[animation-play-state:paused]">
                {children}
                {children}
            </div>
        </div>
    )
}