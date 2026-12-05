import { useEffect, useState } from 'react'

export default function QuantityStepper({ value, min = 1, max = 100000, onChange }) {
    const [text, setText] = useState(String(value))

    useEffect(() => {
        setText(String(value))
    }, [value])

    function commit(n) {
        const clamped = Math.min(max, Math.max(min, Number.isFinite(n) ? n : min))
        onChange(clamped)
        setText(String(clamped))
    }

    const btn =
        'flex h-10 w-10 cursor-pointer items-center justify-center text-lg text-muted transition-colors hover:text-white'

    return (
        <div className="inline-flex items-center rounded-full border border-line bg-surface-2">
            <button type="button" aria-label="Decrease quantity" onClick={() => commit(value - 1)} className={btn}>
                −
            </button>
            <input
                inputMode="numeric"
                value={text}
                onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
                onBlur={() => commit(parseInt(text, 10))}
                onKeyDown={(e) => e.key === 'Enter' && commit(parseInt(text, 10))}
                aria-label="Quantity"
                className="w-14 bg-transparent text-center text-sm font-medium text-white focus:outline-none"
            />
            <button type="button" aria-label="Increase quantity" onClick={() => commit(value + 1)} className={btn}>
                +
            </button>
        </div>
    )
}