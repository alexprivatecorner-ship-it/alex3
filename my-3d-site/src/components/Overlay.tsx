import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion'
import Scene from './Scene'

/* ------------------------------------------------------------------ */
/* Data (illustrative figures for the design, not live rates)          */
/* ------------------------------------------------------------------ */

const leaders = [
  { addr: '0x7a3f…9c21', staked: 204_310, share: 4.8, rewards: 9_812.4 },
  { addr: '0x1be0…44d7', staked: 168_920, share: 3.9, rewards: 8_105.77 },
  { addr: '0x9c12…a0f3', staked: 131_450, share: 3.1, rewards: 6_330.12 },
  { addr: '0x44aa…7e19', staked: 98_700, share: 2.3, rewards: 4_741.9 },
  { addr: '0xd07e…11bc', staked: 76_240, share: 1.8, rewards: 3_662.05 },
  { addr: '0x3f9b…c8e2', staked: 54_880, share: 1.3, rewards: 2_636.48 },
  { addr: '0x82c4…5d60', staked: 38_150, share: 0.9, rewards: 1_832.6 },
  { addr: '0x6e21…b9a4', staked: 12_670, share: 0.3, rewards: 608.82 },
]

const pools = [
  { symbol: 'USDT', apy: 9.5 },
  { symbol: 'ETH', apy: 4.2 },
  { symbol: 'SOL', apy: 7.1 },
  { symbol: 'DOT', apy: 14.6 },
]

const featureTabs = [
  {
    id: 'Rewards',
    title: 'Daily rewards, paid in USDT',
    text: 'Rewards are calculated every block and paid out daily. Claim them to your wallet or auto-compound to grow your share of the pool.',
    cards: [
      { k: 'Payout', v: 'Every 24h' },
      { k: 'Top APY', v: '14.6%' },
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

function Logo() {
  return (
    <a href="#top" className="flex items-center gap-2.5">
      <span className="relative h-6 w-6">
        <span className="absolute inset-0 rotate-45 rounded-[3px] bg-teal" />
        <span className="absolute inset-[6px] rotate-45 rounded-[2px] bg-ink" />
      </span>
      <span className="text-[15px] font-bold tracking-[0.18em]">STAKRA</span>
    </a>
  )
}

function Gem({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-2.5 w-2.5 rotate-45 rounded-[2px] bg-teal ${className}`} />
}

function HexButton({ children, variant = 'teal', href = '#' }: { children: ReactNode; variant?: 'teal' | 'green'; href?: string }) {
  const color = variant === 'teal' ? 'bg-teal text-ink' : 'bg-[#16b07f] text-ink'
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

const navLinks = ['Home', 'Leaderboard', 'Features', 'About']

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
    <nav className="fixed inset-x-0 top-0 z-30 border-b border-white/5 bg-ink/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <div className="hidden items-center gap-9 text-[13px] md:flex">
          {navLinks.map((l) => (
            <a
              key={l}
              href={`#${l.toLowerCase()}`}
              className={`relative py-5 transition ${active === l ? 'font-semibold text-teal' : 'text-white/75 hover:text-white'}`}
            >
              {l}
              {active === l && (
                <motion.span layoutId="nav-dot" className="absolute bottom-2 left-1/2 h-1 w-5 -translate-x-1/2 rounded-full bg-teal" />
              )}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-5 text-[13px]">
          <a href="#" className="hidden font-medium text-white/85 hover:text-white sm:inline">Login</a>
          <a href="#" className="hex bg-teal px-6 py-2 font-bold text-ink transition hover:brightness-110">Sign Up</a>
        </div>
      </div>
    </nav>
  )
}

function Hero() {
  return (
    <section id="home" className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-4 px-6 pt-28 md:pt-20 md:grid-cols-[1.15fr_1fr]">
      <span id="top" className="absolute top-0" />
      <Reveal className="relative z-10">
        <h1 className="headline-outline text-[2.6rem] leading-[1.08] font-black tracking-tight sm:text-6xl lg:text-[4.2rem]">
          Maximize Your Crypto Potential
        </h1>
        <p className="mt-5 text-2xl font-extrabold text-teal md:text-4xl">Stake, Earn, and Grow</p>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60 md:text-[15px]">
          Lock your crypto into a blockchain network to help validate transactions, and earn rewards for it every
          day.
        </p>
        <div className="mt-9 flex gap-4">
          <HexButton href="#calculator">Stake</HexButton>
          <HexButton variant="green" href="#leaderboard">Redeem</HexButton>
        </div>
        <div className="mt-12 flex gap-10 text-sm">
          {[
            ['$712M', 'Total staked'],
            ['128K', 'Stakers'],
            ['14.6%', 'Top APY'],
          ].map(([v, k]) => (
            <div key={k}>
              <div className="text-2xl font-extrabold">{v}</div>
              <div className="text-white/45">{k}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <div className="relative -mx-6 h-[420px] md:mx-0 md:h-[600px]">
        {/* soft glow behind the platform */}
        <div className="absolute inset-[15%] rounded-full bg-teal/20 blur-[90px]" />
        <Canvas
          className="!absolute inset-0"
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true }}
          camera={{ position: [9.5, 7.6, 9.5], fov: 30 }}
          onCreated={({ camera }) => camera.lookAt(0, 0.7, 0)}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>
    </section>
  )
}

function Leaderboard() {
  return (
    <section id="leaderboard" className="px-6 py-20">
      <Reveal className="panel mx-auto max-w-5xl rounded-[28px] px-5 py-10 md:px-12">
        <SectionHeading sub="Top stakers this epoch, ranked by their share of the pool.">Leaderboard</SectionHeading>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="text-xs text-white/45">
                <th className="pb-4 font-medium">Rank</th>
                <th className="pb-4 font-medium">Participant</th>
                <th className="pb-4 font-medium">Staked</th>
                <th className="pb-4 font-medium">% of Pool</th>
                <th className="pb-4 text-right font-medium">Rewards</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((r, i) => (
                <motion.tr
                  key={r.addr}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="border-t border-white/[0.06] transition hover:bg-teal/[0.06]"
                >
                  <td className="py-3.5">
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                        i < 3 ? 'bg-teal text-ink' : 'bg-white/5 text-white/70'
                      }`}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="py-3.5 font-mono text-white/85">{r.addr}</td>
                  <td className="py-3.5">{r.staked.toLocaleString()} USDT</td>
                  <td className="py-3.5 text-white/70">{r.share}%</td>
                  <td className="py-3.5 text-right font-semibold">
                    <Gem className="mr-2 align-middle" />
                    {r.rewards.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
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
            Why stake with <span className="text-teal">Stakra</span>
          </SectionHeading>
        </Reveal>
        <Reveal className="mb-8 flex justify-center gap-2">
          {featureTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`hex px-6 py-2.5 text-sm font-bold transition ${
                tab === t.id ? 'bg-teal text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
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
                    <span className="font-bold text-teal">{c.v}</span>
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
  const [poolIdx, setPoolIdx] = useState(0)
  const [amount, setAmount] = useState(5000)
  const [months, setMonths] = useState(12)
  const pool = pools[poolIdx]
  const total = amount * Math.pow(1 + pool.apy / 100 / 12, months)

  return (
    <section id="calculator" className="px-6 py-20">
      <Reveal className="mx-auto max-w-5xl">
        <SectionHeading sub="Estimate your rewards before you stake. Rates shown are illustrative.">
          Rewards <span className="text-teal">Calculator</span>
        </SectionHeading>
        <div className="panel grid gap-10 rounded-[28px] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
          <div className="space-y-8">
            <div>
              <div className="mb-3 text-sm text-white/55">Asset</div>
              <div className="grid grid-cols-4 gap-2">
                {pools.map((p, i) => (
                  <button
                    key={p.symbol}
                    onClick={() => setPoolIdx(i)}
                    className={`rounded-xl py-2.5 text-sm font-bold transition ${
                      i === poolIdx ? 'bg-teal text-ink' : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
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
          <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-teal/20 to-transparent p-7 ring-1 ring-teal/25">
            <div>
              <div className="text-sm text-white/55">Estimated rewards</div>
              <div className="mt-2 text-4xl font-black text-teal md:text-5xl">
                <AnimatedNumber value={total - amount} prefix="$" />
              </div>
              <div className="mt-6 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/55">APY</span>
                  <span className="font-semibold">{pool.apy}%</span>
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
      <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] bg-gradient-to-r from-teal to-[#16b07f] px-8 py-14 text-center text-ink md:px-16">
        <h2 className="text-3xl font-black tracking-tight md:text-5xl">Start earning in under a minute</h2>
        <p className="mx-auto mt-4 max-w-lg font-medium text-ink/70">
          Create an account, connect your wallet and choose a pool. Your first rewards arrive tomorrow.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <a href="#" className="hex bg-ink px-8 py-3 text-sm font-bold text-teal transition hover:-translate-y-0.5">Sign Up</a>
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
        <span>Figures shown are illustrative. Staking involves risk.</span>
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
      <Leaderboard />
      <Features />
      <Calculator />
      <About />
      <Footer />
    </main>
  )
}
