import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'lynn_cart_v1'

function readCart() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

const clamp = (n) => Math.min(100000, Math.max(1, Math.floor(n) || 1))
const keyFor = (i) => `${i.productId}|${i.size || ''}|${i.color || ''}`

export function CartProvider({ children }) {
    const [items, setItems] = useState(readCart)

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
        } catch {
            /* storage blocked, the cart just won't survive a refresh */
        }
    }, [items])

    const value = useMemo(
        () => ({
            items,
            count: items.reduce((n, i) => n + i.quantity, 0),
            add(item) {
                const key = keyFor(item)
                setItems((list) => {
                    const existing = list.find((i) => i.key === key)
                    if (existing) {
                        return list.map((i) =>
                            i.key === key ? { ...i, quantity: clamp(i.quantity + item.quantity) } : i
                        )
                    }
                    return [...list, { ...item, key, quantity: clamp(item.quantity) }]
                })
            },
            setQuantity(key, quantity) {
                setItems((list) => list.map((i) => (i.key === key ? { ...i, quantity: clamp(quantity) } : i)))
            },
            remove(key) {
                setItems((list) => list.filter((i) => i.key !== key))
            },
            clear() {
                setItems([])
            },
        }),
        [items]
    )

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
    const ctx = useContext(CartContext)
    if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
    return ctx
}