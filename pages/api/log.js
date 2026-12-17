import { readLog } from '../../lib/record.mjs'
import { noStore, storeFor, viewer } from '../../lib/server.mjs'

/** Hosts only: everything people did on the screen, as a file to keep. */
export default async function handler(req, res) {
  noStore(res)
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end() }
  try {
    const store = await storeFor(), now = Date.now()
    const { me } = await viewer(req, store, now)
    if (!me?.role) return res.status(403).json({ error: 'forbidden' })
    res.setHeader('Content-Disposition', `attachment; filename="live-record-${new Date(now).toISOString().slice(0, 10)}.json"`)
    return res.status(200).json({ exported: now, events: await readLog(store) })
  } catch { return res.status(503).json({ error: 'unavailable' }) }
}
