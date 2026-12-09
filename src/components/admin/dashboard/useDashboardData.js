import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAll } from '@/lib/fetchAll'

export function useDashboardData() {
    const [state, setState] = useState({ loading: true, error: null, data: null, updatedAt: null })

    const load = useCallback(async () => {
        setState((s) => ({ ...s, loading: true, error: null }))

        try {
            const [quotes, orders, products, categories, portfolio] = await Promise.all([
                fetchAll((from, to) =>
                    supabase
                        .from('quotes')
                        .select('id, name, created_at, status, service, quote_amount, quote_sent_at, accepted_at, quantity, products(name)')
                        .order('created_at', { ascending: false })
                        .range(from, to)
                ),
                fetchAll((from, to) =>
                    supabase
                        .from('orders')
                        .select('id, order_number, contact_name, created_at, status, total, delivery_method, delivery_address, order_items(product_name, quantity)')
                        .order('created_at', { ascending: false })
                        .range(from, to)
                ),
                fetchAll((from, to) =>
                    supabase
                        .from('products')
                        .select('id, name, price, is_active, category_id, categories(name)')
                        .order('name')
                        .range(from, to)
                ),
                fetchAll((from, to) => supabase.from('categories').select('id, name').order('sort_order').range(from, to)),
                fetchAll((from, to) => supabase.from('portfolio_items').select('id, category').range(from, to)),
            ])

            setState({
                loading: false,
                error: null,
                data: { quotes, orders, products, categories, portfolio },
                updatedAt: new Date(),
            })
        } catch (err) {
            console.error(err)
            setState((s) => ({ ...s, loading: false, error: err.message || 'Could not load the dashboard.' }))
        }
    }, [])

    useEffect(() => {
        load()
    }, [load])

    return { ...state, reload: load }
}