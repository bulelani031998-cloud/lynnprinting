import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
    return twMerge(clsx(inputs))
}

const zar = new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
})

export function formatPrice(value) {
    if (value === null || value === undefined) return null
    return zar.format(value).replace(/\u00a0/g, ' ')
}