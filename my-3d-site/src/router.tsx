/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'

/**
 * A very small router: a handful of pages do not need a library.
 * The host serves index.html for every path (see vercel.json or
 * netlify.toml), and this picks the page from location.pathname.
 */
export type Page = 'home' | 'news' | 'about' | 'login' | 'signup' | 'account' | 'stake' | 'admin'

export function pageFromPath(path: string): Page {
  const p = path.replace(/\/+$/, '')
  if (p === '/news') return 'news'
  if (p === '/about') return 'about'
  if (p === '/login') return 'login'
  if (p === '/signup') return 'signup'
  if (p === '/account') return 'account'
  if (p === '/stake') return 'stake'
  if (p === '/admin') return 'admin'
  return 'home'
}

const listeners = new Set<() => void>()

export function navigate(to: string, { replace = false } = {}) {
  history[replace ? 'replaceState' : 'pushState'](null, '', new URL(to, location.href))
  listeners.forEach((l) => l())
}

/** The query string (e.g. "?coin=SOL"), kept in step with navigate() and Back. */
export function useSearch(): string {
  const [search, setSearch] = useState(() => location.search)
  useEffect(() => {
    const update = () => setSearch(location.search)
    listeners.add(update)
    window.addEventListener('popstate', update)
    return () => {
      listeners.delete(update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  return search
}

export function usePage(): Page {
  const [page, setPage] = useState(() => pageFromPath(location.pathname))
  useEffect(() => {
    const update = () => setPage(pageFromPath(location.pathname))
    listeners.add(update)
    window.addEventListener('popstate', update)
    return () => {
      listeners.delete(update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  return page
}

/** <a> that switches page without a reload. Links with a #section on the home page reload into it. */
export function Link({ href = '/', onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    if (href.includes('#')) return // let the browser load the home page at that section
    e.preventDefault()
    navigate(href)
  }
  return <a href={href} onClick={handle} {...rest} />
}
