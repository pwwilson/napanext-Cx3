import { sign, secret, PASS_COOKIE } from '../../lib/pass.mjs'

/** Local previews only: a fake pass for screenshots and tests. Never active on Vercel. */
export default async function handler(req, res) {
  if (process.env.LIVE_DEV_PASS !== '1' || process.env.VERCEL) return res.status(404).end()
  const n = String(req.query.n || '1').replace(/\D/g, '').slice(0, 6) || '1'
  const pass = await sign({ sub: `acct:00000000-0000-4000-8000-${n.padStart(12, '0')}`, name: String(req.query.name || 'Guest ' + n).slice(0, 60), eh: req.query.eh || null, role: req.query.role === 'owner' ? 'owner' : null, aud: 'live-pass', exp: Date.now() + 3600_000 }, secret())
  res.setHeader('Set-Cookie', `${PASS_COOKIE}=${pass}; Path=/; Max-Age=3600; HttpOnly; SameSite=Lax`)
  res.redirect(302, '/')
}
