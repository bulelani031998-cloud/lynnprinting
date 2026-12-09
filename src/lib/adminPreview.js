const KEY = 'lynn_preview_site'

export function isPreviewing() {
    try {
        return sessionStorage.getItem(KEY) === '1'
    } catch {
        return false
    }
}

export function startPreview() {
    try {
        sessionStorage.setItem(KEY, '1')
    } catch {
        /* ignore */
    }
}

export function stopPreview() {
    try {
        sessionStorage.removeItem(KEY)
    } catch {
        /* ignore */
    }
}