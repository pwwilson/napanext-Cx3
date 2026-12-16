import { joustView, wall, loop, teamFor, prospects, tally } from '../../lib/live.mjs'
import { roomCode, secret } from '../../lib/pass.mjs'
import { noStore, storeFor, viewer } from '../../lib/server.mjs'

export default async function handler(req, res) {
  noStore(res)
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end() }
  try {
    const store = await storeFor(), now = Date.now()
    const { me, screen } = await viewer(req, store, now)
    if (!me && !screen) return res.status(401).json({ error: 'signin' })
    const team = me ? await teamFor(store, me) : null
    return res.status(200).json({
      now,
      me: me ? { name: me.name, role: me.role, team, tenure: me.tenure || null } : null,
      joust: await joustView(store, me, now),
      wall: await wall(store, screen ? null : me, now, { limit: screen ? 12 : 40 }),
      loop: screen || me?.role ? await loop(store) : undefined,
      // The rotating join code goes only to the screen and hosts, never to guests' phones.
      join: screen || me?.role ? await roomCode(secret(), now) : undefined,
      tally: screen || me?.role ? await tally(store) : undefined,
      prospects: me?.role ? await prospects(store) : undefined,
    })
  } catch { return res.status(503).json({ error: 'unavailable' }) }
}
