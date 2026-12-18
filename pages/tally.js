import Head from 'next/head'
import { useEffect, useState } from 'react'
import Snow from '../components/Snow'
import JoinPrompt from '../components/JoinPrompt'
import { useScreenState } from '../components/useScreenState'

// Labels sit in their own column; bars start after a clear gap and stop short of the right edge.
const LEFT = 400, BAR = 560
const ROWS = [
  { id: 'o', label: 'OG’s', note: 'in Slack before 2026', color: '#E5B244' },
  { id: 'c', label: 'Class of 2026', note: 'joined this year', color: '#86B0D8' },
  { id: 'n', label: 'Yet to join', note: 'welcome, future members', color: '#E8627A' },
]

/** "Who's here": a live data card for the screen loop. Until someone joins it is a join prompt, never a row of zeros. */
export default function Tally() {
  const state = useScreenState(3000)
  // With no word from the room after a moment (no screen link, or offline), show the join prompt, not a blank card.
  const [waited, setWaited] = useState(false)
  useEffect(() => { const id = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(id) }, [])
  const data = state?.tally || null
  const total = data ? data.tenure.o + data.tenure.c + data.tenure.n : 0
  const max = Math.max(1, ...(data ? ROWS.map(r => data.tenure[r.id]) : [1]))
  if (!state && !waited) return <main className="tally" />
  return (
    <main className="tally">
      <Head><title>Who’s here · Napa Next</title></Head>
      <Snow />
      <p className="eyebrow">Live tonight</p>
      {total === 0 ? <JoinPrompt title="Be the first on the board" /> : (
        <>
          <h1>Who’s here</h1>
          <p className="tally-total"><strong>{total}</strong> joined from their phones{data.posts ? ` · ${data.posts} ${data.posts === 1 ? 'post' : 'posts'} on the wall` : ''}</p>
          <svg className="tally-chart" viewBox="0 0 1000 400" preserveAspectRatio="xMinYMid meet" role="img" aria-label={ROWS.map(r => `${r.label} ${data.tenure[r.id]}`).join(', ')}>
            {ROWS.map((r, i) => {
              const v = data.tenure[r.id], w = Math.max(64, BAR * v / max)
              return (
                <g key={r.id} transform={`translate(0 ${i * 136})`}>
                  <text x="0" y="48" className="t-label">{r.label}</text>
                  <text x="0" y="82" className="t-note">{r.note}</text>
                  <rect x={LEFT} y="22" width={BAR} height="64" rx="32" className="t-track" />
                  {v > 0
                    ? <><rect x={LEFT} y="22" width={w} height="64" rx="32" fill={r.color} className="t-bar" /><text x={LEFT + w - 24} y="66" textAnchor="end" className="t-value">{v}</text></>
                    : <text x={LEFT + 32} y="64" className="t-open">Scan the code to be first</text>}
                </g>
              )
            })}
          </svg>
          {data.series.o + data.series.c > 0 && <p className="tally-series">Joust series · OG’s {data.series.o} · Class of 2026 {data.series.c}</p>}
        </>
      )}
    </main>
  )
}
