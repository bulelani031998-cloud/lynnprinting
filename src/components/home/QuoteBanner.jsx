import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import Button from '@/components/ui/Button'

export default function QuoteBanner() {
    return (
        <section className="bg-ink px-6 pb-28">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
                className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-brand/30 bg-gradient-to-br from-brand-dark/60 via-surface to-surface px-8 py-16 text-center sm:px-16"
            >
                <div aria-hidden className="absolute -top-24 left-1/2 h-64 w-[34rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[100px]" />
                <div className="relative">
                    <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                        Ready to brand your business?
                    </h2>
                    <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
                        Schools, teams, events and corporate orders welcome. Tell us what you need and we will
                        come back with a quote.
                    </p>
                    <Button as={Link} to="/quote" className="mt-10">
                        Request a quote
                    </Button>
                </div>
            </motion.div>
        </section>
    )
}