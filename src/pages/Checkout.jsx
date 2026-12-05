import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { supabase } from '@/lib/supabase'
import { PROVINCES } from '@/data/orderStatus'
import { cn, formatPrice } from '@/lib/utils'

function validate(form) {
    const e = {}
    if (!form.name.trim()) e.name = 'Please tell us your name.'
    if (!/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) e.phone = 'Please enter a phone number we can reach you on.'
    if (form.method === 'delivery') {
        if (!form.street.trim()) e.street = 'Please enter your street address.'
        if (!form.city.trim()) e.city = 'Please enter your city or town.'
        if (!form.province) e.province = 'Please choose a province.'
        if (!/^\d{4}$/.test(form.postalCode.trim())) e.postalCode = 'Enter a 4-digit postal code.'
    }
    return e
}

export default function Checkout() {
    const { profile } = useAuth()
    const { items, clear } = useCart()
    const navigate = useNavigate()

    const [form, setForm] = useState({
        name: profile?.full_name ?? '',
        phone: profile?.phone ?? '',
        method: 'collection',
        street: '',
        suburb: '',
        city: '',
        province: '',
        postalCode: '',
        notes: '',
    })
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState(null)

    if (items.length === 0 && !submitting) return <Navigate to="/cart" replace />

    const allPriced = items.every((i) => i.price !== null && i.price !== undefined)
    const total = allPriced ? items.reduce((sum, i) => sum + i.price * i.quantity, 0) : null

    const set = (key) => (e) => {
        setForm((f) => ({ ...f, [key]: e.target.value }))
        if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setSubmitError(null)

        const errs = validate(form)
        setErrors(errs)
        if (Object.keys(errs).length) return

        setSubmitting(true)

        const { data, error } = await supabase.rpc('create_order', {
            p_items: items.map((i) => ({
                product_id: i.productId,
                quantity: i.quantity,
                size: i.size || '',
                color: i.color || '',
            })),
            p_delivery_method: form.method,
            p_delivery_address:
                form.method === 'delivery'
                    ? {
                        street: form.street.trim(),
                        suburb: form.suburb.trim(),
                        city: form.city.trim(),
                        province: form.province,
                        postal_code: form.postalCode.trim(),
                    }
                    : null,
            p_notes: form.notes.trim(),
            p_contact_name: form.name.trim(),
            p_contact_phone: form.phone.trim(),
        })

        if (error) {
            console.error(error)
            setSubmitError(error.message || 'Something went wrong placing your order. Please try again.')
            setSubmitting(false)
            return
        }

        const number = data?.[0]?.new_order_number
        clear()
        navigate(`/account${number ? `?placed=${number}` : ''}`, { replace: true })
    }

    return (
        <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
            <div className="mx-auto max-w-6xl">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                    <Link to="/cart" className="text-sm text-muted transition-colors hover:text-white">
                        ← Back to cart
                    </Link>
                    <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">Checkout</h1>
                </motion.div>

                <form onSubmit={handleSubmit} noValidate className="mt-12 grid gap-10 lg:grid-cols-3">
                    <div className="space-y-8 lg:col-span-2">
                        {/* Contact */}
                        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
                            <h2 className="text-lg font-semibold text-white">Your details</h2>
                            <div className="mt-6 grid gap-6 sm:grid-cols-2">
                                <Field label="Full name" required error={errors.name}>
                                    <input className={inputClass} value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} />
                                </Field>
                                <Field label="Phone / WhatsApp" required error={errors.phone}>
                                    <input type="tel" className={inputClass} value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={40} />
                                </Field>
                            </div>
                        </section>

                        {/* Delivery */}
                        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
                            <h2 className="text-lg font-semibold text-white">Collection or delivery</h2>

                            <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                {[
                                    { value: 'collection', title: 'Collect from us', text: 'We tell you when it is ready.' },
                                    { value: 'delivery', title: 'Deliver to me', text: 'Delivery across South Africa.' },
                                ].map((o) => (
                                    <label
                                        key={o.value}
                                        className={cn(
                                            'cursor-pointer rounded-2xl border p-4 transition-colors',
                                            form.method === o.value ? 'border-brand bg-brand/10' : 'border-line hover:border-brand/50'
                                        )}
                                    >
                                        <input
                                            type="radio"
                                            name="method"
                                            value={o.value}
                                            checked={form.method === o.value}
                                            onChange={set('method')}
                                            className="sr-only"
                                        />
                                        <span className="block font-semibold text-white">{o.title}</span>
                                        <span className="mt-1 block text-sm text-muted">{o.text}</span>
                                    </label>
                                ))}
                            </div>

                            {form.method === 'delivery' && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="mt-6 grid gap-6 overflow-hidden sm:grid-cols-2"
                                >
                                    <Field label="Street address" required error={errors.street} className="sm:col-span-2">
                                        <input className={inputClass} value={form.street} onChange={set('street')} autoComplete="street-address" maxLength={200} />
                                    </Field>
                                    <Field label="Suburb">
                                        <input className={inputClass} value={form.suburb} onChange={set('suburb')} maxLength={100} />
                                    </Field>
                                    <Field label="City / town" required error={errors.city}>
                                        <input className={inputClass} value={form.city} onChange={set('city')} autoComplete="address-level2" maxLength={100} />
                                    </Field>
                                    <Field label="Province" required error={errors.province}>
                                        <select className={inputClass} value={form.province} onChange={set('province')}>
                                            <option value="">Choose a province</option>
                                            {PROVINCES.map((p) => (
                                                <option key={p} value={p}>{p}</option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Postal code" required error={errors.postalCode}>
                                        <input inputMode="numeric" className={inputClass} value={form.postalCode} onChange={set('postalCode')} autoComplete="postal-code" maxLength={4} />
                                    </Field>
                                </motion.div>
                            )}
                        </section>

                        {/* Notes */}
                        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
                            <Field label="Notes" hint="Logo placement, deadlines, anything we should know.">
                                <textarea rows={4} maxLength={1900} className={inputClass} value={form.notes} onChange={set('notes')} />
                            </Field>
                        </section>
                    </div>

                    {/* Summary */}
                    <aside className="h-fit rounded-3xl border border-line bg-surface p-7 lg:sticky lg:top-32">
                        <h2 className="text-lg font-semibold text-white">Your order</h2>
                        <ul className="mt-5 space-y-3 text-sm">
                            {items.map((i) => (
                                <li key={i.key} className="flex justify-between gap-4">
                  <span className="text-muted">
                    {i.quantity} × <span className="text-white">{i.name}</span>
                      {(i.size || i.color) && ` (${[i.size, i.color].filter(Boolean).join(', ')})`}
                  </span>
                                    <span className="shrink-0 text-white">
                    {i.price != null ? formatPrice(i.price * i.quantity) : '—'}
                  </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                            <span className="text-muted">Estimated total</span>
                            <span className="font-display text-xl font-bold text-white">
                {total !== null ? formatPrice(total) : 'To be confirmed'}
              </span>
                        </div>

                        <p className="mt-5 text-xs leading-relaxed text-muted">
                            You won't pay anything now. Our team will confirm the final price and send a proof for your
                            approval before production starts.
                        </p>

                        {submitError && (
                            <p className="mt-5 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">
                                {submitError}
                            </p>
                        )}

                        <Button type="submit" disabled={submitting} className="mt-6 w-full disabled:cursor-not-allowed disabled:opacity-60">
                            {submitting ? 'Placing order...' : 'Place order'}
                        </Button>
                    </aside>
                </form>
            </div>
        </div>
    )
}