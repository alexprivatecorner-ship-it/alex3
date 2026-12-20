/* eslint-disable react-refresh/only-export-components */
import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { coinColor, coinMeta } from '../data/coinMeta'

/** Fade and rise into view once. */
export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function LogoMark({ className = 'h-5 w-5' }: { className?: string }) {
  // Original mark: a diamond split by a cross.
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M24 4 44 24 24 44 4 24Z" />
      <path d="M24 4v40M4 24h40" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-lime">
        <LogoMark className="h-4 w-4" />
      </span>
      <span className="text-[15px] font-bold tracking-[0.08em]">STAKRA</span>
    </span>
  )
}

/** The arrow in the blue knob of "Launch App" and the slide buttons. */
export const Chevron = ({ dir = 'right', className = 'h-3.5 w-3.5' }: { dir?: 'right' | 'left'; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === 'right' ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6'} />
  </svg>
)

/**
 * Black pill with a blue knob on the left, like the "Slide to Subscribe"
 * control in the reference. With a mouse, the knob slides across on hover and
 * a click works. On touch screens the knob can be swiped across: let go past
 * 70% of the way and the button fires; otherwise it springs back. A tap works too.
 */
export function SlideButton({
  children,
  href,
  onClick,
  disabled,
  tone = 'ink',
  className = '',
  type = 'button',
}: {
  children: ReactNode
  href?: string
  onClick?: () => void
  disabled?: boolean
  tone?: 'ink' | 'lime' | 'paper'
  className?: string
  type?: 'button' | 'submit'
}) {
  const colors = {
    ink: 'bg-ink text-white',
    lime: 'bg-lime text-ink',
    paper: 'bg-white text-ink',
  }[tone]
  const el = useRef<HTMLElement | null>(null)
  const drag = useRef<{ x0: number; max: number; x: number; moved: boolean } | null>(null)
  const suppressUntil = useRef(0) // ignore the browser's own click right after a drag
  const firing = useRef(false)
  const [dx, setDx] = useState<number | null>(null) // knob offset while dragging
  const [held, setHeld] = useState(false) // finger still down: follow it without easing

  const down = (e: PointerEvent<HTMLElement>) => {
    // Mice get the hover slide and a click; touch and pen drag the knob.
    if (disabled || e.button !== 0 || e.pointerType === 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    const knob = box.height - 8
    // Start a drag only from the knob, so taps elsewhere stay plain clicks.
    if (e.clientX - box.left > knob + 12) return
    drag.current = { x0: e.clientX, max: box.width - knob - 8, x: 0, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    const x = Math.max(0, Math.min(d.max, e.clientX - d.x0))
    d.x = x
    if (x > 6) d.moved = true
    if (d.moved) {
      setHeld(true)
      setDx(x)
    }
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    setHeld(false)
    if (!d || !d.moved) return setDx(null)
    suppressUntil.current = performance.now() + 500
    if (d.x >= d.max * 0.7) {
      setDx(d.max)
      // Run the button's own action (link, submit or onClick).
      firing.current = true
      el.current?.click()
      firing.current = false
      setTimeout(() => setDx(null), 450)
    } else setDx(null)
  }
  const guardClick = (e: MouseEvent) => {
    if (!firing.current && performance.now() < suppressUntil.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  const dragging = dx !== null
  const inner = (
    <>
      <span
        aria-hidden
        style={dragging ? { transform: `translateX(${dx}px)`, transition: held ? 'none' : undefined } : undefined}
        className="absolute top-1 bottom-1 left-1 grid aspect-square place-items-center rounded-full bg-blue text-white transition-[left,transform] duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:left-[calc(100%-0.25rem)] group-hover:-translate-x-full group-disabled:hidden"
      >
        <Chevron />
      </span>
      <span className="px-12 transition-opacity group-hover:opacity-90" style={dragging ? { opacity: 0.35 } : undefined}>
        {children}
      </span>
    </>
  )
  const cls = `group relative inline-flex h-11 touch-pan-y items-center justify-center overflow-hidden rounded-full text-[12px] font-medium whitespace-nowrap select-none transition disabled:cursor-not-allowed disabled:opacity-40 ${colors} ${className}`
  const handlers = { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onClickCapture: guardClick }
  return href ? (
    <a ref={(n) => void (el.current = n)} href={href} onClick={onClick} className={cls} draggable={false} {...handlers}>
      {inner}
    </a>
  ) : (
    <button ref={(n) => void (el.current = n)} type={type} onClick={onClick} disabled={disabled} className={cls} {...handlers}>
      {inner}
    </button>
  )
}

/** Pill chip. `on` = lime with a tick; otherwise outlined. */
export function Chip({ children, on, onClick, className = '' }: { children: ReactNode; on?: boolean; onClick?: () => void; className?: string }) {
  const cls = `${onClick ? 'hit relative ' : ''}inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] whitespace-nowrap transition ${
    on ? 'border-transparent bg-lime text-ink' : 'border-ink/15 text-ink/70 hover:border-blue hover:text-blue'
  } ${className}`
  const tick = on && (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5 9-10" />
    </svg>
  )
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={!!on} className={cls}>
      {tick}
      {children}
    </button>
  ) : (
    <span className={cls}>
      {tick}
      {children}
    </span>
  )
}

/**
 * A coin's official logo in a circle, served from public/coins/.
 * If the coin has no logo or the image fails, it shows the coloured circle
 * with the ticker instead, so there is never a broken image.
 * `priority` loads it at once (for the first screen); otherwise it loads lazily.
 */
export function CoinIcon({ ticker, size = 36, priority = false }: { ticker: string; size?: number; priority?: boolean }) {
  const meta = coinMeta[ticker]
  // Remember which ticker failed, so a reused icon showing another coin tries again.
  const [failed, setFailed] = useState<string | null>(null)
  const box = { width: size, height: size }

  if (!meta || failed === ticker) {
    const text = Math.round(size * 0.28)
    return (
      <span
        role="img"
        aria-label={`${meta?.name ?? ticker} logo`}
        className="grid shrink-0 place-items-center rounded-full font-bold text-white"
        style={{ ...box, background: coinColor(ticker), fontSize: size < 22 ? 0 : text }}
      >
        <span aria-hidden className={ticker.length > 3 ? 'scale-[0.8] tracking-tighter' : ''}>{ticker.slice(0, 5)}</span>
      </span>
    )
  }

  return (
    <span className="relative block shrink-0 rounded-full bg-mist shadow-[0_0_0_1px_rgba(0,0,0,0.06)]" style={box}>
      <img
        src={meta.logo}
        alt={`${meta.name} logo`}
        width={size}
        height={size}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onError={() => setFailed(ticker)}
        className="block h-full w-full rounded-full object-contain"
      />
    </span>
  )
}

/** Tiny line chart of the last ~30 days. */
export function Sparkline({ values, label = '30-day APY trend', className = 'h-8 w-24' }: { values: number[]; label?: string; className?: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(' ')
  const up = values[values.length - 1] >= values[0]
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-label={label}>
      <polyline points={pts} fill="none" stroke={up ? '#2a3bff' : '#9a98a6'} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function LiveTag({ live }: { live: boolean }) {
  return live ? (
    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
      LIVE
    </span>
  ) : (
    <span className="text-[10px] text-ink/40">EST.</span>
  )
}

/** Mono section label like "Recommended Products". */
export function SectionTitle({ eyebrow, children, sub, center }: { eyebrow?: string; children: ReactNode; sub?: ReactNode; center?: boolean }) {
  return (
    <div className={center ? 'text-center' : ''}>
      {eyebrow && (
        <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">{eyebrow}</span>
      )}
      <h2 className="mt-4 text-[clamp(1.75rem,1.1rem+2.6vw,3rem)] leading-tight font-medium tracking-tight">{children}</h2>
      {sub && <p className={`mt-3 max-w-xl text-[13px] leading-relaxed text-ink/55 ${center ? 'mx-auto' : ''}`}>{sub}</p>}
    </div>
  )
}
