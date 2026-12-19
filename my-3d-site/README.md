# my-3d-site

A 3D landing-page starter: React + TypeScript + Vite, with Three.js via React Three Fiber.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. Build for production with `npm run build`.

## Where things live

| File | What it does |
|---|---|
| `src/components/Scene.tsx` | The 3D world: glowing core, orbiting shapes, stars, lights, camera path, bloom |
| `src/components/Overlay.tsx` | The HTML page on top: nav, hero, feature cards, closing section |
| `src/App.tsx` | Puts the canvas behind the page and sets up Lenis smooth scroll |
| `src/scroll.ts` | Scroll progress (0–1) shared between the page and the 3D camera |

## Tweaking

In dev mode a Leva panel (top right) lets you change the core's colours, distortion and the bloom strength live. It is hidden in production builds.

## Stack

three, @react-three/fiber, @react-three/drei, @react-three/postprocessing, gsap (intro animation), framer-motion (text reveals), lenis (smooth scroll), Tailwind CSS v4, leva.
