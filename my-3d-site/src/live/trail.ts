/**
 * How a staking rate has moved.
 *
 * Real rates change slowly: the Cosmos Hub rate, for one, shifts by hundredths
 * of a percent every several minutes as the network's inflation and staked
 * supply change. So the live readings this browser sees are kept for up to a
 * week (60 per coin, half an hour apart), and a card can say "up 0.03% since
 * 5 h ago". Only real readings are stored; nothing here is estimated or made up.
 */

const KEY = 'stakra-trail-v1'
const KEEP_MS = 7 * 24 * 3_600_000
const DAY_MS = 24 * 3_600_000
/** A reading must be at least this old to count as "earlier". */
const EARLIER_MS = 30 * 60_000
/** Even an unchanged rate is noted this often, so there is always a reading to compare with. */
const NOTE_MS = 3 * 3_600_000
/** Kept readings are at least this far apart (only the newest may be closer), so the list spans more than a day. */
const SPACING_MS = 30 * 60_000
const MAX_READINGS = 60

type Reading = [at: number, apy: number]
type Trail = Record<string, Reading[]>

function read(): Trail {
  try {
    const t: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return t && typeof t === 'object' ? (t as Trail) : {}
  } catch {
    return {}
  }
}

/** Keeps the live rates of a snapshot: a new reading when a rate differs from the last one, or the last one is a few hours old. */
export function recordTrail(rates: Record<string, number>, at: number) {
  const trail = read()
  let changed = false
  for (const [symbol, apy] of Object.entries(rates)) {
    const list = (trail[symbol] ?? []).filter((r) => at - r[0] < KEEP_MS)
    const last = list[list.length - 1]
    if (!last || (at > last[0] && (last[1] !== apy || at - last[0] >= NOTE_MS))) {
      const prev = list[list.length - 2]
      // The newest reading came soon after the one before it: this one takes its place.
      if (prev && last[0] - prev[0] < SPACING_MS) list[list.length - 1] = [at, apy]
      else list.push([at, apy])
      changed = true
    }
    trail[symbol] = list.slice(-MAX_READINGS)
  }
  if (!changed) return
  try {
    localStorage.setItem(KEY, JSON.stringify(trail))
  } catch {
    /* storage full or blocked: carry on without it */
  }
}

/**
 * How `symbol`'s rate moved since an earlier reading: the oldest one from the
 * last day that is at least half an hour old, else the newest older than that.
 * `delta` is in percentage points, to two decimals.
 */
export function movedSince(symbol: string, apy: number, now = Date.now()): { delta: number; at: number } | undefined {
  // Readings past the week are dropped at the next save: ignore them here too.
  const earlier = (read()[symbol] ?? []).filter((r) => now - r[0] >= EARLIER_MS && now - r[0] < KEEP_MS)
  const base = earlier.find((r) => now - r[0] <= DAY_MS) ?? earlier[earlier.length - 1]
  if (!base) return undefined
  return { delta: Math.round((apy - base[1]) * 100) / 100, at: base[0] }
}
