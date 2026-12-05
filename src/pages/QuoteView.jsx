import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import Button from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { invokeFunction } from '@/lib/functions'
import { fmtDate } from '@/lib/quoteMessage'
import { formatPrice } from '@/lib/utils'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function Shell({ children }) {
    return (
        <div className="min-h-screen bg-ink px-6 pb-28 pt-36">
            <div className="mx-auto max-w-2xl">{children}</div>
        </div>
    )
}

export default function QuoteView() {
    const { token } = useParams()
    const [quote, setQuote] = useState(null)
    const [loading, setLoading] = useState(true)
    const [accepting, setAccepting] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        let active = true

        if (!UUID.test(token)) {
            setLoading(false)
            return
        }

        supabase.rpc('get_quote_by_token', { p_token: token }).then(({ data }) => {
            if (!active) return
            setQuote(data?.[0] ?? null)
            setLoading(false)
        })

        return () => {
            active = false
        }
    }, [token])

    async function accept() {
        setAccepting(true)
        setError(null)
        const result = await invokeFunction('quote-accepted', { token })
        setAccepting(false)

        if (result.ok) setQuote((q) => ({ ...q, accepted_at: new Date().toISOString() }))
        else setError(result.message)
    }

    if (loading) {
        return (
            <Shell>
                <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
            </Shell>
        )
    }

    if (!quote) {
        return (
            <Shell>
                <div className="rounded-3xl border border-line bg-surface p-10 text-center">
                    <h1 className="text-3xl font-bold text-white">Quote not found</h1>
                    <p className="mt-3 text-muted">
                        This link is not valid, or the quote has not been issued yet. If you think this is a mistake, please
                        get in touch.
                    </p>
                    <Button as={Link} to="/contact" className="mt-8">
                        Contact us
                    </Button>
                </div>
            </Shell>
        )
    }

    const first = quote.name.trim().split(/\s+/)[0]
    const accepted = Boolean(quote.accepted_at)
    const expired = !accepted && quote.quote_valid_until && new Date().toISOString().slice(0, 10) > quote.quote_valid_until
    const unavailable = quote.status === 'lost' && !accepted

    return (
        <Shell>
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="rounded-3xl border border-line bg-surface p-8 sm:p-12"
            >
                <p className="text-xs font-medium uppercase tracking-widest text-brand-light">LYNN Printing & Embroidery</p>
                <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">Your quote</h1>
                <p className="mt-3 text-muted">
                    Hi {first}, thank you for your enquiry{quote.service ? ` about ${quote.service}` : ''}.
                </p>

                <div className="mt-10 rounded-2xl border border-brand/30 bg-brand/5 p-6">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted">Total</p>
                    <p className="mt-2 font-display text-5xl font-bold text-white">{formatPrice(quote.quote_amount)}</p>
                    {quote.quote_valid_until && (
                        <p className="mt-3 text-sm text-muted">Valid until {fmtDate(quote.quote_valid_until)}</p>
                    )}
                </div>

                {quote.quote_note && (
                    <div className="mt-8">
                        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">From our team</h2>
                        <p className="mt-2 whitespace-pre-wrap leading-relaxed text-white">{quote.quote_note}</p>
                    </div>
                )}

                {quote.description && (
                    <div className="mt-8">
                        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">Your request</h2>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{quote.description}</p>
                    </div>
                )}

                <div className="mt-10 border-t border-line pt-8">
                    {accepted ? (
                        <div className="text-center">
                            <motion.svg viewBox="0 0 52 52" className="mx-auto h-20 w-20">
                                <motion.circle
                                    cx="26" cy="26" r="24" fill="none" stroke="var(--color-brand)" strokeWidth="2"
                                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }}
                                />
                                <motion.path
                                    d="M15 27l8 8 15-17" fill="none" stroke="white" strokeWidth="3"
                                    strokeLinecap="round" strokeLinejoin="round"
                                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.5 }}
                                />
                            </motion.svg>
                            <h2 className="mt-5 text-2xl font-bold text-white">Quote accepted. Thank you!</h2>
                            <p className="mt-2 text-muted">
                                Our team will be in touch to arrange your proof and the next steps.
                            </p>
                        </div>
                    ) : expired || unavailable ? (
                        <div className="text-center">
                            <h2 className="text-xl font-bold text-white">
                                {expired ? 'This quote has expired' : 'This quote is no longer available'}
                            </h2>
                            <p className="mt-2 text-muted">Please get in touch and we will gladly update it for you.</p>
                            <Button as={Link} to="/contact" className="mt-6">
                                Contact us
                            </Button>
                        </div>
                    ) : (
                        <div className="text-center">
                            <Button onClick={accept} disabled={accepting} className="w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                                {accepting ? 'Accepting...' : 'Accept this quote'}
                            </Button>
                            <p className="mt-4 text-xs text-muted">
                                Accepting lets us know you would like to go ahead. We will arrange your proof before anything
                                goes into production. Questions?{' '}
                                <Link to="/contact" className="text-brand-light hover:underline">Contact us</Link>.
                            </p>
                            {error && (
                                <p className="mt-4 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{error}</p>
                            )}
                        </div>
                    )}
                </div>
            </motion.div>
        </Shell>
    )
}