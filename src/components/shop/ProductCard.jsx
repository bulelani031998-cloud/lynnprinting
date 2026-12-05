import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import Icon from '@/components/ui/Icon'
import { formatPrice } from '@/lib/utils'
import { optimizeUrl } from '@/lib/media'

// Shown when a product has no image yet
export function ProductPlaceholder({ iconSize = 90 }) {
    return (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-surface-2 to-surface">
            <div aria-hidden className="absolute h-40 w-40 rounded-full bg-brand/20 blur-[60px]" />
            <Icon name="shirt" size={iconSize} className="relative text-white/15" />
        </div>
    )
}

export default function ProductCard({ product }) {
    const price = formatPrice(product.price)

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
        >
            <Link
                to={`/shop/${product.slug}`}
                className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-[0_20px_50px_-20px_var(--color-brand)]"
            >
                <div className="relative aspect-square overflow-hidden bg-surface-2">
                    {product.image_url ? (
                        <img
                            src={optimizeUrl(product.image_url, { width: 600 })}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <ProductPlaceholder />
                    )}
                    {product.is_featured && (
                        <span className="absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
              Popular
            </span>
                    )}
                </div>

                <div className="p-5">
                    {product.categories?.name && (
                        <p className="text-xs font-medium uppercase tracking-widest text-brand-light">
                            {product.categories.name}
                        </p>
                    )}
                    <h3 className="mt-2 text-lg font-semibold text-white">{product.name}</h3>
                    <div className="mt-3 flex items-center justify-between">
                        {price ? (
                            <span className="font-display text-lg font-bold text-white">{price}</span>
                        ) : (
                            <span className="text-sm text-muted">Price on request</span>
                        )}
                        <span className="text-sm font-medium text-brand-light transition-all group-hover:translate-x-1">
              View →
            </span>
                    </div>
                </div>
            </Link>
        </motion.div>
    )
}