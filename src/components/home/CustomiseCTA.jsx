import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'

const steps = [
    { n: '01', title: 'Upload your artwork', text: 'Add your logo or design.' },
    { n: '02', title: 'Position it', text: 'Place it on the product exactly where you want it.' },
    { n: '03', title: 'Approve the proof', text: 'We send a digital proof before production starts.' },
]

export default function CustomiseCTA() {
    return (
        <section className="bg-ink px-6 py-28">
            <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-2">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7 }}
                >
          <span className="mb-3 inline-block rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium uppercase tracking-widest text-brand-light">
            Customise
          </span>
                    <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                        Have your own logo or design?
                    </h2>
                    <p className="mt-4 text-lg text-muted">
                        Upload your artwork, position it on the product and send it straight through to our
                        team for a proof.
                    </p>

                    <ul className="mt-10 space-y-6">
                        {steps.map((s) => (
                            <li key={s.n} className="flex gap-5">
                                <span className="font-display text-2xl font-bold text-brand/70">{s.n}</span>
                                <div>
                                    <h3 className="font-semibold text-white">{s.title}</h3>
                                    <p className="text-sm text-muted">{s.text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <Button as={Link} to="/customise" className="mt-10">
                        Start customising
                    </Button>
                </motion.div>

                {/* Visual mock-up */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7 }}
                    className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center"
                >
                    <div aria-hidden className="absolute inset-0 rounded-full bg-brand/20 blur-[90px]" />
                    <div className="relative flex h-full w-full items-center justify-center rounded-[2.5rem] border border-line bg-surface/80 backdrop-blur">
                        <Icon name="shirt" size={260} className="animate-float text-white/10" />
                        <div className="absolute flex h-24 w-24 -translate-y-4 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-light/70 text-brand-light">
                            <Icon name="upload" size={22} />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Your logo</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    )
}