import { supabase } from '@/lib/supabase'

/**
 * Shrinks an image before upload so we use less storage.
 * Resizes to max 1600px on the longest side and converts to WebP.
 * (Keeps transparency, so PNG logos stay fine.)
 */
export async function compressImage(file, { maxSize = 1600, quality = 0.82 } = {}) {
    if (!file.type.startsWith('image/')) return file

    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    if (!blob) return file

    const baseName = file.name.replace(/\.[^.]+$/, '')
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' })
}

/**
 * Upload a public site image (product, category, portfolio, client logo).
 * Admin only. Returns { path, url } and the url is what we save in the database.
 *
 * folder examples: 'products', 'categories', 'portfolio', 'clients'
 */
export async function uploadSiteImage(file, folder = 'misc') {
    const small = await compressImage(file)
    const path = `${folder}/${crypto.randomUUID()}.webp`

    const { error } = await supabase.storage
        .from('site-images')
        .upload(path, small, { cacheControl: '31536000', contentType: 'image/webp' })

    if (error) throw error

    const { data } = supabase.storage.from('site-images').getPublicUrl(path)
    return { path, url: data.publicUrl }
}

/**
 * Delete a site image from storage to free up space.
 * Does nothing for images that are not in our storage bucket
 * (for example the ones served from /products/ in the public folder).
 * Never throws: cleaning up is best-effort.
 */
const SITE_BUCKET_MARKER = '/storage/v1/object/public/site-images/'

export async function deleteSiteImage(url) {
    try {
        if (!url || !url.includes(SITE_BUCKET_MARKER)) return
        const path = decodeURIComponent(url.split(SITE_BUCKET_MARKER)[1].split('?')[0])
        await supabase.storage.from('site-images').remove([path])
    } catch (err) {
        console.warn('Could not delete old image', err)
    }
}

/**
 * Upload a customer's artwork (private bucket, original quality, NOT compressed,
 * because print files need full resolution).
 * Returns the storage PATH (not a URL). Save this path in the database.
 * userId is optional: leave it out for visitors who are not logged in.
 */
export async function uploadArtwork(file, userId) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${userId ?? 'anon'}/${crypto.randomUUID()}-${safeName}`

    const { error } = await supabase.storage
        .from('artwork')
        .upload(path, file, { contentType: file.type })

    if (error) throw error
    return path
}

/** Temporary link to view a private artwork file (admin or owner). */
export async function getArtworkUrl(path, expiresInSeconds = 3600) {
    const { data, error } = await supabase.storage
        .from('artwork')
        .createSignedUrl(path, expiresInSeconds)

    if (error) throw error
    return data.signedUrl
}

/**
 * Every image on the site goes through this.
 * Right now it returns the URL as-is. When we add Cloudinary later, this is where
 * we'll add resizing for Cloudinary URLs, e.g. optimizeUrl(url, { width: 600 }).
 */
export function optimizeUrl(url, { width } = {}) {
    return url
}