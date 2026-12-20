import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLivePools } from '../live/rates'
import { CoinIcon, LiveTag, Reveal, SlideButton } from '../components/ui'
import { Link } from '../router'
import {
  LIDO_STETH,
  MAINNET,
  chainId,
  connect,
  ethBalance,
  formatEth,
  parseEth,
  provider,
  shortAddr,
  stakeWithLido,
  stethBalance,
  switchToMainnet,
  waitForReceipt,
  walletError,
} from '../wallet/evm'

const GAS_RESERVE = 5n * 10n ** 15n // keep 0.005 ETH for network fees when using MAX
const MIN_STAKE = 10n ** 14n // 0.0001 ETH
const etherscan = (path: string) => `https://etherscan.io/${path}`

type Tx = { state: 'idle' } | { state: 'signing' } | { state: 'pending'; hash: string } | { state: 'done'; hash: string } | { state: 'failed'; hash?: string; msg: string }

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <Reveal className={`card p-5 md:p-7 ${className}`}>{children}</Reveal>
}

function Row({ k, v, strong }: { k: string; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[12px]">
      <span className="text-ink/55">{k}</span>
      <span className={strong ? 'text-[14px] font-medium' : ''}>{v}</span>
    </div>
  )
}

export default function Stake() {
  // App remounts this page when the query changes, so reading it once is enough.
  const [coin] = useState(() => (new URLSearchParams(location.search).get('coin') ?? 'ETH').toUpperCase())
  const { pools } = useLivePools()
  const eth = pools.find((p) => p.symbol === 'ETH')
  const other = coin !== 'ETH' ? pools.find((p) => p.symbol === coin) : undefined

  const p = provider()
  const [account, setAccount] = useState<string>()
  const [chain, setChain] = useState<string>()
  const [bal, setBal] = useState<{ eth: bigint; steth: bigint }>()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tx, setTx] = useState<Tx>({ state: 'idle' })

  useEffect(() => {
    document.title = 'Stake ETH — Stakra'
  }, [])

  const refresh = useCallback(async (addr: string) => {
    if (!p) return
    try {
      const c = await chainId(p)
      setChain(c)
      if (c !== MAINNET) return setBal(undefined)
      const [e, s] = await Promise.all([ethBalance(p, addr), stethBalance(p, addr)])
      setBal({ eth: e, steth: s })
    } catch (e) {
      setError(walletError(e))
    }
  }, [p])

  // Follow account and network changes made in the wallet.
  useEffect(() => {
    if (!p?.on) return
    const onAccounts = (a: unknown) => {
      const next = (a as string[])[0]
      setAccount(next)
      setBal(undefined)
      if (next) void refresh(next)
    }
    const onChain = (c: unknown) => {
      setChain(String(c).toLowerCase())
      setBal(undefined)
      if (account) void refresh(account)
    }
    p.on('accountsChanged', onAccounts)
    p.on('chainChanged', onChain)
    return () => {
      p.removeListener?.('accountsChanged', onAccounts)
      p.removeListener?.('chainChanged', onChain)
    }
  }, [p, account, refresh])

  const doConnect = async () => {
    if (!p) return
    setError('')
    setBusy(true)
    try {
      const a = await connect(p)
      setAccount(a)
      await refresh(a)
    } catch (e) {
      setError(walletError(e))
    } finally {
      setBusy(false)
    }
  }

  const doSwitch = async () => {
    if (!p || !account) return
    setError('')
    try {
      await switchToMainnet(p)
      await refresh(account)
    } catch (e) {
      setError(walletError(e))
    }
  }

  const wei = parseEth(amount)
  const maxWei = bal && bal.eth > GAS_RESERVE ? bal.eth - GAS_RESERVE : 0n
  const amountError = useMemo(() => {
    if (!amount) return ''
    if (wei === null) return 'Enter a number, like 0.5'
    if (wei < MIN_STAKE) return 'The smallest amount is 0.0001 ETH.'
    if (bal && wei > bal.eth) return 'That is more ETH than this wallet holds.'
    if (bal && wei > maxWei) return 'Leave about 0.005 ETH in the wallet for the network fee.'
    return ''
  }, [amount, wei, bal, maxWei])

  const apy = eth?.apy ?? 0
  const yearly = wei && !amountError ? (Number(formatEth(wei, 6)) * apy) / 100 : 0
  const canStake = !!account && chain === MAINNET && !!wei && !amountError && tx.state !== 'signing' && tx.state !== 'pending'

  const doStake = async () => {
    if (!p || !account || !wei || !canStake) return
    setError('')
    setTx({ state: 'signing' })
    let hash: string | undefined
    try {
      hash = await stakeWithLido(p, account, wei)
      setTx({ state: 'pending', hash })
      const ok = await waitForReceipt(p, hash)
      setTx(ok ? { state: 'done', hash } : { state: 'failed', hash, msg: 'The network rejected the transaction. No ETH was staked; only the fee was used.' })
      if (ok) setAmount('')
      void refresh(account)
    } catch (e) {
      setTx({ state: 'failed', hash, msg: walletError(e) })
    }
  }

  return (
    <main className="px-4 pt-24 pb-14 sm:px-5 sm:pt-28 sm:pb-20">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <span className="inline-block rounded-full bg-ink px-3 py-1 text-[10px] tracking-wider text-white uppercase">Stake from your wallet</span>
          <h1 className="mt-4 text-[clamp(1.9rem,1.2rem+2.8vw,3rem)] leading-tight font-medium tracking-tight">Stake ETH with Lido.</h1>
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-ink/55">
            Your ETH goes straight from your wallet to Lido's staking contract, and you get stETH back. Stakra never holds your coins
            and never asks for your seed phrase.
          </p>
        </Reveal>

        {other && (
          <Reveal className="mt-6 flex items-start gap-3 rounded-2xl border-l-4 border-blue bg-white/70 p-4 text-[12px] text-ink/70">
            <CoinIcon ticker={other.symbol} size={28} />
            <span>
              In-app staking for <b>{other.name}</b> is not available yet. You can stake {other.symbol} from your own wallet app; Stakra
              shows its live rate on the <Link href="/#pools" className="hit relative text-blue underline underline-offset-4">pools page</Link>.
              ETH staking below works today.
            </span>
          </Reveal>
        )}

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr] [&>*]:min-w-0">
          <Card>
            {/* Header: what you are staking and the live rate */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CoinIcon ticker="ETH" size={40} priority />
                <div>
                  <div className="text-[15px] font-medium">Ethereum → stETH</div>
                  <div className="text-[11px] text-ink/45">via Lido · Ethereum mainnet</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[clamp(1.25rem,1.1rem+0.6vw,1.5rem)] font-medium text-blue">{apy ? `${apy.toFixed(2)}%` : '—'}</div>
                <LiveTag live={!!eth?.live} />
              </div>
            </div>

            <div className="mt-6">
              {!p ? (
                <div className="rounded-2xl bg-mist p-5 text-center">
                  <p className="text-[13px]">No Ethereum wallet found in this browser.</p>
                  <p className="mt-1 text-[11px] text-ink/50">Install a wallet such as MetaMask, then reload this page.</p>
                  <a href="https://metamask.io/download/" target="_blank" rel="noreferrer" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-[12px] text-white hover:bg-blue">
                    Get MetaMask ↗
                  </a>
                </div>
              ) : !account ? (
                <div className="rounded-2xl bg-mist p-5 text-center">
                  <p className="text-[13px]">Connect your wallet to see your balance and stake.</p>
                  <p className="mt-1 text-[11px] text-ink/50">Connecting only shares your public address.</p>
                  <SlideButton onClick={doConnect} disabled={busy} className="mt-4 w-full sm:w-auto">
                    {busy ? 'Waiting for wallet…' : 'Connect wallet'}
                  </SlideButton>
                </div>
              ) : chain !== MAINNET ? (
                <div className="rounded-2xl bg-mist p-5 text-center">
                  <p className="text-[13px]">Your wallet is on another network.</p>
                  <p className="mt-1 text-[11px] text-ink/50">Lido staking runs on Ethereum mainnet.</p>
                  <SlideButton onClick={doSwitch} className="mt-4 w-full sm:w-auto">
                    Switch to Ethereum
                  </SlideButton>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist px-4 py-3 text-[12px]">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <a href={etherscan(`address/${account}`)} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline" title={account}>
                        {shortAddr(account)}
                      </a>
                    </span>
                    <span className="text-ink/55">
                      {bal ? (
                        <>
                          {formatEth(bal.eth)} ETH · {formatEth(bal.steth)} stETH
                        </>
                      ) : (
                        'Loading balance…'
                      )}
                    </span>
                  </div>

                  <label className="mt-5 block">
                    <span className="text-[12px] text-ink/55">Amount to stake</span>
                    <div className={`mt-2 flex h-14 items-center gap-2 rounded-2xl border bg-white px-4 ${amountError ? 'border-rose-400' : 'border-ink/10 focus-within:border-blue'}`}>
                      <input
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0.0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value.replace(',', '.'))}
                        aria-invalid={!!amountError}
                        aria-describedby="amount-help"
                        className="h-full min-w-0 flex-1 bg-transparent text-xl outline-none"
                      />
                      <span className="text-[12px] text-ink/45">ETH</span>
                      <button
                        type="button"
                        onClick={() => setAmount(formatEth(maxWei, 6))}
                        disabled={!maxWei}
                        className="hit relative rounded-full bg-lime px-3 py-1 text-[11px] disabled:opacity-40"
                      >
                        MAX
                      </button>
                    </div>
                    <span id="amount-help" className={`mt-1.5 block text-[11px] ${amountError ? 'text-rose-500' : 'text-ink/45'}`}>
                      {amountError || 'MAX keeps about 0.005 ETH for the network fee.'}
                    </span>
                  </label>

                  <div className="mt-5 space-y-2.5 rounded-2xl bg-mist p-4">
                    <Row k="You stake" v={`${wei && !amountError ? formatEth(wei, 6) : '0'} ETH`} />
                    <Row k="You receive" v={`≈ ${wei && !amountError ? formatEth(wei, 6) : '0'} stETH`} strong />
                    <Row k={`Est. yearly reward at ${apy.toFixed(2)}%`} v={yearly ? `≈ ${yearly.toFixed(5)} ETH` : '—'} />
                    <Row k="Network fee" v="Shown in your wallet" />
                    <Row k="Stakra fee" v="None" />
                  </div>

                  <SlideButton onClick={doStake} disabled={!canStake} className="mt-5 w-full">
                    {tx.state === 'signing' ? 'Confirm in your wallet…' : tx.state === 'pending' ? 'Staking…' : `Stake ${wei && !amountError ? formatEth(wei, 6) : ''} ETH`}
                  </SlideButton>

                  <div aria-live="polite">
                    {tx.state === 'pending' && (
                      <p className="mt-4 rounded-2xl bg-blue/5 px-4 py-3 text-[12px] text-blue">
                        Sent. Waiting for the network…{' '}
                        <a href={etherscan(`tx/${tx.hash}`)} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                          View on Etherscan ↗
                        </a>
                      </p>
                    )}
                    {tx.state === 'done' && (
                      <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-[12px] text-emerald-700">
                        Staked. Your stETH is in your wallet and starts earning rewards daily.{' '}
                        <a href={etherscan(`tx/${tx.hash}`)} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                          View transaction ↗
                        </a>
                      </p>
                    )}
                    {tx.state === 'failed' && (
                      <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-[12px] text-rose-600">
                        {tx.msg}
                        {tx.hash && (
                          <>
                            {' '}
                            <a href={etherscan(`tx/${tx.hash}`)} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                              Details ↗
                            </a>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </>
              )}
              {error && (
                <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-[12px] text-rose-600">
                  {error}
                </p>
              )}
            </div>
          </Card>

          <div className="grid content-start gap-4 [&>*]:min-w-0">
            <Card>
              <h2 className="text-[14px] font-medium">How it works</h2>
              <ol className="mt-4 space-y-3">
                {[
                  ['Connect', 'Your wallet shares only your public address.'],
                  ['Choose an amount', 'Keep a little ETH for the network fee.'],
                  ['Approve in your wallet', 'You see the exact contract and amount before anything is sent.'],
                  ['Hold stETH', 'Its balance grows daily with staking rewards.'],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime text-[11px]">{i + 1}</span>
                    <span>
                      <span className="block text-[12px]">{t}</span>
                      <span className="block text-[11px] text-ink/50">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Card>

            <Card>
              <h2 className="text-[14px] font-medium">Check before you stake</h2>
              <div className="mt-3 rounded-2xl bg-mist p-3">
                <div className="text-[10px] tracking-wider text-ink/45 uppercase">Your wallet should show this contract</div>
                <a href={etherscan(`address/${LIDO_STETH}`)} target="_blank" rel="noreferrer" className="hit relative mt-1 block font-mono text-[11px] break-all text-blue underline-offset-4 hover:underline">
                  {LIDO_STETH}
                </a>
                <div className="mt-1 text-[10px] text-ink/45">Lido: stETH token · verified on Etherscan</div>
              </div>
              <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-ink/60">
                <li>• Rewards are not guaranteed. The rate changes with the Ethereum network.</li>
                <li>• stETH can trade slightly below ETH on markets. Turning it back into ETH goes through Lido's withdrawal queue, which can take days.</li>
                <li>• Like any smart contract, Lido carries technical risk.</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
