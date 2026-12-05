import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import GridBackground from '@/components/ui/GridBackground'
import Spotlight from '@/components/ui/Spotlight'
import Button from '@/components/ui/Button'
import Field, { inputClass } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

// Only allow redirects to pages on our own site
function safeNext(raw) {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'
}

function friendly(message = '') {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Incorrect email or password.'
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the link.'
  if (m.includes('already registered')) return 'An account with this email already exists. Try signing in.'
  if (m.includes('rate limit')) return 'Too many attempts. Please wait a few minutes and try again.'
  return 'Something went wrong. Please try again.'
}

export default function Auth() {
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { user, loading, signIn, signUp } = useAuth()

  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)
  const [checkEmail, setCheckEmail] = useState(false)

  // Already signed in (or just signed in): go where they were heading
  if (!loading && user) return <Navigate to={next} replace />

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
  }

  function validate() {
    const e = {}
    if (mode === 'signup' && !form.fullName.trim()) e.fullName = 'Please tell us your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
    if (form.password.length < 8) e.password = 'Your password needs at least 8 characters.'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage(null)

    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSubmitting(true)
    try {
      if (mode === 'signin') {
        const { error } = await signIn(form.email.trim(), form.password)
        if (error) setMessage(friendly(error.message))
      } else {
        const { data, error } = await signUp(form.email.trim(), form.password, form.fullName.trim())
        if (error) setMessage(friendly(error.message))
        else if (!data.session) setCheckEmail(true)
      }
    } catch (err) {
      console.error(err)
      setMessage('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function switchMode(m) {
    setMode(m)
    setErrors({})
    setMessage(null)
  }

  return (
      <GridBackground className="min-h-screen">
        <Spotlight />
        <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 pb-16 pt-32">
          <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="rounded-3xl border border-line bg-surface/90 p-8 backdrop-blur"
          >
            {checkEmail ? (
                <div className="py-6 text-center">
                  <h1 className="text-2xl font-bold text-white">Check your email</h1>
                  <p className="mt-3 text-muted">
                    We sent a confirmation link to <strong className="text-white">{form.email}</strong>. Click it
                    to finish creating your account, then come back and sign in.
                  </p>
                  <Button
                      variant="ghost"
                      className="mt-8"
                      onClick={() => {
                        setCheckEmail(false)
                        switchMode('signin')
                      }}
                  >
                    Back to sign in
                  </Button>
                </div>
            ) : (
                <>
                  <h1 className="text-center text-3xl font-bold text-white">
                    {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                  </h1>
                  <p className="mt-2 text-center text-sm text-muted">
                    {mode === 'signin'
                        ? 'Sign in to track your quotes and orders.'
                        : 'Save your details and track your orders.'}
                  </p>

                  {/* Mode switch */}
                  <div className="mt-8 grid grid-cols-2 rounded-full border border-line bg-surface-2 p-1">
                    {[
                      { id: 'signin', label: 'Sign in' },
                      { id: 'signup', label: 'Create account' },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => switchMode(t.id)}
                            className={cn(
                                'relative cursor-pointer rounded-full py-2 text-sm font-medium transition-colors',
                                mode === t.id ? 'text-white' : 'text-muted hover:text-white'
                            )}
                        >
                          {mode === t.id && (
                              <motion.span
                                  layoutId="auth-pill"
                                  className="absolute inset-0 rounded-full bg-brand"
                                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              />
                          )}
                          <span className="relative z-10">{t.label}</span>
                        </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                    {mode === 'signup' && (
                        <Field label="Full name" error={errors.fullName}>
                          <input className={inputClass} value={form.fullName} onChange={set('fullName')} autoComplete="name" maxLength={120} />
                        </Field>
                    )}
                    <Field label="Email" error={errors.email}>
                      <input type="email" className={inputClass} value={form.email} onChange={set('email')} autoComplete="email" />
                    </Field>
                    <Field label="Password" error={errors.password} hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
                      <input
                          type="password"
                          className={inputClass}
                          value={form.password}
                          onChange={set('password')}
                          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      />
                    </Field>

                    {message && (
                        <p className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-brand-light">
                          {message}
                        </p>
                    )}

                    <Button type="submit" disabled={submitting} className="w-full disabled:cursor-not-allowed disabled:opacity-60">
                      {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
                    </Button>
                  </form>
                </>
            )}
          </motion.div>
        </div>
      </GridBackground>
  )
}