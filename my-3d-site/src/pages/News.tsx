import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { timeAgo, useLivePools } from '../live/rates'
import { Chip, CoinIcon, Reveal, SlideButton } from '../components/ui'

/**
 * Crypto headlines from the public RSS feeds of CoinDesk, Cointelegraph and
 * Decrypt. Browsers cannot read those feeds directly (CORS), so a Netlify
 * Function (netlify/functions/news.mjs) fetches and merges them and returns
 * JSON. Results are also cached in localStorage for CACHE_MS.
 */

const CACHE_KEY = 'stakra-news-v2'
const NEWS_URL = '/.netlify/functions/news'
const CACHE_MS = 10 * 60 * 1000
const TIMEOUT_MS = 12_000

export type Article = {
  id: string
  title: string
  url: string
  image?: string
  body: string
  source: string
  publishedAt: number // ms
  tags: string[] // upper-case categories and keywords, e.g. BTC, STAKING
}

type NewsRes = { at: number; sources: string[]; items: Article[] }

async function getJson<T>(url: string): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(t)
  }
}

async function fetchNews(): Promise<{ items: Article[]; via: string }> {
  const r = await getJson<NewsRes>(NEWS_URL)
  if (!r.items?.length) throw new Error('No news')
  return { items: r.items, via: r.sources.join(', ') }
}

type Cache = { at: number; items: Article[]; via: string }

function readCache(): Cache | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Cache | null
    return c && Date.now() - c.at < CACHE_MS ? c : undefined
  } catch {
    return undefined
  }
}

/** Plain-text excerpt: news bodies can be long and sometimes hold markup. */
function excerpt(body: string, n = 180) {
  const text = body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  return text.length > n ? text.slice(0, n).replace(/\s+\S*$/, '') + '…' : text
}

function safeUrl(u: string) {
  try {
    const url = new URL(u)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    return undefined
  }
}

function ArticleCard({ a, featured }: { a: Article; featured?: boolean }) {
  const href = safeUrl(a.url)
  const img = a.image && safeUrl(a.image)
  return (
    <motion.a
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`card group flex overflow-hidden transition hover:-translate-y-1 ${featured ? 'flex-col md:col-span-2 md:flex-row' : 'flex-col'}`}
    >
      {img && (
        <div className={`shrink-0 overflow-hidden bg-mist ${featured ? 'aspect-[16/10] md:aspect-auto md:w-[46%]' : 'aspect-[16/9]'}`}>
          <img
            src={img}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={(e) => (e.currentTarget.parentElement!.style.display = 'none')}
          />
        </div>
      )}
      <div className={`flex flex-1 flex-col ${featured ? 'p-6 md:p-8' : 'p-5'}`}>
        <div className="flex items-center gap-2 text-[10px] text-ink/45">
          <span className="rounded-full bg-mist px-2 py-0.5 text-ink/70">{a.source}</span>
          {timeAgo(a.publishedAt)}
        </div>
        <h3 className={`mt-3 leading-snug font-medium ${featured ? 'text-xl md:text-2xl' : 'text-[14px]'}`}>{a.title}</h3>
        <p className="mt-2 text-[11px] leading-relaxed text-ink/55">{excerpt(a.body, featured ? 260 : 140)}</p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <div className="flex flex-wrap gap-1">
            {a.tags.slice(0, 3).map((t) => (
              <span key={t} className="rounded-full border border-ink/10 px-2 py-0.5 text-[9px] text-ink/50">
                {t}
              </span>
            ))}
          </div>
          <span className="shrink-0 text-[11px] whitespace-nowrap text-blue">Read ↗</span>
        </div>
      </div>
    </motion.a>
  )
}

function MarketSidebar() {
  const { pools, status } = useLivePools()
  const movers = pools.filter((p) => p.change24h !== undefined).sort((a, b) => Math.abs(b.change24h!) - Math.abs(a.change24h!)).slice(0, 6)
  const rates = pools.filter((p) => p.live && p.status === 'active').sort((a, b) => b.apy - a.apy).slice(0, 5)
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="card p-5">
        <div className="text-[12px]">Biggest moves, 24h</div>
        <ul className="mt-3 space-y-1.5">
          {movers.length === 0 && (
            <li className="rounded-xl bg-mist px-3 py-2 text-[11px] text-ink/45">{status === 'loading' ? 'Loading prices…' : 'Prices unavailable right now'}</li>
          )}
          {movers.map((p) => (
            <li key={p.symbol} className="flex items-center gap-2 rounded-xl bg-mist px-2 py-1.5">
              <CoinIcon ticker={p.symbol} size={24} />
              <span className="flex-1 text-[11px]">{p.symbol}</span>
              <span className={`text-[11px] ${p.change24h! >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                {p.change24h! >= 0 ? '+' : '−'}
                {Math.abs(p.change24h!).toFixed(2)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[28px] bg-ink p-5 text-white">
        <div className="text-[12px]">Top live staking rates</div>
        <ul className="mt-3 space-y-2">
          {rates.map((p) => (
            <li key={p.symbol} className="flex justify-between text-[11px]">
              <span className="text-white/60">{p.symbol}</span>
              <span className="text-lime">{p.apy.toFixed(2)}%</span>
            </li>
          ))}
        </ul>
        <SlideButton tone="lime" href="/#pools" className="mt-5 w-full">
          See all pools
        </SlideButton>
      </div>
    </aside>
  )
}

const PAGE = 12

export default function News() {
  const { pools } = useLivePools()
  const [cache, setCache] = useState<Cache | undefined>(readCache)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [topic, setTopic] = useState('ALL')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)

  useEffect(() => {
    document.title = 'News — Stakra'
  }, [])

  const load = useCallback(async () => {
    setState('loading')
    try {
      const next = { at: Date.now(), ...(await fetchNews()) }
      setCache(next)
      setState('idle')
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(next))
      } catch {
        /* storage full or blocked */
      }
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    const first = readCache() ? undefined : setTimeout(load, 0)
    const id = setInterval(load, CACHE_MS)
    return () => {
      if (first) clearTimeout(first)
      clearInterval(id)
    }
  }, [load])

  const items = useMemo(() => cache?.items ?? [], [cache])

  // Topic chips: "Staking", then coins from our pools that appear in today's news.
  const matches = useCallback(
    (a: Article, t: string) => {
      if (t === 'ALL') return true
      if (t === 'STAKING') return /stak/i.test(a.title + ' ' + a.body) || a.tags.some((x) => x.includes('STAK'))
      // Symbol in capitals ("NEAR", not "near"), or the coin's name in any case.
      const pool = pools.find((p) => p.symbol === t)
      return (
        a.tags.includes(t) ||
        new RegExp(`\\b${t}\\b`).test(a.title) ||
        (!!pool && new RegExp(`\\b${pool.name}\\b`, 'i').test(a.title))
      )
    },
    [pools],
  )
  const topics = useMemo(() => {
    const coins = pools
      .map((p) => ({ t: p.symbol, n: items.filter((a) => matches(a, p.symbol)).length }))
      .filter((c) => c.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 8)
    const staking = items.some((a) => matches(a, 'STAKING'))
    return ['ALL', ...(staking ? ['STAKING'] : []), ...coins.map((c) => c.t)]
  }, [items, pools, matches])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((a) => matches(a, topic)).filter((a) => !q || (a.title + ' ' + a.body).toLowerCase().includes(q))
  }, [items, topic, query, matches])

  const visible = list.slice(0, shown)

  return (
    <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
      <div className="mx-auto max-w-6xl">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">News</span>
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] font-medium tracking-tight md:text-[4rem]">Crypto news, as it happens.</h1>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-ink/55">
              <span
                className={`h-1.5 w-1.5 rounded-full ${state === 'error' && !items.length ? 'bg-rose-500' : 'bg-emerald-500'} ${
                  state === 'loading' ? 'animate-pulse' : ''
                }`}
              />
              {state === 'loading' && !items.length
                ? 'Loading headlines…'
                : state === 'error' && !items.length
                  ? 'News is unavailable right now'
                  : `${items.length} headlines · updated ${cache ? timeAgo(cache.at) : ''} · via ${cache?.via ?? ''}`}
              <button
                onClick={load}
                disabled={state === 'loading'}
                className="hit relative shrink-0 rounded-full bg-ink px-3 py-1 whitespace-nowrap text-white transition hover:bg-blue disabled:opacity-40"
              >
                {state === 'loading' ? 'Refreshing…' : '↻ Refresh'}
              </button>
            </div>
          </div>
          <label className="flex h-11 items-center gap-2 rounded-full bg-white px-4 md:w-64">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setShown(PAGE)
              }}
              placeholder="Search news"
              aria-label="Search news"
              className="h-full w-full bg-transparent text-[12px] outline-none placeholder:text-ink/40"
            />
          </label>
        </Reveal>

        <div className="mt-8 flex flex-wrap gap-2">
          {topics.map((t) => (
            <Chip
              key={t}
              on={topic === t}
              onClick={() => {
                setTopic(t)
                setShown(PAGE)
              }}
              className="!px-4 !py-1.5 !text-[12px]"
            >
              {t === 'ALL' ? 'All' : t === 'STAKING' ? 'Staking' : t}
            </Chip>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_280px]">
          <div>
            {!items.length && state !== 'error' && (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={`card h-64 animate-pulse ${i === 0 ? 'md:col-span-2' : ''}`} />
                ))}
              </div>
            )}
            {!items.length && state === 'error' && (
              <div className="card p-8 text-center text-[13px] text-ink/60">
                Headlines could not be loaded. Check your connection and try Refresh.
              </div>
            )}
            {items.length > 0 && list.length === 0 && (
              <div className="card p-8 text-center text-[13px] text-ink/60">No headlines match that filter right now.</div>
            )}
            <motion.div layout className="grid gap-4 md:grid-cols-2">
              <AnimatePresence mode="popLayout">
                {visible.map((a, i) => (
                  <ArticleCard key={a.id} a={a} featured={i === 0 && !query && topic === 'ALL'} />
                ))}
              </AnimatePresence>
            </motion.div>
            {list.length > shown && (
              <div className="mt-8 text-center">
                <SlideButton tone="paper" onClick={() => setShown((n) => n + PAGE)}>
                  Load more ({list.length - shown})
                </SlideButton>
              </div>
            )}
            <p className="mt-8 text-center text-[10px] text-ink/40">
              Headlines link to their publishers. Stakra does not write or check these stories, and none of them is financial
              advice.
            </p>
          </div>
          <MarketSidebar />
        </div>
      </div>
    </main>
  )
}
