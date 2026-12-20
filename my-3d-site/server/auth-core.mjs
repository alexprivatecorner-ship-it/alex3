// Account API for Stakra: sign up, log in, log out, profile, watchlist,
// password change and account deletion, plus a read-only admin list of accounts.
//
// Storage is passed in, so this file works on any host: Upstash Redis on Vercel
// (api/auth.js), Netlify Blobs on Netlify (netlify/functions/auth.mjs), a Map
// in tests.
//
// Security notes
// - Passwords are hashed with scrypt and a random salt; only the hash is stored.
// - The session is a signed, HttpOnly, SameSite=Lax cookie. It names the user
//   and a session version; changing the password bumps the version, which
//   signs out every other device.
// - Requests that change anything must come from this site (Origin check).
// - After 5 wrong passwords an email is locked for 15 minutes.
// - The admin list (GET /admin) is only for account IDs named in ADMIN_USER_IDS.
//   IDs, not emails: there is no email check at sign-up, so anyone could
//   register someone else's address, but an ID exists only once its account does.

import { createHash, createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCb)

export const COOKIE = 'stakra_session'
const SESSION_DAYS = 30
const MAX_FAILS = 5
const LOCK_MS = 15 * 60 * 1000
const MAX_BODY = 10_000
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const MAX_LISTED = 2000 // accounts shown on the admin page (all are counted)

const b64url = (buf) => Buffer.from(buf).toString('base64url')
const sha256 = (s) => createHash('sha256').update(s).digest('hex')

export const normEmail = (e) => String(e ?? '').trim().toLowerCase()
const userKey = (email) => 'u_' + sha256(normEmail(email))
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function hashPassword(password, salt = randomBytes(16)) {
  const hash = await scrypt(password, salt, 64, SCRYPT)
  return { salt: b64url(salt), hash: b64url(hash) }
}

async function checkPassword(password, user) {
  const { hash } = await hashPassword(password, Buffer.from(user.salt, 'base64url'))
  const a = Buffer.from(hash, 'base64url')
  const b = Buffer.from(user.hash, 'base64url')
  return a.length === b.length && timingSafeEqual(a, b)
}

// Used when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY = { salt: b64url(Buffer.alloc(16)), hash: b64url(Buffer.alloc(64)) }

function validName(name) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim()
  if (n.length < 1 || n.length > 60) throw new HttpError(400, 'Please enter a name of 1 to 60 characters.')
  return n
}

function validPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.')
  if (pw.length > 200) throw new HttpError(400, 'Password is too long.')
  return pw
}

function validWatchlist(list) {
  if (!Array.isArray(list) || list.length > 50) throw new HttpError(400, 'Watchlist must be a list of up to 50 coins.')
  const out = [...new Set(list.map((s) => String(s).toUpperCase()))]
  if (out.some((s) => !/^[A-Z0-9]{2,10}$/.test(s))) throw new HttpError(400, 'Watchlist has an invalid coin symbol.')
  return out
}

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt, watchlist: u.watchlist ?? [] })

/** Account IDs allowed on the admin page, from ADMIN_USER_IDS ("id1, id2"). */
export const parseAdminIds = (value) => new Set(String(value ?? '').split(/[\s,]+/).filter(Boolean))

/**
 * @param {{ users: Store, meta: Store, secret?: string, now?: () => number, adminIds?: string, storageName?: string }} deps
 *   Store = { get(key, {type:'json'}), setJSON(key, value, opts?) -> {modified}, delete(key),
 *             list() -> {blobs: [{key}]} (admin page only), getMany?(keys) -> values }
 */
export function createAuthHandler({ users, meta, secret: fixedSecret, now = Date.now, adminIds, storageName = 'Database' }) {
  let secretPromise
  const admins = parseAdminIds(adminIds)
  const isAdmin = (u) => admins.has(u.id)
  // What the browser gets about a user: never the password hash or salt.
  const toPublic = (u) => ({ ...publicUser(u), ...(isAdmin(u) && { admin: true }) })

  // Signing key: AUTH_SECRET if set, otherwise one generated once and kept in the meta store.
  function getSecret() {
    if (fixedSecret) return Promise.resolve(fixedSecret)
    secretPromise ??= (async () => {
      const existing = await meta.get('auth-secret', { type: 'json' })
      if (existing?.key) return existing.key
      await meta.setJSON('auth-secret', { key: b64url(randomBytes(32)) }, { onlyIfNew: true })
      const saved = await meta.get('auth-secret', { type: 'json' })
      if (!saved?.key) throw new Error('Could not create signing key')
      return saved.key
    })().catch((e) => {
      secretPromise = undefined
      throw e
    })
    return secretPromise
  }

  async function sign(payload) {
    const body = b64url(JSON.stringify(payload))
    const mac = createHmac('sha256', await getSecret()).update(body).digest('base64url')
    return `${body}.${mac}`
  }

  async function verify(token) {
    const [body, mac] = String(token ?? '').split('.')
    if (!body || !mac) return null
    const expected = createHmac('sha256', await getSecret()).update(body).digest()
    const given = Buffer.from(mac, 'base64url')
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
    try {
      const p = JSON.parse(Buffer.from(body, 'base64url').toString())
      return p.exp > now() ? p : null
    } catch {
      return null
    }
  }

  const readCookie = (req) =>
    (req.headers.get('cookie') ?? '')
      .split(';')
      .map((c) => c.trim().split('='))
      .find(([k]) => k === COOKIE)?.[1]

  function cookieHeader(req, value, maxAge) {
    const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
    return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  }

  async function sessionCookie(req, user) {
    const token = await sign({ k: userKey(user.email), v: user.sv, exp: now() + SESSION_DAYS * 864e5 })
    return cookieHeader(req, token, SESSION_DAYS * 86400)
  }

  const clearCookie = (req) => cookieHeader(req, '', 0)

  async function currentUser(req) {
    const p = await verify(readCookie(req))
    if (!p) return null
    const user = await users.get(p.k, { type: 'json' })
    return user && user.sv === p.v ? user : null
  }

  async function requireUser(req) {
    const user = await currentUser(req)
    if (!user) throw new HttpError(401, 'Please log in.')
    return user
  }

  async function body(req) {
    const text = await req.text()
    if (text.length > MAX_BODY) throw new HttpError(413, 'Request too large.')
    try {
      const data = text ? JSON.parse(text) : {}
      if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error()
      return data
    } catch {
      throw new HttpError(400, 'Invalid request.')
    }
  }

  // Lockout after repeated wrong passwords, per email.
  async function checkLock(key) {
    const a = await meta.get('fail_' + key, { type: 'json' })
    if (a?.until > now()) {
      const mins = Math.ceil((a.until - now()) / 60000)
      throw new HttpError(429, `Too many attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.`)
    }
  }
  async function recordFail(key) {
    const a = (await meta.get('fail_' + key, { type: 'json' })) ?? { count: 0 }
    const count = (a.until && a.until <= now() ? 0 : a.count) + 1
    await meta.setJSON('fail_' + key, count >= MAX_FAILS ? { count: 0, until: now() + LOCK_MS } : { count })
  }

  // Every account, for the admin page. Stores list their keys the way Netlify
  // Blobs does ({ blobs: [{ key }] }); the Redis store also reads many at once.
  async function allUsers() {
    if (typeof users.list !== 'function') throw new HttpError(501, 'This storage cannot list accounts.')
    const { blobs = [] } = await users.list()
    const keys = blobs.map((b) => b.key).filter((k) => k.startsWith('u_'))
    if (typeof users.getMany === 'function') return (await users.getMany(keys)).filter(Boolean)
    const out = []
    for (let i = 0; i < keys.length; i += 25) {
      out.push(...(await Promise.all(keys.slice(i, i + 25).map((k) => users.get(k, { type: 'json' })))))
    }
    return out.filter(Boolean)
  }

  const routes = {
    'POST /signup': async (req) => {
      const d = await body(req)
      const email = normEmail(d.email)
      if (!EMAIL_RE.test(email) || email.length > 254) throw new HttpError(400, 'Please enter a valid email address.')
      const name = validName(d.name)
      const { salt, hash } = await hashPassword(validPassword(d.password))
      const user = { id: randomUUID(), email, name, salt, hash, sv: 1, createdAt: new Date(now()).toISOString(), watchlist: [] }
      const res = await users.setJSON(userKey(email), user, { onlyIfNew: true })
      if (res && res.modified === false) throw new HttpError(409, 'An account with this email already exists. Try logging in.')
      return [201, { user: toPublic(user) }, await sessionCookie(req, user)]
    },

    'POST /login': async (req) => {
      const d = await body(req)
      const email = normEmail(d.email)
      const key = userKey(email)
      await checkLock(key)
      const user = await users.get(key, { type: 'json' })
      const ok = await checkPassword(String(d.password ?? ''), user ?? DUMMY)
      if (!user || !ok) {
        await recordFail(key)
        throw new HttpError(401, 'Email or password is incorrect.')
      }
      await meta.delete('fail_' + key)
      return [200, { user: toPublic(user) }, await sessionCookie(req, user)]
    },

    'POST /logout': async (req) => [200, { ok: true }, clearCookie(req)],

    'GET /me': async (req) => [200, { user: toPublic(await requireUser(req)) }],

    'PATCH /me': async (req) => {
      const user = await requireUser(req)
      const d = await body(req)
      if (d.name !== undefined) user.name = validName(d.name)
      if (d.watchlist !== undefined) user.watchlist = validWatchlist(d.watchlist)
      await users.setJSON(userKey(user.email), user)
      return [200, { user: toPublic(user) }]
    },

    'POST /password': async (req) => {
      const user = await requireUser(req)
      const d = await body(req)
      if (!(await checkPassword(String(d.current ?? ''), user))) throw new HttpError(401, 'Current password is incorrect.')
      Object.assign(user, await hashPassword(validPassword(d.next)), { sv: (user.sv ?? 1) + 1 })
      await users.setJSON(userKey(user.email), user)
      // New cookie for this device; other devices are signed out.
      return [200, { ok: true }, await sessionCookie(req, user)]
    },

    // Read-only list of accounts for the site's admin (see ADMIN_USER_IDS).
    'GET /admin': async (req) => {
      const user = await requireUser(req)
      if (!isAdmin(user)) {
        // Their own ID, so the site owner can make this account the admin.
        return [403, { error: 'Only the site admin can open this page.', adminSet: admins.size > 0, accountId: user.id }]
      }
      const started = performance.now()
      const all = await allUsers()
      const ms = Math.round(performance.now() - started)
      const t = now()
      const time = (u) => Date.parse(u.createdAt) || 0
      const joinedWithin = (days) => all.filter((u) => t - time(u) < days * 864e5).length
      all.sort((a, b) => time(b) - time(a))
      return [
        200,
        {
          total: all.length,
          last7Days: joinedWithin(7),
          last30Days: joinedWithin(30),
          users: all
            .slice(0, MAX_LISTED)
            .map((u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, watchlist: u.watchlist ?? [] })),
          storage: { name: storageName, ms },
          at: new Date(t).toISOString(),
        },
      ]
    },

    'DELETE /me': async (req) => {
      const user = await requireUser(req)
      const d = await body(req)
      if (!(await checkPassword(String(d.password ?? ''), user))) throw new HttpError(401, 'Password is incorrect.')
      await users.delete(userKey(user.email))
      return [200, { ok: true }, clearCookie(req)]
    },
  }

  return async function handler(req) {
    const url = new URL(req.url)
    const path = url.pathname.replace(/^.*\/api\/auth/, '').replace(/\/+$/, '') || '/'
    const send = (status, data, cookie) => {
      const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
      if (cookie) headers['set-cookie'] = cookie
      return new Response(JSON.stringify(data), { status, headers })
    }
    try {
      // Anything that changes data must come from a page on this site.
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const origin = req.headers.get('origin')
        if (!origin || new URL(origin).host !== url.host) throw new HttpError(403, 'Request blocked.')
      }
      const route = routes[`${req.method} ${path}`]
      if (!route) throw new HttpError(404, 'Not found.')
      const [status, data, cookie] = await route(req)
      return send(status, data, cookie)
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, { error: e.message })
      console.error('auth error', e)
      return send(500, { error: 'Something went wrong. Please try again.' })
    }
  }
}
