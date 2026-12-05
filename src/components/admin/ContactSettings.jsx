import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { CONTACT_DEFAULTS, updateContactCache } from '@/lib/contact'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'

function validate(form) {
    const e = {}
    if (form.phone.trim() && !/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) e.phone = 'Use digits, spaces, + or dashes.'
    if (form.whatsapp.trim() && !/^[+\d\s()-]{7,20}$/.test(form.whatsapp.trim())) e.whatsapp = 'Use digits, spaces, + or dashes.'
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
    if (form.facebook.trim() && !/^https:\/\/\S+$/.test(form.facebook.trim())) e.facebook = 'Paste the full link, starting with https://'
    if (form.instagram.trim() && !/^https:\/\/\S+$/.test(form.instagram.trim())) e.instagram = 'Paste the full link, starting with https://'
    return e
}

export default function ContactSettings() {
    const [form, setForm] = useState(null)
    const [errors, setErrors] = useState({})
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        let active = true
        supabase
            .from('site_settings')
            .select('value')
            .eq('key', 'contact')
            .maybeSingle()
            .then(({ data, error }) => {
                if (!active) return
                if (error) setError(error.message)
                setForm({ ...CONTACT_DEFAULTS, ...(data?.value ?? {}) })
            })
        return () => {
            active = false
        }
    }, [])

    const set = (key) => (e) => {
        setForm((f) => ({ ...f, [key]: e.target.value }))
        setSaved(false)
        if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
    }

    async function handleSave(e) {
        e.preventDefault()
        setError(null)
        setSaved(false)

        const errs = validate(form)
        setErrors(errs)
        if (Object.keys(errs).length) return

        const value = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))

        setSaving(true)
        const { data, error } = await supabase
            .from('site_settings')
            .upsert({ key: 'contact', value }, { onConflict: 'key' })
            .select('key')
        setSaving(false)

        if (error || !data?.length) {
            setError(error?.message || 'Could not save. Are you signed in as an admin?')
            return
        }

        updateContactCache(value)
        setForm(value)
        setSaved(true)
    }

    if (!form) {
        return <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
    }

    return (
        <form onSubmit={handleSave} noValidate className="max-w-3xl rounded-3xl border border-line bg-surface p-6 sm:p-10">
            <h3 className="text-lg font-semibold text-white">Contact details</h3>
            <p className="mt-1 text-sm text-muted">
                These appear on the Contact page, the footer and the quote page. Anything you leave empty is simply not shown.
                Only enter details you are happy to show publicly.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <Field label="Phone" error={errors.phone}>
                    <input type="tel" className={inputClass} value={form.phone} onChange={set('phone')} placeholder="e.g. 012 345 6789" maxLength={40} />
                </Field>
                <Field
                    label="WhatsApp number"
                    error={errors.whatsapp}
                    hint="Adds a floating WhatsApp button to the whole site."
                >
                    <input type="tel" className={inputClass} value={form.whatsapp} onChange={set('whatsapp')} placeholder="e.g. 082 345 6789" maxLength={40} />
                </Field>
                <Field label="Email" error={errors.email} className="sm:col-span-2">
                    <input type="email" className={inputClass} value={form.email} onChange={set('email')} maxLength={200} />
                </Field>
                <Field label="Address" className="sm:col-span-2" hint="Also used to show the map on the Contact page.">
                    <textarea rows={2} className={inputClass} value={form.address} onChange={set('address')} maxLength={300} />
                </Field>
                <Field label="Opening hours" className="sm:col-span-2" hint="One line per day or range, e.g. Mon - Fri: 08:00 - 17:00">
                    <textarea rows={3} className={inputClass} value={form.hours} onChange={set('hours')} maxLength={300} />
                </Field>
                <Field label="Facebook link" error={errors.facebook}>
                    <input className={inputClass} value={form.facebook} onChange={set('facebook')} placeholder="https://facebook.com/..." maxLength={300} />
                </Field>
                <Field label="Instagram link" error={errors.instagram}>
                    <input className={inputClass} value={form.instagram} onChange={set('instagram')} placeholder="https://instagram.com/..." maxLength={300} />
                </Field>
            </div>

            {error && (
                <p className="mt-6 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
            )}

            <div className="mt-8 flex items-center gap-4">
                <Button type="submit" disabled={saving} className="disabled:cursor-not-allowed disabled:opacity-60">
                    {saving ? 'Saving...' : 'Save details'}
                </Button>
                {saved && <span className="text-sm text-brand-light">Saved. The site is updated.</span>}
            </div>
        </form>
    )
}