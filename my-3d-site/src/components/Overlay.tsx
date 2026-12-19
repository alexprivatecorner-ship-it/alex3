import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { useInView } from '../hooks/useInView'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion'
import Pools, { Sparkline, TokenBadge } from './Pools'
import { timeAgo, useLivePools } from '../live/rates'

// The 3D scenes (three.js and friends) load as separate files after the page
// text, so the hero copy appears without waiting for them.
const HeroCanvas = lazy(() => import('./HeroCanvas'))
const PlatformCanvas = lazy(() => import('./PlatformCanvas'))

/* ------------------------------------------------------------------ */
/* Data (illustrative figures for the design, not live rates)          */
/* ------------------------------------------------------------------ */



const featureTabs = [
  {
    id: 'Rewards',
    title: 'Daily rewards, paid in USDT',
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
    text: 'Choose flexible pools to redeem any time, or locked pools for higher yield. Switch between them as your plans change.',
    cards: [
      { k: 'Minimum', v: '$10' },
      { k: 'Lock options', v: '0–90 days' },
      { k: 'Redeem', v: 'Instant*' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  // Original mark: a diamond split by a cross, drawn in strokes.
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M24 3 45 24 24 45 3 24Z" />
      <path d="M24 3v42M3 24h42" />
      <path d="M13.5 13.5 34.5 34.5M34.5 13.5 13.5 34.5" opacity=".45" />
    </svg>
  )
}

function Logo() {
  return (
    <a href="#top" className="flex items-center gap-2.5 text-white">
      <LogoMark className="h-6 w-6 text-accent" />
      <span className="font-mono text-[17px] font-bold tracking-[0.12em]">STAKRA</span>
    </a>
  )
}

function Gem({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-2.5 w-2.5 rotate-45 rounded-[2px] bg-accent ${className}`} />
}

function HexButton({ children, variant = 'accent', href = '#' }: { children: ReactNode; variant?: 'accent' | 'green'; href?: string }) {
  const color = variant === 'accent' ? 'bg-accent text-ink' : 'bg-[#c98a1b] text-ink'
  return (
    <a
      href={href}
      className={`hex inline-block px-8 py-3 text-sm font-bold transition hover:-translate-y-0.5 hover:brightness-110 ${color}`}
    >
      {children}
    </a>
  )
}

function AnimatedNumber({ value, prefix = '', suffix = '' }: { value: number; prefix?: string; suffix?: string }) {
  const mv = useMotionValue(value)
  const text = useTransform(
    mv,
    (v) => prefix + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + suffix,
  )
  useEffect(() => animate(mv, value, { duration: 0.6, ease: 'easeOut' }).stop, [mv, value])
  return <motion.span>{text}</motion.span>
}

function SectionHeading({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">{children}</h2>
      {sub && <p className="mx-auto mt-4 max-w-xl text-sm text-white/55 md:text-base">{sub}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

const navLinks = ['Home', 'Platform', 'Pools', 'Leaderboard', 'Calculator']

function Nav() {
  const [active, setActive] = useState('Home')

  // Highlight the link of whichever section is in the middle of the screen.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(navLinks.find((l) => l.toLowerCase() === e.target.id) ?? 'Home')
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    navLinks.forEach((l) => {
      const el = document.getElementById(l.toLowerCase())
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  return (
    <nav className="fixed inset-x-0 top-0 z-30 bg-gradient-to-b from-ink via-ink/80 to-transparent">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <Logo />
        <div className="hidden items-center border border-white/15 bg-ink/60 px-2 py-1.5 font-mono text-[12px] backdrop-blur md:flex">
          {navLinks.map((l) => (
            <a
              key={l}
              href={`#${l.toLowerCase()}`}
              className={`px-3 py-1 transition ${active === l ? 'text-accent' : 'text-white/60 hover:text-white'}`}
            >
              [{l}]
            </a>
          ))}
          <a href="#about" className="ml-1 bg-accent px-3 py-1 font-bold text-ink transition hover:brightness-110">
            [Launch App]
          </a>
        </div>
        <a href="#about" className="bg-accent px-3 py-1.5 font-mono text-[12px] font-bold text-ink md:hidden">
          [Launch App]
        </a>
      </div>
    </nav>
  )
}

function SocialButton({ label, icon }: { label: string; icon: ReactNode }) {
  return (
    <a href="#" className="group inline-flex items-stretch border border-white/20 font-mono text-[11px] text-white/80 transition hover:border-accent">
      <span className="px-3 py-2 group-hover:text-accent">{label}</span>
      <span className="grid w-9 place-items-center border-l border-white/20 group-hover:border-accent group-hover:text-accent">{icon}</span>
    </a>
  )
}

const XIcon = (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
    <path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.4L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
  </svg>
)

const SendIcon = (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z" />
    <path d="m10 13 4-4" />
  </svg>
)

function Hero() {
  const view = useInView<HTMLDivElement>('0px')
  return (
    <section id="home" className="grid-bg relative min-h-screen overflow-hidden px-6 pt-28 pb-10">
      <span id="top" className="absolute top-0" />
      {/* warm glow behind the head */}
      <div className="pointer-events-none absolute top-[42%] left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-[120px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-9.5rem)] max-w-6xl flex-col">
        <motion.h1
          initial={{ opacity: 0, letterSpacing: '0.3em' }}
          animate={{ opacity: 1, letterSpacing: '0.04em' }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-center font-mono text-[11vw] leading-none font-extrabold text-white md:text-[4.6rem] md:whitespace-nowrap lg:text-[6.2rem]"
        >
          STAKE THE FUTURE
        </motion.h1>

        <div className="relative flex-1">
          {/* 3D head */}
          <div ref={view.ref} className="absolute inset-x-0 -top-4 bottom-0 md:-top-10">
            <Suspense fallback={null}>
              <HeroCanvas active={view.visible} />
            </Suspense>
          </div>

          {/* Side copy */}
          <div className="pointer-events-none relative z-10 flex h-full min-h-[400px] flex-col justify-end gap-8 md:flex-row md:items-center md:justify-between">
            <Reveal delay={0.4} className="pointer-events-auto max-w-[250px] bg-ink/40 backdrop-blur-[2px] md:bg-transparent md:backdrop-blur-none">
              <p className="font-mono text-[12px] leading-relaxed text-white/65">
                At Stakra, idle crypto doesn&apos;t sit still. It works through validator networks and open-source
                contracts, earning rewards every block.
              </p>
              <div className="mt-5">
                <SocialButton label="Join on" icon={XIcon} />
              </div>
            </Reveal>
            <Reveal delay={0.55} className="pointer-events-auto max-w-[250px] self-end bg-ink/40 backdrop-blur-[2px] md:self-auto md:bg-transparent md:backdrop-blur-none">
              <p className="font-mono text-[12px] leading-relaxed text-white/65">
                No middlemen deciding your yield. Stake, redeem and track everything on-chain, with full control
                in your own wallet.
              </p>
              <div className="mt-5">
                <SocialButton label="Join on" icon={SendIcon} />
              </div>
            </Reveal>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="relative z-10 mt-6 flex items-end justify-between">
          <LogoMark className="h-14 w-14 text-white/35" />
          <div className="text-right font-mono font-extrabold text-white/40">
            <div className="flex items-center justify-end gap-4 text-2xl md:text-4xl">
              STAKRA <span className="barcode inline-block h-6 w-28 md:h-9 md:w-56" />
            </div>
            <div className="mt-1 text-2xl tracking-[0.08em] md:text-4xl">PROTOCOL</div>
          </div>
        </div>
      </div>
    </section>
  )
}

const steps = [
  { n: '01', title: 'Connect', text: 'Link your wallet in one click. Your keys never leave it.' },
  { n: '02', title: 'Stake', text: 'Pick a pool and lock in. Funds go straight into audited contracts.' },
  { n: '03', title: 'Earn & grow', text: 'Rewards arrive daily. Claim them or let them compound.' },
]

function Platform() {
  const view = useInView<HTMLDivElement>('50px')
  return (
    <section id="platform" className="px-6 py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-6 md:grid-cols-[1.1fr_1fr]">
        <div ref={view.ref} className="relative h-[420px] md:h-[560px]">
          <div className="absolute inset-[18%] rounded-full bg-accent/15 blur-[90px]" />
          {/* Only load the platform once it is about to scroll into view */}
          {view.near && (
            <Suspense fallback={null}>
              <PlatformCanvas active={view.visible} />
            </Suspense>
          )}
        </div>
        <Reveal>
          <p className="font-mono text-xs tracking-[0.3em] text-accent">[ HOW IT WORKS ]</p>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
            Stake, Earn, <span className="text-accent">and Grow</span>
          </h2>
          <p className="mt-4 max-w-md text-white/55">
            Staking locks your crypto into a network to help validate transactions. In return, you earn a share of
            the rewards.
          </p>
          <div className="mt-8 space-y-3">
            {steps.map((st) => (
              <div key={st.n} className="panel flex gap-5 rounded-2xl p-5">
                <span className="font-mono text-2xl font-extrabold text-accent">{st.n}</span>
                <div>
                  <h3 className="font-bold">{st.title}</h3>
                  <p className="mt-1 text-sm text-white/55">{st.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-4">
            <HexButton href="#calculator">Stake</HexButton>
            <HexButton variant="green" href="#leaderboard">Redeem</HexButton>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/** $15.02B, $586.3M, $45.2K */
function compactUsd(n: number) {
  return '$' + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n)
}

type SortKey = 'tvl' | 'apy' | 'growth'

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

  const sortBtn = (key: SortKey, label: string) => (
    <button
      onClick={() => setSort(key)}
      className={`hex px-5 py-2 text-xs font-bold transition ${
        sort === key ? 'bg-accent text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
      }`}
    >
      {label}
    </button>
  )

  return (
    <section id="leaderboard" className="px-6 py-20">
      <Reveal className="panel mx-auto max-w-5xl rounded-[28px] px-5 py-10 md:px-12">
        <SectionHeading sub="The biggest staking pools behind our live rates, ranked by money staked. Live from DefiLlama.">
          Leaderboard
        </SectionHeading>

        {/* Live totals */}
        <div className="mb-8 grid grid-cols-3 gap-3 text-center">
          {[
            ['Staked in tracked pools', total ? compactUsd(total) : '—'],
            ['Top live APY', top ? `${top.apy.toFixed(2)}%` : '—'],
            ['Live pools', rows.length ? String(rows.length) : '—'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white/[0.03] px-3 py-4 ring-1 ring-white/5">
              <div className="text-xl font-extrabold text-accent md:text-3xl">{v}</div>
              <div className="mt-1 text-[11px] text-white/45 md:text-xs">{k}</div>
            </div>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {sortBtn('tvl', 'Most staked')}
            {sortBtn('apy', 'Highest APY')}
            {sortBtn('growth', 'Fastest growing')}
          </div>
          <span className="font-mono text-[11px] text-white/45">
            {status === 'loading'
              ? 'Loading live data…'
              : status === 'offline'
                ? 'Live data unavailable right now'
                : `Updated ${updatedAt ? timeAgo(updatedAt) : ''}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="text-xs text-white/45">
                <th className="pb-4 font-medium">Rank</th>
                <th className="pb-4 font-medium">Pool</th>
                <th className="pb-4 font-medium">Total staked</th>
                <th className="pb-4 font-medium">30d change</th>
                <th className="pb-4 font-medium">30d trend</th>
                <th className="pb-4 text-right font-medium">Live APY</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="border-t border-white/[0.06]">
                    <td colSpan={6} className="py-4">
                      <div className={`h-5 rounded bg-white/[0.04] ${status === 'offline' ? '' : 'animate-pulse'}`} />
                    </td>
                  </tr>
                ))}
              {rows.map((p, i) => (
                <motion.tr
                  key={p.symbol}
                  layout
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="border-t border-white/[0.06] transition hover:bg-accent/[0.06]"
                >
                  <td className="py-3.5">
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                        i < 3 ? 'bg-accent text-ink' : 'bg-white/5 text-white/70'
                      }`}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-3">
                      <TokenBadge pool={p} size="h-8 w-8 text-[8px]" />
                      <div>
                        <div className="font-semibold">{p.apySource}</div>
                        <div className="text-xs text-white/45">
                          {p.name === p.network ? p.name : `${p.name} · ${p.network}`}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 font-semibold">{compactUsd(p.tvl!)}</td>
                  <td
                    className={`py-3.5 ${
                      p.tvlChange30d === undefined ? 'text-white/40' : p.tvlChange30d >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.tvlChange30d === undefined
                      ? '—'
                      : `${p.tvlChange30d >= 0 ? '▲' : '▼'} ${Math.abs(p.tvlChange30d).toFixed(1)}%`}
                  </td>
                  <td className="py-3.5">{p.tvlHistory && <Sparkline values={p.tvlHistory} label="30-day total staked trend" />}</td>
                  <td className="py-3.5 text-right font-semibold">
                    <Gem className="mr-2 align-middle" />
                    {p.apy.toFixed(2)}%
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-center text-[11px] text-white/35">
          Total staked = value locked in each source pool, in USD, so 30-day change includes coin price moves. Data: DefiLlama Yields.
        </p>
      </Reveal>
    </section>
  )
}

function Features() {
  const [tab, setTab] = useState(featureTabs[0].id)
  const current = featureTabs.find((t) => t.id === tab)!
  return (
    <section id="features" className="px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionHeading sub="Key features designed to make staking simple for newcomers and powerful for pros.">
            Why stake with <span className="text-accent">Stakra</span>
          </SectionHeading>
        </Reveal>
        <Reveal className="mb-8 flex justify-center gap-2">
          {featureTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`hex px-6 py-2.5 text-sm font-bold transition ${
                tab === t.id ? 'bg-accent text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              {t.id}
            </button>
          ))}
        </Reveal>
        <div className="panel min-h-[260px] rounded-[28px] p-8 md:p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="grid items-center gap-10 md:grid-cols-2"
            >
              <div>
                <h3 className="text-2xl font-extrabold md:text-3xl">{current.title}</h3>
                <p className="mt-4 leading-relaxed text-white/60">{current.text}</p>
              </div>
              <div className="grid gap-3">
                {current.cards.map((c) => (
                  <div key={c.k} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-5 py-4 ring-1 ring-white/5">
                    <span className="flex items-center gap-3 text-white/65">
                      <Gem /> {c.k}
                    </span>
                    <span className="font-bold text-accent">{c.v}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

function Calculator() {
  const { pools } = useLivePools()
  const [poolIdx, setPoolIdx] = useState(0)
  const [amount, setAmount] = useState(5000)
  const [months, setMonths] = useState(12)
  const pool = pools[poolIdx]
  const total = amount * Math.pow(1 + pool.apy / 100 / 12, months)

  return (
    <section id="calculator" className="px-6 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHeading sub="Estimate your rewards before you stake. Uses live rates where available; past rates don't guarantee future rewards.">
          Rewards <span className="text-accent">Calculator</span>
        </SectionHeading>
        <div className="panel grid gap-10 rounded-[28px] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
          <div className="space-y-8">
            <div>
              <div className="mb-3 flex justify-between text-sm">
                <span className="text-white/55">Asset</span>
                <span className="text-white/40">{pools.length} coins</span>
              </div>
              <div className="grid max-h-[148px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4" data-lenis-prevent>
                {pools.map((p, i) => (
                  <button
                    key={p.symbol}
                    onClick={() => setPoolIdx(i)}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold transition ${
                      i === poolIdx ? 'bg-accent text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    <TokenBadge pool={p} size="h-5 w-5 text-[0px]" />
                    {p.symbol}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <div className="mb-3 flex justify-between text-sm">
                <span className="text-white/55">Amount</span>
                <span className="font-bold">${amount.toLocaleString()}</span>
              </div>
              <input type="range" min={100} max={50000} step={100} value={amount} onChange={(e) => setAmount(+e.target.value)} className="w-full" />
            </label>
            <label className="block">
              <div className="mb-3 flex justify-between text-sm">
                <span className="text-white/55">Period</span>
                <span className="font-bold">{months} months</span>
              </div>
              <input type="range" min={1} max={36} value={months} onChange={(e) => setMonths(+e.target.value)} className="w-full" />
            </label>
          </div>
          <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-accent/20 to-transparent p-7 ring-1 ring-accent/25">
            <div>
              <div className="text-sm text-white/55">Estimated rewards</div>
              <div className="mt-2 text-4xl font-black text-accent md:text-5xl">
                <AnimatedNumber value={total - amount} prefix="$" />
              </div>
              <div className="mt-6 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/55">APY</span>
                  <span className="font-semibold">{pool.apy.toFixed(2)}% <span className="font-mono text-[10px] text-white/45">{pool.live ? `LIVE · ${pool.apySource}` : "EST."}</span></span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/55">Balance after {months} mo</span>
                  <span className="font-semibold">
                    <AnimatedNumber value={total} prefix="$" />
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-8">
              <HexButton>Stake {pool.symbol}</HexButton>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="px-6 py-20">
      <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] bg-gradient-to-r from-accent to-[#c98a1b] px-8 py-14 text-center text-ink md:px-16">
        <h2 className="text-3xl font-black tracking-tight md:text-5xl">Start earning in under a minute</h2>
        <p className="mx-auto mt-4 max-w-lg font-medium text-ink/70">
          Create an account, connect your wallet and choose a pool. Your first rewards arrive tomorrow.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <a href="#" className="hex bg-ink px-8 py-3 text-sm font-bold text-accent transition hover:-translate-y-0.5">Sign Up</a>
          <a href="#calculator" className="hex bg-white/30 px-8 py-3 text-sm font-bold text-ink transition hover:-translate-y-0.5">Calculate</a>
        </div>
      </Reveal>
    </section>
  )
}

function Footer() {
  return (
    <footer className="px-6 pt-4 pb-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/40 md:flex-row">
        <Logo />
        <span className="text-center">
          Figures shown are illustrative. Staking involves risk. Head model: Lee Perry-Smith scan by Infinite
          Realities, CC BY 3.0.
        </span>
        <span>© 2026 Stakra</span>
      </div>
    </footer>
  )
}

export default function Overlay() {
  return (
    <main className="relative">
      <Nav />
      <Hero />
      <Platform />
      <Pools />
      <Leaderboard />
      <Features />
      <Calculator />
      <About />
      <Footer />
    </main>
  )
}
