// Netlify Function serving the account API at /api/auth/*.
// Users are stored in Netlify Blobs (built into Netlify, no setup needed).
// Optional: set AUTH_SECRET in Netlify's environment variables to choose the
// cookie signing key yourself; otherwise one is generated and kept in Blobs.

import { getStore } from '@netlify/blobs'
import { createAuthHandler } from '../lib/auth-core.mjs'

let handler

export default async function auth(req) {
  handler ??= createAuthHandler({
    users: getStore({ name: 'stakra-users', consistency: 'strong' }),
    meta: getStore({ name: 'stakra-auth-meta', consistency: 'strong' }),
    secret: process.env.AUTH_SECRET || undefined,
  })
  return handler(req)
}

export const config = { path: '/api/auth/*' }
