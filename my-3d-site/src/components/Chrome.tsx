import { Search } from 'lucide-react'
import { Link, navigate, type Page } from '../router'
import { openCoinSearch, sections, useActiveSection } from '../sections'
import { Logo, SlideButton } from './ui'
import { useAuth } from '../auth/AuthProvider'

/** Separate pages in the menu, after the home sections. */
const pages: { label: string; href: string; page: Page }[] = [
  { label: 'News', href: '/news', page: 'news' },
  { label: 'About', href: '/about', page: 'about' },
]

export function Nav({ page }: { page: Page }) {
  const active = useActiveSection(page)
  const { user, status } = useAuth()

  // From another page, section links load the home page at that section.
  const sectionHref = (l: string) => (page === 'home' ? '' : '/') + '#' + l.toLowerCase()
  const isActive = (label: string) =>
    page === 'home' ? sections.includes(label) && active === label : pages.find((p) => p.label === label)?.page === page

  const links = [
    ...sections.map((l) => ({ label: l, href: sectionHref(l) })),
    ...pages.map((p) => ({ label: p.label, href: p.href })),
  ]

  // Below 1024px the links live in the bottom bar (BottomNav), so this bar is
  // just the logo, search and account. From 1024px it is the full menu.
  return (
    <nav className="fixed inset-x-0 top-2 z-30 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:top-3 sm:pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(0.75rem,env(safe-area-inset-left))]">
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
          <button
            type="button"
            aria-label="Search coins"
            onClick={() => openCoinSearch()}
            className="grid h-11 w-11 place-items-center rounded-full bg-mist transition active:scale-95 lg:hidden"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
          </button>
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
                className={`flex h-11 items-center rounded-full px-4 text-[12px] transition ${
                  page === 'login' || page === 'signup' ? 'bg-ink text-white' : 'bg-mist hover:bg-lilac'
                }`}
              >
                Log in
              </Link>
            )
          )}
          <SlideButton onClick={() => navigate('/stake')} className="!h-11 max-lg:!hidden">
            Launch App
          </SlideButton>
        </div>
      </div>
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-5 lg:pb-10">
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
