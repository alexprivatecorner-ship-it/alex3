import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { rewardFor, termDays, usd } from '../data/pools'
import { timeAgo, useLivePools, type LivePool } from '../live/rates'
import { Chip, CoinIcon, LiveTag, SectionTitle, SlideButton, Sparkline } from './ui'
import { useAuth } from '../auth/AuthProvider'
import { navigate } from '../router'

type Filter = 'all' | 'flexible' | 'locked' | 'stable'
type Sort = 'live' | 'apy' | 'min' | 'name'

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'flexible', label: 'Flexible' },
  { id: 'locked', label: 'Locked' },
  { id: 'stable', label: 'Stablecoins' },
]

function formatPrice(n: number) {
  if (n >= 1) return usd(n)
  if (n >= 0.01) return '$' + n.toFixed(4)
  return '$' + n.toPrecision(3)
}

/** Periods to estimate earnings over: the lock (or 30 days), then 90 days and a year. */
function horizons(pool: LivePool) {
  return [...new Set([termDays(pool), 90, 365])]
}

function PoolCard({ pool, trending }: { pool: LivePool; trending: boolean }) {
  const paused = pool.status === 'paused'
  const options = horizons(pool)
  const [days, setDays] = useState(options[0])
  const { user, toggleWatch } = useAuth()
  const watched = !!user?.watchlist.includes(pool.symbol)
  const star = () => (user ? toggleWatch(pool.symbol).catch(() => {}) : navigate('/login'))
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35 }}
      className={`card flex flex-col p-5 transition duration-300 hover:-translate-y-1 ${paused ? 'opacity-55' : ''}`}
    >
      <div className="flex items-start gap-3">
        <CoinIcon ticker={pool.symbol} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-medium">{pool.name}</div>
          <div className="truncate text-[10px] text-ink/45">
            {pool.symbol} · {pool.network}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xl font-medium text-blue">{pool.apy.toFixed(2)}%</div>
          {trending ? (
            <div className="text-[10px] text-flame">🔥 Trending</div>
          ) : (
            <LiveTag live={pool.live} />
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {pool.lockDays === 0 ? <Chip on>Flexible</Chip> : <Chip className="!border-transparent bg-lavender/60 !text-ink">{pool.lockDays}-day lock</Chip>}
        {paused && <Chip>Paused</Chip>}
        {trending && <LiveTag live={pool.live} />}
        <button
          type="button"
          onClick={star}
          aria-pressed={watched}
          aria-label={watched ? `Remove ${pool.symbol} from watchlist` : `Add ${pool.symbol} to watchlist`}
          title={user ? (watched ? 'In your watchlist' : 'Add to watchlist') : 'Log in to save coins'}
          className={`ml-auto grid h-7 w-7 place-items-center rounded-full text-[14px] transition ${
            watched ? 'bg-lime text-ink' : 'bg-mist text-ink/40 hover:text-ink'
          }`}
        >
          {watched ? '★' : '☆'}
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px]">
        <div>
          <dt className="text-ink/45">Interest / year</dt>
          <dd className="mt-1 flex items-center gap-2 text-[15px]">
            {pool.apy.toFixed(2)}%{pool.apyHistory && <Sparkline values={pool.apyHistory} className="h-5 w-14" />}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-ink/45">Minimum</dt>
          <dd className="mt-1 text-[15px]">{usd(pool.min, 0)}</dd>
        </div>
        <div>
          <dt className="text-ink/45">Price</dt>
          <dd className="mt-1">
            {pool.price === undefined ? (
              '—'
            ) : (
              <>
                {formatPrice(pool.price)}{' '}
                <span className={(pool.change24h ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-500'}>
                  {(pool.change24h ?? 0) >= 0 ? '+' : '−'}
                  {Math.abs(pool.change24h ?? 0).toFixed(2)}%
                </span>
              </>
            )}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-ink/45">Up to</dt>
          <dd className="mt-1">{usd(pool.max, 0)}</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-2xl bg-mist p-3">
        <div>
          <span className="text-[10px] text-ink/45">Est. earning over</span>
          <div className="mt-1.5 flex gap-1">
            {options.map((d) => (
              <Chip key={d} on={d === days} onClick={() => setDays(d)} className="!px-2 !py-0.5 !text-[10px]">
                {d === 365 ? '1 yr' : `${d} day`}
              </Chip>
            ))}
          </div>
        </div>
        <div className="mt-2 text-[13px]">
          {usd(rewardFor(pool, pool.min, days))} – {usd(rewardFor(pool, pool.max, days))}
        </div>
        <div className="text-[10px] text-ink/40">
          on {usd(pool.min, 0)} – {usd(pool.max, 0)} staked
        </div>
      </div>

      <SlideButton disabled={paused} className="mt-4 w-full">
        {paused ? 'Temporarily paused' : `Slide to stake ${pool.symbol}`}
      </SlideButton>
      <div className="mt-2 text-center text-[10px] text-ink/40">{pool.apySource ? `Rate via ${pool.apySource}` : 'Network estimate'}</div>
    </motion.div>
  )
}

export default function Pools() {
  const { pools, status, updatedAt, refreshing, refresh } = useLivePools()
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000) // keep "x min ago" fresh
    return () => clearInterval(id)
  }, [])
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('live')
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pools
      .filter((p) =>
        filter === 'flexible' ? p.lockDays === 0 : filter === 'locked' ? p.lockDays > 0 : filter === 'stable' ? p.stable : true,
      )
      .filter((p) => !q || p.symbol.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1
        if (sort === 'live' && a.live !== b.live) return a.live ? -1 : 1
        if (sort === 'apy' || sort === 'live') return b.apy - a.apy
        if (sort === 'min') return a.min - b.min
        return a.name.localeCompare(b.name)
      })
  }, [pools, filter, sort, query])

  // The three highest live rates among open pools get a "Trending" flag.
  const trending = useMemo(
    () =>
      new Set(
        pools
          .filter((p) => p.live && p.status === 'active')
          .sort((a, b) => b.apy - a.apy)
          .slice(0, 3)
          .map((p) => p.symbol),
      ),
    [pools],
  )

  const visible = showAll || query ? list : list.slice(0, 8)
  const activeCount = pools.filter((p) => p.status === 'active').length
  const liveCount = pools.filter((p) => p.live).length

  return (
    <section id="pools" className="bg-sky px-5 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionTitle
            eyebrow="Simple Earn"
            sub={
              <>
                {activeCount} pools open now. {liveCount} rates are live from DefiLlama and cosmos.directory; the rest are network
                estimates. Prices from CoinGecko.
              </>
            }
          >
            Recommended Products
          </SectionTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 sm:w-56">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search coin"
                aria-label="Search coin"
                className="w-full bg-transparent text-[12px] outline-none placeholder:text-ink/40"
              />
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Sort pools"
              className="rounded-full bg-white px-4 py-2.5 text-[12px] outline-none"
            >
              <option value="live">Live rates first</option>
              <option value="apy">Highest APY</option>
              <option value="min">Lowest minimum</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <Chip key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)} className="!px-4 !py-1.5 !text-[12px]">
                {f.label}
              </Chip>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className={`flex items-center gap-1.5 ${status === 'offline' ? 'text-rose-500' : 'text-ink/55'}`}>
              <span
                className={`h-1.5 w-1.5 rounded-full ${status === 'offline' ? 'bg-rose-500' : status === 'loading' ? 'bg-ink/30' : 'bg-emerald-500'} ${
                  status === 'loading' || refreshing ? 'animate-pulse' : ''
                }`}
              />
              {status === 'loading'
                ? 'Loading live rates…'
                : status === 'offline'
                  ? 'Live data unavailable, showing estimates'
                  : `Updated ${updatedAt ? timeAgo(updatedAt) : ''}`}
            </span>
            <button
              onClick={refresh}
              disabled={refreshing}
              className="rounded-full bg-ink px-3 py-1 text-white transition hover:bg-blue disabled:opacity-40"
            >
              {refreshing ? 'Refreshing…' : '↻ Refresh'}
            </button>
          </div>
        </div>

        <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((p) => (
              <PoolCard key={p.symbol} pool={p} trending={trending.has(p.symbol)} />
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="py-16 text-center text-[13px] text-ink/50">No coins match “{query}”.</p>}

        {!query && list.length > 8 && (
          <div className="mt-10 text-center">
            <SlideButton tone="paper" onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ${list.length} pools`}
            </SlideButton>
          </div>
        )}
      </div>
    </section>
  )
}
