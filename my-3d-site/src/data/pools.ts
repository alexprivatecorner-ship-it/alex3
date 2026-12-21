// Staking pools shown on the site.
// `apy` is a fallback estimate. Where `llama` is set, the live APY from that
// DefiLlama Yields pool replaces it; where `cosmos` is set, the chain's live
// staking APR from cosmos.directory does (see src/live/rates.tsx). `gecko` is the
// CoinGecko id used for the live price.

import { coinColor } from './coinMeta'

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
  color: string // brand colour, from coinMeta
  stable?: boolean
  gecko: string // CoinGecko coin id, for live price
  llama?: { pool: string; label: string } // DefiLlama Yields pool for live APY
  cosmos?: { chain: string; label: string } // cosmos.directory chain id for live network staking APR
}

const poolList: Omit<Pool, 'color'>[] = [
  { symbol: 'USDT', name: 'Tether', network: 'Tron / Ethereum', apy: 6.5, lockDays: 0, min: 100, max: 50_000, status: 'active', stable: true, gecko: 'tether', llama: { pool: 'f981a304-bb6c-45b8-b0c5-fd2f515ad23a', label: 'Aave v3 USDT' } },
  { symbol: 'USDC', name: 'USD Coin', network: 'Ethereum', apy: 5.8, lockDays: 0, min: 100, max: 50_000, status: 'active', stable: true, gecko: 'usd-coin', llama: { pool: 'aa70268e-4b52-42bf-a116-608b370f9501', label: 'Aave v3 USDC' } },
  { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum', apy: 3.4, lockDays: 0, min: 100, max: 100_000, status: 'active', gecko: 'ethereum', llama: { pool: '747c1d2a-c668-4682-b9f9-296708a3dd90', label: 'Lido stETH' } },
  { symbol: 'SOL', name: 'Solana', network: 'Solana', apy: 7.1, lockDays: 3, min: 100, max: 50_000, status: 'active', gecko: 'solana', llama: { pool: '0e7d0722-9054-4907-8593-567b353c0900', label: 'Jito JitoSOL' } },
  { symbol: 'BNB', name: 'BNB', network: 'BNB Chain', apy: 2.6, lockDays: 7, min: 100, max: 50_000, status: 'active', gecko: 'binancecoin', llama: { pool: '50bb5f69-85ea-4f70-81da-3661a1633fc4', label: 'Lista slisBNB' } },
  { symbol: 'ADA', name: 'Cardano', network: 'Cardano', apy: 3.1, lockDays: 0, min: 100, max: 25_000, status: 'active', gecko: 'cardano' },
  { symbol: 'DOT', name: 'Polkadot', network: 'Polkadot', apy: 12.4, lockDays: 28, min: 100, max: 25_000, status: 'active', gecko: 'polkadot', llama: { pool: 'ff05ab26-971e-4e68-b1c6-c61a4c12c364', label: 'Bifrost vDOT' } },
  { symbol: 'ATOM', name: 'Cosmos', network: 'Cosmos Hub', apy: 15.8, lockDays: 21, min: 100, max: 25_000, status: 'active', gecko: 'cosmos', cosmos: { chain: 'cosmoshub', label: 'Cosmos Hub network rate' } },
  { symbol: 'TRX', name: 'Tron', network: 'Tron', apy: 4.6, lockDays: 14, min: 100, max: 50_000, status: 'active', gecko: 'tron' },
  { symbol: 'AVAX', name: 'Avalanche', network: 'Avalanche C-Chain', apy: 7.4, lockDays: 14, min: 100, max: 50_000, status: 'active', gecko: 'avalanche-2', llama: { pool: '3790c3e5-8644-4f6b-8feb-12434d8b99f9', label: 'Benqi sAVAX' } },
  { symbol: 'NEAR', name: 'NEAR Protocol', network: 'NEAR', apy: 8.9, lockDays: 2, min: 100, max: 25_000, status: 'active', gecko: 'near' },
  { symbol: 'POL', name: 'Polygon', network: 'Ethereum', apy: 4.1, lockDays: 3, min: 100, max: 25_000, status: 'active', gecko: 'polygon-ecosystem-token', llama: { pool: '5797965f-0002-4bc0-b989-1aa575e096d8', label: 'stake.link stPOL' } },
  { symbol: 'TIA', name: 'Celestia', network: 'Celestia', apy: 10.2, lockDays: 14, min: 100, max: 20_000, status: 'active', gecko: 'celestia', cosmos: { chain: 'celestia', label: 'Celestia network rate' } },
  { symbol: 'INJ', name: 'Injective', network: 'Injective', apy: 11.6, lockDays: 21, min: 100, max: 20_000, status: 'active', gecko: 'injective-protocol', cosmos: { chain: 'injective', label: 'Injective network rate' } },
  { symbol: 'OSMO', name: 'Osmosis', network: 'Osmosis', apy: 9.8, lockDays: 14, min: 100, max: 10_000, status: 'active', gecko: 'osmosis' },
  { symbol: 'ZETA', name: 'ZetaChain', network: 'ZetaChain', apy: 10.5, lockDays: 30, min: 100, max: 10_000, status: 'active', gecko: 'zetachain' },
  { symbol: 'STARS', name: 'Stargaze', network: 'Stargaze', apy: 18.2, lockDays: 14, min: 100, max: 5_000, status: 'paused', gecko: 'stargaze' },
  { symbol: 'KAVA', name: 'Kava', network: 'Kava', apy: 8.3, lockDays: 21, min: 100, max: 10_000, status: 'paused', gecko: 'kava' },
]

export const pools: Pool[] = poolList.map((p) => ({ ...p, color: coinColor(p.symbol) }))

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

/** A coin's price: cents from $1 up, more digits below it so small coins don't read as $0.00. */
export function formatPrice(n: number) {
  if (n >= 1) return usd(n)
  if (n >= 0.01) return '$' + n.toFixed(4)
  return '$' + n.toPrecision(3)
}
