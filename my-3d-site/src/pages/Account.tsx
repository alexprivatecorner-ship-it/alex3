import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { useLivePools } from '../live/rates'
import { Link, navigate } from '../router'
import { usd } from '../data/pools'
import { CoinIcon, LiveTag, Reveal, SlideButton, Sparkline } from '../components/ui'

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <Reveal className={`card p-5 md:p-6 ${className}`}>
      <h2 className="text-[14px] font-medium">{title}</h2>
      <div className="mt-4">{children}</div>
    </Reveal>
  )
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...rest } = props
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] text-ink/55">{label}</span>
      <input {...rest} className="min-h-11 w-full rounded-2xl bg-mist px-4 py-3 text-[13px] ring-blue/40 outline-none focus:ring-2" />
    </label>
  )
}

/** Small form helper: runs an async action and shows its result. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const run = async (fn: () => Promise<unknown>, okText: string) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, text: okText })
      return true
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Something went wrong.' })
      return false
    } finally {
      setBusy(false)
    }
  }
  const note = msg && (
    <p role={msg.ok ? 'status' : 'alert'} className={`text-[11px] ${msg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
      {msg.text}
    </p>
  )
  return { busy, run, note }
}

function Watchlist() {
  const { user, update, toggleWatch } = useAuth()
  const { pools } = useLivePools()
  const [adding, setAdding] = useState('')
  const [error, setError] = useState('')
  const list = user!.watchlist.map((s) => pools.find((p) => p.symbol === s)).filter((p) => !!p)
  const others = pools.filter((p) => !user!.watchlist.includes(p.symbol))
  const avg = list.length ? list.reduce((sum, p) => sum + p.apy, 0) / list.length : 0

  const add = async (symbol: string) => {
    if (!symbol) return
    setError('')
    try {
      await update({ watchlist: [...user!.watchlist, symbol] })
      setAdding('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    }
  }

  return (
    <Panel title={`Watchlist · ${list.length} coin${list.length === 1 ? '' : 's'}`} className="md:col-span-2">
      {list.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3">
          <div className="rounded-2xl bg-mist px-4 py-3">
            <div className="text-lg font-medium text-blue">{avg.toFixed(2)}%</div>
            <div className="text-[10px] text-ink/45">Average APY</div>
          </div>
          <div className="rounded-2xl bg-mist px-4 py-3">
            <div className="text-lg font-medium">{list.filter((p) => p.live).length}</div>
            <div className="text-[10px] text-ink/45">Live rates</div>
          </div>
          <div className="col-span-2 rounded-2xl bg-ink px-4 py-3 text-white md:col-span-1">
            <div className="text-lg font-medium text-lime">{usd((1000 * avg) / 100)}</div>
            <div className="text-[10px] text-white/50">Est. yearly on $1,000 at that APY</div>
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-2xl bg-mist px-5 py-8 text-center text-[12px] text-ink/55">
          Your watchlist is empty. Add a coin below, or tap ☆ on any pool card.
        </div>
      ) : (
        <ul className="divide-y divide-ink/[0.06]">
          {list.map((p) => (
            <li key={p.symbol} className="flex items-center gap-3 py-3">
              <CoinIcon ticker={p.symbol} size={36} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px]">{p.name}</div>
                <div className="truncate text-[10px] text-ink/45">
                  {p.price !== undefined ? usd(p.price) : '—'} · {p.lockDays ? `${p.lockDays}-day lock` : 'Flexible'}
                </div>
              </div>
              <div className="hidden sm:block">{p.apyHistory && <Sparkline values={p.apyHistory} className="h-6 w-16" />}</div>
              <div className="text-right">
                <div className="text-[14px] text-blue">{p.apy.toFixed(2)}%</div>
                <LiveTag live={p.live} />
              </div>
              <button
                type="button"
                onClick={() => toggleWatch(p.symbol).catch((e) => setError(e.message))}
                aria-label={`Remove ${p.symbol} from watchlist`}
                className="hit relative grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] text-ink/40 hover:bg-mist hover:text-rose-500"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex gap-2">
        <select
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          aria-label="Coin to add"
          className="h-11 min-w-0 flex-1 rounded-full bg-mist px-4 text-[12px] outline-none"
        >
          <option value="">Add a coin…</option>
          {others.map((p) => (
            <option key={p.symbol} value={p.symbol}>
              {p.symbol} · {p.name} · {p.apy.toFixed(2)}%
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => add(adding)}
          disabled={!adding}
          className="rounded-full bg-ink px-5 text-[12px] text-white transition hover:bg-blue disabled:opacity-30"
        >
          Add
        </button>
      </div>
      {error && <p className="mt-2 text-[11px] text-rose-600">{error}</p>}
    </Panel>
  )
}

function ProfileForm() {
  const { user, update } = useAuth()
  const [name, setName] = useState(user!.name)
  const { busy, run, note } = useAction()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(() => update({ name }), 'Name saved.')
  }
  return (
    <Panel title="Profile">
      <form onSubmit={submit} className="space-y-3">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={60} />
        <Input label="Email" value={user!.email} readOnly disabled />
        {note}
        <button disabled={busy || name.trim() === user!.name} className="rounded-full pointer-coarse:min-h-11 bg-ink px-5 py-2.5 text-[12px] text-white hover:bg-blue disabled:opacity-30">
          {busy ? 'Saving…' : 'Save name'}
        </button>
      </form>
    </Panel>
  )
}

function PasswordForm() {
  const { changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const { busy, run, note } = useAction()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => changePassword(current, next), 'Password changed. Other devices are signed out.')) {
      setCurrent('')
      setNext('')
    }
  }
  return (
    <Panel title="Change password">
      <form onSubmit={submit} className="space-y-3">
        <Input label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        <Input label="New password (8+ characters)" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required />
        {note}
        <button disabled={busy} className="rounded-full pointer-coarse:min-h-11 bg-ink px-5 py-2.5 text-[12px] text-white hover:bg-blue disabled:opacity-30">
          {busy ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </Panel>
  )
}

function DangerZone() {
  const { deleteAccount } = useAuth()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const { busy, run, note } = useAction()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => deleteAccount(password), 'Account deleted.')) navigate('/', { replace: true })
  }
  return (
    <Panel title="Delete account">
      <p className="text-[11px] leading-relaxed text-ink/55">This removes your account and watchlist for good.</p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mt-4 rounded-full border border-rose-300 px-5 py-2.5 pointer-coarse:min-h-11 text-[12px] text-rose-600 hover:bg-rose-50">
          Delete my account
        </button>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Input label="Enter your password to confirm" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          {note}
          <div className="flex gap-2">
            <button disabled={busy} className="rounded-full pointer-coarse:min-h-11 bg-rose-600 px-5 py-2.5 text-[12px] text-white disabled:opacity-40">
              {busy ? 'Deleting…' : 'Delete for good'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full bg-mist px-5 py-2.5 text-[12px] pointer-coarse:min-h-11">
              Cancel
            </button>
          </div>
        </form>
      )}
    </Panel>
  )
}

export default function Account() {
  const { user, status, logout } = useAuth()

  useEffect(() => {
    document.title = 'Your account — Stakra'
  }, [])
  useEffect(() => {
    if (status === 'out') navigate('/login', { replace: true })
  }, [status])

  if (!user) {
    return (
      <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
        <div className="mx-auto max-w-5xl">
          {status === 'unavailable' ? (
            <div className="card p-8 text-center text-[13px] text-ink/60">Accounts are not available on this server right now.</div>
          ) : (
            <div className="card h-64 animate-pulse" />
          )}
        </div>
      </main>
    )
  }

  const since = new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
      <div className="mx-auto max-w-5xl">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lime text-2xl font-medium sm:h-16 sm:w-16">{user.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">Your account</span>
              <h1 className="mt-2 text-3xl font-medium tracking-tight md:text-4xl">Hi, {user.name}</h1>
              <p className="mt-1 text-[11px] break-words text-ink/50">
                {user.email} · member since {since}
              </p>
              {user.admin && (
                <Link href="/admin" className="hit relative mt-1.5 inline-block text-[11px] text-blue underline underline-offset-4">
                  Open the admin page
                </Link>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <SlideButton href="/#pools">Browse pools</SlideButton>
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/', { replace: true }))}
              className="h-11 rounded-full bg-white px-5 text-[12px] hover:bg-mist"
            >
              Log out
            </button>
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:min-w-0">
          <Watchlist />
          <ProfileForm />
          <PasswordForm />
          <DangerZone />
          <Panel title="Your coins stay yours">
            <p className="text-[11px] leading-relaxed text-ink/55">
              A Stakra account stores only your name, email, a hashed password and your watchlist. Stakra never holds coins and will never
              ask for your seed phrase.
            </p>
          </Panel>
        </div>
      </div>
    </main>
  )
}
