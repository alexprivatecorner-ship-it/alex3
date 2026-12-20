// Vercel Function for the account API. vercel.json rewrites /api/auth/<route>
// to /api/auth?route=<route>; the shared handler is in server/auth-core.mjs.
// Users are kept in Redis (see server/redis-store.mjs). Optional: set
// AUTH_SECRET in Vercel's environment variables to choose the cookie signing
// key yourself; otherwise one is generated and kept in the database.
// ADMIN_USER_IDS (account IDs, comma-separated) says who may open /admin.

import { createAuthHandler } from '../server/auth-core.mjs'
import { redisConfig, redisStore } from '../server/redis-store.mjs'

let handler

const notSetUp = () =>
  new Response(
    JSON.stringify({ error: 'Accounts are not available on this server yet. The site needs a database connected first.' }),
    { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
  )

async function auth(req) {
  const db = redisConfig()
  if (!db) return notSetUp()
  handler ??= createAuthHandler({
    users: redisStore(db, 'stakra:users:'),
    meta: redisStore(db, 'stakra:meta:'),
    secret: process.env.AUTH_SECRET || undefined,
    adminIds: process.env.ADMIN_USER_IDS,
    storageName: db.rest ? 'Upstash Redis' : 'Redis',
  })

  // Give the shared handler the URL the browser used: the public host (for the
  // same-site check and the Secure cookie) and the /api/auth/<route> path.
  const url = new URL(req.url)
  const host = req.headers.get('host') || req.headers.get('x-forwarded-host')?.split(',')[0].trim() || url.host
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() || url.protocol.replace(/:$/, '')
  const route = url.searchParams.get('route') ?? url.pathname.replace(/^\/api\/auth\/?/, '')
  const target = new URL(`/api/auth/${route.replace(/^\/+/, '')}`, `${proto}://${host}`)

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return handler(new Request(target, { method: req.method, headers: req.headers, body: hasBody ? await req.text() : undefined }))
}

export { auth as GET, auth as POST, auth as PUT, auth as PATCH, auth as DELETE }
