import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import { supabase } from '@/lib/supabase'

const benefits = [
  { icon: 'factory', title: 'Made in-house', text: 'We produce your orders ourselves, so you deal with one team.' },
  { icon: 'shield', title: 'Proof before production', text: 'Your client approves a digital proof first.' },
  { icon: 'layers', title: 'Bulk orders welcome', text: 'Embroidery, DTF, sublimation and large-format printing.' },
  { icon: 'truck', title: 'Delivery across South Africa', text: 'Collect from us or have orders delivered.' },
]

const EMPTY = { name: '', email: '', phone: '', company: '', message: '' }
const RATE_KEY = 'lynn_last_reseller'

function validate(form) {
  const e = {}
  if (!form.name.trim()) e.name = 'Please tell us your name.'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
  if (form.phone.trim() && !/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) e.phone = 'Please enter a valid phone number.'
  if (!form.company.trim()) e.company = 'Please enter your business name.'
  if (form.message.trim().length < 10) e.message = 'Please tell us a little about your business.'
  return e
}

export default function Resellers() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [done, setDone] = useState(false)

  const honeypot = useRef(null)
  const startedAt = useRef(Date.now())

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

    // Spam traps (see the quote form)
    if (honeypot.current?.value || Date.now() - startedAt.current < 3000) {
      setDone(true)
      return
    }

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

      const { error } = await supabase.from('quotes').insert({
        user_id: userId,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        company: form.company.trim(),
        service: 'Reseller enquiry',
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
      setSubmitError('Something went wrong sending your enquiry. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <PageHeader
          eyebrow="Partners"
          title="Resellers"
          subtitle="Do you sell branded clothing or promotional products? Let's work together."
      >
        <section className="bg-ink px-6 py-20">
          <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
                <motion.div
                    key={b.title}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    className="rounded-3xl border border-line bg-surface p-7"
                >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light/20 to-brand-dark/20 text-brand-light ring-1 ring-brand/30">
                <Icon name={b.icon} size={22} />
              </span>
                  <h3 className="mt-5 text-lg font-semibold text-white">{b.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
                </motion.div>
            ))}
          </div>
        </section>

        <section className="bg-ink px-6 pb-28">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-6 sm:p-10">
            <h2 className="text-2xl font-bold text-white">Reseller enquiry</h2>
            <p className="mt-2 text-sm text-muted">Tell us about your business and we will get back to you.</p>

            {done ? (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-12 text-center">
                  <h3 className="text-2xl font-bold text-white">Thank you!</h3>
                  <p className="mt-3 text-muted">We have received your enquiry and will be in touch.</p>
                  <Button
                      variant="ghost"
                      className="mt-8"
                      onClick={() => {
                        setForm(EMPTY)
                        setDone(false)
                        startedAt.current = Date.now()
                      }}
                  >
                    Send another enquiry
                  </Button>
                </motion.div>
            ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Full name" required error={errors.name}>
                      <input className={inputClass} value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} />
                    </Field>
                    <Field label="Business name" required error={errors.company}>
                      <input className={inputClass} value={form.company} onChange={set('company')} autoComplete="organization" maxLength={150} />
                    </Field>
                    <Field label="Email" required error={errors.email}>
                      <input type="email" className={inputClass} value={form.email} onChange={set('email')} autoComplete="email" maxLength={200} />
                    </Field>
                    <Field label="Phone / WhatsApp" error={errors.phone}>
                      <input type="tel" className={inputClass} value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={40} />
                    </Field>
                  </div>

                  <Field label="About your business" required error={errors.message}>
                <textarea
                    rows={5}
                    maxLength={3500}
                    className={inputClass}
                    value={form.message}
                    onChange={set('message')}
                    placeholder="What do you sell, who are your clients, and roughly what volumes do you expect?"
                />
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
                    {submitting ? 'Sending...' : 'Send enquiry'}
                  </Button>
                </form>
            )}
          </div>
        </section>
      </PageHeader>
  )
}