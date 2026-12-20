// Netlify Function serving the account API at /api/auth/* (shared handler in
// server/auth-core.mjs; on Vercel the same API is api/auth.js).
// Users are stored in Netlify Blobs (built into Netlify, no setup needed).
// Optional: set AUTH_SECRET in Netlify's environment variables to choose the
// cookie signing key yourself; otherwise one is generated and kept in Blobs.
// ADMIN_USER_IDS (account IDs, comma-separated) says who may open /admin.

import { getStore } from '@netlify/blobs'
import { createAuthHandler } from '../../server/auth-core.mjs'

let handler

export default async function auth(req) {
  handler ??= createAuthHandler({
    users: getStore({ name: 'stakra-users', consistency: 'strong' }),
    meta: getStore({ name: 'stakra-auth-meta', consistency: 'strong' }),
    secret: process.env.AUTH_SECRET || undefined,
    adminIds: process.env.ADMIN_USER_IDS,
    storageName: 'Netlify Blobs',
  })
  return handler(req)
}

export const config = { path: '/api/auth/*' }
