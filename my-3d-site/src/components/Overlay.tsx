import { Suspense, lazy, useEffect, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useInView } from '../hooks/useInView'
import Pools from './Pools'
import { timeAgo, useLivePools } from '../live/rates'
import { navigate } from '../router'
import { AreaChart, Chip, CoinIcon, IconButton, LiveTag, LogoMark, Reveal, SectionTitle, SlideButton, Sparkline } from './ui'

// The 3D scenes (three.js and friends) load as separate files after the page
// text, so the copy appears without waiting for them.
const HeroCanvas = lazy(() => import('./HeroCanvas'))
const PlatformCanvas = lazy(() => import('./PlatformCanvas'))

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function AnimatedNumber({ value, prefix = '', suffix = '', digits = 2 }: { value: number; prefix?: string; suffix?: string; digits?: number }) {
  const mv = useMotionValue(value)
  const text = useTransform(
    mv,
    (v) => prefix + v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + suffix,
  )
  useEffect(() => animate(mv, value, { duration: 0.6, ease: 'easeOut' }).stop, [mv, value])
  return <motion.span>{text}</motion.span>
}

/** $15.02B, $586.3M, $45.2K */
function compactUsd(n: number) {
  return '$' + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n)
}

function shortDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const SearchIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

/* ------------------------------------------------------------------ */
/* Ticker                                                      */
/* ------------------------------------------------------------------ */

function Ticker() {
  const { pools } = useLivePools()
  const items = pools.filter((p) => p.status === 'active' && p.live)
  const list = items.length ? items : pools.slice(0, 8)
  const row = (
    <div className="flex shrink-0 items-center">
      {list.map((p) => (
        <span key={p.symbol} className="flex items-center gap-3 px-4 whitespace-nowrap">
          STAKE NOW / <span className="text-white/60">‹{p.symbol} {p.apy.toFixed(2)}%›</span>
          <span className="text-lime">✳</span>
        </span>
      ))}
    </div>
  )
  return (
    <div className="overflow-hidden bg-ink py-2.5 text-[11px] text-white" aria-label="Live staking rates">
      <div className="marquee flex w-max">
        {row}
        {row}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function Hero() {
  const view = useInView<HTMLDivElement>('0px')
  const { pools, status } = useLivePools()
  const live = pools.filter((p) => p.live && p.status === 'active')
  const recommended = [...live].sort((a, b) => b.apy - a.apy).slice(0, 5)
  const best = recommended[0]

  return (
    <section id="home" className="relative overflow-hidden pt-24">
      <span id="top" className="absolute top-0" />
      <Ticker />

      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-8 pb-6 sm:px-5 sm:pt-10 sm:pb-12 lg:grid-cols-[1fr_1.05fr] lg:pt-16 lg:pb-[280px]">
        <div className="relative z-10">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {status === 'loading' ? 'Loading live rates…' : `${live.length} live rates · ${pools.length} coins`}
            </span>
          </Reveal>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 text-[clamp(2.4rem,1.2rem+5.2vw,4.2rem)] leading-[1.05] font-medium tracking-tight lg:text-[4.2rem]"
          >
            Simple, Secure and Easy to stake.
          </motion.h1>
          <Reveal delay={0.15}>
            <p className="mt-4 text-[13px] text-blue underline decoration-blue/30 underline-offset-4">
              Live rates from on-chain sources · no hidden fees
            </p>
            <p className="mt-6 max-w-md text-[13px] leading-relaxed text-ink/60">
              Put idle crypto to work with validators and audited contracts. Pick flexible pools to redeem any time, or lock
              for longer and track every reward on-chain.
            </p>
          </Reveal>
          <Reveal delay={0.25} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <SlideButton href="#pools" className="max-sm:w-full">
              Slide to Subscribe
            </SlideButton>
            <a
              href="#pools"
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-[12px] text-ink/60 transition hover:text-ink"
            >
              {SearchIcon} Search coins
            </a>
          </Reveal>
          <Reveal delay={0.35} className="mt-8 grid max-w-md grid-cols-3 gap-2 sm:mt-10">
            {[
              ['Coins', String(pools.length)],
              ['Live rates', live.length ? String(live.length) : '—'],
              ['Top live APY', best ? `${best.apy.toFixed(2)}%` : '—'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/70 px-3 py-3">
                <div className="text-lg font-medium">{v}</div>
                <div className="text-[10px] text-ink/45">{k}</div>
              </div>
            ))}
          </Reveal>
        </div>

        {/* 3D head with app-style cards floating over it */}
        <div className="relative h-[860px] sm:h-[560px] lg:h-[600px]">
          <div className="absolute inset-x-[12%] top-[6%] h-[360px] rounded-full bg-lavender/60 blur-[70px] sm:right-[40%] sm:left-[2%] lg:inset-[12%] lg:h-auto" />
          <div ref={view.ref} className="absolute inset-x-0 top-0 h-[440px] sm:inset-y-0 sm:right-[36%] sm:h-auto lg:inset-0">
            <Suspense fallback={null}>
              <HeroCanvas active={view.visible} />
            </Suspense>
          </div>

          {best && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="card absolute top-4 left-0 flex items-center gap-3 !rounded-2xl px-3 py-2.5"
            >
              <CoinIcon ticker={best.symbol} size={32} priority />
              <div>
                <div className="text-[10px] text-ink/45">Est. APR · {best.symbol}</div>
                <div className="text-[15px] font-medium text-blue">{best.apy.toFixed(2)}%</div>
              </div>
              <Chip on>Live</Chip>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="absolute right-0 bottom-0 max-sm:left-0 max-sm:flex max-sm:justify-center sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 lg:top-auto lg:bottom-0 lg:-right-4 lg:translate-y-[250px]"
          >
            <EarnCard />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/** Hero "Earn" card: top live rates; tap one to see its 30-day APY chart. */
function EarnCard() {
  const { pools } = useLivePools()
  const live = pools.filter((p) => p.live && p.status === 'active').sort((a, b) => b.apy - a.apy)
  const withHistory = live.find((p) => (p.apyHistory?.length ?? 0) > 1)
  let list = (live.length ? live : pools).slice(0, 5)
  // Make sure at least one row has a chart to show.
  if (withHistory && !list.includes(withHistory)) list = [...list.slice(0, 4), withHistory]
  const [picked, setPicked] = useState<string>()
  const [range, setRange] = useState<7 | 30>(30)
  const sel = list.find((p) => p.symbol === picked) ?? withHistory ?? list[0]
  const hist = sel?.apyHistory?.slice(-range)
  const delta = hist && hist.length > 1 ? hist[hist.length - 1] - hist[0] : undefined

  return (
    <div className="card w-[min(300px,calc(100vw-2rem))] p-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px]">Earn</span>
        <IconButton label="Search coins" href="#pools">
          {SearchIcon}
        </IconButton>
      </div>

      {sel && (
        <div className="mt-3 rounded-2xl bg-mist p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <CoinIcon ticker={sel.symbol} size={32} priority />
              <div>
                <div className="text-[12px]">{sel.symbol}</div>
                <div className="text-[9px] text-ink/45">{sel.apySource ?? sel.name}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[18px] leading-none font-medium text-blue">{sel.apy.toFixed(2)}%</div>
              {delta !== undefined ? (
                <div className={`mt-1 text-[9px] ${delta >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)} pts · {range}d
                </div>
              ) : (
                <div className="mt-1">
                  <LiveTag live={sel.live} />
                </div>
              )}
            </div>
          </div>

          {hist && hist.length > 1 ? (
            <>
              <AreaChart values={hist} className="mt-5 h-20 w-full" />
              <div className="mt-2 flex justify-end gap-1">
                {([7, 30] as const).map((r) => (
                  <Chip key={r} on={range === r} onClick={() => setRange(r)} className="!px-2 !py-0.5 !text-[9px] max-sm:!text-[11px]">
                    {r}D
                  </Chip>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-3 grid h-[104px] place-items-center rounded-xl border border-dashed border-ink/15 px-4 text-center text-[10px] text-ink/45">
              Live network rate. This source has no daily history to chart.
            </div>
          )}
        </div>
      )}

      <div className="mt-2 space-y-1">
        {list.map((p) => (
          <button
            key={p.symbol}
            type="button"
            onClick={() => setPicked(p.symbol)}
            aria-pressed={p === sel}
            className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition pointer-coarse:min-h-11 ${p === sel ? 'bg-lime' : 'hover:bg-mist'}`}
          >
            <CoinIcon ticker={p.symbol} size={24} priority />
            <span className="flex-1 text-[11px]">{p.symbol}</span>
            {(p.apyHistory?.length ?? 0) > 1 && <Sparkline values={p.apyHistory!} className="h-4 w-10" />}
            <span className={`w-[78px] shrink-0 text-right text-[11px] max-sm:w-[88px] ${p === sel ? 'text-ink' : 'text-blue'}`}>APR {p.apy.toFixed(2)}%</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* How it works: 3D platform + staking summary                         */
/* ------------------------------------------------------------------ */

const steps = [
  { n: '01', title: 'Connect', text: 'Link your wallet in one click. Your keys never leave it.' },
  { n: '02', title: 'Stake', text: 'Pick a pool and subscribe. Funds go straight into audited contracts.' },
  { n: '03', title: 'Earn & grow', text: 'Rewards arrive daily. Claim them or let them compound.' },
]

function Platform() {
  const view = useInView<HTMLDivElement>('50px')
  const { pools } = useLivePools()
  const open = pools.filter((p) => p.status === 'active')
  const flexible = open.filter((p) => p.lockDays === 0)
  const locked = open.filter((p) => p.lockDays > 0)
  const [side, setSide] = useState<'flexible' | 'locked'>('flexible')
  const group = side === 'flexible' ? flexible : locked
  const best = [...group].sort((a, b) => b.apy - a.apy)[0]

  return (
    <section id="platform" className="px-4 py-14 sm:px-5 sm:py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <SectionTitle eyebrow="How it works" sub="Staking locks your crypto into a network to help validate transactions. In return, you earn a share of the rewards.">
            Stake, earn and grow.
          </SectionTitle>
        </Reveal>

        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div ref={view.ref} className="card relative h-[340px] overflow-hidden bg-gradient-to-b from-white to-lilac sm:h-[460px] lg:h-auto lg:min-h-[540px]">
            {/* Only load the platform once it is about to scroll into view */}
            {view.near && (
              <Suspense fallback={null}>
                <PlatformCanvas active={view.visible} />
              </Suspense>
            )}
            <div className="absolute top-4 left-4 flex gap-2">
              {steps.map((s) => (
                <span key={s.n} className="rounded-full bg-ink px-2.5 py-1 text-[10px] text-white">
                  {s.n} {s.title}
                </span>
              ))}
            </div>
          </div>

          <Reveal className="card p-5 md:p-6">
            {/* Two overlapping circles, as in the reference's stake screen */}
            <div className="relative flex items-center justify-center py-2">
              <button
                type="button"
                onClick={() => setSide('flexible')}
                className={`-mr-4 grid aspect-square w-[50%] max-w-[230px] place-items-center rounded-full bg-mint p-3 text-left sm:-mr-6 sm:w-[46%] sm:p-4 transition ${side === 'flexible' ? 'z-10 scale-100' : 'scale-95 opacity-70'}`}
              >
                <span>
                  <Chip on={side === 'flexible'}>Flexible</Chip>
                  <span className="mt-2 block text-[10px] text-ink/60 max-[399px]:hidden">Redeem any time</span>
                  <span className="block text-2xl font-medium">{flexible.length}</span>
                  <span className="block text-[10px] text-ink/60">pools</span>
                </span>
              </button>
              <button
                type="button"
                aria-label="Switch between flexible and locked"
                onClick={() => setSide((s) => (s === 'flexible' ? 'locked' : 'flexible'))}
                className="hit absolute z-20 grid h-10 w-10 place-items-center rounded-full bg-ink text-white transition hover:bg-blue"
              >
                ⇆
              </button>
              <button
                type="button"
                onClick={() => setSide('locked')}
                className={`-ml-4 grid aspect-square w-[50%] max-w-[230px] place-items-center rounded-full bg-lavender p-3 text-left sm:-ml-6 sm:w-[46%] sm:p-4 transition ${side === 'locked' ? 'z-10 scale-100' : 'scale-95 opacity-70'}`}
              >
                <span>
                  <Chip on={side === 'locked'}>Locked</Chip>
                  <span className="mt-2 block text-[10px] text-ink/60 max-[399px]:hidden">Fixed term</span>
                  <span className="block text-2xl font-medium">{locked.length}</span>
                  <span className="block text-[10px] text-ink/60">pools</span>
                </span>
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between text-[12px]">
              <span>Staking Summary</span>
              <span className="text-ink/40">{side === 'flexible' ? 'Flexible' : 'Locked'}</span>
            </div>
            <div className="mt-3 rounded-2xl bg-mist p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-ink/55">Best {best?.live ? 'live' : 'est.'} APR</span>
                <span className="text-xl font-medium">{best ? `${best.apy.toFixed(2)}%` : '—'}</span>
              </div>
              <p className="mt-1 text-[10px] text-ink/40">
                {best ? `${best.name} · ${best.apySource ?? 'network estimate'}. ` : ''}APR does not mean actual or predicted returns in
                fiat currency.
              </p>
            </div>
            <ol className="mt-3 space-y-2">
              {steps.map((s) => (
                <li key={s.n} className="flex gap-3 rounded-2xl bg-ink p-3 text-white">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime text-[10px] text-ink">{s.n}</span>
                  <span>
                    <span className="block text-[12px]">{s.title}</span>
                    <span className="block text-[11px] text-white/55">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4 grid gap-2 min-[480px]:grid-cols-2">
              <SlideButton href="#pools">Stake</SlideButton>
              <SlideButton href="#calculator" tone="lime">
                Calculate
              </SlideButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Leaderboard                                                         */
/* ------------------------------------------------------------------ */

type SortKey = 'tvl' | 'apy' | 'growth'
const sortTabs: { id: SortKey; label: string }[] = [
  { id: 'tvl', label: 'Most staked' },
  { id: 'apy', label: 'Highest APY' },
  { id: 'growth', label: 'Fastest growing' },
]

function Leaderboard() {
  const { pools, status, updatedAt } = useLivePools()
  const [sort, setSort] = useState<SortKey>('tvl')

  const rows = pools
    .filter((p) => p.live && p.tvl)
    .sort((a, b) =>
      sort === 'apy' ? b.apy - a.apy : sort === 'growth' ? (b.tvlChange30d ?? -1e9) - (a.tvlChange30d ?? -1e9) : b.tvl! - a.tvl!,
    )
  const total = rows.reduce((sum, p) => sum + (p.tvl ?? 0), 0)
  const top = rows.length ? rows.reduce((a, b) => (b.apy > a.apy ? b : a)) : undefined
  const byShare = [...rows].sort((a, b) => b.tvl! - a.tvl!)

  return (
    <section id="leaderboard" className="px-4 py-14 sm:px-5 sm:py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle
            eyebrow="Leaderboard"
            center
            sub="The biggest staking pools behind our live rates, ranked by money staked. Live from DefiLlama."
          >
            Where the money is staked.
          </SectionTitle>
        </Reveal>

        <Reveal className="card mt-8 overflow-hidden p-4 sm:mt-10 sm:p-5 md:p-8">
          {/* Totals */}
          <div className="grid grid-cols-3 gap-2">
            {[
              ['Staked in tracked pools', total ? compactUsd(total) : '—'],
              ['Top live APY', top ? `${top.apy.toFixed(2)}%` : '—'],
              ['Live pools', rows.length ? String(rows.length) : '—'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-mist px-3 py-4">
                <div className="text-lg font-medium md:text-2xl">{v}</div>
                <div className="mt-1 text-[10px] text-ink/45 md:text-[11px]">{k}</div>
              </div>
            ))}
          </div>

          {/* Share of total staked, like the reference's portfolio bar */}
          {byShare.length > 0 && (
            <div className="mt-5 rounded-2xl bg-ink p-4 text-white">
              <div className="text-[11px] text-white/60">Share of total staked</div>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full">
                {byShare.map((p) => (
                  <span key={p.symbol} style={{ width: `${(p.tvl! / total) * 100}%`, background: p.color }} title={p.symbol} />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-white/60">
                {byShare.slice(0, 5).map((p) => (
                  <span key={p.symbol}>
                    {p.symbol} ({((p.tvl! / total) * 100).toFixed(p.tvl! / total < 0.01 ? 1 : 0)}%)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-3 border-b border-ink/10">
            <div className="flex w-full sm:w-auto">
              {sortTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSort(t.id)}
                  className={`-mb-px flex-1 border-b-2 px-2 pb-2.5 pointer-coarse:min-h-11 pointer-coarse:pt-2 text-[12px] transition sm:flex-none sm:px-3 ${
                    sort === t.id ? 'border-blue text-blue' : 'border-transparent text-ink/55 hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="pb-2.5 text-[10px] text-ink/45">
              {status === 'loading' ? 'Loading live data…' : status === 'offline' ? 'Live data unavailable right now' : `Updated ${updatedAt ? timeAgo(updatedAt) : ''}`}
            </span>
          </div>

          <ul>
            {rows.length === 0 &&
              Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="border-b border-ink/[0.06] py-4">
                  <div className={`h-6 rounded-lg bg-mist ${status === 'offline' ? '' : 'animate-pulse'}`} />
                </li>
              ))}
            {rows.map((p, i) => (
              <motion.li
                key={p.symbol}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-ink/[0.06] py-3.5 md:grid-cols-[auto_1.4fr_1fr_auto_auto]"
              >
                <span className={`grid h-7 w-7 place-items-center rounded-full text-[11px] ${i < 3 ? 'bg-lime' : 'bg-mist text-ink/60'}`}>{i + 1}</span>
                <div className="flex min-w-0 items-center gap-3">
                  <CoinIcon ticker={p.symbol} size={32} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px]">{p.apySource}</div>
                    <div className="truncate text-[10px] text-ink/45">{p.name === p.network ? p.name : `${p.name} · ${p.network}`}</div>
                  </div>
                </div>
                <div className="hidden md:block">
                  <div className="text-[10px] text-ink/45">Total staked</div>
                  <div className="text-[13px]">
                    {compactUsd(p.tvl!)}{' '}
                    {p.tvlChange30d !== undefined && (
                      <span className={`text-[10px] ${p.tvlChange30d >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {p.tvlChange30d >= 0 ? '▲' : '▼'} {Math.abs(p.tvlChange30d).toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="hidden md:block">
                  {p.tvlHistory && <Sparkline values={p.tvlHistory} label="30-day total staked trend" />}
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-ink/45">Live APY</div>
                  <div className="text-[14px] text-blue">{p.apy.toFixed(2)}%</div>
                  <div className="text-[10px] text-ink/45 md:hidden">{compactUsd(p.tvl!)}</div>
                </div>
              </motion.li>
            ))}
          </ul>
          <p className="mt-5 text-center text-[10px] text-ink/40">
            Total staked = value locked in each source pool, in USD, so 30-day change includes coin price moves. Data: DefiLlama Yields.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Features                                                            */
/* ------------------------------------------------------------------ */

const featureTabs = [
  {
    id: 'Rewards',
    title: 'Daily rewards, paid in the coin you stake',
    text: 'Rewards are calculated every block and paid out daily. Claim them to your wallet or auto-compound to grow your share of the pool.',
    cards: [
      { k: 'Payout', v: 'Every 24h' },
      { k: 'Rates', v: 'Live, updated 5 min' },
      { k: 'Auto-compound', v: 'On / off' },
    ],
  },
  {
    id: 'Security',
    title: 'Audited, non-custodial staking',
    text: 'Funds stay in audited smart contracts that only you can withdraw from. Validators are monitored around the clock.',
    cards: [
      { k: 'Audits', v: '3 firms' },
      { k: 'Validator uptime', v: '99.9%' },
      { k: 'Custody', v: 'You only' },
    ],
  },
  {
    id: 'Flexibility',
    title: 'Stake and redeem on your terms',
    text: 'Choose flexible pools to redeem any time, or locked pools for a fixed term. Switch between them as your plans change.',
    cards: [
      { k: 'Minimum', v: '$10' },
      { k: 'Lock options', v: '0–30 days' },
      { k: 'Redeem', v: 'Any time*' },
    ],
  },
]

function Features() {
  const [tab, setTab] = useState(featureTabs[0].id)
  const current = featureTabs.find((t) => t.id === tab)!
  return (
    <section id="features" className="bg-sky px-4 py-14 sm:px-5 sm:py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle eyebrow="Why Stakra" center sub="Made simple for newcomers and detailed enough for pros.">
            Think different, stake smarter.
          </SectionTitle>
        </Reveal>
        <Reveal className="card mt-8 p-4 sm:mt-10 sm:p-5 md:p-8">
          <div className="flex border-b border-ink/10">
            {featureTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`-mb-px flex-1 border-b-2 pb-3 pointer-coarse:min-h-11 pointer-coarse:pt-2 text-[12px] transition ${
                  tab === t.id ? 'border-blue text-blue' : 'border-transparent text-ink/55 hover:text-ink'
                }`}
              >
                {t.id}
              </button>
            ))}
          </div>
          <div className="min-h-[220px] pt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="grid items-center gap-8 md:grid-cols-2"
              >
                <div>
                  <h3 className="text-2xl leading-snug font-medium md:text-3xl">{current.title}</h3>
                  <p className="mt-4 text-[13px] leading-relaxed text-ink/60">{current.text}</p>
                </div>
                <div className="space-y-2">
                  {current.cards.map((c) => (
                    <div key={c.k} className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3.5">
                      <span className="flex items-center gap-3 text-[12px] text-ink/65">
                        <span className="h-2 w-2 rounded-full bg-blue" />
                        {c.k}
                      </span>
                      <span className="text-[13px] text-blue">{c.v}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Calculator                                                          */
/* ------------------------------------------------------------------ */

function Calculator() {
  const { pools } = useLivePools()
  const [symbol, setSymbol] = useState(pools[0].symbol)
  const [amount, setAmount] = useState(5000)
  const [months, setMonths] = useState(12)
  const pool = pools.find((p) => p.symbol === symbol) ?? pools[0]
  const total = amount * Math.pow(1 + pool.apy / 100 / 12, months)
  const [today] = useState(() => new Date())
  const valueDate = new Date(today.getTime() + 86_400_000)
  const endDate = new Date(today)
  endDate.setMonth(endDate.getMonth() + months)

  return (
    <section id="calculator" className="px-4 py-14 sm:px-5 sm:py-20 md:py-28">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle
            eyebrow="Calculator"
            center
            sub="Estimate your rewards before you stake. Uses live rates where available; past rates don't guarantee future rewards."
          >
            How much could you earn?
          </SectionTitle>
        </Reveal>
        <Reveal className="card mt-8 grid gap-6 p-4 sm:mt-10 sm:p-5 md:grid-cols-[1.15fr_1fr] md:p-8">
          <div className="min-w-0 space-y-7">
            <div>
              <div className="mb-3 flex justify-between text-[12px]">
                <span className="text-ink/55">Asset</span>
                <span className="text-ink/40">{pools.length} coins</span>
              </div>
              <div className="thin-scroll grid max-h-[156px] grid-cols-3 gap-1.5 overflow-y-auto pr-1 max-sm:max-h-[204px] sm:grid-cols-4" data-lenis-prevent>
                {pools.map((p) => (
                  <button
                    key={p.symbol}
                    onClick={() => setSymbol(p.symbol)}
                    aria-pressed={p.symbol === pool.symbol}
                    className={`flex min-w-0 items-center gap-2 rounded-full py-1.5 pr-2 pl-1.5 text-[11px] transition pointer-coarse:min-h-11 ${
                      p.symbol === pool.symbol ? 'bg-lime' : 'bg-mist text-ink/70 hover:bg-lilac'
                    }`}
                  >
                    <CoinIcon ticker={p.symbol} size={20} />
                    {p.symbol}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <div className="mb-2 flex items-end justify-between">
                <span className="text-[12px] text-ink/55">Amount</span>
                <span className="text-2xl font-medium">${amount.toLocaleString()}</span>
              </div>
              <input type="range" min={100} max={50000} step={100} value={amount} onChange={(e) => setAmount(+e.target.value)} className="w-full pointer-coarse:h-11" />
            </label>
            <div>
              <div className="mb-2 flex items-end justify-between">
                <span className="text-[12px] text-ink/55">Period</span>
                <span className="text-2xl font-medium">{months} mo</span>
              </div>
              <input type="range" min={1} max={36} value={months} onChange={(e) => setMonths(+e.target.value)} className="w-full pointer-coarse:h-11" aria-label="Period in months" />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[1, 3, 6, 12, 24].map((m) => (
                  <Chip key={m} on={m === months} onClick={() => setMonths(m)}>
                    {m} mo
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          {/* Dark summary card, as in the reference's staking summary */}
          <div className="flex min-w-0 flex-col rounded-3xl bg-ink p-5 text-white md:p-6">
            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span>Estimated rewards</span>
              <span className="flex items-center gap-2">
                {pool.apy.toFixed(2)}% <LiveTag live={pool.live} />
              </span>
            </div>
            <div className="mt-2 text-[clamp(2.25rem,1.6rem+2.4vw,3rem)] font-medium text-lime">
              <AnimatedNumber value={total - amount} prefix="$" />
            </div>
            <div className="mt-1 text-[10px] text-white/45">{pool.live ? `Live rate via ${pool.apySource}` : 'Network estimate'}</div>

            <ul className="mt-6 space-y-3 border-l border-dashed border-white/20 pl-4 text-[11px]">
              {[
                ['Subscription date', shortDate(today)],
                ['Value date', shortDate(valueDate)],
                ['End of period', shortDate(endDate)],
                ['Est. interest per day', `$${((amount * pool.apy) / 100 / 365).toFixed(2)}`],
              ].map(([k, v], i) => (
                <li key={k} className="relative flex justify-between gap-2">
                  <span className={`absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-ink ${i === 3 ? 'bg-lime' : 'bg-white/70'}`} />
                  <span className="text-white/55">{k}</span>
                  <span>{v}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex justify-between border-t border-white/10 pt-4 text-[12px]">
              <span className="text-white/55">Balance after {months} mo</span>
              <AnimatedNumber value={total} prefix="$" />
            </div>
            <SlideButton tone="lime" onClick={() => navigate(pool.symbol === 'ETH' ? '/stake' : `/stake?coin=${pool.symbol}`)} className="mt-6 w-full">
              Slide to stake {pool.symbol}
            </SlideButton>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Call to action and footer                                           */
/* ------------------------------------------------------------------ */

const ctaIcons = ['Farming', 'Invest', 'Earn', 'Vault', 'Redeem']

function About() {
  return (
    <section id="about" className="px-4 pb-14 sm:px-5 sm:pb-20">
      <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[32px] bg-ink px-6 pt-10 pb-12 text-center text-white md:px-16">
        <span className="inline-block rounded-b-2xl bg-lime px-4 py-1 text-[11px] text-ink">🔥 Rewards for you 🔥</span>
        <div className="mt-6 flex justify-center gap-3 md:gap-5">
          {ctaIcons.map((l, i) => (
            <div key={l} className="flex flex-col items-center gap-1.5">
              <span
                className={`grid place-items-center rounded-full ${i === 2 ? 'h-12 w-12 bg-lime text-ink' : 'h-10 w-10 bg-white/10 text-white/70'}`}
              >
                <LogoMark className="h-4 w-4" />
              </span>
              <span className="text-[10px] text-white/55">{l}</span>
            </div>
          ))}
        </div>
        <h2 className="mt-8 text-[clamp(1.75rem,1.1rem+2.6vw,3rem)] font-medium tracking-tight">Start earning in under a minute.</h2>
        <p className="mx-auto mt-4 max-w-lg text-[13px] text-white/55">
          Connect your wallet, choose a pool and subscribe. Your first rewards arrive tomorrow.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          <SlideButton tone="lime" href="#pools">
            Get started
          </SlideButton>
          <SlideButton tone="paper" href="#calculator">
            Calculate
          </SlideButton>
        </div>
      </Reveal>
    </section>
  )
}

export default function Overlay() {
  return (
    <main className="relative">
      <Hero />
      <Platform />
      <Pools />
      <Leaderboard />
      <Features />
      <Calculator />
      <About />
    </main>
  )
}
