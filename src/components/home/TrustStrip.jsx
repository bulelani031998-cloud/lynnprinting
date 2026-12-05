import { motion } from 'motion/react'
import Icon from '@/components/ui/Icon'

const items = [
    { icon: 'factory', title: 'In-house branding', text: 'Embroidery, DTF, sublimation and large-format print.' },
    { icon: 'shield', title: 'Artwork approval', text: 'You approve a digital proof before production starts.' },
    { icon: 'truck', title: 'Collection or delivery', text: 'Collect from us or get nationwide delivery.' },
    { icon: 'users', title: 'Bulk & corporate', text: 'Schools, teams, events and corporate orders welcome.' },
]

export default function TrustStrip() {
    return (
        <section className="border-y border-line bg-surface/40 px-6 py-14">
            <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((it, i) => (
                    <motion.div
                        key={it.title}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: i * 0.1 }}
                        className="flex gap-4"
                    >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-brand-light">
              <Icon name={it.icon} size={22} />
            </span>
                        <div>
                            <h3 className="text-base font-semibold text-white">{it.title}</h3>
                            <p className="mt-1 text-sm leading-relaxed text-muted">{it.text}</p>
                        </div>
                    </motion.div>
                ))}
            </div>
        </section>
    )
}