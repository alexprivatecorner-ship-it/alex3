// Account storage for Vercel: a Redis database from Vercel's Storage tab.
//
// Two kinds of connection setting are understood, whichever the database adds:
// - Upstash REST (KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_*,
//   also with a custom prefix such as STORAGE_KV_REST_API_URL): plain fetch.
// - A redis:// or rediss:// URL (REDIS_URL or KV_URL, also prefixed), which
//   any Redis provider gives: the ioredis client.

/** The database settings from the environment, or null when none is connected. */
export function redisConfig(env = process.env) {
  const names = Object.keys(env).sort()
  const pick = (exact, suffix) => env[exact] || env[names.find((n) => n.endsWith(suffix) && env[n]) ?? '']

  for (const [urlName, tokenName] of [
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
  ]) {
    if (env[urlName] && env[tokenName]) return { rest: { url: env[urlName].replace(/\/+$/, ''), token: env[tokenName] } }
  }
  // Same pair under a custom prefix (the prefix must match for both).
  for (const n of names) {
    const m = n.match(/^(.+_)KV_REST_API_URL$/)
    if (m && env[n] && env[m[1] + 'KV_REST_API_TOKEN'])
      return { rest: { url: env[n].replace(/\/+$/, ''), token: env[m[1] + 'KV_REST_API_TOKEN'] } }
  }
  const url = pick('REDIS_URL', '_REDIS_URL') || pick('KV_URL', '_KV_URL')
  return /^rediss?:\/\//.test(url ?? '') ? { tcp: url } : null
}

/**
 * A store with the shape server/auth-core.mjs expects, keeping JSON values
 * under `prefix` in Redis. onlyIfNew uses SET NX, so two sign-ups with the
 * same email cannot both win.
 */
export function redisStore(config, prefix, fetchImpl = fetch) {
  const run = config.rest ? restCommand(config.rest, fetchImpl) : tcpCommand(config.tcp)
  return {
    async get(key) {
      const value = await run('GET', prefix + key)
      return value == null ? null : JSON.parse(value)
    },
    async setJSON(key, value, { onlyIfNew = false } = {}) {
      const result = await run('SET', prefix + key, JSON.stringify(value), ...(onlyIfNew ? ['NX'] : []))
      return { modified: result === 'OK' }
    },
    async delete(key) {
      await run('DEL', prefix + key)
    },
  }
}

function restCommand({ url, token }, fetchImpl) {
  return async (...args) => {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data.error) throw new Error(`Redis ${args[0]} failed (${res.status}): ${data.error ?? 'no answer'}`)
    return data.result
  }
}

// One connection per function instance, opened on first use and reused.
const clients = new Map()
function tcpCommand(url) {
  return async (name, ...args) => {
    if (!clients.has(url)) {
      clients.set(
        url,
        import('ioredis').then(({ Redis }) => {
          const client = new Redis(url, { connectTimeout: 8000, maxRetriesPerRequest: 2, enableAutoPipelining: true })
          client.on('error', (e) => console.error('redis connection', e.message))
          return client
        }),
      )
    }
    const client = await clients.get(url)
    return client.call(name, ...args)
  }
}
