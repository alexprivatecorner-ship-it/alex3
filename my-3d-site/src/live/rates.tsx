/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { pools as basePools, type Pool } from '../data/pools'
import { recordTrail } from './trail'

/**
 * Live staking rates and prices.
 *
 * - APY: DefiLlama Yields, one small request per pool that has `llama` set
 *   (https://yields.llama.fi/chart/<pool>). The latest point is the current
 *   APY; the last 30 daily points draw the trend line.
 * - APR for Cosmos chains: cosmos.directory, one request per pool that has
 *   `cosmos` set (https://chains.cosmos.directory/<chain>). This is the
 *   network staking APR from inflation and bonded supply, before the
 *   validator's fee. It has no history or TVL, so no trend line or leaderboard.
 * - Price: one CoinGecko request for every coin
 *   (https://api.coingecko.com/api/v3/simple/price).
 *
 * All APIs are free, need no key and allow browser requests. Results are
 * cached in localStorage for CACHE_MS so a visitor reloading the page does not
 * call them again, and refreshed every REFRESH_MS while the page is open.
 * Anything that fails falls back to the estimate in src/data/pools.ts.
 */

const CACHE_KEY = 'stakra-live-v3'
const CACHE_MS = 10 * 60 * 1000
const REFRESH_MS = 5 * 60 * 1000
const TIMEOUT_MS = 12_000

export type LivePool = Pool & {
  live: boolean // true when `apy` came from a live source just now
  apySource?: string
  apyHistory?: number[] // last ~30 daily APY values
  tvl?: number // USD currently staked in the source pool
  tvlChange30d?: number // % change in TVL over ~30 days
  tvlHistory?: number[] // last ~30 daily TVL values
  price?: number
  change24h?: number
}

type Snapshot = {
  at: number
  apy: Record<string, { apy: number; history: number[]; tvl?: number; tvlHistory?: number[] }>
  price: Record<string, { usd: number; change: number }>
}

type Status = 'loading' | 'live' | 'partial' | 'offline'

type Ctx = {
  pools: LivePool[]
  status: Status
  updatedAt?: number
  refreshing: boolean
  refresh: () => void
}

const LiveContext = createContext<Ctx | null>(null)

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

type LlamaChart = { status: string; data: { timestamp: string; apy: number | null; tvlUsd: number | null }[] }
type CosmosChain = { chain: { params?: { calculated_apr?: number | null } } }
type GeckoPrices = Record<string, { usd: number; usd_24h_change?: number }>

async function fetchSnapshot(prev?: Snapshot): Promise<Snapshot> {
  const withLlama = basePools.filter((p) => p.llama)
  const withCosmos = basePools.filter((p) => p.cosmos)
  const ids = [...new Set(basePools.map((p) => p.gecko))].join(',')

  const cosmosRes = Promise.allSettled(
    withCosmos.map((p) => getJson<CosmosChain>(`https://chains.cosmos.directory/${p.cosmos!.chain}`)),
  )
  const [priceRes, ...apyRes] = await Promise.allSettled([
    getJson<GeckoPrices>(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
    ),
    ...withLlama.map((p) => getJson<LlamaChart>(`https://yields.llama.fi/chart/${p.llama!.pool}`)),
  ])

  const snap: Snapshot = { at: Date.now(), apy: {}, price: {} }

  apyRes.forEach((r, i) => {
    if (r.status !== 'fulfilled') return
    const points = r.value.data.map((d) => d.apy).filter((v): v is number => typeof v === 'number')
    if (!points.length) return
    const tvls = r.value.data.map((d) => d.tvlUsd).filter((v): v is number => typeof v === 'number').slice(-31)
    snap.apy[withLlama[i].symbol] = {
      apy: points[points.length - 1],
      history: points.slice(-30),
      tvl: tvls[tvls.length - 1],
      tvlHistory: tvls,
    }
  })

  ;(await cosmosRes).forEach((r, i) => {
    if (r.status !== 'fulfilled') return
    const apr = r.value.chain.params?.calculated_apr
    // Chains with custom minting report 0 or null here: treat as no data.
    if (typeof apr !== 'number' || !(apr > 0) || apr > 1) return
    snap.apy[withCosmos[i].symbol] = { apy: apr * 100, history: [] }
  })

  if (priceRes.status === 'fulfilled') {
    for (const p of basePools) {
      const q = priceRes.value[p.gecko]
      if (q) snap.price[p.symbol] = { usd: q.usd, change: q.usd_24h_change ?? 0 }
    }
  }

  // If one source failed this time (e.g. CoinGecko rate limit), keep its last good values.
  if (prev) {
    snap.apy = { ...prev.apy, ...snap.apy }
    snap.price = { ...prev.price, ...snap.price }
  }

  if (!Object.keys(snap.apy).length && !Object.keys(snap.price).length) throw new Error('No live data')
  return snap
}

function readCache(): Snapshot | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return undefined
    const snap = JSON.parse(raw) as Snapshot
    return Date.now() - snap.at < CACHE_MS ? snap : undefined
  } catch {
    return undefined
  }
}

export function LiveRatesProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot | undefined>(readCache)
  const [failed, setFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    setRefreshing(true)
    try {
      let prev: Snapshot | undefined
      try {
        prev = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') ?? undefined
      } catch {
        prev = undefined
      }
      const next = await fetchSnapshot(prev)
      setSnap(next)
      setFailed(false)
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(next))
      } catch {
        /* storage full or blocked: carry on without the cache */
      }
    } catch {
      setFailed(true)
    } finally {
      setRefreshing(false)
    }
  }, [])

  // When the newest snapshot was taken, for the check below.
  const lastAt = useRef(snap?.at ?? 0)
  useEffect(() => {
    if (snap) lastAt.current = snap.at
    // Keep each real reading, so a card can say how a rate moved since the visitor last looked.
    if (!snap) return
    const rates: Record<string, number> = {}
    for (const [symbol, a] of Object.entries(snap.apy)) rates[symbol] = Math.round(a.apy * 100) / 100
    recordTrail(rates, snap.at)
  }, [snap])

  useEffect(() => {
    // Skip the first request when the cache is still fresh.
    const first = readCache() ? undefined : setTimeout(load, 0)
    const id = setInterval(load, REFRESH_MS)
    // Back on the tab after a while (a phone resuming it, say): look again now, not at the next tick.
    const onShow = () => {
      if (document.visibilityState === 'visible' && lastAt.current && Date.now() - lastAt.current > REFRESH_MS) load()
    }
    document.addEventListener('visibilitychange', onShow)
    return () => {
      if (first) clearTimeout(first)
      clearInterval(id)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [load])

  const value = useMemo<Ctx>(() => {
    const merged: LivePool[] = basePools.map((p) => {
      const a = snap?.apy[p.symbol]
      const q = snap?.price[p.symbol]
      return {
        ...p,
        apy: a ? Math.round(a.apy * 100) / 100 : p.apy,
        live: !!a,
        apySource: a ? (p.llama ?? p.cosmos)?.label : undefined,
        apyHistory: a && a.history.length > 1 ? a.history : undefined,
        tvl: a?.tvl,
        tvlHistory: a?.tvlHistory,
        tvlChange30d:
          a?.tvlHistory && a.tvlHistory.length > 1 && a.tvlHistory[0] > 0
            ? (a.tvlHistory[a.tvlHistory.length - 1] / a.tvlHistory[0] - 1) * 100
            : undefined,
        price: q?.usd,
        change24h: q?.change,
      }
    })
    const expected = basePools.filter((p) => p.llama || p.cosmos).length
    const got = snap ? Object.keys(snap.apy).length : 0
    const status: Status = !snap ? (failed ? 'offline' : 'loading') : got >= expected ? 'live' : 'partial'
    return { pools: merged, status, updatedAt: snap?.at, refreshing, refresh: load }
  }, [snap, failed, refreshing, load])

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

export function useLivePools() {
  const ctx = useContext(LiveContext)
  if (!ctx) throw new Error('useLivePools must be used inside <LiveRatesProvider>')
  return ctx
}

/** The three highest live rates among open pools: these get the "Trending" flag. */
export function trendingSymbols(pools: LivePool[]) {
  return pools
    .filter((p) => p.live && p.status === 'active')
    .sort((a, b) => b.apy - a.apy)
    .slice(0, 3)
    .map((p) => p.symbol)
}

/** "just now", "3 min ago", "2 h ago", "3 days ago". */
export function timeAgo(ts: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`
}
