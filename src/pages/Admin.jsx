import { useState } from 'react'
import { motion } from 'motion/react'
import QuotesManager from '@/components/admin/QuotesManager'
import OrdersManager from '@/components/admin/OrdersManager'
import ProductsManager from '@/components/admin/ProductsManager'
import PortfolioManager from '@/components/admin/PortfolioManager'
import ContactSettings from '@/components/admin/ContactSettings'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

const tabs = [
  { id: 'quotes', label: 'Quotes', Component: QuotesManager },
  { id: 'orders', label: 'Orders', Component: OrdersManager },
  { id: 'products', label: 'Products', Component: ProductsManager },
  { id: 'portfolio', label: 'Portfolio', Component: PortfolioManager },
  { id: 'contact', label: 'Contact details', Component: ContactSettings },
]

export default function Admin() {
  const { profile, user } = useAuth()
  const [active, setActive] = useState(tabs[0].id)
  const Active = tabs.find((t) => t.id === active).Component

  return (
      <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
        <div className="mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-xs font-medium uppercase tracking-widest text-brand-light">Admin</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">Dashboard</h1>
            <p className="mt-2 text-muted">Signed in as {profile?.full_name || user?.email}</p>
          </motion.div>

          <div className="mt-10 flex gap-2 overflow-x-auto border-b border-line">
            {tabs.map((t) => (
                <button
                    key={t.id}
                    onClick={() => setActive(t.id)}
                    className={cn(
                        'relative shrink-0 cursor-pointer px-5 pb-3 text-sm font-medium transition-colors',
                        active === t.id ? 'text-white' : 'text-muted hover:text-white'
                    )}
                >
                  {t.label}
                  {active === t.id && (
                      <motion.span layoutId="admin-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-brand" />
                  )}
                </button>
            ))}
          </div>

          <div className="mt-10">
            <Active />
          </div>
        </div>
      </div>
  )
}