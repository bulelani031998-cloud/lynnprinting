import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { supabase } from '@/lib/supabase'
import { deleteSiteImage } from '@/lib/media'
import { cn } from '@/lib/utils'
import Button from '@/components/ui/Button'
import { ProductPlaceholder } from '@/components/shop/ProductCard'
import ProductEditor from './ProductEditor'

// Type a price and press Enter (or click Save). Empty = "Price on request".
function PriceCell({ product, onSave }) {
    const initial = product.price === null || product.price === undefined ? '' : String(product.price)
    const [value, setValue] = useState(initial)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        setValue(initial)
    }, [initial])

    const dirty = value.trim() !== initial

    async function save() {
        if (!dirty || saving) return
        const text = value.trim().replace(',', '.')
        if (text !== '' && !/^\d{1,8}(\.\d{1,2})?$/.test(text)) {
            setError('Invalid price')
            return
        }
        setError(null)
        setSaving(true)
        const message = await onSave(product.id, text === '' ? null : Number(text))
        setSaving(false)
        if (message) setError(message)
    }

    return (
        <div className="w-full sm:w-52">
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">R</span>
                    <input
                        inputMode="decimal"
                        value={value}
                        placeholder="On request"
                        onChange={(e) => {
                            setValue(e.target.value)
                            setError(null)
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && save()}
                        className="w-full rounded-xl border border-line bg-surface-2 py-2 pl-7 pr-3 text-sm text-white placeholder:text-muted/70 focus:border-brand focus:outline-none"
                    />
                </div>
                {dirty && (
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="cursor-pointer rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
                    >
                        {saving ? '...' : 'Save'}
                    </button>
                )}
            </div>
            {error && <p className="mt-1 text-xs text-brand-light">{error}</p>}
        </div>
    )
}

function ProductRow({ product, onPrice, onToggle, onEdit, onDelete }) {
    const [confirming, setConfirming] = useState(false)

    return (
        <div
            className={cn(
                'flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center',
                !product.is_active && 'opacity-60'
            )}
        >
            <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2">
                    {product.image_url ? (
                        <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                        <ProductPlaceholder iconSize={28} />
                    )}
                </div>
                <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                        {product.name}
                        {!product.is_active && (
                            <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-muted">Hidden</span>
                        )}
                    </p>
                    <p className="truncate text-sm text-muted">{product.categories?.name || 'No category'}</p>
                </div>
            </div>

            <PriceCell product={product} onSave={onPrice} />

            <div className="flex shrink-0 items-center gap-1 text-sm">
                <button
                    onClick={() => onEdit(product)}
                    className="cursor-pointer rounded-full border border-line px-4 py-2 font-medium text-white transition-colors hover:border-brand"
                >
                    Edit
                </button>
                <button
                    onClick={() => onToggle(product)}
                    className="cursor-pointer rounded-full px-3 py-2 text-muted transition-colors hover:text-white"
                >
                    {product.is_active ? 'Hide' : 'Show'}
                </button>

                {confirming ? (
                    <>
                        <button
                            onClick={() => onDelete(product)}
                            className="cursor-pointer rounded-full bg-brand px-3 py-2 font-semibold text-white hover:bg-accent"
                        >
                            Delete?
                        </button>
                        <button
                            onClick={() => setConfirming(false)}
                            className="cursor-pointer rounded-full px-3 py-2 text-muted hover:text-white"
                        >
                            No
                        </button>
                    </>
                ) : (
                    <button
                        onClick={() => setConfirming(true)}
                        className="cursor-pointer rounded-full px-3 py-2 text-muted transition-colors hover:text-brand-light"
                    >
                        Delete
                    </button>
                )}
            </div>
        </div>
    )
}

export default function ProductsManager() {
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [search, setSearch] = useState('')
    const [editing, setEditing] = useState(null) // null | 'new' | a product

    const load = useCallback(async () => {
        const [prods, cats] = await Promise.all([
            supabase.from('products').select('*, categories(name)').order('name'),
            supabase.from('categories').select('*').order('sort_order'),
        ])
        const err = prods.error || cats.error
        if (err) setError(err.message)
        else {
            setError(null)
            setProducts(prods.data)
            setCategories(cats.data)
        }
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    // Returns an error message, or null when it worked
    async function patchProduct(id, patch) {
        const { data, error } = await supabase.from('products').update(patch).eq('id', id).select('id')
        if (error || !data?.length) return error?.message || 'Could not save.'
        setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)))
        return null
    }

    async function toggleActive(product) {
        const message = await patchProduct(product.id, { is_active: !product.is_active })
        if (message) setError(message)
    }

    async function removeProduct(product) {
        const { data, error } = await supabase.from('products').delete().eq('id', product.id).select('id')
        if (error || !data?.length) {
            setError(error?.message || 'Could not delete this product.')
            return
        }
        setProducts((list) => list.filter((p) => p.id !== product.id))
        await Promise.all([product.image_url, ...(product.images ?? [])].map(deleteSiteImage))
    }

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        return q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products
    }, [products, search])

    const missingPrices = products.filter((p) => p.price === null && p.is_active).length

    return (
        <div>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <p className="text-sm text-muted">
                        Type a price and press <kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-xs text-white">Enter</kbd>.
                        Leave it empty to show "Price on request".
                    </p>
                    {!loading && missingPrices > 0 && (
                        <p className="mt-1 text-xs text-brand-light">{missingPrices} visible product(s) still have no price.</p>
                    )}
                </div>
                <div className="flex gap-3">
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search products..."
                        className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-white placeholder:text-muted focus:border-brand focus:outline-none lg:w-64"
                    />
                    <Button onClick={() => setEditing('new')} className="shrink-0 py-2.5">
                        + Add product
                    </Button>
                </div>
            </div>

            {error && (
                <p className="mt-6 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
            )}

            <div className="mt-8 space-y-3">
                {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
                    ))
                ) : filtered.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-line py-16 text-center text-muted">
                        {products.length === 0 ? 'No products yet. Add your first one.' : 'No products match your search.'}
                    </div>
                ) : (
                    filtered.map((p) => (
                        <ProductRow
                            key={p.id}
                            product={p}
                            onPrice={(id, price) => patchProduct(id, { price })}
                            onToggle={toggleActive}
                            onEdit={setEditing}
                            onDelete={removeProduct}
                        />
                    ))
                )}
            </div>

            <AnimatePresence>
                {editing && (
                    <ProductEditor
                        key={editing === 'new' ? 'new' : editing.id}
                        product={editing === 'new' ? null : editing}
                        categories={categories}
                        onClose={() => setEditing(null)}
                        onSaved={() => {
                            setEditing(null)
                            load()
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    )
}