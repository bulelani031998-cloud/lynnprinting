import { motion } from 'motion/react'
import SectionHeading from '@/components/ui/SectionHeading'
import Icon from '@/components/ui/Icon'

const steps = [
    {
        icon: 'upload',
        title: 'Tell us what you need',
        text: 'Send a quote request and upload your logo or design.',
    },
    {
        icon: 'shield',
        title: 'Approve your proof',
        text: 'We send you a digital proof. Nothing goes into production until you approve it.',
    },
    {
        icon: 'factory',
        title: 'Made in-house',
        text: 'Embroidery, DTF, sublimation and large-format printing, produced by our own team.',
    },
    {
        icon: 'truck',
        title: 'Collect or delivered',
        text: 'Collect your order from us, or have it delivered across South Africa.',
    },
]

export default function ProcessSteps() {
    return (
        <section className="border-y border-line bg-surface/30 px-6 py-24">
            <SectionHeading
                eyebrow="How it works"
                title="From idea to delivery"
                subtitle="A simple process, with your approval at the important step."
            />
            <ol className="mx-auto mt-16 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((s, i) => (
                    <motion.li
                        key={s.title}
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-60px' }}
                        transition={{ duration: 0.5, delay: i * 0.1 }}
                        className="relative overflow-hidden rounded-3xl border border-line bg-surface p-7"
                    >
            <span className="absolute right-5 top-3 font-display text-6xl font-bold text-white/5">
              {String(i + 1).padStart(2, '0')}
            </span>
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
              <Icon name={s.icon} size={22} />
            </span>
                        <h3 className="mt-6 text-lg font-semibold text-white">{s.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                    </motion.li>
                ))}
            </ol>
        </section>
    )
}