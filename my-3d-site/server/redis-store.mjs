// Account storage for Vercel: Upstash Redis, reached over its REST API with
// plain fetch, so no package is needed.
//
// Connect it in Vercel: project > Storage > Upstash (Redis) > Connect. That adds
// KV_REST_API_URL and KV_REST_API_TOKEN to the project; the UPSTASH_REDIS_REST_*
// names that Upstash's own dashboard shows work too.

/** The database settings from the environment, or null when none is connected. */
export function redisConfig(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null
}

/**
 * A store with the shape server/auth-core.mjs expects, keeping JSON values
 * under `prefix` in Redis.
 */
export function redisStore({ url, token }, prefix, fetchImpl = fetch) {
  async function command(...args) {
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

  return {
    async get(key) {
      const value = await command('GET', prefix + key)
      return value == null ? null : JSON.parse(value)
    },
    // onlyIfNew uses SET NX, so two sign-ups with the same email cannot both win.
    async setJSON(key, value, { onlyIfNew = false } = {}) {
      const result = await command('SET', prefix + key, JSON.stringify(value), ...(onlyIfNew ? ['NX'] : []))
      return { modified: result === 'OK' }
    },
    async delete(key) {
      await command('DEL', prefix + key)
    },
  }
}
