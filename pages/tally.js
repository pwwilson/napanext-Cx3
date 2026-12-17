import Head from 'next/head'
import { useEffect, useState } from 'react'
import Snow from '../components/Snow'

// Labels sit in their own column; bars start after a clear gap and stop short of the right edge.
const LEFT = 400, BAR = 560
const ROWS = [
  { id: 'o', label: 'OG’s', note: 'in Slack before 2026', color: '#E5B244' },
  { id: 'c', label: 'Class of 2026', note: 'joined this year', color: '#86B0D8' },
  { id: 'n', label: 'Yet to join', note: 'welcome, future members', color: '#E8627A' },
]

/** "Who's here": a live data card for the screen loop. Reads the screen's own view-only link from this tab. */
export default function Tally() {
  const [data, setData] = useState(null)
  useEffect(() => {
    let token = ''
    try { token = sessionStorage.getItem('live-screen') || '' } catch {}
    let stop = false, timer
    const load = async () => {
      try {
        const r = await fetch('/api/state', { cache: 'no-store', headers: token ? { 'x-screen-token': token } : {} })
        if (r.ok) { const s = await r.json(); if (!stop && s.tally) setData(s.tally) }
      } catch {}
      if (!stop) timer = setTimeout(load, 3000)
    }
    load()
    return () => { stop = true; clearTimeout(timer) }
  }, [])
  const total = data ? data.tenure.o + data.tenure.c + data.tenure.n : 0
  const max = Math.max(1, ...(data ? ROWS.map(r => data.tenure[r.id]) : [1]))
  return (
    <main className="tally">
      <Head><title>Who’s here · Napa Next</title></Head>
      <Snow />
      <p className="eyebrow">Live tonight</p>
      <h1>Who’s here</h1>
      <p className="tally-total"><strong>{total}</strong> joined from their phones{data ? ` · ${data.posts} ${data.posts === 1 ? 'post' : 'posts'} on the wall` : ''}</p>
      <svg className="tally-chart" viewBox="0 0 1000 400" preserveAspectRatio="xMinYMid meet" role="img" aria-label={data ? ROWS.map(r => `${r.label} ${data.tenure[r.id]}`).join(', ') : 'Loading'}>
        {ROWS.map((r, i) => {
          const v = data ? data.tenure[r.id] : 0, w = BAR * v / max
          return (
            <g key={r.id} transform={`translate(0 ${i * 136})`}>
              <text x="0" y="48" className="t-label">{r.label}</text>
              <text x="0" y="82" className="t-note">{r.note}</text>
              <rect x={LEFT} y="22" width={BAR} height="64" rx="32" className="t-track" />
              <rect x={LEFT} y="22" width={Math.max(64, w)} height="64" rx="32" fill={r.color} className="t-bar" />
              <text x={LEFT + Math.max(64, w) - 24} y="66" textAnchor="end" className="t-value">{v}</text>
            </g>
          )
        })}
      </svg>
      {data && <p className="tally-series">Joust series · OG’s {data.series.o} · Class of 2026 {data.series.c}</p>}
    </main>
  )
}
