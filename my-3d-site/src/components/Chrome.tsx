import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, type Page } from '../router'
import { Logo, SlideButton } from './ui'
import { useAuth } from '../auth/AuthProvider'

/** Sections on the home page, then separate pages. */
const sections = ['Home', 'Pools', 'Leaderboard', 'Calculator']
const pages: { label: string; href: string; page: Page }[] = [
  { label: 'News', href: '/news', page: 'news' },
  { label: 'About', href: '/about', page: 'about' },
]

export function Nav({ page }: { page: Page }) {
  const [active, setActive] = useState('Home')
  // The menu belongs to the page it was opened on, so it closes when the page changes.
  const [openOn, setOpenOn] = useState<Page | null>(null)
  const open = openOn === page
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenOn((typeof v === 'function' ? v(open) : v) ? page : null)
  const { user, status } = useAuth()

  // On the home page, highlight whichever section is in the middle of the screen.
  useEffect(() => {
    if (page !== 'home') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(sections.find((l) => l.toLowerCase() === e.target.id) ?? 'Home')
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((l) => {
      const el = document.getElementById(l.toLowerCase())
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [page])

  // Close the menu with Escape.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // From another page, section links load the home page at that section.
  const sectionHref = (l: string) => (page === 'home' ? '' : '/') + '#' + l.toLowerCase()
  const isActive = (label: string) =>
    page === 'home' ? sections.includes(label) && active === label : pages.find((p) => p.label === label)?.page === page

  const links = [
    ...sections.map((l) => ({ label: l, href: sectionHref(l) })),
    ...pages.map((p) => ({ label: p.label, href: p.href })),
  ]

  return (
    <nav className="fixed inset-x-0 top-2 z-30 px-2 sm:top-3 sm:px-3">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full bg-white/85 pr-1.5 pl-2.5 shadow-[0_10px_40px_-20px_rgb(40_30_80/0.5)] backdrop-blur-md">
        <Link href={page === 'home' ? '#top' : '/'} aria-label="Stakra home" className="hit relative">
          <Logo />
        </Link>
        <div className="hidden items-center gap-0.5 text-[12px] lg:flex">
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              aria-current={isActive(l.label) ? 'page' : undefined}
              className={`rounded-full px-3 py-1.5 transition ${isActive(l.label) ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {user ? (
            <Link
              href="/account"
              aria-label="Your account"
              title={user.name}
              className={`grid h-11 w-11 place-items-center rounded-full text-[14px] font-medium transition ${
                page === 'account' ? 'bg-ink text-lime' : 'bg-lime hover:bg-ink hover:text-lime'
              }`}
            >
              {user.name.slice(0, 1).toUpperCase()}
            </Link>
          ) : (
            status !== 'loading' && (
              <Link
                href="/login"
                className={`hidden h-11 items-center rounded-full px-4 text-[12px] transition sm:flex ${
                  page === 'login' || page === 'signup' ? 'bg-ink text-white' : 'bg-mist hover:bg-lilac'
                }`}
              >
                Log in
              </Link>
            )
          )}
          <SlideButton href={page === 'home' ? '#calculator' : '/#calculator'} className="!h-11 max-sm:!hidden">
            Launch App
          </SlideButton>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-full bg-mist lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            id="site-menu"
            className="card thin-scroll mx-auto mt-2 grid max-h-[calc(100dvh-5.5rem)] max-w-6xl gap-1 overflow-y-auto p-2 lg:hidden"
            data-lenis-prevent
          >
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`rounded-2xl px-4 py-3 text-[13px] ${isActive(l.label) ? 'bg-ink text-white' : 'hover:bg-mist'}`}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-1 grid grid-cols-2 gap-1 border-t border-ink/10 pt-2">
              {user ? (
                <Link href="/account" onClick={() => setOpen(false)} className="col-span-2 rounded-2xl bg-lime px-4 py-3 text-center text-[13px]">
                  Your account
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="rounded-2xl bg-mist px-4 py-3 text-center text-[13px]">
                    Log in
                  </Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="rounded-2xl bg-ink px-4 py-3 text-center text-[13px] text-white">
                    Sign up
                  </Link>
                </>
              )}
              <SlideButton
                href={page === 'home' ? '#calculator' : '/#calculator'}
                onClick={() => setOpen(false)}
                className="col-span-2 mt-1 w-full sm:hidden"
              >
                Launch App
              </SlideButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="px-4 pb-10 sm:px-5">
      <div className="mx-auto max-w-6xl border-t border-ink/10 pt-8 text-[11px] text-ink/45">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <Link href="/" aria-label="Stakra home" className="hit relative">
            <Logo />
          </Link>
          <div className="flex gap-6 md:gap-4">
            <Link href="/news" className="hit relative hover:text-ink">
              News
            </Link>
            <Link href="/about" className="hit relative hover:text-ink">
              About
            </Link>
            <a href="/#pools" className="hit relative hover:text-ink">
              Pools
            </a>
          </div>
          <span>© 2026 Stakra</span>
        </div>
        <p className="mt-6 text-center">
          Rates are live or estimated, never guaranteed. Staking involves risk. Head model: Lee Perry-Smith scan by Infinite
          Realities, CC BY 3.0.
        </p>
      </div>
    </footer>
  )
}
