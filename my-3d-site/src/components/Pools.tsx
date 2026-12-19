import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { rewardFor, termDays, usd, type Pool } from '../data/pools'
import { timeAgo, useLivePools, type LivePool } from '../live/rates'

type Filter = 'all' | 'flexible' | 'locked' | 'stable'
type Sort = 'live' | 'apy' | 'min' | 'name'

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'flexible', label: 'Flexible' },
  { id: 'locked', label: 'Locked' },
  { id: 'stable', label: 'Stablecoins' },
]

export function TokenBadge({ pool, size = 'h-11 w-11 text-[10px]' }: { pool: Pool; size?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-mono font-extrabold text-white ${size}`}
      style={{ background: `radial-gradient(circle at 30% 30%, ${pool.color}, #111 130%)`, boxShadow: `0 0 18px -6px ${pool.color}` }}
    >
      {pool.symbol.slice(0, 4)}
    </span>
  )
}

/** Tiny line chart of the last ~30 days of APY. */
export function Sparkline({ values, label = '30-day APY trend' }: { values: number[]; label?: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(' ')
  const up = values[values.length - 1] >= values[0]
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-24" aria-label={label}>
      <polyline points={pts} fill="none" stroke={up ? '#f5b13d' : '#9a9a9a'} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function formatPrice(n: number) {
  if (n >= 1) return usd(n)
  if (n >= 0.01) return '$' + n.toFixed(4)
  return '$' + n.toPrecision(3)
}

function PoolCard({ pool, index }: { pool: LivePool; index: number }) {
  const days = termDays(pool)
  const paused = pool.status === 'paused'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35 }}
      className={`panel group flex flex-col rounded-3xl p-6 transition duration-300 hover:-translate-y-1 hover:border-accent/60 ${paused ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center justify-between font-mono text-[11px]">
        <span className="text-white/35">{String(index + 1).padStart(2, '0')}</span>
        <span
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
            paused ? 'bg-white/5 text-white/50' : 'bg-accent/10 text-accent'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${paused ? 'bg-white/40' : 'animate-pulse bg-accent'}`} />
          {paused ? 'PAUSED' : 'ACTIVE'}
        </span>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <TokenBadge pool={pool} />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{pool.name}</div>
          <div className="truncate text-xs text-white/45">{pool.network}</div>
        </div>
        {pool.price !== undefined && (
          <div className="text-right text-xs">
            <div className="font-semibold">{formatPrice(pool.price)}</div>
            <div className={(pool.change24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {(pool.change24h ?? 0) >= 0 ? '▲' : '▼'} {Math.abs(pool.change24h ?? 0).toFixed(2)}%
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-white/45">
            APY
            {pool.live ? (
              <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">LIVE</span>
            ) : (
              <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/45">EST.</span>
            )}
          </div>
          <div className="text-4xl font-black text-accent">{pool.apy.toFixed(2)}%</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {pool.apyHistory && <Sparkline values={pool.apyHistory} />}
          <span className="font-mono text-[11px] text-white/50">{pool.lockDays ? `${pool.lockDays}-day lock` : 'Flexible'}</span>
        </div>
      </div>
      <div className="mt-1 h-4 text-[11px] text-white/35">{pool.apySource ? `via ${pool.apySource}` : 'Network estimate'}</div>

      <dl className="mt-5 grid grid-cols-3 gap-2 border-y border-white/[0.07] py-4 text-xs">
        <div>
          <dt className="text-white/40">From</dt>
          <dd className="mt-1 font-semibold">{usd(pool.min, 0)}</dd>
        </div>
        <div>
          <dt className="text-white/40">Up to</dt>
          <dd className="mt-1 font-semibold">{usd(pool.max, 0)}</dd>
        </div>
        <div>
          <dt className="text-white/40">Duration</dt>
          <dd className="mt-1 font-semibold">{pool.lockDays ? `${pool.lockDays} days` : 'Any time'}</dd>
        </div>
      </dl>

      <div className="mt-4 text-[11px] tracking-wider text-white/40 uppercase">
        Est. earning over {days} days
      </div>
      <div className="mt-1 text-sm font-semibold">
        {usd(rewardFor(pool, pool.min, days))} – {usd(rewardFor(pool, pool.max, days))}
      </div>
      <div className="text-[11px] text-white/35">
        on {usd(pool.min, 0)} – {usd(pool.max, 0)} staked
      </div>

      <button
        disabled={paused}
        className="mt-6 w-full rounded-full border border-white/15 py-2.5 text-sm font-bold transition enabled:group-hover:border-accent enabled:group-hover:bg-accent enabled:group-hover:text-ink disabled:cursor-not-allowed"
      >
        {paused ? 'Temporarily paused' : `Stake ${pool.symbol}`}
      </button>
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

  const visible = showAll || query ? list : list.slice(0, 8)
  const activeCount = pools.filter((p) => p.status === 'active').length

  return (
    <section id="pools" className="px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs tracking-[0.3em] text-accent">[ STAKING POOLS ]</p>
            <h2 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
              {pools.length} coins. <span className="text-accent">One dashboard.</span>
            </h2>
            <p className="mt-3 text-sm text-white/50">
              {activeCount} pools open now. {pools.filter((p) => p.live).length} rates are live from DefiLlama and cosmos.directory; the
              rest are network estimates. Prices from CoinGecko.
            </p>
            <div className="mt-3 flex items-center gap-3 font-mono text-[11px]">
              <span
                className={`flex items-center gap-1.5 ${
                  status === 'offline' ? 'text-rose-400' : status === 'loading' ? 'text-white/50' : 'text-emerald-400'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === 'loading' || refreshing ? 'animate-pulse' : ''}`} />
                {status === 'loading'
                  ? 'Loading live rates…'
                  : status === 'offline'
                    ? 'Live data unavailable, showing estimates'
                    : `Updated ${updatedAt ? timeAgo(updatedAt) : ''}`}
              </span>
              <button
                onClick={refresh}
                disabled={refreshing}
                className="border border-white/15 px-2 py-0.5 text-white/60 transition hover:border-accent hover:text-accent disabled:opacity-40"
              >
                {refreshing ? 'Refreshing…' : '↻ Refresh'}
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search coin…"
              className="w-full rounded-full border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm outline-none placeholder:text-white/35 focus:border-accent sm:w-48"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="rounded-full border border-white/15 bg-ink px-4 py-2.5 text-sm outline-none focus:border-accent"
            >
              <option value="live">Live rates first</option>
              <option value="apy">Highest APY</option>
              <option value="min">Lowest minimum</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`hex px-6 py-2 text-sm font-bold transition ${
                filter === f.id ? 'bg-accent text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((p) => (
              <PoolCard key={p.symbol} pool={p} index={pools.indexOf(p)} />
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="py-16 text-center text-white/45">No coins match “{query}”.</p>}

        {!query && list.length > 8 && (
          <div className="mt-10 text-center">
            <button
              onClick={() => setShowAll((v) => !v)}
              className="hex bg-white/5 px-8 py-3 text-sm font-bold text-white/80 transition hover:bg-white/10"
            >
              {showAll ? 'Show fewer' : `Show all ${list.length} pools`}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
