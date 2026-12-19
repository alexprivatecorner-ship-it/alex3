import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } },
}

function Section({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`flex min-h-screen items-center px-6 md:px-16 ${className}`}>
      <motion.div
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.4 }}
        className="w-full"
      >
        {children}
      </motion.div>
    </section>
  )
}

const features = [
  { title: 'Real-time 3D', text: 'Three.js and React Three Fiber render the scene on the GPU at 60fps.' },
  { title: 'Scroll storytelling', text: 'Lenis smooth scroll drives the camera along a path as you read.' },
  { title: 'Cinematic effects', text: 'Bloom and vignette post-processing give the scene its glow.' },
]

export default function Overlay() {
  return (
    <main className="relative z-10">
      <nav className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-16">
        <span className="text-lg font-semibold tracking-tight">
          Nebula<span className="text-accent">.</span>
        </span>
        <div className="hidden gap-8 text-sm text-white/70 md:flex">
          <a href="#features" className="transition hover:text-white">Features</a>
          <a href="#start" className="transition hover:text-white">Get started</a>
        </div>
      </nav>

      <Section>
        <div className="max-w-xl [text-shadow:0_2px_24px_rgb(7_6_13/0.9)]">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-accent-2">3D web starter</p>
          <h1 className="text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
            Build worlds,{' '}
            <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">
              not pages.
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-white/70">
            A React + Three.js starter with scroll-driven camera motion, glowing materials and smooth UI.
          </p>
          <div className="mt-10 flex gap-4">
            <a
              href="#start"
              className="rounded-full bg-accent px-7 py-3 font-medium text-white shadow-[0_0_30px_-5px] shadow-accent transition hover:scale-105"
            >
              Get started
            </a>
            <a
              href="#features"
              className="rounded-full border border-white/20 px-7 py-3 font-medium backdrop-blur transition hover:bg-white/10"
            >
              Explore
            </a>
          </div>
        </div>
      </Section>

      <div id="features">
        <Section className="justify-end">
          <div className="ml-auto grid max-w-md gap-5">
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl">What's inside</h2>
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md transition hover:border-accent/50"
              >
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-white/65">{f.text}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div id="start">
        <Section className="justify-center text-center">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-4xl font-bold tracking-tight md:text-6xl">Make it yours.</h2>
            <p className="mt-6 text-lg text-white/70">
              Edit <code className="rounded bg-white/10 px-2 py-0.5 text-accent-2">src/components/Scene.tsx</code>{' '}
              to change the 3D world, and use the panel in the top right to tweak it live.
            </p>
          </div>
        </Section>
      </div>

      <footer className="px-6 pb-10 text-center text-sm text-white/40">Built with React Three Fiber</footer>
    </main>
  )
}
