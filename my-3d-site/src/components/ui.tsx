/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Pool } from '../data/pools'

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
    <a href="#top" className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-lime">
        <LogoMark className="h-4 w-4" />
      </span>
      <span className="text-[15px] font-bold tracking-[0.08em]">STAKRA</span>
    </a>
  )
}

const Chevron = ({ dir = 'right' }: { dir?: 'right' | 'left' }) => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === 'right' ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6'} />
  </svg>
)

/**
 * Black pill with a blue knob on the left, like the "Slide to Subscribe"
 * control in the reference. On hover the knob slides across.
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
  const inner = (
    <>
      <span className="absolute top-1 bottom-1 left-1 grid aspect-square place-items-center rounded-full bg-blue text-white transition-[left,transform] duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:left-[calc(100%-0.25rem)] group-hover:-translate-x-full group-disabled:hidden">
        <Chevron />
      </span>
      <span className="px-12 transition-opacity group-hover:opacity-90">{children}</span>
    </>
  )
  const cls = `group relative inline-flex h-11 items-center justify-center overflow-hidden rounded-full text-[12px] font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-40 ${colors} ${className}`
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {inner}
    </button>
  )
}

/** Small round icon button (back, search, refresh). */
export function IconButton({ children, label, onClick, href }: { children: ReactNode; label: string; onClick?: () => void; href?: string }) {
  const cls = 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-blue'
  return href ? (
    <a href={href} aria-label={label} className={cls}>
      {children}
    </a>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={cls}>
      {children}
    </button>
  )
}

/** Pill chip. `on` = lime with a tick; otherwise outlined. */
export function Chip({ children, on, onClick, className = '' }: { children: ReactNode; on?: boolean; onClick?: () => void; className?: string }) {
  const cls = `inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] whitespace-nowrap transition ${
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

/** Flat round coin icon in the coin's colour. */
export function TokenBadge({ pool, size = 'h-9 w-9 text-[10px]' }: { pool: Pool; size?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-bold text-white ${size}`} style={{ background: pool.color }}>
      <span className={pool.symbol.length > 3 ? 'scale-[0.8] tracking-tighter' : ''}>{pool.symbol.slice(0, 5)}</span>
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
      <h2 className="mt-4 text-3xl leading-tight font-medium tracking-tight md:text-5xl">{children}</h2>
      {sub && <p className={`mt-3 max-w-xl text-[13px] leading-relaxed text-ink/55 ${center ? 'mx-auto' : ''}`}>{sub}</p>}
    </div>
  )
}
