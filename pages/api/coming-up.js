// Upcoming events for the screen's "Coming up" card, read from the public Napa Next calendar and kept
// for five minutes so a room full of screens never leans on the calendar.
let cache = { at: 0, events: [] }

export default async function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end() }
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
  const now = Date.now()
  if (now - cache.at > 5 * 60_000) {
    try {
      const r = await fetch('https://napanext.co/api/events', { signal: AbortSignal.timeout(6000), headers: { accept: 'application/json' } })
      if (r.ok) {
        const body = await r.json()
        const events = (Array.isArray(body?.events) ? body.events : []).slice(0, 60).map(e => ({
          title: String(e.title || '').slice(0, 120), start: String(e.start || '').slice(0, 16), end: String(e.end || '').slice(0, 16),
          allDay: e.allDay === true, place: String(e.place || '').slice(0, 80), brand: String(e.brand || '').slice(0, 20),
        })).filter(e => e.title && /^\d{4}-\d{2}-\d{2}/.test(e.start))
        cache = { at: now, events }
      }
    } catch {} // keep the last good list
  }
  return res.status(200).json({ events: cache.events, at: cache.at })
}
