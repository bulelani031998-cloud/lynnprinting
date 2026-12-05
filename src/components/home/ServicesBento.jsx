import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import SectionHeading from '@/components/ui/SectionHeading'
import Icon from '@/components/ui/Icon'
import { services } from '@/data/services'
import { cn } from '@/lib/utils'

// How wide each card is on large screens (3-column grid)
const spans = [
    'lg:col-span-2', // Embroidery
    '',              // DTF
    '',              // Sublimation
    'lg:col-span-2', // Signage
    '',              // Corporate gifts
    '',              // CMT
    '',              // T-shirts
]

function ServiceCard({ service, index, className }) {
    const handleMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`)
        e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: (index % 3) * 0.1 }}
            onMouseMove={handleMove}
            className={cn(
                'group relative overflow-hidden rounded-3xl border border-line bg-surface p-8 transition-colors duration-300 hover:border-brand/60',
                className
            )}
        >
            {/* mouse-following glow */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                    background:
                        'radial-gradient(420px circle at var(--x) var(--y), color-mix(in srgb, var(--color-brand) 22%, transparent), transparent 60%)',
                }}
            />

            <div className="relative z-10 flex h-full flex-col">
        <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
          <Icon name={service.icon} size={24} />
        </span>

                <h3 className="text-xl font-semibold text-white">{service.name}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{service.text}</p>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                    <Link
                        to={`/shop?category=${service.category}`}
                        className="text-white transition-colors hover:text-brand-light"
                    >
                        View products
                    </Link>
                    <Link
                        to={`/quote?service=${encodeURIComponent(service.name)}`}
                        className="inline-flex items-center gap-1.5 text-brand-light transition-all hover:gap-2.5"
                    >
                        Request quote <Icon name="arrow" size={16} />
                    </Link>
                </div>
            </div>
        </motion.div>
    )
}

export default function ServicesBento() {
    return (
        <section className="bg-ink px-6 py-28">
            <SectionHeading
                eyebrow="What we do"
                title="Everything your brand needs"
                subtitle="From a single embroidered cap to a full corporate uniform rollout."
            />
            <div className="mx-auto mt-16 grid max-w-6xl gap-5 md:grid-cols-2 lg:grid-cols-3">
                {services.map((s, i) => (
                    <ServiceCard key={s.name} service={s} index={i} className={spans[i]} />
                ))}
            </div>
        </section>
    )
}