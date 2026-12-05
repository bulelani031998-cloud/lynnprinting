import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { invokeFunction } from '@/lib/functions'
import { buildQuoteMessage } from '@/lib/quoteMessage'
import { whatsappUrl } from '@/lib/contact'
import Button from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { cn } from '@/lib/utils'

const formatDateTime = (iso) =>
    new Date(iso).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })

function defaultValidUntil() {
    const d = new Date()
    d.setDate(d.getDate() + 14)
    return d.toISOString().slice(0, 10)
}

export default function SendQuotePanel({ quote, onUpdated }) {
    const [amount, setAmount] = useState(quote.quote_amount != null ? String(quote.quote_amount) : '')
    const [validUntil, setValidUntil] = useState(quote.quote_valid_until ?? defaultValidUntil())
    const [note, setNote] = useState(quote.quote_note ?? '')
    const [busy, setBusy] = useState(null)
    const [error, setError] = useState(null)
    const [info, setInfo] = useState(null)

    const link = `${window.location.origin}/quote/${quote.quote_token}`
    const wa = whatsappUrl(quote.phone)
    const subject = 'Your quote from LYNN Printing & Embroidery'

    function readAmount() {
        const text = amount.trim().replace(',', '.')
        if (!/^\d{1,8}(\.\d{1,2})?$/.test(text) || Number(text) <= 0) {
            throw new Error('Please enter a valid price, for example 1250 or 1250,50.')
        }
        return Number(text)
    }

    // Saves the price details. markSent also marks the quote as sent, so the customer's link starts working.
    async function save({ markSent }) {
        const value = readAmount()
        if (!validUntil) throw new Error('Please choose a valid-until date.')
        if (validUntil < new Date().toISOString().slice(0, 10)) throw new Error('The valid-until date is in the past.')

        const patch = {
            quote_amount: value,
            quote_note: note.trim() || null,
            quote_valid_until: validUntil,
        }

        if (markSent) {
            patch.quote_sent_at = quote.quote_sent_at ?? new Date().toISOString()
            if (['new', 'contacted'].includes(quote.status)) patch.status = 'quoted'
        }

        const { data, error } = await supabase.from('quotes').update(patch).eq('id', quote.id).select('id')
        if (error || !data?.length) throw new Error(error?.message || 'Could not save the quote.')

        onUpdated(patch)
        return patch
    }

    function messageFor(patch) {
        return buildQuoteMessage({
            name: quote.name,
            service: quote.service || quote.products?.name,
            amount: patch.quote_amount,
            note: patch.quote_note,
            validUntil: patch.quote_valid_until,
            link,
        })
    }

    async function run(kind, task) {
        setBusy(kind)
        setError(null)
        setInfo(null)
        try {
            await task()
        } catch (err) {
            setError(err.message)
        } finally {
            setBusy(null)
        }
    }

    const sendEmail = () =>
        run('email', async () => {
            await save({ markSent: false })
            const result = await invokeFunction('send-quote', {
                kind: 'quote',
                id: quote.id,
                siteUrl: window.location.origin,
            })

            if (!result.ok) {
                throw new Error(
                    result.code === 'no_email'
                        ? 'Email is not set up yet. Use Copy message, WhatsApp or Email app below instead.'
                        : result.message
                )
            }

            onUpdated({ quote_sent_at: result.data.sentAt, status: result.data.status })
            setInfo(`Quote emailed to ${quote.email}.`)
        })

    const copyMessage = () =>
        run('copy', async () => {
            const patch = await save({ markSent: true })
            await navigator.clipboard.writeText(messageFor(patch))
            setInfo('Message copied. Paste it into any email or chat.')
        })

    const openWhatsApp = () => {
        // Open the tab straight away so the browser does not block it as a popup
        const tab = window.open('', '_blank')
        return run('whatsapp', async () => {
            try {
                const patch = await save({ markSent: true })
                const url = `${wa}?text=${encodeURIComponent(messageFor(patch))}`
                if (tab) tab.location.href = url
                else window.open(url, '_blank')
            } catch (err) {
                tab?.close()
                throw err
            }
        })
    }

    const openEmailApp = () =>
        run('mailto', async () => {
            const patch = await save({ markSent: true })
            window.location.href = `mailto:${quote.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageFor(patch))}`
        })

    const disabled = busy !== null

    return (
        <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5">
            <h4 className="text-sm font-semibold text-white">Send a quote</h4>

            {quote.quote_sent_at && (
                <p className="mt-2 text-xs text-muted">
                    Sent {formatDateTime(quote.quote_sent_at)}
                    {quote.accepted_at && (
                        <span className="ml-2 font-semibold text-emerald-300">
              · Accepted by customer {formatDateTime(quote.accepted_at)}
            </span>
                    )}
                </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">Total price (R)</span>
                    <input
                        inputMode="decimal"
                        className={inputClass}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 4500"
                    />
                </label>
                <label className="block">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">Valid until</span>
                    <input
                        type="date"
                        className={inputClass}
                        value={validUntil}
                        onChange={(e) => setValidUntil(e.target.value)}
                    />
                </label>
                <label className="block sm:col-span-2">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted">
            Note to the customer <span className="font-normal normal-case">(optional)</span>
          </span>
                    <textarea
                        rows={3}
                        maxLength={1900}
                        className={inputClass}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Includes VAT and embroidery of 30 shirts. 50% deposit required."
                    />
                </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button onClick={sendEmail} disabled={disabled} className="py-2.5 disabled:cursor-not-allowed disabled:opacity-60">
                    {busy === 'email' ? 'Sending...' : quote.quote_sent_at ? 'Resend quote by email' : 'Send quote by email'}
                </Button>

                <span className="text-xs text-muted">or</span>

                {[
                    { id: 'copy', label: 'Copy message', onClick: copyMessage, show: true },
                    { id: 'whatsapp', label: 'WhatsApp', onClick: openWhatsApp, show: Boolean(wa) },
                    { id: 'mailto', label: 'Email app', onClick: openEmailApp, show: true },
                ]
                    .filter((b) => b.show)
                    .map((b) => (
                        <button
                            key={b.id}
                            type="button"
                            onClick={b.onClick}
                            disabled={disabled}
                            className={cn(
                                'cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-medium text-white transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-60'
                            )}
                        >
                            {b.label}
                        </button>
                    ))}
            </div>

            <p className="mt-3 text-xs text-muted">
                Will be sent to <span className="text-white">{quote.email}</span>. The customer gets a private link where they can accept online.
            </p>

            {error && <p className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>}
            {info && <p className="mt-3 text-sm text-emerald-300">{info}</p>}
        </div>
    )
}