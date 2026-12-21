import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { formatPrice, rewardFor, termDays, usd } from '../data/pools'
import { timeAgo, trendingSymbols, useLivePools, type LivePool } from '../live/rates'
import { Chip, CoinIcon, SectionTitle, SlideButton, Sparkline } from './ui'
import { CompareCheck, CompareDock } from './Compare'
import { useCompare } from '../compare'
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

/** Periods to estimate earnings over: the lock (or 30 days), then 90 days and a year. */
function horizons(pool: LivePool) {
  return [...new Set([termDays(pool), 90, 365])]
}

const periodName = (days: number) => (days === 365 ? '1 year' : `${days} days`)

const PHONE = '(max-width: 639.98px)'
const THREE_COLS = '(min-width: 1024px)'
const firstCount = () =>
  typeof window === 'undefined' ? 9 : window.matchMedia(PHONE).matches ? 4 : window.matchMedia(THREE_COLS).matches ? 9 : 6

/**
 * Cards shown before "Show all": three full rows of the grid (9 on 3
 * columns, 6 on 2), and 4 on phones, where each card is about a screen tall.
 */
function useFirstCount() {
  const [n, setN] = useState(firstCount)
  useEffect(() => {
    const queries = [PHONE, THREE_COLS].map((q) => window.matchMedia(q))
    const on = () => setN(firstCount())
    queries.forEach((m) => m.addEventListener('change', on))
    return () => queries.forEach((m) => m.removeEventListener('change', on))
  }, [])
  return n
}

/** One of the pool's terms: a mono label over a bold figure. */
function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[13px] tracking-[0.03em] text-pool-muted">{label}</dt>
      <dd className="mt-2.5 font-card text-[clamp(15px,5cqw,17.5px)] font-semibold tracking-[-0.01em] whitespace-nowrap text-pool-navy">
        {children}
      </dd>
    </div>
  )
}

/**
 * Light blue pool card. Its padding and type scale with the card's own width
 * (cqw units), so it keeps the same proportions in every column size.
 * Rates are yearly and labelled LIVE or EST.; earnings are an estimate at
 * today's rate, never a promise.
 */
function PoolCard({
  pool,
  index,
  trending,
  comparing,
  onCompare,
}: {
  pool: LivePool
  index: number
  trending: boolean
  comparing: boolean
  onCompare: () => void
}) {
  const paused = pool.status === 'paused'
  const options = horizons(pool)
  const [days, setDays] = useState(365)
  const { user, toggleWatch } = useAuth()
  const watched = !!user?.watchlist.includes(pool.symbol)
  const star = () => (user ? toggleWatch(pool.symbol).catch(() => {}) : navigate('/login'))
  const titleId = useId()
  const up = (pool.change24h ?? 0) >= 0
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35 }}
      aria-labelledby={titleId}
      data-pool={pool.symbol}
      className={`pool-card @container flex flex-col transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-pool-ring/60 ${
        paused ? 'opacity-55' : ''
      }`}
    >
      <div className="flex flex-1 flex-col p-[clamp(22px,7.6cqw,38px)]">
        <div className="mb-[clamp(26px,9cqw,44px)] flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-[clamp(12px,3.4cqw,16px)]">
            <span className="grid size-[clamp(50px,15cqw,62px)] shrink-0 place-items-center rounded-full border-[1.5px] border-pool-ring bg-white">
              <CoinIcon ticker={pool.symbol} size={34} />
            </span>
            <div className="min-w-0 font-mono">
              <div className="text-[14.5px] tracking-[0.04em] text-pool-muted">{String(index).padStart(2, '0')}</div>
              {trending && <div className="mt-0.5 text-[11px] whitespace-nowrap text-orange-700">🔥 Trending</div>}
            </div>
          </div>
          <span
            className={`flex h-[60px] w-[72px] shrink-0 justify-center pt-2.5 font-mono text-[12px] font-medium tracking-[0.05em] uppercase ${
              paused ? 'bg-ink/[0.07] text-ink/60' : 'bg-pool-badge text-pool-badge-ink'
            }`}
          >
            {paused ? 'Paused' : 'Active'}
          </span>
        </div>

        <div className="flex items-start gap-3">
          <h3
            id={titleId}
            className="min-w-0 flex-1 font-card text-[clamp(24px,8cqw,32px)] leading-[1.15] font-normal tracking-[-0.04em] break-words text-pool-ink"
          >
            {pool.symbol} Staking
          </h3>
          <button
            type="button"
            onClick={star}
            aria-pressed={watched}
            aria-label={watched ? `Remove ${pool.symbol} from watchlist` : `Add ${pool.symbol} to watchlist`}
            title={user ? (watched ? 'In your watchlist' : 'Add to watchlist') : 'Log in to save coins'}
            className={`hit relative mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border text-[15px] transition ${
              watched
                ? 'border-transparent bg-pool-badge text-pool-badge-ink'
                : 'border-pool-edge bg-white text-pool-muted hover:border-pool-ring hover:text-pool-rate'
            }`}
          >
            {watched ? '★' : '☆'}
          </button>
        </div>
        <p className="mt-[clamp(8px,2.8cqw,14px)] truncate font-card text-[15.5px] text-pool-muted" title={`${pool.name} · ${pool.network}`}>
          {pool.name} · {pool.network}
        </p>

        <div className="mt-3.5 flex items-end justify-between gap-3 border-b border-pool-line pb-2 font-mono text-[clamp(13px,4.2cqw,14.5px)] tracking-[0.015em] text-pool-rate">
          <p>
            <span className="font-medium">{pool.apy.toFixed(2)}%</span> a year ·{' '}
            {pool.live ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                LIVE
              </span>
            ) : (
              'EST.'
            )}
          </p>
          {pool.apyHistory && <Sparkline values={pool.apyHistory} className="mb-1 h-4 w-14 shrink-0" />}
        </div>

        <dl className="mt-[22px] grid grid-cols-[repeat(3,auto)] justify-between gap-x-3">
          <Term label="From">{usd(pool.min, 0)}</Term>
          <Term label="Up to">{usd(pool.max, 0)}</Term>
          <Term label="Duration">{pool.lockDays === 0 ? 'Flexible' : `${pool.lockDays}-day lock`}</Term>
        </dl>

        <div className="mt-[22px] border-l-4 border-pool-bar bg-pool-box px-[clamp(16px,5.4cqw,22px)] py-[18px]">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="font-mono text-[11.5px] tracking-[0.14em] text-pool-muted uppercase max-sm:text-[12px]">Est. earnings</span>
            <div role="group" aria-label="Estimate period" className="flex gap-1">
              {options.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  aria-pressed={d === days}
                  title={periodName(d)}
                  className={`hit relative px-1.5 py-0.5 font-mono text-[11px] tracking-wider uppercase transition ${
                    d === days ? 'bg-white text-pool-badge-ink shadow-[0_1px_2px_rgb(14_34_54/0.08)]' : 'text-pool-muted hover:text-pool-badge-ink'
                  }`}
                >
                  {d === 365 ? '1Y' : `${d}D`}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2 font-mono text-[13px] text-pool-muted tabular-nums">
            <span>{pool.apy.toFixed(2)}% a year</span>
            {pool.live && <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-semibold text-ink">LIVE</span>}
          </div>
          <div className="mt-2.5 font-card text-[clamp(18px,6cqw,22px)] font-bold tracking-[-0.02em] text-pool-navy tabular-nums">
            {usd(rewardFor(pool, pool.min, days))} – {usd(rewardFor(pool, pool.max, days))}
          </div>
          <p className="mt-2 font-card text-[14px] leading-snug text-pool-muted tabular-nums">
            over {periodName(days)} on {usd(pool.min, 0)} – {usd(pool.max, 0)}, at today’s rate. Not guaranteed.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="flex flex-wrap items-baseline gap-x-2 font-mono text-[12px] text-pool-muted">
            Price
            {pool.price === undefined ? (
              <span>—</span>
            ) : (
              <>
                <span className="font-medium text-pool-navy tabular-nums">{formatPrice(pool.price)}</span>
                <span className={up ? 'text-emerald-700' : 'text-rose-700'}>
                  {up ? '+' : '−'}
                  {Math.abs(pool.change24h ?? 0).toFixed(2)}%
                </span>
                <span>24h</span>
              </>
            )}
          </p>
          <div className="ml-auto">
            <CompareCheck pool={pool} on={comparing} onToggle={onCompare} />
          </div>
        </div>

        {/* Pinned to the bottom so buttons line up across a row of cards */}
        <div className="mt-auto pt-5">
          <SlideButton disabled={paused} onClick={() => navigate(pool.symbol === 'ETH' ? '/stake' : `/stake?coin=${pool.symbol}`)} className="w-full">
            {paused ? 'Temporarily paused' : `Slide to stake ${pool.symbol}`}
          </SlideButton>
          <p className="mt-2 text-center font-mono text-[11px] text-pool-muted">{pool.apySource ? `Rate via ${pool.apySource}` : 'Network estimate'}</p>
        </div>
      </div>
    </motion.article>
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
  const area = useRef<HTMLElement>(null)
  const compare = useCompare(pools)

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
    () => new Set(trendingSymbols(pools)),
    [pools],
  )

  const first = useFirstCount()
  const visible = showAll || query ? list : list.slice(0, first)
  const activeCount = pools.filter((p) => p.status === 'active').length
  const liveCount = pools.filter((p) => p.live).length

  return (
    <section ref={area} id="pools" className="bg-sky px-4 py-14 sm:px-5 sm:py-20 md:py-28">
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
            <label className="flex h-11 items-center gap-2 rounded-full bg-white px-4 sm:w-56">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="pool-search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search coin"
                aria-label="Search coin"
                className="h-full w-full bg-transparent text-[12px] outline-none placeholder:text-ink/40"
              />
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Sort pools"
              className="h-11 rounded-full bg-white px-4 text-[12px] outline-none"
            >
              <option value="live">Live rates first</option>
              <option value="apy">Highest APY</option>
              <option value="min">Lowest minimum</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          {/* Phones: one swipeable row that snaps chip by chip */}
          <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0">
            {filters.map((f) => (
              <Chip key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)} className="shrink-0 snap-start !px-4 !py-1.5 !text-[12px] max-sm:!py-2.5">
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
              className="hit relative rounded-full bg-ink px-3 py-1 text-white transition hover:bg-blue disabled:opacity-40"
            >
              {refreshing ? 'Refreshing…' : '↻ Refresh'}
            </button>
          </div>
        </div>

        <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <AnimatePresence mode="popLayout">
            {visible.map((p, i) => (
              <PoolCard
                key={p.symbol}
                pool={p}
                index={i + 1}
                trending={trending.has(p.symbol)}
                comparing={compare.has(p.symbol)}
                onCompare={() => compare.toggle(p.symbol)}
              />
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="py-16 text-center text-[13px] text-ink/50">No coins match “{query}”.</p>}

        {!query && list.length > first && (
          <div className="mt-10 text-center">
            <SlideButton tone="paper" onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ${list.length} pools`}
            </SlideButton>
          </div>
        )}
      </div>

      <CompareDock compare={compare} area={area} />
    </section>
  )
}
