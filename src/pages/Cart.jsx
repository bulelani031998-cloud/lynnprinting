import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import Button from '@/components/ui/Button'
import QuantityStepper from '@/components/ui/QuantityStepper'
import { ProductPlaceholder } from '@/components/shop/ProductCard'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/utils'

export default function Cart() {
  const { items, setQuantity, remove } = useCart()

  const allPriced = items.length > 0 && items.every((i) => i.price !== null && i.price !== undefined)
  const total = allPriced ? items.reduce((sum, i) => sum + i.price * i.quantity, 0) : null

  return (
      <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
        <div className="mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-xs font-medium uppercase tracking-widest text-brand-light">Your order</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">Your cart</h1>
          </motion.div>

          {items.length === 0 ? (
              <div className="mt-12 rounded-3xl border border-dashed border-line py-20 text-center">
                <p className="text-lg text-white">Your cart is empty.</p>
                <p className="mt-2 text-muted">Browse the catalogue and add what you need.</p>
                <Button as={Link} to="/shop" className="mt-8">
                  Browse catalogue
                </Button>
              </div>
          ) : (
              <div className="mt-12 grid gap-10 lg:grid-cols-3">
                <ul className="space-y-4 lg:col-span-2">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                        <motion.li
                            key={item.key}
                            layout
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -30 }}
                            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-4">
                            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2">
                              {item.imageUrl ? (
                                  <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                  <ProductPlaceholder iconSize={32} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link to={`/shop/${item.slug}`} className="block truncate font-semibold text-white hover:text-brand-light">
                                {item.name}
                              </Link>
                              {(item.size || item.color) && (
                                  <p className="mt-1 text-sm text-muted">
                                    {[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(' · ')}
                                  </p>
                              )}
                              <p className="mt-1 text-sm text-muted">
                                {item.price != null ? `${formatPrice(item.price)} each` : 'Price on request'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <QuantityStepper
                                value={item.quantity}
                                min={item.minQuantity || 1}
                                onChange={(q) => setQuantity(item.key, q)}
                            />
                            <p className="w-24 text-right font-display font-bold text-white">
                              {item.price != null ? formatPrice(item.price * item.quantity) : '—'}
                            </p>
                            <button
                                onClick={() => remove(item.key)}
                                aria-label={`Remove ${item.name}`}
                                className="cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-brand-light"
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <path d="M6 6l12 12M18 6L6 18" />
                              </svg>
                            </button>
                          </div>
                        </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <aside className="h-fit rounded-3xl border border-line bg-surface p-7 lg:sticky lg:top-32">
                  <h2 className="text-lg font-semibold text-white">Summary</h2>
                  <dl className="mt-6 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted">Items</dt>
                      <dd className="text-white">{items.reduce((n, i) => n + i.quantity, 0)}</dd>
                    </div>
                    <div className="flex justify-between border-t border-line pt-3">
                      <dt className="text-muted">Estimated total</dt>
                      <dd className="font-display text-xl font-bold text-white">
                        {total !== null ? formatPrice(total) : 'To be confirmed'}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-5 text-xs leading-relaxed text-muted">
                    No payment is taken online. Our team confirms the final price and sends you a proof to approve
                    before anything goes into production.
                  </p>

                  <Button as={Link} to="/checkout" className="mt-6 w-full">
                    Proceed to checkout
                  </Button>
                  <Link to="/shop" className="mt-4 block text-center text-sm text-muted transition-colors hover:text-white">
                    Continue shopping
                  </Link>
                </aside>
              </div>
          )}
        </div>
      </div>
  )
}