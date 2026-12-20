import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion'
import { Calculator, ChevronRight, House, Info, Layers, LayoutGrid, LogOut, Newspaper, Search, ShieldCheck, Trophy, UserRound, X } from 'lucide-react'
import { Link, navigate, type Page } from '../router'
import { useAuth } from '../auth/AuthProvider'
import { trendingSymbols, useLivePools } from '../live/rates'
import { focusPoolSearch, ownScroll, scroller, scrollToId } from '../scroll'
import { openCoinSearch, useActiveSection } from '../sections'
import { Chevron, SlideButton } from './ui'

/**
 * App-style navigation for phones and tablets (below 1024px): a bottom bar
 * with Home, Pools, Stake (raised blue button), Leaderboard and More, and a
 * "More" bottom sheet. From 1024px nothing here renders and the top bar has
 * the full menu.
 */

const MOBILE = '(max-width: 1023.98px)'
const ICON = { className: 'h-[22px] w-[22px]', strokeWidth: 1.9, 'aria-hidden': true } as const
/** Pages reached through the More sheet: More is highlighted on them. */
const MORE_PAGES: Page[] = ['news', 'about', 'account', 'login', 'signup', 'admin']

function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setMatch(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return match
}

const NO_KEYBOARD = new Set(['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'color', 'image', 'hidden'])

/**
 * True while the on-screen keyboard is up: a text field has focus and the
 * visible area has shrunk. Right after focusing it counts as open too, since
 * the keyboard is still sliding in; if the visitor closes the keyboard but
 * stays in the field (Android's Back), the bar comes back.
 */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    const typing = (el: Element | null) =>
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLInputElement && !NO_KEYBOARD.has(el.type)) ||
      (el instanceof HTMLElement && el.isContentEditable)
    // Tallest the window has been at this width: the keyboard shrinks the
    // visible area, and on some phones the window itself.
    let width = window.innerWidth
    let tallest = window.innerHeight
    let focusedAt = 0
    let settle: ReturnType<typeof setTimeout> | undefined
    const update = () => {
      if (window.innerWidth !== width) {
        width = window.innerWidth
        tallest = window.innerHeight
      }
      tallest = Math.max(tallest, window.innerHeight)
      const visible = vv ? vv.height * vv.scale : window.innerHeight
      const squeezed = tallest - visible > 150
      const arriving = Date.now() - focusedAt < 1000
      setOpen(typing(document.activeElement) && (!vv || squeezed || arriving))
    }
    const onFocus = () => {
      if (typing(document.activeElement)) {
        focusedAt = Date.now()
        clearTimeout(settle)
        settle = setTimeout(update, 1050) // no keyboard showed up (hardware keyboard): bring the bar back
      }
      update()
    }
    let t: ReturnType<typeof setTimeout> | undefined
    const later = () => {
      clearTimeout(t)
      t = setTimeout(update, 0) // once focus has landed on the next element
    }
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', later)
    vv?.addEventListener('resize', update)
    window.addEventListener('resize', update)
    return () => {
      clearTimeout(t)
      clearTimeout(settle)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', later)
      vv?.removeEventListener('resize', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return open
}

/**
 * Hidden while the visitor scrolls down, shown again on the way up, near the
 * top and at the end of the page. Scrolls the site starts itself (a nav tap,
 * opening at a section) don't count, nor the page shifting on its own while
 * live data loads above the screen.
 */
function useHideOnScroll(page: Page) {
  const [hiddenOn, setHiddenOn] = useState<Page | null>(null)
  useEffect(() => {
    let last = window.scrollY
    let input = 0 // last time the visitor touched, scrolled or pressed a key
    const touched = () => {
      input = Date.now()
    }
    const inputs = ['touchstart', 'touchmove', 'wheel', 'pointerdown', 'keydown'] as const
    const on = () => {
      const y = window.scrollY
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 48
      if (y < 80 || atEnd) {
        last = y
        setHiddenOn(null)
        return
      }
      if (Date.now() < scroller.ownUntil) {
        // The site's own scroll: wait for it to settle before watching again.
        ownScroll(250)
        last = y
        return
      }
      if (Math.abs(y - last) < 8) return
      const down = y > last
      last = y
      if (down && Date.now() - input > 2500) return
      setHiddenOn(down ? page : null)
    }
    for (const t of inputs) window.addEventListener(t, touched, { passive: true, capture: true })
    window.addEventListener('scroll', on, { passive: true })
    return () => {
      for (const t of inputs) window.removeEventListener(t, touched, { capture: true })
      window.removeEventListener('scroll', on)
    }
  }, [page])
  return hiddenOn === page // a new page starts with the bar shown
}

const SEEN_KEY = 'stakra-seen-trending'

/** Lime dot on Pools when the trending pools changed since the visitor last looked at the pools. */
function useTrendingDot(lookingAtPools: boolean) {
  const { pools } = useLivePools()
  const key = trendingSymbols(pools).join(',')
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(SEEN_KEY) ?? ''
    } catch {
      return ''
    }
  })
  useEffect(() => {
    if (!lookingAtPools || !key || key === seen) return
    try {
      localStorage.setItem(SEEN_KEY, key)
    } catch {
      /* private mode: the dot just comes back next visit */
    }
    const t = setTimeout(() => setSeen(key), 0)
    return () => clearTimeout(t)
  }, [lookingAtPools, key, seen])
  return !!key && key !== seen && !lookingAtPools
}

/* ------------------------------------------------------------------ */
/* Bottom sheet history: an open sheet is a history entry, so Back      */
/* closes it instead of leaving the page.                               */
/* ------------------------------------------------------------------ */

const SHEET = 'stakraSheet'
const sheetOnTop = () => (history.state as Record<string, unknown> | null)?.[SHEET] === true

export default function BottomNav({ page }: { page: Page }) {
  const mobile = useMediaQuery(MOBILE)
  return mobile ? <MobileNav page={page} /> : null
}

function MobileNav({ page }: { page: Page }) {
  const section = useActiveSection(page)
  const onHome = page === 'home'
  const keyboard = useKeyboardOpen()
  const scrollHidden = useHideOnScroll(page)
  const dot = useTrendingDot(onHome && section === 'Pools')

  // The sheet belongs to the page it was opened on, so it closes when the page changes.
  const [sheetOn, setSheetOn] = useState<Page | null>(null)
  const open = sheetOn === page
  const moreRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(true)

  // A reload while the sheet was open leaves its entry behind: tidy it up.
  useEffect(() => {
    if (sheetOnTop()) history.replaceState(null, '')
  }, [])

  // Back closes the sheet.
  useEffect(() => {
    if (!open) return
    const onPop = () => !sheetOnTop() && setSheetOn(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [open])

  // While open, the page behind doesn't scroll; on close, focus returns to More.
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    html.classList.add('no-scroll')
    scroller.lenis?.stop()
    restoreFocus.current = true
    const more = moreRef.current
    return () => {
      html.classList.remove('no-scroll')
      scroller.lenis?.start()
      if (restoreFocus.current) more?.focus({ preventScroll: true })
    }
  }, [open])

  const openSheet = () => {
    history.pushState({ [SHEET]: true }, '')
    setSheetOn(page)
  }

  /** Closes the sheet; resolves once its history entry is gone (so scrolling after it sticks). */
  const closeSheet = () => {
    setSheetOn(null)
    if (!sheetOnTop()) return Promise.resolve()
    return new Promise<void>((resolve) => {
      const done = () => {
        window.removeEventListener('popstate', done)
        resolve()
      }
      window.addEventListener('popstate', done)
      history.back()
    })
  }

  /** Another page: replaces the sheet's entry, so Back from there returns here. */
  const goTo = (href: string) => {
    navigate(href, { replace: sheetOnTop() })
    setSheetOn(null)
  }

  const toSection = (id: string) => {
    if (!onHome) return location[sheetOnTop() ? 'replace' : 'assign']('/#' + id)
    closeSheet().then(() => scrollToId(id))
  }

  const toSearch = () => {
    if (!onHome) return openCoinSearch({ replace: sheetOnTop() })
    // Focus inside the tap, so the phone opens its keyboard.
    restoreFocus.current = false
    focusPoolSearch()
    closeSheet().then(() => scrollToId('pools'))
  }

  const tapped = () => ownScroll()

  const hidden = keyboard || (scrollHidden && !open)

  // Floating controls elsewhere (the compare tray) ride above the bar while it shows.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.bnav = hidden ? 'hidden' : 'shown'
    return () => {
      delete root.dataset.bnav
    }
  }, [hidden])

  const sectionLink = (id: string) => (onHome ? '#' : '/#') + id
  const moreActive = open || MORE_PAGES.includes(page) || (onHome && section === 'Calculator')

  return (
    <>
      <nav
        aria-label="Main"
        inert={keyboard || undefined}
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] transition-transform duration-300 ease-out motion-reduce:transition-none ${
          hidden ? 'translate-y-[calc(100%+2.5rem)] focus-within:translate-y-0' : ''
        }`}
      >
        <ul className="pointer-events-auto mx-auto grid h-16 max-w-[480px] grid-cols-5 items-center rounded-[26px] bg-white/90 px-1.5 shadow-[0_12px_40px_-14px_rgb(40_30_80/0.5)] backdrop-blur-md">
          <li className="flex justify-center">
            <NavItem href={onHome ? '#top' : '/'} icon={<House {...ICON} />} label="Home" active={onHome && section === 'Home'} onClick={tapped} />
          </li>
          <li className="flex justify-center">
            <NavItem
              href={sectionLink('pools')}
              icon={<Layers {...ICON} />}
              label="Pools"
              active={onHome && section === 'Pools'}
              dot={dot}
              onClick={tapped}
            />
          </li>
          <li className="flex justify-center">
            <Link
              href="/stake"
              aria-current={page === 'stake' ? 'page' : undefined}
              onClick={tapped}
              className="-mt-[34px] flex flex-col items-center gap-1 rounded-full transition-transform active:scale-95"
            >
              <span
                className={`grid h-14 w-14 place-items-center rounded-full bg-blue text-white shadow-[0_10px_22px_-8px_rgb(42_59_255/0.8)] ring-4 ${
                  page === 'stake' ? 'ring-ink' : 'ring-white'
                }`}
              >
                <Chevron className="h-5 w-5" />
              </span>
              <span className={`text-[11px] leading-none ${page === 'stake' ? 'text-ink' : 'text-ink/60'}`}>Stake</span>
            </Link>
          </li>
          <li className="flex justify-center">
            <NavItem
              href={sectionLink('leaderboard')}
              icon={<Trophy {...ICON} />}
              label={
                <>
                  <span className="min-[420px]:hidden">Leaders</span>
                  <span className="max-[419.98px]:hidden">Leaderboard</span>
                </>
              }
              active={onHome && section === 'Leaderboard'}
              onClick={tapped}
            />
          </li>
          <li className="flex justify-center">
            <button
              ref={moreRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="more-sheet"
              aria-current={!open && moreActive ? 'page' : undefined}
              onClick={() => (open ? closeSheet() : openSheet())}
              className={itemClass(moreActive)}
            >
              <LayoutGrid {...ICON} />
              <span className="text-[11px] leading-none">More</span>
            </button>
          </li>
        </ul>
      </nav>

      <MoreSheet
        open={open}
        page={page}
        onClose={closeSheet}
        onGo={goTo}
        onSection={toSection}
        onSearch={toSearch}
        calculatorActive={onHome && section === 'Calculator'}
      />
    </>
  )
}

const itemClass = (active: boolean) =>
  `relative flex h-[52px] w-full max-w-[84px] min-w-12 flex-col items-center justify-center gap-1 rounded-[18px] transition active:scale-95 ${
    active ? 'bg-ink text-white' : 'text-ink/50 hover:text-ink'
  }`

function NavItem({
  href,
  icon,
  label,
  active,
  dot,
  onClick,
}: {
  href: string
  icon: ReactNode
  label: ReactNode
  active: boolean
  dot?: boolean
  onClick?: () => void
}) {
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} onClick={onClick} className={itemClass(active)}>
      <span className="relative">
        {icon}
        {dot && (
          <>
            <span className="absolute -top-0.5 -right-1 h-2.5 w-2.5 rounded-full bg-lime ring-2 ring-white" aria-hidden />
            <span className="sr-only">(trending pools changed)</span>
          </>
        )}
      </span>
      <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* More sheet                                                          */
/* ------------------------------------------------------------------ */

function MoreSheet({
  open,
  page,
  onClose,
  onGo,
  onSection,
  onSearch,
  calculatorActive,
}: {
  open: boolean
  page: Page
  onClose: () => void
  onGo: (href: string) => void
  onSection: (id: string) => void
  onSearch: () => void
  calculatorActive: boolean
}) {
  const { user, status, logout } = useAuth()
  const reduce = useReducedMotion()
  const drag = useDragControls()
  const sheet = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')

  // Focus the dialog when it opens, so screen readers announce it and Tab starts inside.
  useEffect(() => {
    if (open) requestAnimationFrame(() => sheet.current?.focus({ preventScroll: true }))
  }, [open])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !sheet.current) return
    // Keep Tab inside the sheet.
    const items = [...sheet.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const logOut = async () => {
    setError('')
    try {
      await logout()
      if (page === 'account') onGo('/')
      else onClose()
    } catch {
      setError('Could not log out. Check your connection and try again.')
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="more-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 touch-none bg-ink/40"
            aria-hidden
          />
          <motion.div
            key="more-sheet"
            ref={sheet}
            id="more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More"
            tabIndex={-1}
            onKeyDown={onKey}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={reduce ? { duration: 0 } : { type: 'spring', damping: 34, stiffness: 340 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, info) => (info.offset.y > 90 || info.velocity.y > 600) && onClose()}
            data-lenis-prevent
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-lg overflow-y-auto rounded-t-[28px] bg-white pr-[env(safe-area-inset-right)] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] shadow-[0_-20px_60px_-20px_rgb(40_30_80/0.45)] outline-none"
          >
            {/* Drag area: the handle and the header pull the sheet down. */}
            <div onPointerDown={(e) => drag.start(e)} className="cursor-grab touch-none px-5 pt-3 pb-2 active:cursor-grabbing">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-ink/15" aria-hidden />
              <div className="mt-3 flex items-center justify-between gap-3">
                {user ? (
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lime text-[15px] font-medium" aria-hidden>
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[14px]">{user.name}</div>
                      <div className="truncate text-[11px] text-ink/45">{user.email}</div>
                    </div>
                  </div>
                ) : (
                  <span className="text-[14px]">More</span>
                )}
                <button
                  type="button"
                  aria-label="Close"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onClose}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist transition active:scale-95"
                >
                  <X className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
                </button>
              </div>
            </div>

            <ul className="grid gap-1 px-3 pt-1">
              <SheetItem icon={<Calculator {...ICON} />} label="Calculator" current={calculatorActive} onClick={() => onSection('calculator')} />
              <SheetItem icon={<Newspaper {...ICON} />} label="News" current={page === 'news'} onClick={() => onGo('/news')} />
              <SheetItem icon={<Info {...ICON} />} label="About" current={page === 'about'} onClick={() => onGo('/about')} />
              <SheetItem icon={<Search {...ICON} />} label="Search coins" onClick={onSearch} />
              {user && <SheetItem icon={<UserRound {...ICON} />} label="Profile" current={page === 'account'} onClick={() => onGo('/account')} />}
              {user?.admin && <SheetItem icon={<ShieldCheck {...ICON} />} label="Admin" current={page === 'admin'} onClick={() => onGo('/admin')} />}
            </ul>

            {status !== 'loading' && (
              <div className="mx-5 mt-3 border-t border-ink/10 pt-4">
                {user ? (
                  <button
                    type="button"
                    onClick={logOut}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-mist text-[13px] transition active:scale-[0.98]"
                  >
                    <LogOut className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden />
                    Log out
                  </button>
                ) : (
                  <div className="grid grid-cols-[auto_1fr] gap-2">
                    <button
                      type="button"
                      onClick={() => onGo('/login')}
                      className={`flex h-12 items-center rounded-full px-5 text-[13px] transition active:scale-95 ${
                        page === 'login' || page === 'signup' ? 'bg-ink text-white' : 'bg-mist'
                      }`}
                    >
                      Log in
                    </button>
                    <SlideButton onClick={() => onGo('/stake')} className="!h-12 w-full">
                      Launch App
                    </SlideButton>
                  </div>
                )}
                {error && (
                  <p role="alert" className="mt-2 text-center text-[12px] text-rose-600">
                    {error}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function SheetItem({ icon, label, current, onClick }: { icon: ReactNode; label: string; current?: boolean; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={current ? 'page' : undefined}
        className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left text-[13px] transition active:scale-[0.98] ${
          current ? 'bg-ink text-white' : 'hover:bg-mist'
        }`}
      >
        <span className={`grid h-9 w-9 place-items-center rounded-full ${current ? 'bg-white/15' : 'bg-mist'}`}>{icon}</span>
        <span className="flex-1">{label}</span>
        <ChevronRight className="h-4 w-4 opacity-40" aria-hidden />
      </button>
    </li>
  )
}
