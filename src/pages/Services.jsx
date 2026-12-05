import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { ProductPlaceholder } from '@/components/shop/ProductCard'
import ProcessSteps from '@/components/sections/ProcessSteps'
import QuoteBanner from '@/components/home/QuoteBanner'
import { services } from '@/data/services'
import { cn } from '@/lib/utils'

function ServiceImage({ slug, name }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <ProductPlaceholder iconSize={120} />
  return (
      <img
          src={`/products/${slug}.jpeg`}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
  )
}

export default function Services() {
  return (
      <PageHeader
          eyebrow="What we do"
          title="Our services"
          subtitle="Embroidery, DTF, sublimation, signage, corporate gifts and more."
      >
        {/* Jump links */}
        <div className="bg-ink px-6 pb-4">
          <nav className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2">
            {services.map((s) => (
                <a
                    key={s.slug}
                    href={`#${s.slug}`}
                    className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-brand/60 hover:text-white"
                >
                  {s.name}
                </a>
            ))}
          </nav>
        </div>

        <section className="bg-ink px-6 py-20">
          <div className="mx-auto max-w-6xl space-y-28">
            {services.map((s, i) => (
                <motion.article
                    key={s.slug}
                    id={s.slug}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.7 }}
                    className="grid scroll-mt-32 items-center gap-10 lg:grid-cols-2 lg:gap-16"
                >
                  <div
                      className={cn(
                          'group aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-surface-2',
                          i % 2 === 1 && 'lg:order-2'
                      )}
                  >
                    <ServiceImage slug={s.slug} name={s.name} />
                  </div>

                  <div>
                    <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
                    <Icon name={s.icon} size={24} />
                  </span>
                      <span className="font-display text-sm font-semibold tracking-widest text-brand-light">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                    </div>

                    <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">{s.name}</h2>
                    <p className="mt-4 text-lg leading-relaxed text-muted">{s.text}</p>

                    <h3 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted">Great for</h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {s.uses.map((u) => (
                          <li key={u} className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm text-white">
                            {u}
                          </li>
                      ))}
                    </ul>

                    <div className="mt-10 flex flex-wrap gap-4">
                      <Button as={Link} to={`/quote?service=${encodeURIComponent(s.name)}`}>
                        Request a quote
                      </Button>
                      <Button as={Link} to={`/shop/${s.slug}`} variant="ghost">
                        View details
                      </Button>
                    </div>
                  </div>
                </motion.article>
            ))}
          </div>
        </section>

        <ProcessSteps />

        <div className="bg-ink pt-24">
          <QuoteBanner />
        </div>
      </PageHeader>
  )
}