import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Check, Copy, RefreshCw, Search } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { timeAgo, useLivePools } from '../live/rates'
import { Link, navigate } from '../router'
import { SlideButton } from '../components/ui'

/**
 * Admin page (/admin): sign-ups and the health of the site's services.
 * The data comes from GET /api/auth/admin (server/auth-core.mjs), which only
 * answers for account IDs listed in the ADMIN_USER_IDS environment variable.
 * Read-only: nothing here changes an account.
 */

type Row = { id: string; name: string; email: string; createdAt: string; watchlist: string[] }
type AdminData = { total: number; last7Days: number; last30Days: number; users: Row[]; storage: { name: string; ms: number }; at: string }
type Load =
  | { kind: 'loading' }
  | { kind: 'ok'; data: AdminData }
  | { kind: 'denied'; adminSet: boolean; accountId: string }
  | { kind: 'login' }
  | { kind: 'off' }
  | { kind: 'error'; message: string }

async function fetchAdmin(): Promise<Load> {
  let res: Response
  try {
    res = await fetch('/api/auth/admin', { credentials: 'same-origin', cache: 'no-store' })
  } catch {
    return { kind: 'error', message: 'Could not reach the server. Check your connection.' }
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json().catch(() => null) : null
  if (!data) return { kind: 'off' } // no account API on this server (e.g. `npm run dev`)
  if (res.ok) return { kind: 'ok', data }
  if (res.status === 401) return { kind: 'login' }
  if (res.status === 403 && data.accountId) return { kind: 'denied', adminSet: !!data.adminSet, accountId: data.accountId }
  if (res.status === 503) return { kind: 'off' }
  if (res.status === 404) return { kind: 'error', message: 'This server does not have the admin page yet. Redeploy the site.' }
  return { kind: 'error', message: data.error ?? 'Something went wrong. Please try again.' }
}

type Health = 'ok' | 'warn' | 'down' | 'checking'
type Check = { health: Health; detail: string }

/** Asks the site's own news API whether it is answering with headlines. */
function useNewsCheck(round: number): Check {
  const [check, setCheck] = useState<Check>({ health: 'checking', detail: 'Checking…' })
  useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/news', { signal: ctrl.signal })
      .then(async (res) => {
        const d = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null
        const n = Array.isArray(d?.items) ? d.items.length : 0
        if (res.ok && n > 0) {
          const from = Array.isArray(d.sources) && d.sources.length ? ` from ${d.sources.join(', ')}` : ''
          setCheck({ health: 'ok', detail: `${n} headlines${from}` })
        } else setCheck({ health: 'down', detail: res.ok ? 'No headlines came back' : `The news API answered with error ${res.status}` })
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setCheck({ health: 'down', detail: 'Could not reach the news API' })
      })
    return () => ctrl.abort()
  }, [round])
  return check
}

const date = (iso: string) => {
  const d = new Date(iso)
  return isNaN(+d) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const daysAgo = (iso: string) => {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 864e5)
  if (!(days >= 0)) return ''
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : days < 60 ? `${days} days ago` : ''
}

export default function Admin() {
  const { user, status, logout } = useAuth()
  const [load, setLoad] = useState<Load>({ kind: 'loading' })
  const [round, setRound] = useState(0) // bumped by Refresh
  const [refreshing, setRefreshing] = useState(false)
  const news = useNewsCheck(round)

  useEffect(() => {
    document.title = 'Admin — Stakra'
    // Keep this page out of search engines (the host also sends X-Robots-Tag).
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.append(robots)
    return () => robots.remove()
  }, [])

  useEffect(() => {
    if (status !== 'in') return
    let current = true
    fetchAdmin().then((l) => {
      if (!current) return
      setLoad(l)
      setRefreshing(false)
    })
    return () => {
      current = false
    }
  }, [status, round])

  const refresh = () => {
    setRefreshing(true)
    setRound((r) => r + 1)
  }

  const view: Load['kind'] = status === 'loading' ? 'loading' : status === 'unavailable' ? 'off' : status === 'out' ? 'login' : load.kind

  return (
    <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">Admin</span>
            <h1 className="mt-2 text-3xl font-medium tracking-tight md:text-4xl">Site admin</h1>
            <p className="mt-1 text-[12px] text-ink/50">
              Sign-ups and the health of Stakra's services{view === 'ok' ? '. Only admins can see this page.' : '.'}
            </p>
          </div>
          {load.kind === 'ok' && view === 'ok' && (
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-ink/45" aria-live="polite">
                {refreshing ? 'Refreshing…' : `Updated ${timeAgo(Date.parse(load.data.at))}`}
              </span>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[12px] transition hover:bg-mist active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={1.9} aria-hidden />
                Refresh
              </button>
            </div>
          )}
        </div>

        <div className="mt-8">
          {view === 'loading' ? (
            <div className="grid gap-4" role="status" aria-busy="true" aria-label="Loading admin data">
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="card h-24 animate-pulse" />
                ))}
              </div>
              <div className="card h-72 animate-pulse" />
            </div>
          ) : view === 'off' ? (
            <div className="grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-start [&>*]:min-w-0">
              <Panel title="Accounts are off">
                <p className="text-[12px] leading-relaxed text-ink/60">
                  This site can't reach a database, so nobody can sign up or log in yet, and there is no admin account. Once the database
                  is connected, you can make your own account the admin here.
                </p>
                <Steps
                  items={[
                    <>
                      In Vercel, open this project's <Strong>Storage</Strong> tab and connect your Upstash Redis database to it for{' '}
                      <Strong>Production</Strong>. If you made the database on upstash.com, add its REST URL and token as{' '}
                      <Code>UPSTASH_REDIS_REST_URL</Code> and <Code>UPSTASH_REDIS_REST_TOKEN</Code> under{' '}
                      <Strong>Settings → Environment Variables</Strong> instead.
                    </>,
                    <>Redeploy the site, then sign up on it.</>,
                    <>Open this page again to make your account the admin.</>,
                  ]}
                />
              </Panel>
              <Services accounts={{ health: 'down', detail: 'No database connected, so sign-up and log-in are off' }} news={news} />
            </div>
          ) : view === 'login' ? (
            <Panel title="Log in to continue" className="max-w-xl">
              <p className="text-[12px] leading-relaxed text-ink/60">
                This page is only for the site's admin. Log in with your admin account. No account yet? Sign up first, then come back here.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <SlideButton onClick={() => navigate('/login?next=/admin')}>Log in</SlideButton>
                <Link href="/signup?next=/admin" className="flex h-11 items-center rounded-full bg-mist px-5 text-[12px] transition active:scale-95">
                  Sign up
                </Link>
              </div>
            </Panel>
          ) : view === 'denied' && load.kind === 'denied' ? (
            load.adminSet ? (
              <Panel title="This account isn't an admin" className="max-w-xl">
                <p className="text-[12px] leading-relaxed text-ink/60">
                  You're logged in as <Strong>{user?.email}</Strong>. This page is only for the site's admin accounts.
                </p>
                <p className="mt-4 text-[11px] leading-relaxed text-ink/50">
                  To give this account admin access too, add its ID to <Code>ADMIN_USER_IDS</Code> in Vercel (separate several IDs with
                  commas), then redeploy.
                </p>
                <CopyId id={load.accountId} />
                <SwitchAccount logout={logout} />
              </Panel>
            ) : (
              <Panel title="Make this account the admin" className="max-w-2xl">
                <p className="text-[12px] leading-relaxed text-ink/60">
                  No admin is set up yet. To make <Strong>{user?.email}</Strong> the admin:
                </p>
                <Steps
                  items={[
                    <>
                      Copy this account's ID:
                      <CopyId id={load.accountId} />
                    </>,
                    <>
                      In Vercel, open <Strong>Settings → Environment Variables</Strong> and add <Code>ADMIN_USER_IDS</Code> with this ID as the
                      value, for <Strong>Production</Strong>.
                    </>,
                    <>Redeploy the site, then reload this page.</>,
                  ]}
                />
                <p className="mt-5 text-[11px] leading-relaxed text-ink/45">
                  Only someone who can change the site's Vercel settings can do this, so visitors can't make themselves admin.
                </p>
                <SwitchAccount logout={logout} />
              </Panel>
            )
          ) : view === 'ok' && load.kind === 'ok' ? (
            <Dashboard data={load.data} news={news} />
          ) : (
            <Panel title="Couldn't load the admin data" className="max-w-xl">
              <p role="alert" className="text-[12px] leading-relaxed text-ink/60">
                {load.kind === 'error' ? load.message : 'Something went wrong. Please try again.'}
              </p>
              <button
                type="button"
                onClick={refresh}
                className="mt-5 flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[12px] text-white transition active:scale-95"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={1.9} aria-hidden />
                Try again
              </button>
            </Panel>
          )}
        </div>
      </div>
    </main>
  )
}

function Dashboard({ data, news }: { data: AdminData; news: Check }) {
  const newest = data.users[0]
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Accounts" value={data.total} />
        <Stat label="New this week" value={data.last7Days} />
        <Stat label="New this month" value={data.last30Days} />
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr] md:items-start [&>*]:min-w-0">
        <Services
          accounts={{ health: 'ok', detail: `${data.storage.name} answered in ${data.storage.ms} ms` }}
          news={news}
          newest={newest ? `Newest sign-up: ${newest.name}, ${daysAgo(newest.createdAt) || date(newest.createdAt)}` : undefined}
        />
        <Accounts users={data.users} total={data.total} />
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="text-2xl font-medium tracking-tight tabular-nums sm:text-3xl">{value.toLocaleString('en-US')}</div>
      <div className="mt-1 text-[11px] text-ink/50">{label}</div>
    </div>
  )
}

function Services({ accounts, news, newest }: { accounts: Check; news: Check; newest?: string }) {
  const { pools, status, updatedAt } = useLivePools()
  const liveCount = pools.filter((p) => p.live).length
  const rates: Check =
    status === 'loading'
      ? { health: 'checking', detail: 'Checking…' }
      : status === 'offline'
        ? { health: 'down', detail: 'No live rates came back; the site shows estimates' }
        : {
            health: status === 'live' ? 'ok' : 'warn',
            detail: `${liveCount} of ${pools.length} coins live${updatedAt ? `, updated ${timeAgo(updatedAt)}` : ''}`,
          }
  return (
    <Panel title="Services">
      <ul className="-my-3 divide-y divide-ink/5">
        <Service name="Accounts and database" check={accounts} />
        <Service name="News feed" check={news} />
        <Service name="Live rates" check={rates} />
      </ul>
      {newest && <p className="mt-4 border-t border-ink/5 pt-4 text-[11px] text-ink/50">{newest}</p>}
    </Panel>
  )
}

const HEALTH: Record<Health, { dot: string; word: string }> = {
  ok: { dot: 'bg-emerald-500', word: 'Working' },
  warn: { dot: 'bg-amber-400', word: 'Partly working' },
  down: { dot: 'bg-rose-500', word: 'Not working' },
  checking: { dot: 'animate-pulse bg-ink/20', word: 'Checking' },
}

function Service({ name, check }: { name: string; check: Check }) {
  const h = HEALTH[check.health]
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${h.dot}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-[13px]">{name}</span>
          <span className={`text-[11px] ${check.health === 'down' ? 'text-rose-600' : 'text-ink/50'}`}>{h.word}</span>
        </div>
        <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">{check.detail}</p>
      </div>
    </li>
  )
}

function Accounts({ users, total }: { users: Row[]; total: number }) {
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? users.filter((u) => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t)) : users
  }, [q, users])

  return (
    <Panel title={`Accounts (${total.toLocaleString('en-US')})`}>
      {users.length > 0 && (
        <label className="relative block">
          <span className="sr-only">Search accounts by name or email</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink/40" strokeWidth={1.9} aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or email"
            enterKeyHint="search"
            className="min-h-11 w-full rounded-2xl bg-mist py-3 pr-4 pl-10 text-[13px] ring-blue/40 outline-none focus:ring-2"
          />
        </label>
      )}

      {users.length === 0 ? (
        <p className="text-[12px] leading-relaxed text-ink/55">No accounts yet. People who sign up will appear here.</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-[12px] text-ink/55">No accounts match “{q.trim()}”.</p>
      ) : (
        <>
          {/* Phones: one block per account. */}
          <ul className="mt-3 divide-y divide-ink/5 sm:hidden">
            {shown.map((u) => (
              <li key={u.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[13px]">{u.name}</span>
                  <span className="shrink-0 text-[11px] text-ink/45" title={u.createdAt}>
                    {date(u.createdAt)}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] break-all text-ink/55">{u.email}</div>
                {u.watchlist.length > 0 && <Coins list={u.watchlist} className="mt-2" />}
              </li>
            ))}
          </ul>
          {/* Wider screens: a table. */}
          <div className="thin-scroll mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-[12px]">
              <thead className="text-[10px] tracking-wider text-ink/40 uppercase">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-normal">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-4 font-normal">
                    Email
                  </th>
                  <th scope="col" className="py-2 pr-4 font-normal">
                    Joined
                  </th>
                  <th scope="col" className="py-2 font-normal">
                    Watchlist
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {shown.map((u) => (
                  <tr key={u.id} className="align-top">
                    <td className="max-w-[12rem] py-3 pr-4 break-words">{u.name}</td>
                    <td className="py-3 pr-4 break-all text-ink/60">{u.email}</td>
                    <td className="py-3 pr-4 whitespace-nowrap" title={u.createdAt}>
                      {date(u.createdAt)}
                      <span className="block text-[10px] text-ink/40">{daysAgo(u.createdAt)}</span>
                    </td>
                    <td className="py-3">{u.watchlist.length ? <Coins list={u.watchlist} /> : <span className="text-ink/30">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-ink/45">
            {q.trim()
              ? `${shown.length} of ${users.length} shown`
              : users.length < total
                ? `Showing the newest ${users.length.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`
                : 'Newest first'}
            . Passwords are never shown: Stakra keeps only a scrambled version.
          </p>
        </>
      )}
    </Panel>
  )
}

function Coins({ list, className = '' }: { list: string[]; className?: string }) {
  return (
    <span className={`flex flex-wrap gap-1 ${className}`}>
      {list.slice(0, 3).map((s) => (
        <span key={s} className="rounded-full bg-mist px-2 py-0.5 text-[10px]">
          {s}
        </span>
      ))}
      {list.length > 3 && <span className="px-1 py-0.5 text-[10px] text-ink/45">+{list.length - 3}</span>}
    </span>
  )
}

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 md:p-6 ${className}`}>
      <h2 className="mb-4 text-[14px] font-medium">{title}</h2>
      {children}
    </section>
  )
}

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="mt-4 grid gap-3">
      {items.map((s, i) => (
        <li key={i} className="flex gap-3 text-[12px] leading-relaxed text-ink/70">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] text-white" aria-hidden>
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">{s}</div>
        </li>
      ))}
    </ol>
  )
}

const Strong = ({ children }: { children: ReactNode }) => <strong className="font-medium break-words text-ink">{children}</strong>
const Code = ({ children }: { children: ReactNode }) => <code className="rounded bg-mist px-1 py-0.5 text-[11px] break-words text-ink">{children}</code>

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () =>
    navigator.clipboard
      ?.writeText(id)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {})
  return (
    <div className="mt-2 flex items-center gap-2 rounded-2xl bg-mist p-1.5 pl-4">
      <code className="min-w-0 flex-1 text-[12px] break-all text-ink select-all">{id}</code>
      <button
        type="button"
        onClick={copy}
        className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] transition active:scale-95"
      >
        {copied ? <Check className="h-4 w-4" strokeWidth={2} aria-hidden /> : <Copy className="h-4 w-4" strokeWidth={1.9} aria-hidden />}
        <span aria-live="polite">{copied ? 'Copied' : 'Copy ID'}</span>
      </button>
    </div>
  )
}

function SwitchAccount({ logout }: { logout: () => Promise<void> }) {
  const [error, setError] = useState('')
  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() =>
          logout()
            .then(() => navigate('/login?next=/admin'))
            .catch(() => setError('Could not log out. Check your connection and try again.'))
        }
        className="hit relative text-[12px] text-blue underline underline-offset-4"
      >
        Log in with another account
      </button>
      {error && (
        <p role="alert" className="mt-2 text-[11px] text-rose-600">
          {error}
        </p>
      )}
    </div>
  )
}
