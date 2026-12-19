import { useEffect, useRef, useState } from 'react'

/**
 * Tracks whether an element is on (or near) the screen.
 * `near` turns true once it comes within `margin` and stays true, so heavy
 * content can be mounted just before it is needed; `visible` follows the
 * element in and out so animation can pause while it is off screen.
 */
export function useInView<T extends Element>(margin = '300px') {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const nearObs = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin })
    const visObs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    nearObs.observe(el)
    visObs.observe(el)
    return () => {
      nearObs.disconnect()
      visObs.disconnect()
    }
  }, [margin])

  return { ref, near, visible }
}
