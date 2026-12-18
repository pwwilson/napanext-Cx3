import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import { useLive, act, phaseAt, smashStart, smashEnd, secondsLeft, TEAM } from '../components/useLive'
import JoinQr from '../components/JoinQr'
import Snow from '../components/Snow'

const ENTER = 'https://napanext.co/live/enter'
const EVENT = 'https://napanext.co/e/9rMuk5fwJL'
const TYPES = { compliment: 'Compliment', wish: 'Wish for 2027', caption: 'Caption the photo' }
const PROMPT = { compliment: 'Say something nice about them', wish: 'In 2027, we will…', caption: 'What’s happening in this picture?' }
const ERR = { rate_limited: 'That’s a lot of posts. Give it a minute.', empty: 'Write something first.', not_joining: 'Joining has closed for this round.', signin: 'Your pass expired. Scan the flyer again.', vulgar: 'Keep it party-friendly. Try different words.', unavailable: 'Couldn’t reach the party. Try again.' }

function Landing() {
  return (
    <main className="phone landing festive">
      <Snow />
      <span className="mark" role="img" aria-label="Napa Next" />
      <p className="eyebrow">Holiday Gathering · live</p>
      <h1>Check in and join the fun</h1>
      <p className="lede">Just your name. No account needed. <a href="/join">Check in now</a>.</p>
      <p className="note">Hosting tonight? <a href={ENTER}>Sign in with Napa Next</a> for host controls. Not coming yet? <a href={EVENT}>RSVP</a>.</p>
      <p className="note">Not in the Napa Next Slack yet? <a href="https://join.napanext.co">Click here to join</a>.</p>
    </main>
  )
}

function TeamChip({ team }) {
  if (!TEAM[team]) return null
  return <span className="chip" style={{ '--team': TEAM[team].color }}>{TEAM[team].name}</span>
}

function JoustCard({ active, me, now, onChange }) {
  const phase = phaseAt(active, now())
  const [count, setCount] = useState(0)
  const sent = useRef(0), countRef = useRef(0)
  useEffect(() => { countRef.current = active.myTaps || 0; setCount(active.myTaps || 0); sent.current = active.myTaps || 0 }, [active.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase !== 'smash') return
    const id = setInterval(async () => {
      if (countRef.current > sent.current) { const c = countRef.current; const r = await act({ action: 'taps', id: active.id, count: c }); if (r.taps != null) sent.current = r.taps }
    }, 400)
    return () => clearInterval(id)
  }, [phase, active.id])
  const smash = e => {
    e.preventDefault()
    countRef.current += 1; setCount(countRef.current)
    if (navigator.vibrate) navigator.vibrate(8)
  }
  const mine = TEAM[me.team]
  if (phase === 'join') {
    const left = secondsLeft(smashStart(active) - 3000, now())
    return (
      <section className="card joust" style={{ '--team': mine?.color }}>
        <p className="eyebrow">Joust in {left}s</p>
        <h2>{active.joined ? 'You’re in. Get ready to smash.' : `Joust for ${mine?.name}`}</h2>
        <div className="row">
          <p className="note">Teams: {active.score.o.players} OG’s · {active.score.c.players} Class of 2026</p>
          {!active.joined && <button className="btn primary" onClick={async () => { const r = await act({ action: 'join' }); onChange(r.error ? ERR[r.error] || ERR.unavailable : ''); }}>Join</button>}
        </div>
      </section>
    )
  }
  if (phase === 'countdown') return <section className="card joust big" style={{ '--team': mine?.color }}><p className="eyebrow">Get ready</p><p className="huge">{secondsLeft(smashStart(active), now()) || 1}</p></section>
  if (phase === 'smash') {
    if (!active.joined) return <section className="card joust"><p className="eyebrow">Joust in progress</p><h2>Watch the screen. Join the next round.</h2></section>
    return (
      <section className="card joust big" style={{ '--team': mine?.color }}>
        <p className="eyebrow">{secondsLeft(smashEnd(active), now())}s left · {count} taps</p>
        <button className="smash" onPointerDown={smash} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') smash(e) }} aria-label={`Smash for ${mine?.name}`}>SMASH</button>
      </section>
    )
  }
  if (phase === 'result') {
    const r = active.result
    const text = !r ? 'Charging…' : r.winner === 'none' ? 'Nobody joined this round.' : r.winner === 'tie' ? 'Dead heat!' : r.winner === me.team ? `${mine.name} win!` : `${TEAM[r.winner].name} win this one.`
    return <section className="card joust" style={{ '--team': mine?.color }}><p className="eyebrow">Joust</p><h2>{text}</h2>{active.joined && <p className="note">You smashed {active.myTaps} times.</p>}</section>
  }
  return null
}

function Composer({ onPosted }) {
  const [type, setType] = useState('compliment'), [to, setTo] = useState(''), [message, setMessage] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const send = async e => {
    e.preventDefault(); if (busy) return
    setBusy(true)
    const r = await act({ action: 'post', type, to, message })
    setBusy(false)
    if (r.error) { setNote(ERR[r.error] || ERR.unavailable); return }
    setMessage(''); setTo(''); setNote('Sent. It shows on the screen in about 10 seconds.'); onPosted()
  }
  return (
    <form className="card composer" onSubmit={send}>
      <h2>Put it on the screen</h2>
      <label>Type
        <select value={type} onChange={e => setType(e.target.value)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      {type === 'caption' && <img src="/event-banner.jpeg" alt="The photo to caption" className="caption-photo" />}
      {type === 'compliment' && <label>To<input type="text" value={to} maxLength={80} onChange={e => setTo(e.target.value)} placeholder="Their name" /></label>}
      <label className="sr">Message</label>
      <textarea value={message} maxLength={280} rows={3} spellCheck onChange={e => setMessage(e.target.value)} placeholder={PROMPT[type]} aria-label="Message" />
      <div className="row"><p className="note" role="status">{note || 'Shown with your name.'}</p><button className="btn primary" disabled={busy}>Send</button></div>
    </form>
  )
}

function Wall({ posts, host, onChange }) {
  if (!posts.length) return null
  return (
    <section className="card">
      <h2>On the wall</h2>
      <ul className="wall">
        {posts.map(p => (
          <li key={p.id} className={p.hidden ? 'hidden' : ''} style={{ '--team': TEAM[p.team]?.color }}>
            <div className="post">
              <p className="meta"><strong>{p.name}</strong> · {TYPES[p.type]}{p.to ? ` to ${p.to}` : ''}{p.mine && !p.onScreen ? ' · on screen soon' : ''}{p.hidden ? ' · hidden' : ''}</p>
              <p>{p.message}</p>
            </div>
            {host && <button className="btn small" onClick={async () => { await act({ action: p.hidden ? 'restore' : 'hide', id: p.id }); onChange() }}>{p.hidden ? 'Restore' : 'Hide'}</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function HostPanel({ state, onChange }) {
  const [link, setLink] = useState(''), [loopText, setLoopText] = useState(''), [note, setNote] = useState('')
  useEffect(() => { if (state.loop && !loopText) setLoopText(JSON.stringify(state.loop, null, 1)) }, [state.loop]) // eslint-disable-line react-hooks/exhaustive-deps
  const j = state.joust
  const run = async step => { const r = await act({ action: 'host', step }); setNote(r.error ? 'That didn’t work.' : ''); onChange() }
  const nextIn = j.next ? Math.max(0, Math.round((j.next - state.now) / 60_000)) : null
  return (
    <section className="card host">
      <h2>Host controls</h2>
      <p className="note">Series: OG’s {j.series.o} · Class of 2026 {j.series.c}. {j.auto ? (nextIn != null ? `Next joust in about ${nextIn} min.` : '') : 'Automatic jousts are paused.'}</p>
      <div className="actions">
        <button className="btn primary" onClick={() => run('joust-now')}>Joust now</button>
        <button className="btn" onClick={() => run('skip')}>Skip this one</button>
        <button className="btn" onClick={() => run(j.auto ? 'auto-off' : 'auto-on')}>{j.auto ? 'Pause auto' : 'Resume auto'}</button>
      </div>
      <h3>Let people in</h3>
      <div className="row"><p className="note">Show this to anyone without a flyer. It opens the same check-in as the flyer. <a href="/api/log">Download the record</a> of everything tonight.</p><JoinQr className="qr host-qr" /></div>
      <h3>Yet to join Slack ({state.prospects?.length || 0})</h3>
      <p className="note">{state.prospects?.length ? state.prospects.map(p => p.name).join(', ') : 'Nobody yet. They’re listed here to invite after the party.'}</p>
      <h3>Venue screen</h3>
      <div className="row">
        <p className="note">{link ? 'Open this on the screen’s computer. It shows the screen only and lasts the night.' : 'Make a view-only link for the screen. No account is signed in there.'}</p>
        <button className="btn" onClick={async () => { const r = await act({ action: 'screen-link' }); if (r.token) setLink(`${location.origin}/screen#s=${r.token}`) }}>{link ? 'New link' : 'Make screen link'}</button>
      </div>
      {link && <input type="text" readOnly value={link} onFocus={e => e.target.select()} aria-label="Screen link" />}
      <h3>Loop</h3>
      <p className="note">Videos play through; Inbetween pages stay up for their seconds. Add new content any time.</p>
      <textarea rows={6} value={loopText} onChange={e => setLoopText(e.target.value)} aria-label="Loop playlist" className="mono" />
      <div className="row"><p className="note" role="status">{note}</p><button className="btn" onClick={async () => { let items; try { items = JSON.parse(loopText) } catch { setNote('That isn’t valid. Check the commas and quotes.'); return } const r = await act({ action: 'loop', items }); setNote(r.error ? 'Each item needs a kind (video or page) and a local path or https link.' : 'Loop saved.'); onChange() }}>Save loop</button></div>
    </section>
  )
}

export default function Phone() {
  const { state, status, reload, now } = useLive()
  const [msg, setMsg] = useState('')
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 250); return () => clearInterval(id) }, [])
  if (status === 'signin') return <><Head><title>Live · Napa Next</title></Head><Landing /></>
  if (!state) return <main className="phone"><p className="note" role="status">{status === 'offline' ? 'Couldn’t reach the party. Trying again…' : 'Loading…'}</p></main>
  const active = state.joust.active, live = active && phaseAt(active, now()) !== 'done'
  return (
    <>
      <Head><title>Live · Napa Next</title></Head>
      <main className="phone festive">
        <Snow />
        <header className="top">
          <span className="mark small" role="img" aria-label="Napa Next" />
          <div><p className="eyebrow">Holiday Gathering</p><p className="who">{state.me.name} <TeamChip team={state.me.team} /></p></div>
        </header>
        {msg && <p className="alert" role="alert">{msg}</p>}
        {live && <JoustCard active={active} me={state.me} now={now} onChange={m => { setMsg(m); reload() }} />}
        {!live && <p className="note center">Jousts start about every 10 minutes. Your team: <strong>{TEAM[state.me.team]?.name}</strong> ({state.me.tenure === 'n' ? 'helping them out tonight. Join the Napa Next Slack and you’re in for real' : TEAM[state.me.team]?.note}).</p>}
        <Composer onPosted={reload} />
        <Wall posts={state.wall} host={Boolean(state.me.role)} onChange={reload} />
        {state.me.role && <HostPanel state={state} onChange={reload} />}
      </main>
    </>
  )
}
