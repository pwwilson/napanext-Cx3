import Head from 'next/head'
import { useEffect, useState } from 'react'
import Snow from '../components/Snow'

const ROWS = [
  { id: 'o', label: 'Originals', note: 'in Slack before 2026', color: '#E5B244' },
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
      <p className="tally-total"><strong>{total}</strong> joined from their phones{data ? ` · ${data.posts} posts on the wall` : ''}</p>
      <svg className="tally-chart" viewBox="0 0 1000 360" role="img" aria-label={data ? ROWS.map(r => `${r.label} ${data.tenure[r.id]}`).join(', ') : 'Loading'}>
        {ROWS.map((r, i) => {
          const v = data ? data.tenure[r.id] : 0, w = 640 * v / max
          return (
            <g key={r.id} transform={`translate(0 ${i * 120})`}>
              <text x="0" y="48" className="t-label">{r.label}</text>
              <text x="0" y="82" className="t-note">{r.note}</text>
              <rect x="300" y="22" width="640" height="64" rx="32" className="t-track" />
              <rect x="300" y="22" width={Math.max(64, w)} height="64" rx="32" fill={r.color} className="t-bar" />
              <text x={300 + Math.max(64, w) - 22} y="66" textAnchor="end" className="t-value">{v}</text>
            </g>
          )
        })}
      </svg>
      {data && <p className="tally-series">Joust series · Originals {data.series.o} · Class of 2026 {data.series.c}</p>}
    </main>
  )
}
