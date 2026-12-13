// The small slice of Redis the live app uses, with an in-memory twin for tests and local previews.
import { createClient } from 'redis'

let client = null
export async function redisStore() {
  if (!client || !client.isOpen) {
    const url = process.env.NAPA__REDIS_URL || process.env.NAPA_REDIS_URL || process.env.REDIS_URL || process.env.KV_URL
    if (!url) throw Error('Live storage is not configured')
    client = createClient({ url, socket: { connectTimeout: 5000, keepAlive: 5000 } })
    client.on('error', () => {})
    await client.connect()
  }
  const c = client
  return {
    get: k => c.get(k),
    set: (k, v, o = {}) => c.set(k, v, { ...(o.nx ? { NX: true } : {}), ...(o.px ? { PX: o.px } : {}) }),
    del: k => c.del(k),
    hget: (k, f) => c.hGet(k, f),
    hset: (k, f, v) => c.hSet(k, f, v),
    hsetnx: (k, f, v) => c.hSetNX(k, f, v),
    hdel: (k, f) => c.hDel(k, f),
    hgetall: async k => (await c.hGetAll(k)) || {},
    hincrby: (k, f, n) => c.hIncrBy(k, f, n),
    incr: k => c.incr(k),
    lpush: (k, v) => c.lPush(k, v),
    lrange: (k, a, b) => c.lRange(k, a, b),
    ltrim: (k, a, b) => c.lTrim(k, a, b),
    expire: (k, s) => c.expire(k, s),
  }
}

export function memoryStore() {
  const kv = new Map(), hashes = new Map(), lists = new Map()
  const h = k => { if (!hashes.has(k)) hashes.set(k, new Map()); return hashes.get(k) }
  const l = k => { if (!lists.has(k)) lists.set(k, []); return lists.get(k) }
  return {
    get: async k => kv.has(k) ? kv.get(k) : null,
    set: async (k, v, o = {}) => { if (o.nx && kv.has(k)) return null; kv.set(k, String(v)); return 'OK' },
    del: async k => { kv.delete(k); hashes.delete(k); lists.delete(k); return 1 },
    hget: async (k, f) => h(k).has(f) ? h(k).get(f) : null,
    hset: async (k, f, v) => { h(k).set(f, String(v)); return 1 },
    hsetnx: async (k, f, v) => { if (h(k).has(f)) return false; h(k).set(f, String(v)); return true },
    hdel: async (k, f) => { h(k).delete(f); return 1 },
    hgetall: async k => Object.fromEntries(h(k)),
    hincrby: async (k, f, n) => { const v = Number(h(k).get(f) || 0) + n; h(k).set(f, String(v)); return v },
    incr: async k => { const v = Number(kv.get(k) || 0) + 1; kv.set(k, String(v)); return v },
    lpush: async (k, v) => l(k).unshift(String(v)),
    lrange: async (k, a, b) => { const x = l(k); return x.slice(a, b < 0 ? x.length + b + 1 : b + 1) },
    ltrim: async (k, a, b) => { lists.set(k, l(k).slice(a, b + 1)); return 'OK' },
    expire: async () => 1,
  }
}
