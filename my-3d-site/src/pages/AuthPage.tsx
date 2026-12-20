import { useEffect, useId, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../auth/AuthProvider'
import { Link, navigate } from '../router'
import { LogoMark, SlideButton } from '../components/ui'

const perks = ['Save a watchlist of coins', 'See live rates for your coins on one page', 'Free. No deposit, no referral code']

/** Where to go after logging in: ?next=/admin and the like (pages on this site only), else the account page. */
function nextPage() {
  const next = new URLSearchParams(location.search).get('next') ?? ''
  return /^\/[a-z]+$/.test(next) ? next : '/account'
}

function Field({
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  hint,
  right,
}: {
  label: string
  type?: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
  hint?: string
  right?: React.ReactNode
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[11px] text-ink/55">
        {label}
      </label>
      <span className="flex items-center rounded-2xl bg-mist ring-blue/40 focus-within:ring-2">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-describedby={hint ? id + '-hint' : undefined}
          required
          className="min-h-11 w-full bg-transparent px-4 py-3 text-[13px] outline-none"
        />
        {right}
      </span>
      {hint && (
        <span id={id + '-hint'} className="mt-1 block text-[10px] text-ink/40">
          {hint}
        </span>
      )}
    </div>
  )
}

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { status, login, signup } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isSignup = mode === 'signup'
  // Switching between log in and sign up keeps where to go afterwards.
  const keepNext = nextPage() === '/account' ? '' : '?next=' + nextPage()

  useEffect(() => {
    document.title = (isSignup ? 'Sign up' : 'Log in') + ' — Stakra'
  }, [isSignup])

  // Already signed in: go to the account page.
  useEffect(() => {
    if (status === 'in') navigate(nextPage(), { replace: true })
  }, [status])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isSignup) await signup({ name, email, password })
      else await login({ email, password })
      navigate(nextPage(), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card mx-auto grid max-w-5xl overflow-hidden md:grid-cols-[1fr_1.1fr]"
      >
        {/* Brand panel */}
        <div className="relative flex flex-col bg-ink p-8 text-white max-md:order-last md:p-10">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-lime text-ink">
            <LogoMark className="h-6 w-6" />
          </span>
          <span className="mt-6 text-[10px] tracking-[0.25em] text-lime">STAKRA ACCOUNT</span>
          <h1 className="mt-3 text-3xl leading-tight font-medium md:text-4xl">
            Track staking,
            <br />
            <span className="text-lavender">your way.</span>
          </h1>
          <ul className="mt-8 space-y-3">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-3 text-[12px] text-white/75">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-lime text-[10px] text-ink">✓</span>
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-[10px] leading-relaxed text-white/40">
            Stakra never asks for your seed phrase or private keys, and never holds your coins.
          </p>
        </div>

        {/* Form */}
        <div className="p-6 md:p-10">
          <div className="grid grid-cols-2 rounded-full bg-mist p-1 text-[12px]">
            {(['login', 'signup'] as const).map((m) => (
              <Link
                key={m}
                href={'/' + m + keepNext}
                aria-current={mode === m ? 'page' : undefined}
                className={`grid min-h-10 place-items-center rounded-full py-2.5 text-center transition pointer-coarse:min-h-11 ${mode === m ? 'bg-white shadow-sm' : 'text-ink/50 hover:text-ink'}`}
              >
                {m === 'login' ? 'Log in' : 'Sign up'}
              </Link>
            ))}
          </div>

          <h2 className="mt-8 text-2xl font-medium md:text-3xl">{isSignup ? 'Create your account' : 'Welcome back'}</h2>
          <p className="mt-2 text-[12px] text-ink/55">
            {isSignup ? 'It takes a few seconds. You only need an email.' : 'Log in to see your watchlist and settings.'}
          </p>

          {status === 'unavailable' && (
            <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-[11px] text-amber-800">
              Accounts are not available on this server right now.
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {isSignup && <Field label="Name" value={name} onChange={setName} autoComplete="name" />}
            <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
            <Field
              label="Password"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={setPassword}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              hint={isSignup ? 'At least 8 characters.' : undefined}
              right={
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="hit relative mr-2 rounded-full px-3 py-1 text-[10px] text-ink/50 hover:bg-white"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? 'Hide' : 'Show'}
                </button>
              }
            />

            {error && (
              <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-[11px] text-rose-600">
                {error}
              </p>
            )}

            <SlideButton type="submit" disabled={busy || status === 'loading'} className="w-full">
              {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
            </SlideButton>
          </form>

          <p className="mt-6 text-center text-[11px] text-ink/55">
            {isSignup ? 'Already have an account? ' : "Don't have an account? "}
            <Link href={(isSignup ? '/login' : '/signup') + keepNext} className="hit relative text-blue underline underline-offset-4">
              {isSignup ? 'Log in' : 'Sign up free'}
            </Link>
          </p>
          <p className="mt-6 text-[10px] leading-relaxed text-ink/40">
            By continuing you agree that staking involves risk and that rates shown are live or estimated, never guaranteed.
          </p>
        </div>
      </motion.div>
    </main>
  )
}
