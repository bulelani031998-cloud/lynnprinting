import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

export default function Spotlight({ className }) {
    return (
        <>
            <motion.div
                aria-hidden
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.6, ease: 'easeOut' }}
                className={cn(
                    'pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-brand/25 blur-[130px]',
                    className
                )}
            />
            <div
                aria-hidden
                className="pointer-events-none absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-accent/10 blur-[110px] animate-float"
            />
        </>
    )
}