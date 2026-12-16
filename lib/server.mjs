// Shared request handling for the live API: who is asking, and one store per request.
import { passFrom } from './pass.mjs'
import { redisStore, memoryStore } from './store.mjs'
import { screenAllowed } from './live.mjs'

export async function storeFor() {
  // Local previews without Redis use memory, never in production.
  if (process.env.LIVE_MEMORY_STORE === '1' && process.env.VERCEL_ENV !== 'production') return (globalThis.__liveMemoryStore ||= memoryStore()) // one store across route bundles
  return redisStore()
}
export const noStore = res => { res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Robots-Tag', 'noindex') }
export function sameSite(req) {
  try { return new URL(req.headers.origin).host === req.headers.host } catch { return false }
}
export async function viewer(req, store, now = Date.now()) {
  // A valid screen link always gets the screen view, even if this browser also holds someone's pass.
  const token = req.headers['x-screen-token']
  if (token && await screenAllowed(store, token, now)) return { me: null, screen: true }
  return { me: await passFrom(req, now), screen: false }
}
