/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/**
 * Talks to the account API at /api/auth (server/auth-core.mjs). The session lives in
 * an HttpOnly cookie, so the page never sees the token: it just asks /me.
 */

/** `admin` is set only for accounts named in the server's ADMIN_USER_IDS. */
export type User = { id: string; email: string; name: string; createdAt: string; watchlist: string[]; admin?: boolean }
type Status = 'loading' | 'in' | 'out' | 'unavailable'

type Ctx = {
  user: User | null
  status: Status
  signup: (d: { name: string; email: string; password: string }) => Promise<User>
  login: (d: { email: string; password: string }) => Promise<User>
  logout: () => Promise<void>
  update: (d: { name?: string; watchlist?: string[] }) => Promise<User>
  changePassword: (current: string, next: string) => Promise<void>
  deleteAccount: (password: string) => Promise<void>
  toggleWatch: (symbol: string) => Promise<void>
}

const AuthContext = createContext<Ctx | null>(null)

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api/auth' + path, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.')
  }
  const isJson = res.headers.get('content-type')?.includes('application/json')
  if (!isJson) {
    // 404 = no account API here (e.g. `npm run dev`); anything else is a passing server problem.
    if (res.status === 404 || (res.ok && res.headers.get('content-type')?.includes('text/html')))
      throw new ApiError(503, 'Accounts are not available on this server.')
    throw new ApiError(res.status || 500, 'The server had a problem. Please try again in a moment.')
  }
  const data = await res.json()
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong.')
  return data as T
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    api<{ user: User }>('GET', '/me')
      .then((d) => {
        setUser(d.user)
        setStatus('in')
      })
      .catch((e: ApiError) =>
        setStatus(e.status === 401 ? 'out' : e.message.startsWith('Accounts are not available') ? 'unavailable' : 'out'),
      )
  }, [])

  const signedIn = useCallback((u: User) => {
    setUser(u)
    setStatus('in')
    return u
  }, [])

  const signedOut = useCallback(() => {
    setUser(null)
    setStatus('out')
  }, [])

  // Any 401 from a signed-in call means the session ended (e.g. password changed elsewhere).
  const guard = useCallback(
    async <T,>(p: Promise<T>) => {
      try {
        return await p
      } catch (e) {
        if (e instanceof ApiError && e.status === 401 && e.message === 'Please log in.') signedOut()
        throw e
      }
    },
    [signedOut],
  )

  const value = useMemo<Ctx>(
    () => ({
      user,
      status,
      signup: async (d) => signedIn((await api<{ user: User }>('POST', '/signup', d)).user),
      login: async (d) => signedIn((await api<{ user: User }>('POST', '/login', d)).user),
      logout: async () => {
        await api('POST', '/logout')
        signedOut()
      },
      update: async (d) => signedIn((await guard(api<{ user: User }>('PATCH', '/me', d))).user),
      changePassword: async (current, next) => {
        await guard(api('POST', '/password', { current, next }))
      },
      deleteAccount: async (password) => {
        await guard(api('DELETE', '/me', { password }))
        signedOut()
      },
      toggleWatch: async (symbol) => {
        if (!user) return
        const has = user.watchlist.includes(symbol)
        const watchlist = has ? user.watchlist.filter((s) => s !== symbol) : [...user.watchlist, symbol]
        setUser({ ...user, watchlist }) // show it straight away
        try {
          signedIn((await guard(api<{ user: User }>('PATCH', '/me', { watchlist }))).user)
        } catch (e) {
          setUser(user)
          throw e
        }
      },
    }),
    [user, status, signedIn, signedOut, guard],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
