import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { deleteSiteImage, uploadSiteImage } from '@/lib/media'
import { portfolioCategories } from '@/data/portfolio'
import Button from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const MAX_MB = 10
const MAX_FILES = 20

function ItemCard({ item, onSave, onDelete }) {
    const [title, setTitle] = useState(item.title)
    const [confirming, setConfirming] = useState(false)

    useEffect(() => {
        setTitle(item.title)
    }, [item.title])

    const options = portfolioCategories.includes(item.category) || !item.category
        ? portfolioCategories
        : [...portfolioCategories, item.category]

    return (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="aspect-square bg-surface-2">
                <img src={item.image_url} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div className="space-y-3 p-4">
                <input
                    className={inputClass}
                    value={title}
                    maxLength={120}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => {
                        const t = title.trim()
                        if (t && t !== item.title) onSave(item.id, { title: t })
                        else setTitle(item.title)
                    }}
                />
                <select
                    className={inputClass}
                    value={item.category ?? ''}
                    onChange={(e) => onSave(item.id, { category: e.target.value || null })}
                >
                    <option value="">No category</option>
                    {options.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>

                {confirming ? (
                    <div className="flex items-center gap-2 text-sm">
                        <button
                            onClick={() => onDelete(item)}
                            className="cursor-pointer rounded-full bg-brand px-4 py-2 font-semibold text-white hover:bg-accent"
                        >
                            Yes, delete
                        </button>
                        <button onClick={() => setConfirming(false)} className="cursor-pointer px-3 py-2 text-muted hover:text-white">
                            Cancel
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => setConfirming(true)}
                        className="cursor-pointer text-sm text-muted transition-colors hover:text-brand-light"
                    >
                        Delete
                    </button>
                )}
            </div>
        </div>
    )
}

export default function PortfolioManager() {
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const [files, setFiles] = useState([])
    const [category, setCategory] = useState(portfolioCategories[0])
    const [title, setTitle] = useState('')
    const [uploading, setUploading] = useState(false)
    const [uploadError, setUploadError] = useState(null)
    const fileInput = useRef(null)

    const load = useCallback(async () => {
        const { data, error } = await supabase
            .from('portfolio_items')
            .select('*')
            .order('sort_order', { ascending: false })
            .order('created_at', { ascending: false })
        if (error) setError(error.message)
        else {
            setError(null)
            setItems(data)
        }
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    function pickFiles(list) {
        const picked = Array.from(list || [])
        if (picked.length > MAX_FILES) return setUploadError(`Please add up to ${MAX_FILES} images at a time.`)
        for (const f of picked) {
            if (!ACCEPTED.includes(f.type)) return setUploadError('Please use JPG, PNG, WebP or AVIF images.')
            if (f.size > MAX_MB * 1024 * 1024) return setUploadError(`Each image must be under ${MAX_MB} MB.`)
        }
        setUploadError(null)
        setFiles(picked)
    }

    async function handleUpload(e) {
        e.preventDefault()
        if (!files.length) return setUploadError('Choose at least one image.')

        setUploading(true)
        setUploadError(null)
        const uploaded = []

        try {
            let order = items.reduce((max, i) => Math.max(max, i.sort_order ?? 0), 0)
            const rows = []

            for (const file of files) {
                const up = await uploadSiteImage(file, 'portfolio')
                uploaded.push(up.url)
                order += 1
                rows.push({
                    title: title.trim() || category,
                    category,
                    image_url: up.url,
                    sort_order: order,
                })
            }

            const { error } = await supabase.from('portfolio_items').insert(rows)
            if (error) throw error

            setFiles([])
            setTitle('')
            if (fileInput.current) fileInput.current.value = ''
            await load()
        } catch (err) {
            console.error(err)
            await Promise.all(uploaded.map(deleteSiteImage))
            setUploadError(err.message || 'Upload failed.')
        } finally {
            setUploading(false)
        }
    }

    async function patchItem(id, patch) {
        const { data, error } = await supabase.from('portfolio_items').update(patch).eq('id', id).select('id')
        if (error || !data?.length) {
            setError(error?.message || 'Could not save.')
            return
        }
        setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)))
    }

    async function removeItem(item) {
        const { data, error } = await supabase.from('portfolio_items').delete().eq('id', item.id).select('id')
        if (error || !data?.length) {
            setError(error?.message || 'Could not delete.')
            return
        }
        setItems((list) => list.filter((i) => i.id !== item.id))
        await deleteSiteImage(item.image_url)
    }

    return (
        <div>
            {/* Upload */}
            <form onSubmit={handleUpload} className="rounded-3xl border border-line bg-surface p-6">
                <h3 className="text-lg font-semibold text-white">Add photos</h3>
                <p className="mt-1 text-sm text-muted">
                    Choose one or many photos. They are shrunk automatically to save storage. New photos appear first on the site.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                        <span className="mb-2 block text-sm font-medium text-white">Category</span>
                        <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                            {portfolioCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                    </label>
                    <label className="block">
            <span className="mb-2 block text-sm font-medium text-white">
              Title <span className="font-normal text-muted">(optional)</span>
            </span>
                        <input
                            className={inputClass}
                            value={title}
                            maxLength={120}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Defaults to the category name"
                        />
                    </label>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                    <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-brand"
                    >
                        Choose photos
                    </button>
                    <span className="text-sm text-muted">
            {files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} selected` : 'No photos selected'}
          </span>
                    <input
                        ref={fileInput}
                        type="file"
                        multiple
                        accept={ACCEPTED.join(',')}
                        className="hidden"
                        onChange={(e) => pickFiles(e.target.files)}
                    />
                    <Button type="submit" disabled={uploading || !files.length} className="ml-auto py-2.5 disabled:cursor-not-allowed disabled:opacity-60">
                        {uploading ? 'Uploading...' : 'Upload'}
                    </Button>
                </div>

                {uploadError && <p className="mt-4 text-sm text-brand-light">{uploadError}</p>}
            </form>

            {error && (
                <p className="mt-6 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
            )}

            {/* Existing items */}
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl border border-line bg-surface" />
                    ))
                ) : items.length === 0 ? (
                    <div className="col-span-full rounded-3xl border border-dashed border-line py-14 text-center text-muted">
                        No photos yet. Add your first ones above.
                    </div>
                ) : (
                    items.map((item) => <ItemCard key={item.id} item={item} onSave={patchItem} onDelete={removeItem} />)
                )}
            </div>
        </div>
    )
}