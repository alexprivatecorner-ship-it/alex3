import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLivePools } from '../live/rates'
import { Chip, LogoMark, Reveal, SectionTitle, SlideButton } from '../components/ui'

const values = [
  { title: 'Real rates only', text: 'Every rate on Stakra is either live from a public source or clearly marked EST. We never invent yields to look attractive.', tone: 'bg-lime' },
  { title: 'Your keys, your coins', text: 'Staking happens from your own wallet through audited contracts and validators. We never ask for your seed phrase.', tone: 'bg-mint' },
  { title: 'Plain language', text: 'Lock periods, minimums, fees and risks are shown before you stake, in words anyone can follow.', tone: 'bg-lavender' },
]

const sources = [
  { name: 'DefiLlama Yields', what: 'APY, total staked and 30-day history for liquid staking and lending pools', href: 'https://defillama.com/yields' },
  { name: 'cosmos.directory', what: 'Network staking APR for Cosmos chains (ATOM, TIA, INJ)', href: 'https://cosmos.directory' },
  { name: 'CoinGecko', what: 'Coin prices and 24-hour change', href: 'https://www.coingecko.com' },
  { name: 'Binance market data', what: 'Price and 24-hour change every second, and 7-day price, on the home page card (public read-only feed)', href: 'https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams' },
]

const risks = [
  ['Rates change', 'APY moves with network activity and demand. Past rates do not guarantee future rewards.'],
  ['Price moves', 'Rewards are paid in the coin you stake. If its price falls, your balance in dollars can fall too.'],
  ['Lock periods', 'Locked pools and unbonding periods mean you may wait days to get your coins back.'],
  ['Slashing', 'If a validator misbehaves, part of the stake with that validator can be cut by the network.'],
  ['Smart contracts', 'Audits lower the risk of bugs but cannot remove it completely.'],
]

const never = [
  'Promise fixed daily returns or "guaranteed" profit',
  'Ask for your seed phrase or private keys',
  'Hold your withdrawals for manual review or extra fees',
  'Require a referral code to sign up',
]

const faqs = [
  ['What is staking?', 'Proof-of-stake networks pay people who lock coins to help secure them. Staking means committing your coins to a validator or staking pool and earning a share of those network rewards.'],
  ['Is the APY guaranteed?', 'No. APY is a yearly rate based on current network conditions and changes over time. A rate marked LIVE is today’s value from the source named under it; EST. is a typical network rate, not a live one.'],
  ['What is the difference between flexible and locked?', 'Flexible pools let you redeem any time. Locked pools, and networks with an unbonding period, keep your coins for a set number of days before you can withdraw.'],
  ['Why do some coins show EST.?', 'We only show LIVE where a free public source publishes a reliable rate. For the rest we show a typical estimate and say so, rather than guess.'],
  ['How often do rates update?', 'Every 5 minutes while the page is open. Results are cached for 10 minutes so reloading the page does not call the sources again.'],
]

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="space-y-2">
      {faqs.map(([q, a], i) => (
        <div key={q} className="rounded-2xl bg-mist">
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[13px]"
          >
            {q}
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition ${open === i ? 'rotate-45 bg-ink text-white' : 'bg-white'}`}>
              +
            </span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.p
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden px-5 text-[12px] leading-relaxed text-ink/60"
              >
                <span className="block pb-4">{a}</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}

export default function About() {
  const { pools } = useLivePools()
  const live = pools.filter((p) => p.live).length
  useEffect(() => {
    document.title = 'About — Stakra'
  }, [])

  return (
    <main className="pt-24 sm:pt-28">
      {/* Intro */}
      <section className="px-4 pb-12 sm:px-5 sm:pb-16">
        <div className="mx-auto grid max-w-6xl items-end gap-8 md:grid-cols-[1.3fr_1fr]">
          <Reveal>
            <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">About Stakra</span>
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] font-medium tracking-tight md:text-[4rem]">Staking without the guesswork.</h1>
            <p className="mt-5 max-w-lg text-[13px] leading-relaxed text-ink/60">
              Stakra is a dashboard for staking. It puts the rates, lock periods and risks of {pools.length} coins in one place, with
              live data where it exists and honest estimates where it does not.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="grid grid-cols-3 gap-2">
            {[
              [String(pools.length), 'Coins'],
              [String(live), 'Live rates'],
              ['5 min', 'Refresh'],
            ].map(([v, k]) => (
              <div key={k} className="card !rounded-3xl px-4 py-5">
                <div className="text-2xl font-medium">{v}</div>
                <div className="mt-1 text-[10px] text-ink/45">{k}</div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Values */}
      <section className="bg-sky px-4 py-14 sm:px-5 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <SectionTitle eyebrow="What we stand for">Simple, secure and honest.</SectionTitle>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.1} className="card p-6">
                <span className={`grid h-11 w-11 place-items-center rounded-full ${v.tone}`}>
                  <LogoMark className="h-4 w-4" />
                </span>
                <h3 className="mt-5 text-[17px] font-medium">{v.title}</h3>
                <p className="mt-2 text-[12px] leading-relaxed text-ink/60">{v.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Sources + never */}
      <section className="px-4 py-14 sm:px-5 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          <Reveal className="card p-6 md:p-8">
            <h2 className="text-2xl font-medium">Where our numbers come from</h2>
            <p className="mt-2 text-[12px] text-ink/55">Free, public sources, called straight from your browser.</p>
            <ul className="mt-6 space-y-2">
              {sources.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-4 rounded-2xl bg-mist px-4 py-3.5 transition hover:bg-lilac"
                  >
                    <span>
                      <span className="block text-[13px]">{s.name}</span>
                      <span className="block text-[11px] text-ink/50">{s.what}</span>
                    </span>
                    <span className="text-blue">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col rounded-[28px] bg-ink p-6 text-white md:p-8">
            <span className="self-start rounded-full bg-lime px-3 py-1 text-[11px] text-ink">Stakra will never</span>
            <ul className="mt-6 space-y-3">
              {never.map((n) => (
                <li key={n} className="flex gap-3 text-[13px]">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] text-rose-300">✕</span>
                  {n}
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-8 text-[11px] leading-relaxed text-white/50">
              If any site promises these things, treat it as a warning sign. Real staking rewards come from the network and change
              over time.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Risks */}
      <section className="bg-sky px-4 py-14 sm:px-5 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <SectionTitle eyebrow="Know the risks" sub="Staking can earn rewards, but it is not a savings account. Read these before you stake.">
              Before you stake.
            </SectionTitle>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {risks.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06} className="card !rounded-3xl p-5">
                <Chip on={i === 0}>{String(i + 1).padStart(2, '0')}</Chip>
                <h3 className="mt-4 text-[14px] font-medium">{t}</h3>
                <p className="mt-2 text-[11px] leading-relaxed text-ink/60">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-4 py-14 sm:px-5 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <SectionTitle eyebrow="FAQ" sub="Still unsure? These are the questions people ask most.">
              Questions, answered.
            </SectionTitle>
            <div className="mt-8 flex flex-wrap gap-2">
              <SlideButton href="/#pools">See pools</SlideButton>
              <SlideButton href="/#calculator" tone="lime">
                Calculate
              </SlideButton>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="card p-3 md:p-4">
            <Faq />
          </Reveal>
        </div>
      </section>
    </main>
  )
}
