import { useEffect, useMemo, useRef, useState } from 'react'
import type { LivePool } from './live/rates'

/** Most pools that can be compared at once: three columns still fit a phone. */
export const MAX_COMPARE = 3
const STORE = 'stakra-compare'

/** This tab's picks. They live in sessionStorage so they survive a visit to /stake and Back. */
function stored(): string[] {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(STORE) ?? '[]')
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string').slice(0, MAX_COMPARE) : []
  } catch {
    return []
  }
}

export type Compare = ReturnType<typeof useCompare>

/**
 * Which pools the visitor ticked to compare (up to MAX_COMPARE), in the order
 * they were ticked. `notice` is the last thing worth saying out loud; `warn`
 * is true for a few seconds when a tick was refused.
 */
export function useCompare(pools: LivePool[]) {
  const [symbols, setSymbols] = useState(stored)
  const [notice, setNotice] = useState({ text: '', warn: false, id: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(symbols))
    } catch {
      /* private mode: the picks last until the page changes */
    }
  }, [symbols])
  useEffect(() => () => clearTimeout(timer.current), [])

  // Only coins that exist, in the order they were picked.
  const items = useMemo(
    () => symbols.map((s) => pools.find((p) => p.symbol === s)).filter((p): p is LivePool => !!p),
    [symbols, pools],
  )
  const known = items.map((p) => p.symbol)

  const say = (text: string, warn = false) => {
    clearTimeout(timer.current)
    setNotice((n) => ({ text, warn, id: n.id + 1 }))
    if (warn) timer.current = setTimeout(() => setNotice((n) => ({ ...n, warn: false })), 4000)
  }

  const drop = (symbol: string) => {
    setSymbols(known.filter((s) => s !== symbol))
    say(`${symbol} removed from compare.`)
  }

  return {
    items,
    full: items.length >= MAX_COMPARE,
    notice,
    has: (symbol: string) => known.includes(symbol),
    toggle(symbol: string) {
      if (known.includes(symbol)) return drop(symbol)
      if (known.length >= MAX_COMPARE) return say(`You can compare up to ${MAX_COMPARE} pools. Remove one first.`, true)
      setSymbols([...known, symbol])
      say(`${symbol} added to compare. ${known.length + 1} of ${MAX_COMPARE} picked.`)
    },
    remove: drop,
    clear() {
      setSymbols([])
      say('Compare cleared.')
    },
  }
}
