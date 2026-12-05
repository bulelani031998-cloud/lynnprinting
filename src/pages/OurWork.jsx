import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { optimizeUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

function Lightbox({ items, index, onClose, onIndex }) {
  const item = items[index]

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [index, items.length, onClose, onIndex])

  return (
      <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={onClose}
      >
        <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-5 top-5 cursor-pointer rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-brand"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {items.length > 1 && (
            <>
              <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onIndex((index - 1 + items.length) % items.length)
                  }}
                  aria-label="Previous"
                  className="absolute left-4 cursor-pointer rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-brand"
              >
                ←
              </button>
              <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onIndex((index + 1) % items.length)
                  }}
                  aria-label="Next"
                  className="absolute right-4 cursor-pointer rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-brand"
              >
                →
              </button>
            </>
        )}

        <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
          <img
              src={optimizeUrl(item.image_url, { width: 1600 })}
              alt={item.title}
              className="max-h-[80vh] rounded-2xl object-contain"
          />
          <figcaption className="mt-4 text-center">
            <p className="font-semibold text-white">{item.title}</p>
            {item.category && <p className="text-sm text-muted">{item.category}</p>}
          </figcaption>
        </figure>
      </motion.div>
  )
}

export default function OurWork() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('All')
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    let active = true
    supabase
        .from('portfolio_items')
        .select('*')
        .order('sort_order', { ascending: false })
        .order('created_at', { ascending: false })
        .then(({ data, error }) => {
          if (!active) return
          if (error) setError(error.message)
          else setItems(data)
          setLoading(false)
        })
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(
      () => ['All', ...new Set(items.map((i) => i.category).filter(Boolean))],
      [items]
  )

  const filtered = useMemo(
      () => (filter === 'All' ? items : items.filter((i) => i.category === filter)),
      [items, filter]
  )

  return (
      <PageHeader
          eyebrow="Portfolio"
          title="Our work"
          subtitle="A look at the garments, prints and branding we have produced."
      >
        <section className="bg-ink px-6 py-16">
          <div className="mx-auto max-w-7xl">
            {categories.length > 2 && (
                <div className="mb-12 flex flex-wrap justify-center gap-2">
                  {categories.map((c) => (
                      <button
                          key={c}
                          onClick={() => setFilter(c)}
                          className={cn(
                              'cursor-pointer rounded-full border px-5 py-2 text-sm font-medium transition-colors',
                              filter === c
                                  ? 'border-brand bg-brand text-white'
                                  : 'border-line text-muted hover:border-brand/50 hover:text-white'
                          )}
                      >
                        {c}
                      </button>
                  ))}
                </div>
            )}

            {error && (
                <p className="rounded-2xl border border-brand/40 bg-brand/10 p-4 text-brand-light">
                  Could not load the portfolio: {error}
                </p>
            )}

            {loading ? (
                <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
                  {[260, 340, 300, 380, 280, 320].map((h, i) => (
                      <div key={i} style={{ height: h }} className="mb-4 animate-pulse break-inside-avoid rounded-2xl bg-surface" />
                  ))}
                </div>
            ) : filtered.length === 0 && !error ? (
                <div className="rounded-3xl border border-dashed border-line py-20 text-center">
                  <p className="text-lg text-white">Our portfolio is being updated.</p>
                  <p className="mt-2 text-muted">In the meantime, tell us about your project and we will quote you.</p>
                  <Button as={Link} to="/quote" className="mt-8">
                    Request a quote
                  </Button>
                </div>
            ) : (
                <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
                  {filtered.map((item, i) => (
                      <motion.button
                          key={item.id}
                          type="button"
                          initial={{ opacity: 0, y: 24 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, margin: '-40px' }}
                          transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
                          onClick={() => setLightbox(i)}
                          className="group relative mb-4 block w-full cursor-zoom-in break-inside-avoid overflow-hidden rounded-2xl border border-line bg-surface"
                      >
                        <img
                            src={optimizeUrl(item.image_url, { width: 700 })}
                            alt={item.title}
                            loading="lazy"
                            className="w-full transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/80 via-transparent to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <div className="text-left">
                            <p className="font-semibold text-white">{item.title}</p>
                            {item.category && <p className="text-xs text-brand-light">{item.category}</p>}
                          </div>
                        </div>
                      </motion.button>
                  ))}
                </div>
            )}
          </div>
        </section>

        <AnimatePresence>
          {lightbox !== null && filtered[lightbox] && (
              <Lightbox
                  items={filtered}
                  index={lightbox}
                  onClose={() => setLightbox(null)}
                  onIndex={setLightbox}
              />
          )}
        </AnimatePresence>
      </PageHeader>
  )
}