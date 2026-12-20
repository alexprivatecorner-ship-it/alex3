// Vercel Function: /api/news. Merged crypto news from public RSS feeds; the
// shared code is in server/news-core.mjs. Vercel's CDN caches the answer.

import { BROWSER_CACHE, cdnCache, loadNews } from '../server/news-core.mjs'

export async function GET() {
  const { ok, body } = await loadNews()
  return new Response(body, {
    status: ok ? 200 : 502,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': BROWSER_CACHE,
      'vercel-cdn-cache-control': cdnCache(ok),
    },
  })
}
