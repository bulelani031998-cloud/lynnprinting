import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import Button from '@/components/ui/Button'
import QuantityStepper from '@/components/ui/QuantityStepper'
import { ProductPlaceholder } from '@/components/shop/ProductCard'
import { useCart } from '@/context/CartContext'
import { supabase } from '@/lib/supabase'
import { optimizeUrl } from '@/lib/media'
import { cn, formatPrice } from '@/lib/utils'

function Chip({ active, onClick, children }) {
    return (
        <button
            onClick={onClick}
            className={cn(
                'cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                active
                    ? 'border-brand bg-brand text-white'
                    : 'border-line text-muted hover:border-brand/50 hover:text-white'
            )}
        >
            {children}
        </button>
    )
}

export default function ProductDetail() {
    const { slug } = useParams()
    const { add } = useCart()

    const [product, setProduct] = useState(null)
    const [loading, setLoading] = useState(true)
    const [imgIndex, setImgIndex] = useState(0)
    const [size, setSize] = useState('')
    const [color, setColor] = useState('')
    const [qty, setQty] = useState(1)
    const [optionError, setOptionError] = useState(null)
    const [added, setAdded] = useState(false)

    useEffect(() => {
        let active = true
        setLoading(true)
        setImgIndex(0)

        supabase
            .from('products')
            .select('*, categories(slug, name)')
            .eq('slug', slug)
            .eq('is_active', true)
            .maybeSingle()
            .then(({ data }) => {
                if (!active) return
                setProduct(data)
                setSize('')
                setColor('')
                setQty(data?.min_quantity ?? 1)
                setOptionError(null)
                setAdded(false)
                setLoading(false)
            })

        return () => {
            active = false
        }
    }, [slug])

    useEffect(() => {
        if (!added) return
        const t = setTimeout(() => setAdded(false), 5000)
        return () => clearTimeout(t)
    }, [added])

    function handleAdd() {
        if (product.sizes?.length && !size) return setOptionError('Please choose a size.')
        if (product.colors?.length && !color) return setOptionError('Please choose a colour.')
        setOptionError(null)

        add({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            imageUrl: product.image_url,
            price: product.price,
            size,
            color,
            quantity: qty,
            minQuantity: product.min_quantity,
        })
        setAdded(true)
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-ink px-6 pt-36">
                <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
                    <div className="aspect-square animate-pulse rounded-3xl bg-surface" />
                    <div className="space-y-4">
                        <div className="h-4 w-1/4 animate-pulse rounded bg-surface" />
                        <div className="h-10 w-3/4 animate-pulse rounded bg-surface" />
                        <div className="h-24 animate-pulse rounded bg-surface" />
                    </div>
                </div>
            </div>
        )
    }

    if (!product) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
                <h1 className="text-4xl font-bold text-white">Product not found</h1>
                <p className="mt-3 text-muted">It may have been removed or the link is wrong.</p>
                <Button as={Link} to="/shop" className="mt-8">
                    Back to shop
                </Button>
            </div>
        )
    }

    const images = [product.image_url, ...(product.images || [])].filter(Boolean)
    const price = formatPrice(product.price)

    const specs = [
        product.gsm && { label: 'Fabric weight', value: `${product.gsm} GSM` },
        product.min_quantity > 1 && { label: 'Minimum order', value: `${product.min_quantity} units` },
    ].filter(Boolean)

    return (
        <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
            <div className="mx-auto max-w-6xl">
                <Link to="/shop" className="text-sm text-muted transition-colors hover:text-white">
                    ← Back to shop
                </Link>

                <div className="mt-8 grid gap-12 lg:grid-cols-2">
                    {/* Gallery */}
                    <motion.div
                        initial={{ opacity: 0, x: -24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <div className="aspect-square overflow-hidden rounded-3xl border border-line bg-surface">
                            {images.length ? (
                                <img
                                    src={optimizeUrl(images[imgIndex], { width: 1000 })}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <ProductPlaceholder iconSize={180} />
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="mt-4 flex gap-3">
                                {images.map((src, i) => (
                                    <button
                                        key={src}
                                        onClick={() => setImgIndex(i)}
                                        className={cn(
                                            'h-20 w-20 cursor-pointer overflow-hidden rounded-xl border-2 transition-colors',
                                            i === imgIndex ? 'border-brand' : 'border-line hover:border-brand/50'
                                        )}
                                    >
                                        <img src={optimizeUrl(src, { width: 160 })} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </motion.div>

                    {/* Details */}
                    <motion.div
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                    >
                        {product.categories && (
                            <Link
                                to={`/shop?category=${product.categories.slug}`}
                                className="text-xs font-medium uppercase tracking-widest text-brand-light hover:underline"
                            >
                                {product.categories.name}
                            </Link>
                        )}
                        <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                            {product.name}
                        </h1>

                        <p className="mt-5 font-display text-3xl font-bold text-white">
                            {price ?? <span className="text-xl font-medium text-muted">Price on request</span>}
                        </p>

                        {product.description && (
                            <p className="mt-6 leading-relaxed text-muted">{product.description}</p>
                        )}

                        {specs.length > 0 && (
                            <dl className="mt-8 grid grid-cols-2 gap-4">
                                {specs.map((s) => (
                                    <div key={s.label} className="rounded-2xl border border-line bg-surface p-4">
                                        <dt className="text-xs uppercase tracking-widest text-muted">{s.label}</dt>
                                        <dd className="mt-1 font-semibold text-white">{s.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        {product.sizes?.length > 0 && (
                            <div className="mt-8">
                                <h3 className="mb-3 text-sm font-semibold text-white">Size</h3>
                                <div className="flex flex-wrap gap-2">
                                    {product.sizes.map((s) => (
                                        <Chip
                                            key={s}
                                            active={size === s}
                                            onClick={() => {
                                                setSize(s)
                                                setOptionError(null)
                                            }}
                                        >
                                            {s}
                                        </Chip>
                                    ))}
                                </div>
                            </div>
                        )}

                        {product.colors?.length > 0 && (
                            <div className="mt-6">
                                <h3 className="mb-3 text-sm font-semibold text-white">Colour</h3>
                                <div className="flex flex-wrap gap-2">
                                    {product.colors.map((c) => (
                                        <Chip
                                            key={c}
                                            active={color === c}
                                            onClick={() => {
                                                setColor(c)
                                                setOptionError(null)
                                            }}
                                        >
                                            {c}
                                        </Chip>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Quantity + add to order */}
                        <div className="mt-10 flex flex-wrap items-center gap-4">
                            <QuantityStepper value={qty} min={product.min_quantity} onChange={setQty} />
                            <Button onClick={handleAdd}>Add to order</Button>
                        </div>

                        {optionError && <p className="mt-3 text-sm text-brand-light">{optionError}</p>}

                        {added && (
                            <motion.p
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mt-4 rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-white"
                            >
                                Added to your order.{' '}
                                <Link to="/cart" className="font-semibold text-brand-light hover:underline">
                                    View your order →
                                </Link>
                            </motion.p>
                        )}

                        <div className="mt-8 flex flex-wrap gap-4 border-t border-line pt-8">
                            <Button
                                as={Link}
                                variant="ghost"
                                to={`/quote?product=${product.slug}${size ? `&size=${encodeURIComponent(size)}` : ''}${color ? `&color=${encodeURIComponent(color)}` : ''}`}
                            >
                                Request a quote instead
                            </Button>
                            <Button as={Link} to={`/customise?product=${product.slug}`} variant="ghost">
                                Customise with your logo
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    )
}