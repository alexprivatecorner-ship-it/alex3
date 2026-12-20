// News for Stakra, shared by the Vercel function (api/news.js) and the Netlify
// one (netlify/functions/news.mjs), both served at /api/news.
//
// Reads the public RSS feeds of a few crypto news sites on the server (browsers
// cannot read them directly because of CORS), merges them and returns JSON.
// No API key needed. The host's CDN caches the response for 10 minutes, so the
// feeds are fetched at most a few times an hour however many people visit.

export const FEEDS = [
  { source: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { source: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { source: 'Decrypt', url: 'https://decrypt.co/feed' },
]

const decode = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim()

const text = (html) => decode(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))
  return m ? m[1] : ''
}

const attr = (xml, name, a) => {
  const m = xml.match(new RegExp(`<${name}\\s[^>]*${a}="([^"]+)"`, 'i'))
  return m ? decode(m[1]) : ''
}

const httpUrl = (u) => {
  try {
    const url = new URL(u)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

export function parseFeed(xml, source) {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []
  return items
    .map((it) => {
      const title = text(tag(it, 'title'))
      const url = httpUrl(decode(tag(it, 'link')) || attr(it, 'guid', 'isPermaLink'))
      const published = Date.parse(decode(tag(it, 'pubDate')) || decode(tag(it, 'dc:date')))
      const desc = tag(it, 'description') || tag(it, 'content:encoded')
      const image = httpUrl(
        attr(it, 'media:content', 'url') ||
          attr(it, 'media:thumbnail', 'url') ||
          (/image\//.test(attr(it, 'enclosure', 'type')) ? attr(it, 'enclosure', 'url') : '') ||
          (decode(desc).match(/<img[^>]+src="([^"]+)"/i)?.[1] ?? ''),
      )
      const tags = [...it.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => text(m[1])).filter(Boolean)
      return {
        id: url,
        title,
        url,
        image: image || undefined,
        body: text(desc).slice(0, 600),
        source,
        publishedAt: Number.isFinite(published) ? published : 0,
        tags: [...new Set(tags.map((t) => t.toUpperCase()))].slice(0, 6),
      }
    })
    .filter((a) => a.title && a.url)
}

async function getFeed({ source, url }) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'StakraNews/1.0 (+rss reader)' } })
    if (!res.ok) throw new Error(`${res.status}`)
    return parseFeed(await res.text(), source)
  } finally {
    clearTimeout(t)
  }
}

// Browsers may keep an answer for 5 minutes; the CDN keeps a good one for 10
// (and serves it stale while it refetches), a failure only for 1.
export const BROWSER_CACHE = 'public, max-age=300'
export const cdnCache = (ok) => (ok ? 'max-age=600, stale-while-revalidate=300' : 'max-age=60')

/** Fetches every feed and returns the JSON body; ok is false when no feed answered. */
export async function loadNews() {
  const results = await Promise.allSettled(FEEDS.map(getFeed))
  const items = results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, 80)
  const sources = FEEDS.filter((_, i) => results[i].status === 'fulfilled' && results[i].value.length).map((f) => f.source)
  return { ok: items.length > 0, body: JSON.stringify({ at: Date.now(), sources, items }) }
}
