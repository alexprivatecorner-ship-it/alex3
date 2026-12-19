import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { pools, rewardFor, termDays, usd, type Pool } from '../data/pools'

type Filter = 'all' | 'flexible' | 'locked' | 'stable'
type Sort = 'apy' | 'min' | 'name'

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

function PoolCard({ pool, index }: { pool: Pool; index: number }) {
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
        <div>
          <div className="font-bold">{pool.name}</div>
          <div className="text-xs text-white/45">{pool.network}</div>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between">
        <div>
          <div className="text-xs text-white/45">Est. APY</div>
          <div className="text-4xl font-black text-accent">{pool.apy}%</div>
        </div>
        <div className="text-right font-mono text-[11px] text-white/50">
          {pool.lockDays ? `${pool.lockDays}-day lock` : 'Flexible'}
        </div>
      </div>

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
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('apy')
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
        if (sort === 'apy') return b.apy - a.apy
        if (sort === 'min') return a.min - b.min
        return a.name.localeCompare(b.name)
      })
  }, [filter, sort, query])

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
              {activeCount} pools open now. Rates are illustrative yearly figures and change with each network.
            </p>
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
