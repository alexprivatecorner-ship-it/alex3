// Staking pools shown on the site.
// Rates are illustrative yearly figures (APY) in the range real networks
// pay; replace them with live data from your backend or an API.

export type PoolStatus = 'active' | 'paused'
export type PoolKind = 'flexible' | 'locked'

export type Pool = {
  symbol: string
  name: string
  network: string
  apy: number // % per year
  lockDays: number // 0 = flexible, redeem any time
  min: number // USD
  max: number // USD
  status: PoolStatus
  color: string
  stable?: boolean
}

export const pools: Pool[] = [
  { symbol: 'USDT', name: 'Tether', network: 'Tron / Ethereum', apy: 6.5, lockDays: 0, min: 10, max: 50_000, status: 'active', color: '#26a17b', stable: true },
  { symbol: 'USDC', name: 'USD Coin', network: 'Ethereum', apy: 5.8, lockDays: 0, min: 10, max: 50_000, status: 'active', color: '#2775ca', stable: true },
  { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum', apy: 3.4, lockDays: 0, min: 50, max: 100_000, status: 'active', color: '#8c8cff' },
  { symbol: 'SOL', name: 'Solana', network: 'Solana', apy: 7.1, lockDays: 3, min: 20, max: 50_000, status: 'active', color: '#14f195' },
  { symbol: 'BNB', name: 'BNB', network: 'BNB Chain', apy: 2.6, lockDays: 7, min: 20, max: 50_000, status: 'active', color: '#f3ba2f' },
  { symbol: 'ADA', name: 'Cardano', network: 'Cardano', apy: 3.1, lockDays: 0, min: 10, max: 25_000, status: 'active', color: '#3468d1' },
  { symbol: 'DOT', name: 'Polkadot', network: 'Polkadot', apy: 12.4, lockDays: 28, min: 50, max: 25_000, status: 'active', color: '#e6007a' },
  { symbol: 'ATOM', name: 'Cosmos', network: 'Cosmos Hub', apy: 15.8, lockDays: 21, min: 20, max: 25_000, status: 'active', color: '#6f7390' },
  { symbol: 'TRX', name: 'Tron', network: 'Tron', apy: 4.6, lockDays: 14, min: 10, max: 50_000, status: 'active', color: '#ff060a' },
  { symbol: 'AVAX', name: 'Avalanche', network: 'Avalanche C-Chain', apy: 7.4, lockDays: 14, min: 25, max: 50_000, status: 'active', color: '#e84142' },
  { symbol: 'NEAR', name: 'NEAR Protocol', network: 'NEAR', apy: 8.9, lockDays: 2, min: 10, max: 25_000, status: 'active', color: '#00c08b' },
  { symbol: 'POL', name: 'Polygon', network: 'Ethereum', apy: 4.1, lockDays: 3, min: 10, max: 25_000, status: 'active', color: '#8247e5' },
  { symbol: 'TIA', name: 'Celestia', network: 'Celestia', apy: 10.2, lockDays: 21, min: 25, max: 20_000, status: 'active', color: '#7b2bf9' },
  { symbol: 'INJ', name: 'Injective', network: 'Injective', apy: 11.6, lockDays: 21, min: 25, max: 20_000, status: 'active', color: '#00a3ff' },
  { symbol: 'OSMO', name: 'Osmosis', network: 'Osmosis', apy: 9.8, lockDays: 14, min: 10, max: 10_000, status: 'active', color: '#9d27b0' },
  { symbol: 'ZETA', name: 'ZetaChain', network: 'ZetaChain', apy: 10.5, lockDays: 30, min: 20, max: 10_000, status: 'active', color: '#005741' },
  { symbol: 'STARS', name: 'Stargaze', network: 'Stargaze', apy: 18.2, lockDays: 14, min: 10, max: 5_000, status: 'paused', color: '#db2777' },
  { symbol: 'KAVA', name: 'Kava', network: 'Kava', apy: 8.3, lockDays: 21, min: 10, max: 10_000, status: 'paused', color: '#ff433e' },
]

/** Simple (non-compounding) reward for `days` at the pool's APY. */
export function rewardFor(pool: Pool, amount: number, days: number) {
  return amount * (pool.apy / 100) * (days / 365)
}

/** Days used for the card's "expected earning": the lock, or 30 days if flexible. */
export function termDays(pool: Pool) {
  return pool.lockDays || 30
}

export const usd = (n: number, decimals = 2) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
