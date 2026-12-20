import { useEffect, useState } from 'react'

/**
 * Live market data for one coin from Binance's public market-data endpoints
 * (read-only, no key, no account):
 * - the 24-hour ticker, pushed over a WebSocket once a second;
 * - the last 7 daily candles, for the hero card's bar chart.
 * While the card is off screen or the tab is hidden, the socket is closed.
 */

const STREAM = 'wss://data-stream.binance.vision/ws/'
const KLINES = 'https://data-api.binance.vision/api/v3/klines'

/** Coins that have a <SYMBOL>USDT market on Binance. */
export const BINANCE_COINS = new Set(['ETH', 'SOL', 'BNB', 'ADA', 'DOT', 'ATOM', 'TRX', 'AVAX', 'NEAR', 'POL', 'TIA', 'INJ'])

export type Tick = {
  price: number // last trade, USDT
  changePct: number // % change over the last 24 hours
  volumeUsd: number // 24h traded value, USDT
  at: number // exchange time of this update
}

type Status = 'connecting' | 'live' | 'reconnecting' | 'offline'

/** Daily closes for the last 7 days (the last one is today, still moving). */
const candleCache = new Map<string, { at: number; closes: number[] }>()

function useDocumentVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  useEffect(() => {
    const on = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

export function useLiveTicker(symbol: string, active: boolean) {
  const pair = BINANCE_COINS.has(symbol) ? `${symbol}USDT` : null
  const visible = useDocumentVisible()
  const on = active && visible && pair !== null

  const [feed, setFeed] = useState<{ pair: string; status: Status; tick?: Tick }>()
  const [candles, setCandles] = useState<{ pair: string; closes: number[] }>()

  // Ticker stream: one message a second. Reconnects with back-off if it drops.
  useEffect(() => {
    if (!on || !pair) return
    let ws: WebSocket | undefined
    let retry: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    let stopped = false

    const open = () => {
      ws = new WebSocket(`${STREAM}${pair.toLowerCase()}@ticker`)
      ws.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data)
          const tick = { price: +d.c, changePct: +d.P, volumeUsd: +d.q, at: +d.E }
          if (![tick.price, tick.changePct, tick.volumeUsd].every(Number.isFinite)) return
          attempts = 0
          setFeed({ pair, status: 'live', tick })
        } catch {
          /* ignore a malformed message */
        }
      }
      ws.onclose = () => {
        if (stopped) return
        setFeed((f) => (f?.pair === pair && f.tick ? { ...f, status: 'reconnecting' } : f))
        retry = setTimeout(open, Math.min(30_000, 1000 * 2 ** attempts++))
      }
    }
    open()
    // Nothing after 8 s: let the card fall back (the socket keeps trying).
    const giveUp = setTimeout(() => setFeed((f) => (f?.pair === pair && f.tick ? f : { pair, status: 'offline' })), 8000)

    return () => {
      stopped = true
      clearTimeout(retry)
      clearTimeout(giveUp)
      if (ws) {
        ws.onclose = null
        ws.close()
      }
    }
  }, [on, pair])

  // Daily candles, fetched once per coin and kept for 10 minutes.
  useEffect(() => {
    if (!on || !pair) return
    const cached = candleCache.get(pair)
    const ctrl = new AbortController()
    // (In a timeout so state is only set from callbacks, never during the effect.)
    const t = setTimeout(() => {
      if (cached && Date.now() - cached.at < 10 * 60_000) return setCandles({ pair, closes: cached.closes })
      fetch(`${KLINES}?symbol=${pair}&interval=1d&limit=7`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((rows: unknown[][]) => {
          const closes = rows.map((r) => Number(r[4])).filter(Number.isFinite)
          if (closes.length < 2) throw new Error('No candles')
          candleCache.set(pair, { at: Date.now(), closes })
          setCandles({ pair, closes })
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setCandles({ pair, closes: [] }) // empty = no chart
        })
    }, 0)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [on, pair])

  const current = feed?.pair === pair ? feed : undefined
  const tick = current?.tick
  // undefined while loading, [] when the chart could not be loaded.
  let closes = candles?.pair === pair ? candles.closes : undefined
  // Today's bar follows the live price.
  if (closes?.length && tick) closes = [...closes.slice(0, -1), tick.price]

  return {
    supported: pair !== null,
    status: (current?.status ?? 'connecting') as Status,
    tick,
    closes,
  }
}
