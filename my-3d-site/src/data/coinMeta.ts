// One place for each coin's look: name, logo file and brand colour.
// Logos live in public/coins/ and are served by the site itself, never hotlinked.
// To add a coin: drop its logo in public/coins/ and add one line below.
//
// Logo sources: Cosmos chains from the official Cosmos chain registry
// (github.com/cosmos/chain-registry, SVG); the rest from Trust Wallet's asset
// repository (github.com/trustwallet/assets), resized to 128 px.

export type CoinMeta = {
  name: string
  logo: string // path under public/
  color: string // brand colour, used for charts and the fallback badge
}

export const coinMeta: Record<string, CoinMeta> = {
  USDT: { name: 'Tether', logo: '/coins/usdt.png', color: '#26a17b' },
  USDC: { name: 'USD Coin', logo: '/coins/usdc.png', color: '#2775ca' },
  ETH: { name: 'Ethereum', logo: '/coins/eth.png', color: '#8c8cff' },
  SOL: { name: 'Solana', logo: '/coins/sol.png', color: '#14f195' },
  BNB: { name: 'BNB', logo: '/coins/bnb.png', color: '#f3ba2f' },
  ADA: { name: 'Cardano', logo: '/coins/ada.png', color: '#3468d1' },
  DOT: { name: 'Polkadot', logo: '/coins/dot.png', color: '#e6007a' },
  ATOM: { name: 'Cosmos', logo: '/coins/atom.svg', color: '#6f7390' },
  TRX: { name: 'Tron', logo: '/coins/trx.png', color: '#ff060a' },
  AVAX: { name: 'Avalanche', logo: '/coins/avax.png', color: '#e84142' },
  NEAR: { name: 'NEAR Protocol', logo: '/coins/near.png', color: '#00c08b' },
  POL: { name: 'Polygon', logo: '/coins/pol.png', color: '#8247e5' },
  TIA: { name: 'Celestia', logo: '/coins/tia.svg', color: '#7b2bf9' },
  INJ: { name: 'Injective', logo: '/coins/inj.svg', color: '#00a3ff' },
  OSMO: { name: 'Osmosis', logo: '/coins/osmo.svg', color: '#9d27b0' },
  ZETA: { name: 'ZetaChain', logo: '/coins/zeta.svg', color: '#005741' },
  STARS: { name: 'Stargaze', logo: '/coins/stars.svg', color: '#db2777' },
  KAVA: { name: 'Kava', logo: '/coins/kava.svg', color: '#ff433e' },
}

const unknown = '#9a98a6'

export const coinColor = (ticker: string) => coinMeta[ticker]?.color ?? unknown
