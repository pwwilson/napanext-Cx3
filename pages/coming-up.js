import Head from 'next/head'
import { useEffect, useState } from 'react'
import Snow from '../components/Snow'

const BRAND = { kids: { label: 'Napa Kids', color: '#86B0D8' }, tech: { label: 'Tech', color: '#E5B244' } }
// Calendar times are Napa wall-clock times; compare them as such wherever the screen is.
const napaNow = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', dateStyle: 'short', timeStyle: 'short' }).format(new Date()).replace(' ', 'T')
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function when(e, today) {
  const [y, m, d] = e.start.slice(0, 10).split('-').map(Number)
  const day = e.start.slice(0, 10) === today ? 'Today' : `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${MONTHS[m - 1]} ${d}`
  if (e.allDay || e.start.length < 16) return day
  let [h, min] = e.start.slice(11).split(':').map(Number)
  const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12
  return `${day} · ${h}${min ? ':' + String(min).padStart(2, '0') : ''} ${ap}`
}

/** "Coming up": the next events on the Napa Next calendar, live. A card for the screen loop. */
export default function ComingUp() {
  const [events, setEvents] = useState(null)
  useEffect(() => {
    let stop = false, timer
    const load = async () => {
      try { const r = await fetch('/api/coming-up'); if (r.ok) { const b = await r.json(); if (!stop) setEvents(b.events || []) } } catch {}
      if (!stop) timer = setTimeout(load, 5 * 60_000)
    }
    load()
    return () => { stop = true; clearTimeout(timer) }
  }, [])
  const now = napaNow(), today = now.slice(0, 10)
  const next = (events || []).filter(e => (e.end || e.start) >= now || (e.allDay && e.start.slice(0, 10) >= today)).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 5)
  return (
    <main className="tally coming">
      <Head><title>Coming up · Napa Next</title></Head>
      <Snow />
      <p className="eyebrow">Live from the Napa Next calendar</p>
      <h1>Coming up</h1>
      {events && !next.length && <p className="tally-total">Nothing else on the calendar right now. Add yours at napanext.co.</p>}
      <ol className="coming-list">
        {next.map((e, i) => (
          <li key={e.title + e.start} style={{ '--i': i, '--team': BRAND[e.brand]?.color || '#E8627A' }}>
            <p className="coming-when">{when(e, today)}</p>
            <div><p className="coming-title">{e.title}</p><p className="coming-place">{[e.place, BRAND[e.brand]?.label].filter(Boolean).join(' · ')}</p></div>
          </li>
        ))}
      </ol>
      <p className="tally-series">See everything at napanext.co/events</p>
    </main>
  )
}
