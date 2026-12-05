import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import ProductCard from '@/components/shop/ProductCard'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

function SkeletonGrid() {
    return (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-line bg-surface">
                    <div className="aspect-square animate-pulse bg-surface-2" />
                    <div className="space-y-3 p-5">
                        <div className="h-3 w-1/3 animate-pulse rounded bg-surface-2" />
                        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-2" />
                        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
                    </div>
                </div>
            ))}
        </div>
    )
}

export default function Shop() {
    const [searchParams, setSearchParams] = useSearchParams()
    const activeCategory = searchParams.get('category') || ''

    const [categories, setCategories] = useState([])
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [search, setSearch] = useState('')

    useEffect(() => {
        let active = true

        async function load() {
            const [cats, prods] = await Promise.all([
                supabase.from('categories').select('*').order('sort_order'),
                supabase
                    .from('products')
                    .select('*, categories(slug, name)')
                    .eq('is_active', true)
                    .order('is_featured', { ascending: false })
                    .order('created_at', { ascending: false }),
            ])

            if (!active) return
            const err = cats.error || prods.error
            if (err) setError(err.message)
            else {
                setCategories(cats.data)
                setProducts(prods.data)
            }
            setLoading(false)
        }

        load()
        return () => {
            active = false
        }
    }, [])

    const setCategory = (slug) => {
        const next = new URLSearchParams(searchParams)
        if (slug) next.set('category', slug)
        else next.delete('category')
        setSearchParams(next, { replace: true })
    }

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        return products.filter((p) => {
            const matchCategory = !activeCategory || p.categories?.slug === activeCategory
            const matchSearch = !q || p.name.toLowerCase().includes(q)
            return matchCategory && matchSearch
        })
    }, [products, activeCategory, search])

    return (
        <PageHeader
            eyebrow="Catalogue"
            title="Shop"
            subtitle="Branded clothing, workwear, PPE, banners and promotional products."
        >
            <section className="bg-ink px-6 py-16">
                <div className="mx-auto max-w-7xl">
                    {/* Filters */}
                    <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap gap-2">
                            {[{ slug: '', name: 'All' }, ...categories].map((c) => {
                                const active = activeCategory === c.slug
                                return (
                                    <button
                                        key={c.slug || 'all'}
                                        onClick={() => setCategory(c.slug)}
                                        className={cn(
                                            'relative cursor-pointer rounded-full border px-5 py-2 text-sm font-medium transition-colors',
                                            active
                                                ? 'border-brand text-white'
                                                : 'border-line text-muted hover:border-brand/50 hover:text-white'
                                        )}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="shop-pill"
                                                className="absolute inset-0 rounded-full bg-brand"
                                                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                            />
                                        )}
                                        <span className="relative z-10">{c.name}</span>
                                    </button>
                                )
                            })}
                        </div>

                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search products..."
                            className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none lg:w-72"
                        />
                    </div>

                    {/* Content */}
                    {error && (
                        <p className="rounded-2xl border border-brand/40 bg-brand/10 p-4 text-brand-light">
                            Could not load products: {error}
                        </p>
                    )}

                    {loading ? (
                        <SkeletonGrid />
                    ) : filtered.length === 0 && !error ? (
                        <div className="rounded-3xl border border-dashed border-line py-20 text-center">
                            <p className="text-lg text-white">Nothing matches that yet.</p>
                            <p className="mt-2 text-muted">
                                We can make almost anything. Tell us what you need and we will quote you.
                            </p>
                            <Button as={Link} to="/quote" className="mt-8">
                                Request a quote
                            </Button>
                        </div>
                    ) : (
                        <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            <AnimatePresence mode="popLayout">
                                {filtered.map((p) => (
                                    <ProductCard key={p.id} product={p} />
                                ))}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </div>
            </section>
        </PageHeader>
    )
}