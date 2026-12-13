import { verify, sign, secret, PASS_COOKIE, PASS_HOURS } from '../../lib/pass.mjs'
import { noStore, sameSite } from '../../lib/server.mjs'

/** Swap the short ticket from napanext.co for a 16-hour pass cookie on this site. */
export default async function handler(req, res) {
  noStore(res)
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end() }
  if (!sameSite(req)) return res.status(403).json({ error: 'origin' })
  const now = Date.now()
  const t = await verify(req.body?.ticket, secret(), 'live-ticket', now).catch(() => null)
  if (!t || t.exp > now + 15 * 60_000) return res.status(401).json({ error: 'ticket' })
  const exp = now + PASS_HOURS * 3600_000
  const pass = await sign({ sub: t.sub, name: t.name, eh: t.eh, role: t.role, aud: 'live-pass', exp }, secret())
  res.setHeader('Set-Cookie', `${PASS_COOKIE}=${pass}; Path=/; Max-Age=${PASS_HOURS * 3600}; HttpOnly; Secure; SameSite=Lax`)
  return res.status(200).json({ ok: true })
}
