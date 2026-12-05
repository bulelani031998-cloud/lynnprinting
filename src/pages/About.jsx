import { motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import Icon from '@/components/ui/Icon'
import ProcessSteps from '@/components/sections/ProcessSteps'
import ClientsMarquee from '@/components/home/ClientsMarquee'
import QuoteBanner from '@/components/home/QuoteBanner'

const promises = [
  'Branding done in-house',
  'You approve a digital proof before production',
  'Collect from us or nationwide delivery',
  'Bulk and corporate orders welcome',
]

const audiences = [
  { icon: 'users', title: 'Schools & universities', text: 'Uniforms, sportswear and branded items.' },
  { icon: 'factory', title: 'Corporates & businesses', text: 'Workwear, gifts and promotional products.' },
  { icon: 'shirt', title: 'Sports teams & academies', text: 'Team kits, jackets and supporter wear.' },
  { icon: 'shield', title: 'Government & organisations', text: 'Branded clothing and materials in bulk.' },
  { icon: 'sign', title: 'Events', text: 'Banners, signage, T-shirts and giveaways.' },
]

function Check() {
  return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-brand-light">
        <path d="m5 12 5 5L20 7" />
      </svg>
  )
}

export default function About() {
  return (
      <PageHeader
          eyebrow="About us"
          title="About LYNN"
          subtitle="Who we are and how we bring your brand to life."
      >
        <section className="bg-ink px-6 py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
            <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
            >
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Print. Brand. Embroider. Stand out.
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-muted">
                LYNN Printing & Embroidery puts your brand on clothing, signage and promotional products.
                From a single embroidered cap to a full uniform order, we take care of the proofing,
                the production and the delivery.
              </p>
              <p className="mt-4 leading-relaxed text-muted">
                We work with schools, businesses, sports teams, organisations and event organisers across
                South Africa.
              </p>
            </motion.div>

            <motion.ul
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
                className="space-y-4 rounded-3xl border border-line bg-surface p-8"
            >
              {promises.map((p) => (
                  <li key={p} className="flex items-center gap-4 text-white">
                    <Check />
                    {p}
                  </li>
              ))}
            </motion.ul>
          </div>
        </section>

        <section className="border-t border-line bg-ink px-6 py-24">
          <SectionHeading
              eyebrow="Who we work with"
              title="Branding for every kind of team"
          />
          <div className="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {audiences.map((a, i) => (
                <motion.div
                    key={a.title}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
                    className="rounded-3xl border border-line bg-surface p-7 transition-colors hover:border-brand/60"
                >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
                <Icon name={a.icon} size={22} />
              </span>
                  <h3 className="mt-5 text-lg font-semibold text-white">{a.title}</h3>
                  <p className="mt-2 text-sm text-muted">{a.text}</p>
                </motion.div>
            ))}
          </div>
        </section>

        <ProcessSteps />
        <ClientsMarquee />

        <div className="bg-ink pt-24">
          <QuoteBanner />
        </div>
      </PageHeader>
  )
}