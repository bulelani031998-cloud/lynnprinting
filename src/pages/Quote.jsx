import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'
import FileDrop from '@/components/ui/FileDrop'
import ContactIcon from '@/components/ui/ContactIcon'
import { services } from '@/data/services'
import { supabase } from '@/lib/supabase'
import { uploadArtwork } from '@/lib/media'
import { telHref, useContact, whatsappUrl } from '@/lib/contact'

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  company: '',
  service: '',
  quantity: '',
  description: '',
}

const RATE_KEY = 'lynn_last_quote'

function validate(form) {
  const e = {}
  if (!form.name.trim()) e.name = 'Please tell us your name.'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
  if (form.phone.trim() && !/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) e.phone = 'Please enter a valid phone number.'
  if (form.quantity.trim() && !/^[1-9]\d{0,6}$/.test(form.quantity.trim())) e.quantity = 'Please enter a whole number.'
  if (form.description.trim().length < 10) e.description = 'Please tell us a bit more about what you need.'
  return e
}

function SuccessState({ name, onReset }) {
  return (
      <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center py-12 text-center"
      >
        <motion.svg viewBox="0 0 52 52" className="h-24 w-24">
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
        <h2 className="mt-6 text-3xl font-bold text-white">Thank you{name ? `, ${name.split(' ')[0]}` : ''}!</h2>
        <p className="mt-3 max-w-sm text-muted">
          We have received your request and will come back to you with a quote.
        </p>
        <Button variant="ghost" onClick={onReset} className="mt-8">
          Send another request
        </Button>
      </motion.div>
  )
}

export default function Quote() {
  const [searchParams] = useSearchParams()
  const productSlug = searchParams.get('product')
  const size = searchParams.get('size')
  const color = searchParams.get('color')
  const { contact } = useContact()

  const [form, setForm] = useState(EMPTY)
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState(null)
  const [errors, setErrors] = useState({})
  const [product, setProduct] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [done, setDone] = useState(false)

  const honeypot = useRef(null)
  const startedAt = useRef(Date.now())

  // Pre-fill the service from ?service=
  useEffect(() => {
    const service = searchParams.get('service')
    if (service && services.some((s) => s.name === service)) {
      setForm((f) => ({ ...f, service }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Look up the product from ?product=
  useEffect(() => {
    if (!productSlug) return
    let active = true
    supabase
        .from('products')
        .select('id, name')
        .eq('slug', productSlug)
        .maybeSingle()
        .then(({ data }) => {
          if (!active || !data) return
          setProduct(data)
          setForm((f) =>
              f.service ? f : { ...f, service: services.some((s) => s.name === data.name) ? data.name : '' }
          )
        })
    return () => {
      active = false
    }
  }, [productSlug])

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

    // Spam traps: hidden field filled in, or form sent impossibly fast. Pretend it worked.
    if (honeypot.current?.value || Date.now() - startedAt.current < 3000) {
      setDone(true)
      return
    }

    // Simple rate limit: one request every 30 seconds per browser
    try {
      const last = Number(localStorage.getItem(RATE_KEY) || 0)
      if (Date.now() - last < 30000) {
        setSubmitError('Please wait a moment before sending another request.')
        return
      }
    } catch {
      /* storage blocked, ignore */
    }

    setSubmitting(true)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const userId = sessionData.session?.user?.id ?? null

      let artworkPath = null
      if (file) artworkPath = await uploadArtwork(file, userId)

      const details = [
        product && `Product: ${product.name}`,
        size && `Size: ${size}`,
        color && `Colour: ${color}`,
      ].filter(Boolean)
      const description = [...details, form.description.trim()].join('\n')

      const { error } = await supabase.from('quotes').insert({
        user_id: userId,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        company: form.company.trim() || null,
        service: form.service || null,
        product_id: product?.id ?? null,
        quantity: form.quantity.trim() ? parseInt(form.quantity, 10) : null,
        description,
        artwork_url: artworkPath,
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
      setSubmitError('Something went wrong sending your request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setForm(EMPTY)
    setFile(null)
    setErrors({})
    setDone(false)
    startedAt.current = Date.now()
  }

  const steps = [
    { n: '01', title: 'Send your request', text: 'Tell us what you need and upload your logo if you have one.' },
    { n: '02', title: 'We come back to you', text: 'We review the details and send you a quote.' },
    { n: '03', title: 'Approve your proof', text: 'You approve a digital proof before production starts.' },
  ]

  const talkLinks = [
    contact.phone && { icon: 'phone', label: contact.phone, href: telHref(contact.phone) },
    contact.whatsapp && { icon: 'chat', label: `WhatsApp ${contact.whatsapp}`, href: whatsappUrl(contact.whatsapp), external: true },
    contact.email && { icon: 'mail', label: contact.email, href: `mailto:${contact.email}` },
  ].filter(Boolean)

  return (
      <PageHeader
          eyebrow="Get started"
          title="Request a quote"
          subtitle="Tell us what you need and we will come back to you."
      >
        <section className="bg-ink px-6 pb-28 pt-4">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-5">
            {/* Form card */}
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10 lg:col-span-3">
              {done ? (
                  <SuccessState name={form.name} onReset={reset} />
              ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    {(product || size || color) && (
                        <div className="rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-white">
                          <span className="text-muted">Quote for: </span>
                          <strong>{product?.name ?? 'Selected product'}</strong>
                          {size && <span className="text-muted"> · Size {size}</span>}
                          {color && <span className="text-muted"> · {color}</span>}
                        </div>
                    )}

                    <div className="grid gap-6 sm:grid-cols-2">
                      <Field label="Full name" required error={errors.name}>
                        <input className={inputClass} value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} />
                      </Field>
                      <Field label="Email" required error={errors.email}>
                        <input type="email" className={inputClass} value={form.email} onChange={set('email')} autoComplete="email" maxLength={200} />
                      </Field>
                      <Field label="Phone / WhatsApp" error={errors.phone}>
                        <input type="tel" className={inputClass} value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={40} />
                      </Field>
                      <Field label="Company or organisation">
                        <input className={inputClass} value={form.company} onChange={set('company')} autoComplete="organization" maxLength={150} />
                      </Field>
                      <Field label="Service">
                        <select className={inputClass} value={form.service} onChange={set('service')}>
                          <option value="">Choose a service</option>
                          {services.map((s) => (
                              <option key={s.name} value={s.name}>{s.name}</option>
                          ))}
                          <option value="Something else">Something else</option>
                        </select>
                      </Field>
                      <Field label="Quantity" error={errors.quantity} hint="Roughly how many items?">
                        <input inputMode="numeric" className={inputClass} value={form.quantity} onChange={set('quantity')} maxLength={7} />
                      </Field>
                    </div>

                    <Field label="What do you need?" required error={errors.description}>
                  <textarea
                      rows={5}
                      maxLength={3500}
                      className={inputClass}
                      value={form.description}
                      onChange={set('description')}
                      placeholder="e.g. 30 golf shirts with our logo embroidered on the chest, in black and red."
                  />
                    </Field>

                    <FileDrop file={file} onChange={setFile} error={fileError} onError={setFileError} />

                    {/* Honeypot: hidden from people, bots fill it in */}
                    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <label>
                        Website
                        <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
                      </label>
                    </div>

                    {submitError && (
                        <p className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">
                          {submitError}
                        </p>
                    )}

                    <Button type="submit" disabled={submitting} className="w-full disabled:cursor-not-allowed disabled:opacity-60">
                      {submitting ? 'Sending...' : 'Send request'}
                    </Button>
                  </form>
              )}
            </div>

            {/* Side panel */}
            <aside className="space-y-8 lg:col-span-2">
              <div className="rounded-3xl border border-line bg-surface/60 p-8">
                <h3 className="text-lg font-semibold text-white">What happens next</h3>
                <ul className="mt-6 space-y-6">
                  {steps.map((s) => (
                      <li key={s.n} className="flex gap-4">
                        <span className="font-display text-2xl font-bold text-brand/70">{s.n}</span>
                        <div>
                          <h4 className="font-semibold text-white">{s.title}</h4>
                          <p className="mt-1 text-sm text-muted">{s.text}</p>
                        </div>
                      </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-line bg-surface/60 p-8">
                <h3 className="text-lg font-semibold text-white">Prefer to talk?</h3>
                {talkLinks.length ? (
                    <ul className="mt-4 space-y-3">
                      {talkLinks.map((l) => (
                          <li key={l.label}>
                            <a
                                href={l.href}
                                target={l.external ? '_blank' : undefined}
                                rel={l.external ? 'noreferrer' : undefined}
                                className="flex items-center gap-3 text-sm text-muted transition-colors hover:text-white"
                            >
                              <ContactIcon name={l.icon} size={16} className="shrink-0 text-brand-light" />
                              <span className="break-all">{l.label}</span>
                            </a>
                          </li>
                      ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-sm text-muted">Phone and WhatsApp details coming soon.</p>
                )}
              </div>
            </aside>
          </div>
        </section>
      </PageHeader>
  )
}