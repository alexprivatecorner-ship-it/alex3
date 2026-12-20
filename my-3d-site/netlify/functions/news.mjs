// Netlify Function: /api/news. Merged crypto news from public RSS feeds; the
// shared code is in server/news-core.mjs. Netlify's CDN caches the answer.

import { BROWSER_CACHE, cdnCache, loadNews } from '../../server/news-core.mjs'

export default async function news() {
  const { ok, body } = await loadNews()
  return new Response(body, {
    status: ok ? 200 : 502,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': BROWSER_CACHE,
      'netlify-cdn-cache-control': `public, ${cdnCache(ok)}`,
    },
  })
}

export const config = { path: '/api/news' }
