import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

export default function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className={cn(
                'max-w-2xl',
                align === 'center' ? 'mx-auto text-center' : 'text-left',
                className
            )}
        >
            {eyebrow && (
                <span className="mb-3 inline-block rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium uppercase tracking-widest text-brand-light">
          {eyebrow}
        </span>
            )}
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">{title}</h2>
            {subtitle && <p className="mt-4 text-base text-muted sm:text-lg">{subtitle}</p>}
        </motion.div>
    )
}