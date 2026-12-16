import { randomUUID } from 'node:crypto'
import { sign, secret, roomCodeValid, PASS_COOKIE, PASS_HOURS } from '../../lib/pass.mjs'
import { guestName, arrive, teamFor } from '../../lib/live.mjs'
import { noStore, sameSite, storeFor } from '../../lib/server.mjs'

/** Scan the room code, give a name and say when you joined Slack. No account needed. */
export default async function handler(req, res) {
  noStore(res)
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end() }
  if (!sameSite(req)) return res.status(403).json({ error: 'origin' })
  const b = req.body || {}
  const now = Date.now()
  if (!await roomCodeValid(b.code, secret(), now).catch(() => false)) return res.status(401).json({ error: 'code' })
  const named = guestName(b.name)
  if (named.error) return res.status(400).json(named)
  if (!['o', 'c', 'n'].includes(b.tenure)) return res.status(400).json({ error: 'tenure' })
  try {
    const me = { sub: `guest:${randomUUID()}`, name: named.name, eh: null, role: null, tenure: b.tenure }
    const store = await storeFor()
    await arrive(store, me, now)
    await teamFor(store, me)
    const exp = now + PASS_HOURS * 3600_000
    const pass = await sign({ ...me, aud: 'live-pass', exp }, secret())
    res.setHeader('Set-Cookie', `${PASS_COOKIE}=${pass}; Path=/; Max-Age=${PASS_HOURS * 3600}; HttpOnly; Secure; SameSite=Lax`)
    return res.status(200).json({ ok: true })
  } catch { return res.status(503).json({ error: 'unavailable' }) }
}
