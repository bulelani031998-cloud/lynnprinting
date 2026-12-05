import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { supabase } from '@/lib/supabase'
import { deleteSiteImage, uploadSiteImage } from '@/lib/media'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const MAX_MB = 10

function slugify(text) {
    return text
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

const toList = (text) => [...new Set(text.split(',').map((x) => x.trim()).filter(Boolean))]

export default function ProductEditor({ product, categories, onClose, onSaved }) {
    const isNew = !product

    const [form, setForm] = useState({
        name: product?.name ?? '',
        slug: product?.slug ?? '',
        categoryId: product?.category_id ?? '',
        description: product?.description ?? '',
        price: product?.price != null ? String(product.price) : '',
        minQuantity: String(product?.min_quantity ?? 1),
        gsm: product?.gsm != null ? String(product.gsm) : '',
        sizes: (product?.sizes ?? []).join(', '),
        colors: (product?.colors ?? []).join(', '),
        isFeatured: product?.is_featured ?? false,
        isActive: product?.is_active ?? true,
    })
    const [slugTouched, setSlugTouched] = useState(false)

    // Images: what is saved now, plus files chosen but not uploaded yet
    const [mainUrl, setMainUrl] = useState(product?.image_url ?? null)
    const [newMain, setNewMain] = useState(null) // { file, preview }
    const [gallery, setGallery] = useState(product?.images ?? [])
    const [newGallery, setNewGallery] = useState([]) // [{ id, file, preview }]

    const [errors, setErrors] = useState({})
    const [imageError, setImageError] = useState(null)
    const [error, setError] = useState(null)
    const [saving, setSaving] = useState(false)

    const mainInput = useRef(null)
    const galleryInput = useRef(null)
    const previews = useRef([])

    function makePreview(file) {
        const url = URL.createObjectURL(file)
        previews.current.push(url)
        return url
    }

    // Tidy up preview URLs, lock page scroll, close on Escape
    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const onKey = (e) => e.key === 'Escape' && !saving && onClose()
        window.addEventListener('keydown', onKey)
        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener('keydown', onKey)
            previews.current.forEach((u) => URL.revokeObjectURL(u))
        }
    }, [saving, onClose])

    const set = (key) => (e) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
        setForm((f) => {
            const next = { ...f, [key]: value }
            if (key === 'name' && isNew && !slugTouched) next.slug = slugify(value)
            return next
        })
        if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
    }

    function checkImage(file) {
        if (!ACCEPTED.includes(file.type)) return 'Please use JPG, PNG, WebP or AVIF images.'
        if (file.size > MAX_MB * 1024 * 1024) return `Each image must be under ${MAX_MB} MB.`
        return null
    }

    function pickMain(file) {
        if (!file) return
        const problem = checkImage(file)
        if (problem) return setImageError(problem)
        setImageError(null)
        setNewMain({ file, preview: makePreview(file) })
    }

    function pickGallery(files) {
        const added = []
        for (const file of Array.from(files || [])) {
            const problem = checkImage(file)
            if (problem) return setImageError(problem)
            added.push({ id: crypto.randomUUID(), file, preview: makePreview(file) })
        }
        setImageError(null)
        setNewGallery((g) => [...g, ...added])
    }

    function validate() {
        const e = {}
        const price = form.price.trim().replace(',', '.')
        if (!form.name.trim()) e.name = 'Please enter a name.'
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) e.slug = 'Use lowercase letters, numbers and dashes only.'
        if (price && !/^\d{1,8}(\.\d{1,2})?$/.test(price)) e.price = 'Enter a price like 185 or 185.50, or leave it empty.'
        if (!/^[1-9]\d{0,5}$/.test(form.minQuantity.trim())) e.minQuantity = 'Enter a whole number, 1 or more.'
        if (form.gsm.trim() && !/^[1-9]\d{1,3}$/.test(form.gsm.trim())) e.gsm = 'Enter a number like 220, or leave it empty.'
        return e
    }

    async function handleSave(e) {
        e.preventDefault()
        setError(null)

        const errs = validate()
        setErrors(errs)
        if (Object.keys(errs).length) return

        setSaving(true)
        const uploaded = [] // so we can undo uploads if saving fails

        try {
            // 1. Upload any new images
            let finalMain = mainUrl
            if (newMain) {
                const up = await uploadSiteImage(newMain.file, 'products')
                uploaded.push(up.url)
                finalMain = up.url
            }

            const finalGallery = [...gallery]
            for (const g of newGallery) {
                const up = await uploadSiteImage(g.file, 'products')
                uploaded.push(up.url)
                finalGallery.push(up.url)
            }

            // 2. Save the product
            const price = form.price.trim().replace(',', '.')
            const payload = {
                name: form.name.trim(),
                slug: form.slug,
                category_id: form.categoryId || null,
                description: form.description.trim() || null,
                price: price === '' ? null : Number(price),
                min_quantity: parseInt(form.minQuantity, 10),
                gsm: form.gsm.trim() ? parseInt(form.gsm, 10) : null,
                sizes: toList(form.sizes),
                colors: toList(form.colors),
                is_featured: form.isFeatured,
                is_active: form.isActive,
                image_url: finalMain,
                images: finalGallery,
            }

            const query = isNew
                ? supabase.from('products').insert(payload)
                : supabase.from('products').update(payload).eq('id', product.id)

            const { data, error: saveError } = await query.select('id')
            if (saveError) throw saveError
            if (!data?.length) throw new Error('The save was blocked. Are you signed in as an admin?')

            // 3. Delete images that are no longer used, to free storage
            if (!isNew) {
                const before = [product.image_url, ...(product.images ?? [])].filter(Boolean)
                const after = new Set([finalMain, ...finalGallery].filter(Boolean))
                await Promise.all(before.filter((u) => !after.has(u)).map(deleteSiteImage))
            }

            onSaved()
        } catch (err) {
            console.error(err)
            await Promise.all(uploaded.map(deleteSiteImage))
            setError(
                err.code === '23505'
                    ? 'A product with this link name (slug) already exists. Change the name or the slug.'
                    : err.message || 'Could not save this product.'
            )
            setSaving(false)
        }
    }

    const shownMain = newMain?.preview ?? mainUrl

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60]"
        >
            <div className="absolute inset-0 bg-black/70" onClick={() => !saving && onClose()} />

            <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.3 }}
                className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto border-l border-line bg-surface"
            >
                <form onSubmit={handleSave} noValidate className="p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-4">
                        <h2 className="text-2xl font-bold text-white">{isNew ? 'Add product' : 'Edit product'}</h2>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            aria-label="Close"
                            className="cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-white/10 hover:text-white"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                        </button>
                    </div>

                    <div className="mt-8 space-y-6">
                        <Field label="Name" required error={errors.name}>
                            <input className={inputClass} value={form.name} onChange={set('name')} maxLength={150} />
                        </Field>

                        <Field
                            label="Link name (slug)"
                            error={errors.slug}
                            hint={isNew ? 'Used in the web address: /shop/your-link-name' : 'Locked, because changing it would break existing links.'}
                        >
                            <input
                                className={inputClass}
                                value={form.slug}
                                disabled={!isNew}
                                onChange={(e) => {
                                    setSlugTouched(true)
                                    set('slug')(e)
                                }}
                                maxLength={150}
                            />
                        </Field>

                        <Field label="Category">
                            <select className={inputClass} value={form.categoryId} onChange={set('categoryId')}>
                                <option value="">No category</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Description">
                            <textarea rows={4} className={inputClass} value={form.description} onChange={set('description')} maxLength={2000} />
                        </Field>

                        <div className="grid gap-6 sm:grid-cols-3">
                            <Field label="Price (R)" error={errors.price} hint="Empty = Price on request">
                                <input inputMode="decimal" className={inputClass} value={form.price} onChange={set('price')} placeholder="e.g. 185,50" />
                            </Field>
                            <Field label="Minimum order" error={errors.minQuantity}>
                                <input inputMode="numeric" className={inputClass} value={form.minQuantity} onChange={set('minQuantity')} />
                            </Field>
                            <Field label="GSM (fabric)" error={errors.gsm}>
                                <input inputMode="numeric" className={inputClass} value={form.gsm} onChange={set('gsm')} placeholder="optional" />
                            </Field>
                        </div>

                        <Field label="Sizes" hint="Separate with commas, e.g. S, M, L, XL. Leave empty if not relevant.">
                            <input className={inputClass} value={form.sizes} onChange={set('sizes')} />
                        </Field>

                        <Field label="Colours" hint="Separate with commas, e.g. Black, White, Red.">
                            <input className={inputClass} value={form.colors} onChange={set('colors')} />
                        </Field>

                        {/* Images */}
                        <div>
                            <span className="mb-2 block text-sm font-medium text-white">Main image</span>
                            <div className="flex items-center gap-4">
                                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-2 text-xs text-muted">
                                    {shownMain ? <img src={shownMain} alt="" className="h-full w-full object-cover" /> : 'No image'}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => mainInput.current?.click()}
                                        className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-medium text-white transition-colors hover:border-brand"
                                    >
                                        {shownMain ? 'Replace' : 'Choose image'}
                                    </button>
                                    {shownMain && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setNewMain(null)
                                                setMainUrl(null)
                                            }}
                                            className="cursor-pointer rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-brand-light"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                ref={mainInput}
                                type="file"
                                accept={ACCEPTED.join(',')}
                                className="hidden"
                                onChange={(e) => {
                                    pickMain(e.target.files?.[0])
                                    e.target.value = ''
                                }}
                            />
                        </div>

                        <div>
              <span className="mb-2 block text-sm font-medium text-white">
                More images <span className="font-normal text-muted">(optional gallery)</span>
              </span>
                            <div className="flex flex-wrap gap-3">
                                {gallery.map((url) => (
                                    <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-xl border border-line">
                                        <img src={url} alt="" className="h-full w-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => setGallery((g) => g.filter((u) => u !== url))}
                                            aria-label="Remove image"
                                            className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/80 text-xs text-white hover:bg-brand"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                                {newGallery.map((g) => (
                                    <div key={g.id} className="relative h-20 w-20 overflow-hidden rounded-xl border border-brand/50">
                                        <img src={g.preview} alt="" className="h-full w-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => setNewGallery((list) => list.filter((x) => x.id !== g.id))}
                                            aria-label="Remove image"
                                            className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/80 text-xs text-white hover:bg-brand"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => galleryInput.current?.click()}
                                    className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-line text-2xl text-muted transition-colors hover:border-brand hover:text-white"
                                >
                                    +
                                </button>
                            </div>
                            <input
                                ref={galleryInput}
                                type="file"
                                multiple
                                accept={ACCEPTED.join(',')}
                                className="hidden"
                                onChange={(e) => {
                                    pickGallery(e.target.files)
                                    e.target.value = ''
                                }}
                            />
                            {imageError && <p className="mt-2 text-xs text-brand-light">{imageError}</p>}
                            <p className="mt-2 text-xs text-muted">Images are shrunk automatically when saved, to save storage.</p>
                        </div>

                        <div className="space-y-3 rounded-2xl border border-line bg-surface-2 p-4">
                            <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
                                <input type="checkbox" className="h-4 w-4 accent-brand" checked={form.isActive} onChange={set('isActive')} />
                                Visible in the shop
                            </label>
                            <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
                                <input type="checkbox" className="h-4 w-4 accent-brand" checked={form.isFeatured} onChange={set('isFeatured')} />
                                Show the "Popular" badge and list it first
                            </label>
                        </div>
                    </div>

                    {error && (
                        <p className="mt-6 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
                    )}

                    <div className="mt-8 flex gap-3">
                        <Button type="submit" disabled={saving} className="flex-1 disabled:cursor-not-allowed disabled:opacity-60">
                            {saving ? 'Saving...' : isNew ? 'Add product' : 'Save changes'}
                        </Button>
                        <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>
                            Cancel
                        </Button>
                    </div>
                </form>
            </motion.aside>
        </motion.div>
    )
}