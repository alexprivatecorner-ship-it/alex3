import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { MAX_COMPARE, type Compare } from '../compare'
import { rewardFor, usd } from '../data/pools'
import { timeAgo, useLivePools, type LivePool } from '../live/rates'
import { overlayOnTop, popOverlay, pushOverlay, settleOverlay } from '../overlay'
import { navigate } from '../router'
import { scroller } from '../scroll'
import { Chip, CoinIcon, Sparkline } from './ui'

/**
 * Compare pools side by side. Each pool card has a "Compare" tick box; once
 * two or three are ticked, a tray floats at the bottom of the pools section
 * and opens a panel with their real rates, limits and locks, and an estimate
 * for an amount the visitor types. Everything shown is already on the cards;
 * nothing here is a promise.
 */

const PERIODS = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
]
const PRESETS = [100, 1_000, 10_000]

/* ------------------------------------------------------------------ */
/* History: an open panel is a history entry, so Back closes it.       */
/* ------------------------------------------------------------------ */

const HIST = 'stakraCompare'
const onTop = () => overlayOnTop(HIST)

/** True while any part of the element is on screen. */
function useInView(ref: RefObject<Element | null>) {
  const [on, setOn] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return on
}

/** The tick box on a pool card. */
export function CompareCheck({ pool, on, onToggle }: { pool: LivePool; on: boolean; onToggle: () => void }) {
  return (
    <label className="hit relative inline-flex cursor-pointer items-center gap-2 font-mono text-[12px] text-pool-muted select-none">
      <input type="checkbox" checked={on} onChange={onToggle} className="peer sr-only" />
      <span
        aria-hidden
        className={`grid size-[18px] shrink-0 place-items-center border transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue ${
          on ? 'border-pool-rate bg-pool-rate text-white' : 'border-pool-ring/70 bg-white text-transparent'
        }`}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
      <span className={on ? 'font-medium text-pool-navy' : ''}>
        Compare<span className="sr-only"> {pool.symbol}</span>
      </span>
    </label>
  )
}

/** Cleans what was typed into the amount box: digits and one dot. */
function cleanAmount(v: string) {
  const s = v.replace(/[^\d.]/g, '')
  const i = s.indexOf('.')
  return (i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '')).slice(0, 12)
}

/** The tray, and the comparison panel it opens. */
export function CompareDock({ compare, area }: { compare: Compare; area: RefObject<HTMLElement | null> }) {
  const { items, notice, remove, clear } = compare
  const { updatedAt } = useLivePools()
  const reduce = useReducedMotion()
  const inView = useInView(area)
  const [open, setOpen] = useState(false)
  const [raw, setRaw] = useState('1000')
  const [days, setDays] = useState(365)
  const opener = useRef<HTMLButtonElement>(null)
  const clearer = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const dialogId = useId()
  const titleId = useId()
  const n = items.length
  const showing = open && n >= 2
  const trayOn = n > 0 && (inView || showing)

  // A reload while the panel was open leaves its entry behind: tidy it up.
  useEffect(() => {
    if (onTop()) {
      history.replaceState(null, '')
      settleOverlay()
    }
  }, [])

  // Back closes the panel.
  useEffect(() => {
    if (!open) return
    const onPop = () => {
      if (onTop()) return
      settleOverlay()
      setOpen(false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [open])

  // While the panel is open the page behind stays put and focus starts inside
  // it; on close, focus goes back to the button that opened it.
  useEffect(() => {
    if (!showing) return
    const html = document.documentElement
    const compareBtn = opener.current // the tray stays mounted while the panel is open
    const clearBtn = clearer.current
    html.classList.add('no-scroll')
    scroller.lenis?.stop()
    const raf = requestAnimationFrame(() => dialog.current?.focus({ preventScroll: true }))
    return () => {
      cancelAnimationFrame(raf)
      html.classList.remove('no-scroll')
      scroller.lenis?.start()
      const back = compareBtn && !compareBtn.disabled ? compareBtn : clearBtn
      back?.focus({ preventScroll: true })
    }
  }, [showing])

  const openPanel = () => {
    pushOverlay(HIST)
    setOpen(true)
  }
  const closePanel = () => {
    setOpen(false)
    void popOverlay(HIST)
  }
  const removeFrom = (symbol: string) => {
    remove(symbol)
    if (n <= 2) closePanel() // one pool left: nothing to compare
  }
  // Leaves the way closing does (a step back first), so Back from /stake returns to the pools as if the panel had never opened.
  const stake = (p: LivePool) => {
    const to = p.symbol === 'ETH' ? '/stake' : `/stake?coin=${p.symbol}`
    void popOverlay(HIST).then(() => navigate(to))
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closePanel()
      return
    }
    if (e.key !== 'Tab' || !dialog.current) return
    // Keep Tab inside the panel.
    const f = [...dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')]
    if (!f.length) return
    const active = document.activeElement
    if (e.shiftKey && (active === f[0] || active === dialog.current)) {
      e.preventDefault()
      f[f.length - 1].focus()
    } else if (!e.shiftKey && active === f[f.length - 1]) {
      e.preventDefault()
      f[0].focus()
    }
  }

  const t = (ms: number) => ({ duration: reduce ? 0 : ms })
  const lift = reduce ? 0 : 24

  return createPortal(
    <>
      {/* Spoken updates: ticked, removed, "up to 3". */}
      <p role="status" aria-live="polite" className="sr-only">
        {notice.text}
        {notice.id % 2 ? '\u00a0' : ''}
      </p>

      <AnimatePresence>
        {trayOn && (
          <div key="tray" className="compare-tray pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3">
            <motion.div
              role="region"
              aria-label="Compare pools"
              inert={showing || undefined}
              initial={{ opacity: 0, y: lift }}
              animate={{ opacity: showing ? 0 : 1, y: 0 }} // out of sight behind the open panel, still mounted for focus to return to
              exit={{ opacity: 0, y: lift }}
              transition={{ ...t(0.25), ease: 'easeOut' }}
              className="pointer-events-auto relative flex w-full max-w-[540px] items-center gap-2 rounded-full bg-ink py-2 pr-2 pl-5 text-white shadow-[0_18px_44px_-14px_rgb(17_17_20/0.6)]"
            >
              <AnimatePresence>
                {notice.warn && (
                  <motion.p
                    key="warn"
                    aria-hidden
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={t(0.2)}
                    className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-full bg-lime px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-ink shadow-[0_10px_24px_-10px_rgb(17_17_20/0.5)]"
                  >
                    Up to {MAX_COMPARE} pools. Remove one first.
                  </motion.p>
                )}
              </AnimatePresence>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] leading-tight font-medium">{items.map((p) => p.symbol).join(' · ')}</p>
                <p className="mt-0.5 truncate text-[11px] leading-tight text-white/60">{n < 2 ? 'Pick 1 more' : `${n} of ${MAX_COMPARE} picked`}</p>
              </div>
              <button
                ref={opener}
                type="button"
                disabled={n < 2}
                aria-haspopup="dialog"
                aria-expanded={showing}
                aria-controls={dialogId}
                onClick={openPanel}
                className="hit relative h-10 shrink-0 rounded-full bg-lime px-4 text-[12px] font-medium text-ink transition active:scale-95 disabled:opacity-40 disabled:active:scale-100"
              >
                Compare
              </button>
              <button
                ref={clearer}
                type="button"
                onClick={clear}
                aria-label="Clear compare"
                className="hit relative grid size-10 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-95"
              >
                <X className="size-4" strokeWidth={2.2} aria-hidden />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showing && (
          <>
            <motion.div
              key="compare-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={t(0.2)}
              onClick={closePanel}
              className="fixed inset-0 z-40 touch-none bg-ink/40"
              aria-hidden
            />
            <div key="compare-wrap" className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
              <motion.div
                ref={dialog}
                id={dialogId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                onKeyDown={onKey}
                initial={{ opacity: 0, y: reduce ? 0 : 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : 40 }}
                transition={{ ...t(0.28), ease: 'easeOut' }}
                data-lenis-prevent
                className="pointer-events-auto flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] bg-white pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] shadow-[0_-20px_60px_-20px_rgb(40_30_80/0.45)] outline-none sm:rounded-[28px] sm:shadow-[0_30px_80px_-30px_rgb(40_30_80/0.5)]"
              >
                <ComparePanel
                  items={items}
                  raw={raw}
                  onRaw={(v) => setRaw(cleanAmount(v))}
                  days={days}
                  onDays={setDays}
                  updatedAt={updatedAt}
                  titleId={titleId}
                  onClose={closePanel}
                  onRemove={removeFrom}
                  onStake={stake}
                />
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* The panel                                                           */
/* ------------------------------------------------------------------ */

/** Is this pool the single best (highest or lowest) value among the open pools being compared? */
function stands(pool: LivePool, items: LivePool[], pick: (p: LivePool) => number, best: 'max' | 'min') {
  const open = items.filter((p) => p.status === 'active')
  if (pool.status !== 'active' || open.length < 2) return false
  const values = open.map(pick)
  const top = best === 'max' ? Math.max(...values) : Math.min(...values)
  return pick(pool) === top && values.some((v) => v !== top) // equal values: no badge
}

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="mt-1.5 inline-block rounded-full bg-lime px-1 py-0.5 text-[11px] leading-none font-medium tracking-tight whitespace-nowrap text-ink sm:px-1.5 sm:tracking-normal">{children}</span>
)

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <tr className="[&>*]:border-t [&>*]:border-ink/10">
      <th scope="row" className="py-3 pr-1 text-left align-top text-[11px] leading-snug font-normal tracking-wider text-ink/50 uppercase sm:py-3 sm:pr-2">
        {label}
      </th>
      {children}
    </tr>
  )
}

const Cell = ({ children }: { children: ReactNode }) => (
  <td className="px-1 py-3 align-top text-[12px] leading-snug [overflow-wrap:anywhere] sm:px-3 sm:py-3 sm:text-[13px]">{children}</td>
)

function ComparePanel({
  items,
  raw,
  onRaw,
  days,
  onDays,
  updatedAt,
  titleId,
  onClose,
  onRemove,
  onStake,
}: {
  items: LivePool[]
  raw: string
  onRaw: (v: string) => void
  days: number
  onDays: (d: number) => void
  updatedAt: number | undefined
  titleId: string
  onClose: () => void
  onRemove: (symbol: string) => void
  onStake: (p: LivePool) => void
}) {
  const inputId = useId()
  const amount = Number(raw)
  const valid = raw !== '' && Number.isFinite(amount) && amount > 0
  const period = PERIODS.find((p) => p.days === days)?.label ?? ''
  const amountLabel = usd(amount, Number.isInteger(amount) ? 0 : 2)

  return (
    <>
      <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-5 pb-3 sm:px-7 sm:pt-6">
        <div className="min-w-0">
          <h2 id={titleId} className="text-[20px] leading-tight font-medium tracking-tight sm:text-[24px]">
            Compare pools
          </h2>
          <p className="mt-1.5 text-[12px] leading-snug text-ink/55">
            Today’s rates, side by side{updatedAt ? `. Updated ${timeAgo(updatedAt)}` : ''}.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-mist transition active:scale-95"
        >
          <X className="size-[18px]" strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7 sm:pb-7">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 pt-1">
          <div>
            <label htmlFor={inputId} className="block text-[11px] tracking-wider text-ink/50 uppercase">
              If you stake
            </label>
            <div className="mt-1.5 flex h-11 w-28 items-center gap-1.5 rounded-full bg-mist px-4 focus-within:ring-2 focus-within:ring-blue sm:w-36">
              <span aria-hidden className="text-[13px] text-ink/45">
                $
              </span>
              <input
                id={inputId}
                inputMode="decimal"
                autoComplete="off"
                value={raw}
                onChange={(e) => onRaw(e.target.value)}
                className="h-full w-full min-w-0 scroll-my-3 bg-transparent text-[16px] outline-none sm:text-[13px]"
              />
            </div>
          </div>
          <div role="group" aria-label="Quick amounts" className="flex gap-1.5">
            {PRESETS.map((v) => (
              <Chip key={v} on={valid && amount === v} onClick={() => onRaw(String(v))} className="!px-2.5 !py-2.5 sm:!px-3">
                {usd(v, 0)}
              </Chip>
            ))}
          </div>
          <div role="group" aria-label="Estimate period" className="inline-flex rounded-full bg-mist p-1">
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                aria-pressed={p.days === days}
                onClick={() => onDays(p.days)}
                className={`hit relative h-9 rounded-full px-3.5 text-[12px] whitespace-nowrap transition ${
                  p.days === days ? 'bg-white shadow-[0_1px_3px_rgb(17_17_20/0.14)]' : 'text-ink/55 hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <table className="mt-5 w-full table-fixed border-separate border-spacing-0 text-left">
          <caption className="sr-only">Selected pools side by side</caption>
          <colgroup>
            <col className="w-16 sm:w-36" />
            {items.map((p) => (
              <col key={p.symbol} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 z-10 bg-white">
                <span className="sr-only">Detail</span>
              </th>
              {items.map((p) => (
                <th key={p.symbol} scope="col" className="sticky top-0 z-10 bg-white px-1 pt-1 pb-3 text-left align-top font-normal sm:px-3">
                  <div className="flex items-start justify-between gap-1">
                    <CoinIcon ticker={p.symbol} size={36} />
                    <button
                      type="button"
                      onClick={() => onRemove(p.symbol)}
                      aria-label={`Remove ${p.symbol} from comparison`}
                      className="hit relative grid size-7 shrink-0 place-items-center rounded-full bg-mist text-ink/60 transition hover:bg-ink hover:text-white"
                    >
                      <X className="size-3.5" strokeWidth={2.2} aria-hidden />
                    </button>
                  </div>
                  <div className="mt-2 text-[14px] leading-tight font-medium">{p.symbol}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-ink/50 [overflow-wrap:anywhere]">{p.name}</div>
                  {p.status === 'paused' && (
                    <span className="mt-1.5 inline-block bg-ink/[0.07] px-1.5 py-0.5 text-[10px] leading-none tracking-wider text-ink/60 uppercase">Paused</span>
                  )}
                  <button
                    type="button"
                    disabled={p.status === 'paused'}
                    onClick={() => onStake(p)}
                    aria-label={p.status === 'paused' ? `${p.symbol} is paused` : `Stake ${p.symbol}`}
                    className="hit relative mt-2.5 inline-flex h-10 w-full items-center justify-center rounded-full bg-ink px-2 text-[12px] font-medium text-white transition hover:bg-blue active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-ink disabled:active:scale-100"
                  >
                    {p.status === 'paused' ? 'Paused' : 'Stake'}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Row label="Yearly rate">
              {items.map((p) => (
                <Cell key={p.symbol}>
                  <div className="font-card text-[18px] leading-none font-bold tracking-tight text-pool-navy tabular-nums sm:text-[22px]">{p.apy.toFixed(2)}%</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-pool-rate">
                    <span>a year</span>
                    {p.live ? (
                      <span className="inline-flex items-center gap-1">
                        <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        LIVE
                      </span>
                    ) : (
                      <span>EST.</span>
                    )}
                  </div>
                  {stands(p, items, (x) => x.apy, 'max') && <Tag>Highest</Tag>}
                  <div className="mt-1.5 text-[11px] leading-snug text-ink/45">{p.apySource ? `via ${p.apySource}` : 'Network estimate'}</div>
                </Cell>
              ))}
            </Row>
            <Row label="Lock">
              {items.map((p) => (
                <Cell key={p.symbol}>
                  <div className="font-medium">{p.lockDays === 0 ? 'Flexible' : `${p.lockDays} days`}</div>
                  {stands(p, items, (x) => x.lockDays, 'min') && <Tag>Shortest</Tag>}
                </Cell>
              ))}
            </Row>
            <Row label="Minimum">
              {items.map((p) => (
                <Cell key={p.symbol}>
                  <div className="font-medium tabular-nums">{usd(p.min, 0)}</div>
                  {stands(p, items, (x) => x.min, 'min') && <Tag>Lowest</Tag>}
                </Cell>
              ))}
            </Row>
            <Row label="Maximum">
              {items.map((p) => (
                <Cell key={p.symbol}>
                  <span className="font-medium tabular-nums">{usd(p.max, 0)}</span>
                </Cell>
              ))}
            </Row>
            <Row
              label={
                <>
                  Est. earnings
                  {valid && <span className="mt-1 block text-[11px] tracking-normal text-ink/45 normal-case">{`${amountLabel} · ${period}`}</span>}
                </>
              }
            >
              {items.map((p) => (
                <Cell key={p.symbol}>
                  {!valid ? (
                    <span className="text-ink/45">Enter an amount</span>
                  ) : amount < p.min ? (
                    <span className="text-ink/55">Minimum is {usd(p.min, 0)}</span>
                  ) : amount > p.max ? (
                    <span className="text-ink/55">Limit is {usd(p.max, 0)}</span>
                  ) : (
                    <span className="font-card text-[15px] font-bold text-pool-navy tabular-nums sm:text-[17px]">{usd(rewardFor(p, amount, days))}</span>
                  )}
                </Cell>
              ))}
            </Row>
            <Row label="30-day trend">
              {items.map((p) => (
                <Cell key={p.symbol}>
                  {p.apyHistory ? (
                    <Sparkline values={p.apyHistory} label={`${p.symbol} 30-day rate trend`} className="h-7 w-full max-w-24" />
                  ) : (
                    <span className="text-ink/40" title="No rate history for this pool">
                      —
                    </span>
                  )}
                </Cell>
              ))}
            </Row>
            <Row label="Network">
              {items.map((p) => (
                <Cell key={p.symbol}>{p.network}</Cell>
              ))}
            </Row>
          </tbody>
        </table>

        <p className="mt-5 text-[11px] leading-relaxed text-ink/50">
          Estimates multiply today’s yearly rate by your amount and the period, with no compounding. Not guaranteed. Rates move, and the network or protocol
          sets them, not Stakra.
        </p>
      </div>
    </>
  )
}
