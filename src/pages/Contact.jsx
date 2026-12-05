import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'
import ContactIcon from '@/components/ui/ContactIcon'
import { supabase } from '@/lib/supabase'
import { hasAnyContact, telHref, useContact, whatsappUrl } from '@/lib/contact'

const EMPTY = { name: '', email: '', phone: '', message: '' }
const RATE_KEY = 'lynn_last_contact'

function validate(form) {
  const e = {}
  if (!form.name.trim()) e.name = 'Please tell us your name.'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
  if (form.phone.trim() && !/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) e.phone = 'Please enter a valid phone number.'
  if (form.message.trim().length < 10) e.message = 'Please write a short message.'
  return e
}

function InfoCard({ item }) {
  const inner = (
      <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
        <ContactIcon name={item.icon} size={22} />
      </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">{item.label}</p>
          <p className="mt-1 whitespace-pre-line break-words text-white">{item.value}</p>
        </div>
      </>
  )

  const base = 'flex items-start gap-4 rounded-2xl border border-line bg-surface p-5'

  return item.href ? (
      <a
          href={item.href}
          target={item.external ? '_blank' : undefined}
          rel={item.external ? 'noreferrer' : undefined}
          className={`${base} transition-colors hover:border-brand/60`}
      >
        {inner}
      </a>
  ) : (
      <div className={base}>{inner}</div>
  )
}

export default function Contact() {
  const { contact, loaded } = useContact()

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [done, setDone] = useState(false)

  const honeypot = useRef(null)
  const startedAt = useRef(Date.now())

  const items = [
    contact.phone && { icon: 'phone', label: 'Phone', value: contact.phone, href: telHref(contact.phone) },
    contact.whatsapp && { icon: 'chat', label: 'WhatsApp', value: contact.whatsapp, href: whatsappUrl(contact.whatsapp), external: true },
    contact.email && { icon: 'mail', label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    contact.address && { icon: 'pin', label: 'Address', value: contact.address },
    contact.hours && { icon: 'clock', label: 'Opening hours', value: contact.hours },
  ].filter(Boolean)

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

    // Spam traps (same as the quote form)
    if (honeypot.current?.value || Date.now() - startedAt.current < 3000) {
      setDone(true)
      return
    }

    try {
      const last = Number(localStorage.getItem(RATE_KEY) || 0)
      if (Date.now() - last < 30000) {
        setSubmitError('Please wait a moment before sending another message.')
        return
      }
    } catch {
      /* storage blocked, ignore */
    }

    setSubmitting(true)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const userId = sessionData.session?.user?.id ?? null

      const { error } = await supabase.from('quotes').insert({
        user_id: userId,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        service: 'General enquiry',
        description: form.message.trim(),
      })
      if (error) throw error

      try {
        localStorage.setItem(RATE_KEY, String(Date.now()))
      } catch {
        /* ignore */
      }
      setDone(true)
    } catch (err) {
      console.error(err)
      setSubmitError('Something went wrong sending your message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const mapQuery = encodeURIComponent(contact.address.replace(/\n/g, ', '))

  return (
      <PageHeader eyebrow="Talk to us" title="Contact us" subtitle="Get in touch with the LYNN team.">
        <section className="bg-ink px-6 py-16">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-5">
            {/* Details */}
            <div className="space-y-4 lg:col-span-2">
              {!loaded ? (
                  Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
                  ))
              ) : hasAnyContact(contact) ? (
                  items.map((item) => <InfoCard key={item.label} item={item} />)
              ) : (
                  <div className="rounded-2xl border border-dashed border-line p-6 text-muted">
                    Our contact details are coming soon. In the meantime, send us a message using the form, or{' '}
                    <Link to="/quote" className="text-brand-light hover:underline">request a quote</Link>.
                  </div>
              )}

              {(contact.facebook || contact.instagram) && (
                  <div className="flex gap-3 pt-2">
                    {contact.facebook && (
                        <a href={contact.facebook} target="_blank" rel="noreferrer" className="rounded-full border border-line px-5 py-2 text-sm text-white transition-colors hover:border-brand">
                          Facebook
                        </a>
                    )}
                    {contact.instagram && (
                        <a href={contact.instagram} target="_blank" rel="noreferrer" className="rounded-full border border-line px-5 py-2 text-sm text-white transition-colors hover:border-brand">
                          Instagram
                        </a>
                    )}
                  </div>
              )}
            </div>

            {/* Message form */}
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10 lg:col-span-3">
              <h2 className="text-2xl font-bold text-white">Send us a message</h2>
              <p className="mt-2 text-sm text-muted">
                Need pricing for a specific job? <Link to="/quote" className="text-brand-light hover:underline">Request a quote</Link> instead.
              </p>

              {done ? (
                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-12 text-center">
                    <h3 className="text-2xl font-bold text-white">Thank you!</h3>
                    <p className="mt-3 text-muted">We have received your message and will get back to you.</p>
                    <Button
                        variant="ghost"
                        className="mt-8"
                        onClick={() => {
                          setForm(EMPTY)
                          setDone(false)
                          startedAt.current = Date.now()
                        }}
                    >
                      Send another message
                    </Button>
                  </motion.div>
              ) : (
                  <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <Field label="Full name" required error={errors.name}>
                        <input className={inputClass} value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} />
                      </Field>
                      <Field label="Email" required error={errors.email}>
                        <input type="email" className={inputClass} value={form.email} onChange={set('email')} autoComplete="email" maxLength={200} />
                      </Field>
                    </div>
                    <Field label="Phone / WhatsApp" error={errors.phone}>
                      <input type="tel" className={inputClass} value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={40} />
                    </Field>
                    <Field label="Message" required error={errors.message}>
                      <textarea rows={5} maxLength={3500} className={inputClass} value={form.message} onChange={set('message')} />
                    </Field>

                    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <label>
                        Website
                        <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
                      </label>
                    </div>

                    {submitError && (
                        <p className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">{submitError}</p>
                    )}

                    <Button type="submit" disabled={submitting} className="w-full disabled:cursor-not-allowed disabled:opacity-60">
                      {submitting ? 'Sending...' : 'Send message'}
                    </Button>
                  </form>
              )}
            </div>
          </div>

          {/* Map */}
          {contact.address && (
              <div className="mx-auto mt-14 max-w-6xl">
                <div className="h-80 overflow-hidden rounded-3xl border border-line">
                  <iframe
                      title="Map"
                      src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-full w-full border-0"
                      style={{ filter: 'invert(92%) hue-rotate(180deg) contrast(0.9)' }}
                  />
                </div>
                <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-block text-sm text-brand-light hover:underline"
                >
                  Open in Google Maps →
                </a>
              </div>
          )}
        </section>
      </PageHeader>
  )
}