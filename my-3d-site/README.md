# my-3d-site

A crypto staking landing page with a 3D hero: React + TypeScript + Vite, with Three.js via React Three Fiber.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. Build for production with `npm run build`.

## Hosting (Vercel)

The site is deployed on Vercel from this repo. Project settings: **Root Directory** `my-3d-site`, framework preset Vite (the rest comes from `vercel.json`). Every push to the branch deploys.

- `vercel.json` serves `index.html` for every page path (so `/news`, `/stake` etc. load directly), sends `/api/auth/*` to the account API, and caches built assets.
- `api/news.js` and `api/auth.js` are Vercel Functions; the code they share is in `server/`.
- **Accounts need a database:** in the Vercel project open *Storage*, add a Redis database (**Upstash for Redis** or **Redis**, the free plan is enough) and connect it to this project, then redeploy (env vars only reach new deployments). `server/redis-store.mjs` reads either kind of setting it adds: Upstash's `KV_REST_API_URL` + `KV_REST_API_TOKEN`, or a `REDIS_URL` / `KV_URL` (also with a custom prefix). Until then the log in page says accounts are not available.

The Netlify setup still works too (`/netlify.toml` and `netlify/functions/`, which use the same `server/` code and Netlify Blobs for accounts).

## Editing the site

Three ways, easiest first. Whichever you use, what you push to the branch goes live on Vercel in about a minute (see *Hosting* above).

**1. Ask Claude Code.** Say what to change in plain words, like "make the pool card title bigger" or "set the USDT minimum to $50". It edits, tests and pushes, and the app's Changes panel shows every line that changed.

**2. Edit on GitHub (nothing to install).** Open the file on GitHub, click the pencil ✏️, change it and click *Commit changes*. Pressing `.` on the repo page opens a full code editor in the browser.

**3. Edit on your computer** (the page updates as you save). Install Node.js 22 or newer, Git and an editor such as VS Code, then run these once:

```bash
git clone https://github.com/alexprivatecorner-ship-it/alex3.git
cd alex3/my-3d-site
npm install
```

Each time you work, run `git pull` (to get the latest changes), then start the preview:

```bash
npm run dev
```

Open the address it prints, usually http://localhost:5173. This preview only serves the front end, so the News page and log in don't work in it (the API runs on the host, or with `vercel dev`). To publish, this checks that the site still builds, then pushes:

```bash
npm run build && git add -A && git commit -m "describe your change" && git push
```

Git asks you to sign in to GitHub the first time. If the push is rejected because the branch has newer commits (for example from Claude Code), run `git pull` and push again.

**Which file to edit** (paths start in `my-3d-site/`; the full list is under *Where things live*):

| To change | Edit |
|---|---|
| Coins, minimum and maximum amounts, lock days | `src/data/pools.ts` |
| How the pool cards look | `src/components/Pools.tsx` |
| The "Compare pools" tray and side-by-side panel | `src/components/Compare.tsx` (how many pools: `MAX_COMPARE` in `src/compare.ts`) |
| Colors, fonts, background | `src/index.css` (the `@theme` block at the top) |
| Home page sections: hero, leaderboard, features, calculator | `src/components/Overlay.tsx` |
| Top menu and footer | `src/components/Chrome.tsx` |
| Phone bottom bar | `src/components/BottomNav.tsx` |
| News, About, Log in, Account and Stake pages | `src/pages/` |
| Browser tab title | `index.html` |
| Coin logos | `public/coins/` and `src/data/coinMeta.ts` |

Good to know:

- There is one branch and no test copy of the site, so whatever you push is live. To undo a change that broke the site, run `git revert --no-edit HEAD && git push`, or ask Claude Code.
- Never put passwords or API keys in a file. They go in Vercel under *Settings → Environment Variables*.
- `api/` and `server/` run the accounts and the news feed; change them with care.

## Where things live

| File | What it does |
|---|---|
| `src/components/HeadScene.tsx` | Home hero 3D: pearl head with a blue network (from `public/models/head.glb`), orbit rings, caged lime orbs |
| `src/components/Scene.tsx` | The 3D isometric staking platform: tiles, pedestal with hologram, coin stacks, floating shapes |
| `src/components/Pools.tsx` + `src/data/pools.ts` | Staking pools: 18 coins with search, filters, sorting; light blue cards with the yearly rate (LIVE or EST.), terms, an estimated-earnings box that says it is not guaranteed, and a Compare tick box; edit `pools.ts` to change coins and rates |
| `src/components/Compare.tsx` + `src/compare.ts` | Compare pools: a "Compare" tick box on each card (up to 3), a tray at the bottom of the pools section, and a panel that puts their live rates, locks, limits and an estimate for an amount the visitor types side by side. Picks are kept for the browser tab. On phones the tray rides above the bottom bar |
| `src/components/Character.tsx` | Low-poly people on the platform (idle animation, wave on hover) |
| `src/components/Overlay.tsx` | The home page sections: ticker, hero (with the 3D canvas and the live price card), 3D platform, leaderboard, feature tabs, rewards calculator and the closing banner. The top bar and footer are in `Chrome.tsx` |
| `src/index.css` | Light app theme: lilac/sky backgrounds, white cards, blue, lime and lavender accents, mono font, ticker animation; `pool-*` colours and the Inter font for the pool cards |
| `src/components/ui.tsx` | Shared pieces: slide-to-stake button, chips, `CoinIcon`, sparkline, section titles |
| `src/data/coinMeta.ts` + `public/coins/` | Each coin's name, logo file and brand colour. To add a coin's look: put its logo in `public/coins/` and add one line. `CoinIcon` falls back to a coloured badge if a logo is missing |
| `src/App.tsx` | Lenis smooth scroll, the live-rates provider, and which page to show |
| `src/router.tsx` | Tiny router for the pages (the host serves `index.html` for every path) |
| `src/components/Chrome.tsx` | Top bar and footer. From 1024px the top bar has the full menu; below that it shows the logo, search and log in |
| `src/components/BottomNav.tsx` | Phones and tablets (below 1024px): app-style bottom bar (Home, Pools, Stake, Leaderboard, More) and the More sheet (Calculator, News, About, Search coins, account). Hides while scrolling down and while the keyboard is open (it sets `data-bnav` on `<html>` so the compare tray can follow it) |
| `src/sections.ts` | Home sections in menu order, which one is on screen, and "Search coins" |
| `src/pages/News.tsx` | News page: headlines with coin filters, search, and a live market sidebar |
| `src/pages/About.tsx` | About page: values, data sources, risks, what Stakra will never do, FAQ |
| `src/auth/AuthProvider.tsx` | Logged-in user state and calls to the account API |
| `src/pages/AuthPage.tsx`, `src/pages/Account.tsx` | Log in / sign up page, and the account page (watchlist, name, password, delete) |
| `src/pages/Admin.tsx` | Admin page: account counts, the accounts list and service health, for the accounts in `ADMIN_USER_IDS` |
| `server/auth-core.mjs` | Account API at `/api/auth/*` (any storage); `api/auth.js` runs it on Vercel with Upstash Redis (`server/redis-store.mjs`), `netlify/functions/auth.mjs` on Netlify with Blobs |
| `server/news-core.mjs` | Reads the CoinDesk, Cointelegraph and Decrypt RSS feeds and returns JSON at `/api/news` (`api/news.js` on Vercel, `netlify/functions/news.mjs` on Netlify) |
| `src/components/HeroCanvas.tsx`, `PlatformCanvas.tsx` | The two 3D canvases, lazy-loaded and paused when off screen |
| `src/scroll.ts` | Scroll progress (0–1) that turns the 3D platform, and scrolling to a section from code |
| `src/overlay.ts` | The Back button for the More sheet and the Compare panel: opening one adds a history entry and Back closes it, and the page and keyboard focus stay where they were, even when the address ends in `#pools` |
| `src/live/trail.ts` | Past live rates this browser has seen (a week, in localStorage), for the hero card's "▲ 0.03% vs 5 h ago" line |
| `src/hooks/useNow.ts` | The current time, updated every few seconds, so "5 min ago" labels stay right |

## Performance

The 3D code loads in separate chunks after the page text; the platform scene loads only when scrolled near; both canvases stop rendering when off screen. `public/models/head.glb` is meshopt-compressed (gltf-transform `optimize --compress meshopt`), so `HeadScene.tsx` de-quantizes its positions before use.

## Credits

`public/models/head.glb` is the Lee Perry-Smith head scan by Infinite Realities, licensed CC BY 3.0 (from the three.js examples).

## Live rates

`src/live/rates.tsx` loads live data in the visitor's browser (free APIs, no key):

- **APY** from [DefiLlama Yields](https://defillama.com/yields): one request per pool that has `llama` set in `src/data/pools.ts` (8 coins today: USDT, USDC, ETH, SOL, BNB, AVAX, DOT, POL). Cards show a LIVE tag, the source and a 30-day trend line.
- **APR for Cosmos chains** from [cosmos.directory](https://cosmos.directory): one request per pool that has `cosmos` set (ATOM, TIA, INJ). This is the network staking APR before the validator's fee, with no trend line or TVL, so these coins are not on the leaderboard.
- **Price and 24h change** from CoinGecko for every coin.
- **The hero rate card** shows the highest live rate. Real rates move slowly: the Cosmos Hub rate shifts by a few hundredths of a percent about every 7 minutes, up or down. When a refresh brings a new value, the number rolls to it with a ▲/▼ chip for the change. `src/live/trail.ts` keeps each real reading in the visitor's browser for a week, so the line under the number can say how the rate moved since they last looked ("▲ 0.03% vs 5 h ago"). Rates are checked again as soon as the visitor comes back to the tab, if the last check is over 5 minutes old. Nothing moves on its own: every change shown is a real reading.
- **Every second, on the home page card** (`src/live/ticker.ts`): the chosen coin's 24h price change, price and volume from Binance's public market-data WebSocket (`data-stream.binance.vision`, no key), and its last 7 daily closes (`data-api.binance.vision`) for the bars; today's bar follows the live price. The socket is closed while the card is off screen or the tab is hidden. If Binance can't be reached, the card shows CoinGecko's 24h change and says it is delayed.

Coins without a live source keep the `apy` estimate in `pools.ts` and show EST. Results are cached for 10 minutes and refreshed every 5 minutes; if an API fails, the last good values or the estimates are used. To give another coin a live rate, find its pool on DefiLlama Yields and add `llama: { pool: '<id>', label: '<name>' }`.

The leaderboard ranks those same live pools by total staked (TVL), with 30-day change and trend, from the same DefiLlama responses (no extra requests). It does not rank individual wallets: that needs an on-chain indexer and a backend.

## Stack

three, @react-three/fiber, @react-three/drei, gsap (intro animation), framer-motion (reveals, tabs, counters), lenis (smooth scroll), Tailwind CSS v4. (leva is installed for local tweaking but not used in the site.)

## News

Browsers can't read news RSS feeds directly (CORS), and the free news APIs now need a key. So `server/news-core.mjs` fetches the public RSS feeds of CoinDesk, Cointelegraph and Decrypt on the server, merges them, and returns JSON at `/api/news`. The CDN caches it for 10 minutes. To add a feed, add it to `FEEDS` in that file. The function only runs on the host (or `vercel dev`), not with `npm run dev`; there the News page shows "News is unavailable".

## Accounts (log in / sign up)

Pages: `/login`, `/signup`, `/account`. The backend is `server/auth-core.mjs`, served at `/api/auth/*` (by `api/auth.js` on Vercel):

| Request | What it does |
|---|---|
| `POST /api/auth/signup` `{name, email, password}` | Create an account and sign in |
| `POST /api/auth/login` `{email, password}` | Sign in |
| `POST /api/auth/logout` | Sign out |
| `GET /api/auth/me` | The signed-in user, or 401 |
| `PATCH /api/auth/me` `{name?, watchlist?}` | Update name or watchlist |
| `POST /api/auth/password` `{current, next}` | Change password (signs out other devices) |
| `DELETE /api/auth/me` `{password}` | Delete the account |
| `GET /api/auth/admin` | Admin only: account counts and the list of accounts (see Admin page) |

- **Storage:** on Vercel, Redis (keys `stakra:users:*` and `stakra:meta:*`; connect it under *Storage* as described in Hosting). On Netlify, Netlify Blobs (stores `stakra-users` and `stakra-auth-meta`).
- **Passwords:** hashed with scrypt and a random salt. Plain passwords are never stored.
- **Sessions:** a signed cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, 30 days). Page scripts cannot read it.
- **Protection:** requests that change data must come from the site itself (Origin check). After 5 wrong passwords, that email is locked for 15 minutes.
- **Signing key:** generated on first use and kept in the database. To set your own, add an `AUTH_SECRET` environment variable in the host's settings (a long random string); changing it signs everyone out.
- **Not included yet:** email verification and "forgot password" (both need an email-sending service), and Google sign-in (needs a Google OAuth client).

The API only runs on the host (or `vercel dev`). With `npm run dev`, the log in page shows that accounts are not available.

## Admin page (`/admin`)

A private page for the site's owner. It shows how many accounts there are (and how many joined this week and month), the list of accounts (name, email, join date, watchlist, with search), and whether the account database, the news feed and the live rates are working. It is read-only and never shows password data.

To make your account the admin (once the database is connected):

1. Sign up on the site, then open `/admin`. It shows your account ID with a Copy button.
2. In Vercel, open **Settings → Environment Variables** and add `ADMIN_USER_IDS` with that ID as the value, for Production. For more than one admin, separate the IDs with commas.
3. Redeploy, then reload `/admin`.

Admins are named by account ID, not email: sign-up does not check that an email belongs to the person typing it, so someone could register the owner's address first, but an ID only exists once its account does. Other visitors who open `/admin` see that the page is only for admins; the API answers them with 401 or 403 and no data. The page is also kept out of search engines (`X-Robots-Tag: noindex` in `vercel.json`).

## Staking from your wallet (`/stake`)

`src/pages/Stake.tsx` + `src/wallet/evm.ts`. Visitors connect their own Ethereum wallet
(MetaMask or any EIP-1193 wallet) and stake ETH with **Lido**: the transaction calls
`submit(0x0)` on the stETH contract `0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84` and is
signed in the wallet. Balances are read through the wallet itself. Stakra holds no coins,
stores nothing, adds no fee and sets no referral. "Launch App" and every pool card's
"Slide to stake" open this page; coins other than ETH show a note that in-app staking for
them is not available yet.
