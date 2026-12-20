// Talks to the visitor's own Ethereum wallet (MetaMask, Rabby, Coinbase Wallet…)
// through the standard EIP-1193 provider the wallet injects as window.ethereum.
// Stakra never sees a private key and never holds coins: every transaction is
// built here, shown in the wallet, and only sent if the person approves it there.

export type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on?: (event: string, fn: (...a: unknown[]) => void) => void
  removeListener?: (event: string, fn: (...a: unknown[]) => void) => void
}

declare global {
  interface Window {
    ethereum?: Eip1193
  }
}

export const MAINNET = '0x1'

/** Lido stETH: staking ETH mints stETH 1:1. https://docs.lido.fi/contracts/lido */
export const LIDO_STETH = '0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84'
const SEL_SUBMIT = '0xa1903eab' // submit(address _referral)
const SEL_BALANCE_OF = '0x70a08231' // balanceOf(address)

export const provider = () => (typeof window === 'undefined' ? undefined : window.ethereum)

const pad32 = (hexNo0x: string) => hexNo0x.toLowerCase().padStart(64, '0')

/** "1.5" ETH → wei as bigint, exact (no floating point). */
export function parseEth(text: string): bigint | null {
  const t = text.trim()
  if (!/^\d*(\.\d{0,18})?$/.test(t) || t === '' || t === '.') return null
  const [whole, frac = ''] = t.split('.')
  return BigInt(whole || '0') * 10n ** 18n + BigInt((frac + '0'.repeat(18)).slice(0, 18))
}

/** wei → "1.2345" with up to `dp` decimals, rounded down. */
export function formatEth(wei: bigint, dp = 4): string {
  const whole = wei / 10n ** 18n
  const frac = (wei % 10n ** 18n).toString().padStart(18, '0').slice(0, dp).replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : whole.toString()
}

export const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`

export async function connect(p: Eip1193): Promise<string> {
  const accounts = (await p.request({ method: 'eth_requestAccounts' })) as string[]
  if (!accounts?.length) throw new Error('No account was shared by the wallet.')
  return accounts[0]
}

export async function chainId(p: Eip1193): Promise<string> {
  return ((await p.request({ method: 'eth_chainId' })) as string).toLowerCase()
}

export async function switchToMainnet(p: Eip1193) {
  await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: MAINNET }] })
}

export async function ethBalance(p: Eip1193, addr: string): Promise<bigint> {
  return BigInt((await p.request({ method: 'eth_getBalance', params: [addr, 'latest'] })) as string)
}

export async function stethBalance(p: Eip1193, addr: string): Promise<bigint> {
  const data = SEL_BALANCE_OF + pad32(addr.slice(2))
  const out = (await p.request({ method: 'eth_call', params: [{ to: LIDO_STETH, data }, 'latest'] })) as string
  return out && out !== '0x' ? BigInt(out) : 0n
}

/**
 * Stake `wei` ETH with Lido from `from`. Returns the transaction hash once the
 * wallet has sent it. The referral is left empty (zero address): Stakra takes
 * no fee and no referral reward.
 */
export async function stakeWithLido(p: Eip1193, from: string, wei: bigint): Promise<string> {
  const data = SEL_SUBMIT + pad32('0')
  return (await p.request({
    method: 'eth_sendTransaction',
    params: [{ from, to: LIDO_STETH, value: '0x' + wei.toString(16), data }],
  })) as string
}

/** Wait until the transaction is mined. Resolves true if it succeeded. */
export async function waitForReceipt(p: Eip1193, hash: string, { every = 3000, tries = 200 } = {}): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    const r = (await p.request({ method: 'eth_getTransactionReceipt', params: [hash] })) as { status?: string } | null
    if (r) return r.status === '0x1'
    await new Promise((res) => setTimeout(res, every))
  }
  throw new Error('Still waiting for the network. Check the transaction on Etherscan.')
}

/** Friendly text for wallet errors (EIP-1193 codes). */
export function walletError(e: unknown): string {
  const err = e as { code?: number; message?: string }
  if (err?.code === 4001) return 'You cancelled the request in your wallet.'
  if (err?.code === -32002) return 'Your wallet already has a request open. Check the wallet window.'
  if (err?.code === 4902) return 'Your wallet does not have Ethereum mainnet set up.'
  if (/insufficient funds/i.test(err?.message ?? '')) return 'Not enough ETH to cover the amount plus the network fee.'
  return err?.message ? err.message.slice(0, 160) : 'Something went wrong with the wallet.'
}
