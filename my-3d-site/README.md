# my-3d-site

A crypto staking landing page with a 3D hero: React + TypeScript + Vite, with Three.js via React Three Fiber.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. Build for production with `npm run build`.

## Where things live

| File | What it does |
|---|---|
| `src/components/Scene.tsx` | The 3D isometric staking platform: tiles, pedestal with hologram, coin stacks, floating shapes |
| `src/components/Overlay.tsx` | The page: nav, hero (with the 3D canvas), leaderboard, feature tabs, rewards calculator, CTA, footer |
| `src/index.css` | Theme colours, fonts, outlined headline, hexagon buttons, teal panels |
| `src/App.tsx` | Lenis smooth scroll and the Leva tweak panel |
| `src/scroll.ts` | Scroll progress (0–1) that turns the 3D platform |

## Tweaking

Run the dev server and open http://localhost:5173/?debug to show a Leva panel for the hologram glow.

All figures on the page (APYs, leaderboard, totals) are illustrative placeholders.

## Stack

three, @react-three/fiber, @react-three/drei, gsap (intro animation), framer-motion (reveals, tabs, counters), lenis (smooth scroll), Tailwind CSS v4, leva.
