import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import Icon from '@/components/ui/Icon'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

function formatSize(bytes) {
    return bytes > 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export default function FileDrop({ file, onChange, error, onError, maxMB = 10 }) {
    const inputRef = useRef(null)
    const [dragging, setDragging] = useState(false)

    const preview = useMemo(
        () => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null),
        [file]
    )
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview)
        }
    }, [preview])

    function pick(f) {
        if (!f) return
        if (!ACCEPTED.includes(f.type)) {
            onError('Please upload a JPG, PNG, WebP or PDF file.')
            return
        }
        if (f.size > maxMB * 1024 * 1024) {
            onError(`That file is too large. The maximum is ${maxMB} MB.`)
            return
        }
        onError(null)
        onChange(f)
    }

    return (
        <div>
      <span className="mb-2 block text-sm font-medium text-white">
        Logo or artwork <span className="font-normal text-muted">(optional)</span>
      </span>

            {file ? (
                <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-2 p-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-xs font-semibold text-muted">
                        {preview ? (
                            <img src={preview} alt="" className="h-full w-full object-contain" />
                        ) : (
                            'PDF'
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{file.name}</p>
                        <p className="text-xs text-muted">{formatSize(file.size)}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            onChange(null)
                            if (inputRef.current) inputRef.current.value = ''
                        }}
                        className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-white/10 hover:text-white"
                    >
                        Remove
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => {
                        e.preventDefault()
                        setDragging(true)
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault()
                        setDragging(false)
                        pick(e.dataTransfer.files?.[0])
                    }}
                    className={cn(
                        'flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors',
                        dragging
                            ? 'border-brand bg-brand/10'
                            : 'border-line bg-surface-2 hover:border-brand/60'
                    )}
                >
                    <Icon name="upload" size={26} className="text-brand-light" />
                    <span className="text-sm font-medium text-white">Drop your file here, or click to browse</span>
                    <span className="text-xs text-muted">JPG, PNG, WebP or PDF, up to {maxMB} MB</span>
                </button>
            )}

            <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED.join(',')}
                className="hidden"
                onChange={(e) => pick(e.target.files?.[0])}
            />

            {error && <p className="mt-1.5 text-xs text-brand-light">{error}</p>}
        </div>
    )
}