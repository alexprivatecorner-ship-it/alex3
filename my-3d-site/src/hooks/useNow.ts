import { useEffect, useState } from 'react'

/** The current time, refreshed every `ms`, to keep "3 min ago" text honest. */
export function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
