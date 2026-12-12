import { join, taps, addPost, moderate, hostAction, setLoop, makeScreenToken } from '../../lib/live.mjs'
import { PASS_COOKIE } from '../../lib/pass.mjs'
import { noStore, sameSite, storeFor, viewer } from '../../lib/server.mjs'

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const LABEL = { compliment: 'Compliment', wish: 'Wish for 2027', caption: 'Caption' }

// Optional mirror of wall posts to a Slack channel (incoming webhook). Slack mrkdwn only: *bold*, > quote.
async function mirror(post) {
  const url = process.env.SLACK_WEBHOOK_URL
  if (!url) return
  const head = `*${LABEL[post.type]}* from ${escape(post.name)}${post.to ? ` to ${escape(post.to)}` : ''}`
  const text = `${head}\n${escape(post.message).split('\n').map(l => '> ' + l).join('\n')}`
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, unfurl_links: false, unfurl_media: false }), signal: AbortSignal.timeout(4000) }).catch(() => {})
}

export default async function handler(req, res) {
  noStore(res)
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end() }
  if (!sameSite(req)) return res.status(403).json({ error: 'origin' })
  const b = req.body || {}
  if (b.action === 'leave') { res.setHeader('Set-Cookie', `${PASS_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`); return res.status(200).json({ ok: true }) }
  try {
    const store = await storeFor(), now = Date.now()
    const { me } = await viewer(req, store, now)
    if (!me) return res.status(401).json({ error: 'signin' })
    let r
    if (b.action === 'join') r = await join(store, me, now)
    else if (b.action === 'taps') r = await taps(store, me, String(b.id || ''), b.count, now)
    else if (b.action === 'post') { r = await addPost(store, me, b, now); if (r.post) await mirror(r.post) }
    else if (b.action === 'hide' || b.action === 'restore') r = await moderate(store, me, String(b.id || ''), b.action === 'hide')
    else if (b.action === 'host') r = me.role ? { joust: await hostAction(store, b.step, now) } : { error: 'forbidden' }
    else if (b.action === 'loop') r = await setLoop(store, me, b.items)
    else if (b.action === 'screen-link') r = await makeScreenToken(store, me, now)
    else return res.status(400).json({ error: 'invalid_action' })
    return res.status(r?.error ? (r.error === 'forbidden' ? 403 : 400) : 200).json(r)
  } catch { return res.status(503).json({ error: 'unavailable' }) }
}
