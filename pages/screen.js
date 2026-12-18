import Head from 'next/head'
import Script from 'next/script'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

// Tell the screen what is showing before the browser paints, so the bar and the picture change together.
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
import { useLive, phaseAt, TEAM } from '../components/useLive'
import JoustStage, { joustWords } from '../components/JoustStage'
import JoinQr from '../components/JoinQr'
import { LOCAL_LOOP, OWN_QR } from '../lib/loop.mjs'

// A local presentation copy: media from this computer, the room's data from the live site.
const LOCAL = process.env.NEXT_PUBLIC_LOCAL_LOOP === '1'

const TYPES = { compliment: 'Compliment', wish: 'Wish for 2027', caption: 'Caption' }

/** Plays the playlist in order. `step` and `onItem` let a rehearsal page skip around and show what's on. */
export function Loop({ items, paused, step = 0, onItem, sound = false, control }) {
  const [i, setI] = useState(0)
  const item = items[i % items.length]
  const next = () => setI(x => (x + 1) % items.length)
  useEffect(() => { if (step) setI(x => (x + (step > 0 ? 1 : items.length - 1)) % items.length) }, [step]) // eslint-disable-line react-hooks/exhaustive-deps
  // Skipping by key: every press moves exactly one item, however fast they come.
  useEffect(() => { if (control) control.current = d => setI(x => ((x + d) % items.length + items.length) % items.length) })
  useBeforePaint(() => { onItem?.(item, i % items.length) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const video = useRef(null), frame = useRef(null)
  const left = useRef({ i: -1, ms: 0 })
  useEffect(() => { left.current = { i: -1, ms: 0 } }, [i]) // a card always starts with its full time
  useEffect(() => {
    if (item?.kind !== 'page') return
    // A pause freezes the card's clock: it resumes with the time it had left.
    if (left.current.i !== i) left.current = { i, ms: (item.seconds || 60) * 1000 }
    if (paused) return
    const began = Date.now()
    const id = setTimeout(next, left.current.ms)
    return () => { clearTimeout(id); left.current.ms = Math.max(0, left.current.ms - (Date.now() - began)) }
  }, [i, item?.kind, item?.seconds, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const v = video.current; if (!v) return; if (paused) v.pause(); else v.play().catch(() => {}) }, [paused, i])
  // Watchdog: the stage is never left empty. A video that has no picture, or a card that has drawn nothing,
  // four seconds after its turn began is skipped. A paused loop is left alone.
  useEffect(() => {
    if (paused || !item) return
    const id = setTimeout(() => {
      if (item.kind === 'video') { const v = video.current; if (!v || v.error || v.readyState < 2) next(); return }
      let drawn = true
      try { const d = frame.current?.contentDocument; drawn = Boolean(d?.body && (d.body.innerText.trim() || d.querySelector('svg, img, canvas'))) } catch {} // another site's page can't be read; trust it
      if (!drawn) next()
    }, 4000)
    return () => clearTimeout(id)
  }, [i, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!item) return null
  return item.kind === 'page'
    ? <iframe key={i} ref={frame} className="loop-item" src={item.url} title={item.title} allow="autoplay" sandbox="allow-scripts allow-same-origin" />
    : (
      // No captions: a Quick Cut plays as it was produced.
      <video key={i} ref={video} className="loop-item" src={item.url} autoPlay muted={!sound} playsInline onEnded={next} onError={next} onStalled={e => { const v = e.target; setTimeout(() => { if (video.current === v && !v.paused && v.readyState < 3) next() }, 4000) }} />
    )
}

function WallCard({ posts }) {
  const shown = useMemo(() => posts.filter(p => p.onScreen), [posts])
  const [i, setI] = useState(0)
  useEffect(() => { const id = setInterval(() => setI(x => x + 1), 9000); return () => clearInterval(id) }, [])
  if (!shown.length) return <div className="wallcard empty"><p>Post a compliment, a caption or a wish for 2027. It shows up here with your name.</p></div>
  const p = shown[i % shown.length]
  return (
    <div className="wallcard" key={p.id} style={{ '--team': TEAM[p.team]?.color }}>
      <p className="meta">{TYPES[p.type]}{p.to ? ` to ${p.to}` : ''} · {p.name}</p>
      <p className="msg">{p.message}</p>
    </div>
  )
}

export default function Screen() {
  const [token, setToken] = useState(null)
  useEffect(() => {
    const t = new URLSearchParams(location.hash.slice(1)).get('s')
    if (t) { try { sessionStorage.setItem('live-screen', t) } catch {} history.replaceState(null, '', '/screen') }
    let saved = t
    if (!saved) { try { saved = sessionStorage.getItem('live-screen') } catch {} }
    // The local copy remembers the host's screen link between runs.
    if (LOCAL) {
      try {
        if (saved) localStorage.setItem('live-screen', saved)
        else { saved = localStorage.getItem('live-screen'); if (saved) sessionStorage.setItem('live-screen', saved) }
      } catch {}
    }
    setToken(saved || '')
  }, [])
  // Local controls: Space or P pause, S sound, F full screen, arrows skip, L paste the host's screen link.
  const [sound, setSound] = useState(false)
  const skip = useRef(null)
  const [linking, setLinking] = useState(false)
  const [later, setLater] = useState(false)
  // Every shortcut answers with a brief note, so a key press is never a guess.
  const [flash, setFlash] = useState(null)
  const flashTimer = useRef(null), stepping = useRef(null), soundOn = useRef(false), held = useRef(false)
  const [hold, setHold] = useState(false)
  const say = text => { clearTimeout(flashTimer.current); setFlash({ text, id: Date.now() }); flashTimer.current = setTimeout(() => setFlash(null), 1650) }
  useEffect(() => {
    if (!LOCAL) return
    const key = e => {
      if (e.target.tagName === 'INPUT') return
      const k = e.key.toLowerCase()
      if (k === 's') { soundOn.current = !soundOn.current; setSound(soundOn.current); say(soundOn.current ? 'Sound on' : 'Sound off') }
      else if (k === 'f') { if (document.fullscreenElement) { document.exitFullscreen(); say('Window') } else { document.documentElement.requestFullscreen().catch(() => {}); say('Full screen') } }
      else if (k === 'arrowright') { if (e.repeat) return; e.preventDefault(); stepping.current = 'Next'; skip.current?.(1) }
      else if (k === 'arrowleft') { if (e.repeat) return; e.preventDefault(); stepping.current = 'Previous'; skip.current?.(-1) }
      else if (k === 'l') setLinking(x => !x)
      else if (k === ' ' || k === 'p') { e.preventDefault(); held.current = !held.current; setHold(held.current); say(held.current ? 'Paused' : 'Playing') }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const saveLink = text => {
    const t = (text.match(/[#&?]s=([^&\s]+)/) || [])[1]
    if (!t) return
    try { sessionStorage.setItem('live-screen', t); localStorage.setItem('live-screen', t) } catch {}
    setToken(t); setLinking(false); setLater(false)
  }
  const { state, status, now } = useLive({ screenToken: token || null, fast: 500, slow: 1500, enabled: Boolean(token) })
  const [kind, setKind] = useState(null)
  const [url, setUrl] = useState(null)
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 200); return () => clearInterval(id) }, [])
  if (token === null) return null
  if (!LOCAL && (status === 'signin' || token === '')) return <main className="screen gate"><p>Open this screen from the host link on a phone.</p></main>
  const active = state?.joust?.active
  const jousting = active && phaseAt(active, now()) !== 'done'
  const words = jousting ? joustWords(active, now()) : null
  const j = state?.joust
  // Videos play full bleed: no footer and no QR over them. A fresh wall post slides in for a few seconds instead.
  const full = kind === 'video' && !jousting
  const newest = (state?.wall || []).find(p => p.onScreen)
  const toast = newest && now() - newest.at < 24_000 ? newest : null
  const played = (j?.series?.o ?? 0) + (j?.series?.c ?? 0) > 0
  const joining = jousting && phaseAt(active, now()) === 'join'
  // One QR at a time: when the card or the joust shows its own code, the bar gives the address instead.
  const t = state?.tally?.tenure
  const nobody = !t || t.o + t.c + t.n === 0
  const ownQr = joining || (kind === 'page' && (OWN_QR.has(url) || (url === '/tally' && nobody)))
  const nextIn = j?.auto && j?.next ? Math.max(0, Math.round((j.next - now()) / 60_000)) : null
  return (
    <main className={`screen festive-screen${full ? ' full' : ''}`}>
      <Head><title>Napa Next · Holiday Gathering</title></Head>
      <Script src="/live/dop.js" strategy="afterInteractive" />
      <div className="stage">
        {(state || LOCAL) && <Loop items={LOCAL ? LOCAL_LOOP : state.loop || []} paused={Boolean(jousting) || hold} onItem={it => { setKind(it?.kind || null); setUrl(it?.url || null); if (stepping.current && it) { say(`${stepping.current}: ${it.title}`); stepping.current = null } }} sound={sound} control={skip} />}
        {full && toast && (
          <div className="toast" key={toast.id} style={{ '--team': TEAM[toast.team]?.color }}>
            <p className="meta">{TYPES[toast.type]}{toast.to ? ` to ${toast.to}` : ''} · {toast.name}</p>
            <p className="msg">{toast.message}</p>
          </div>
        )}
        {jousting && (
          <div className="joust-overlay">
            <div className="joust-head">
              {['o', 'c'].map(k => (
                <div key={k} className={`side ${k}`} style={{ '--team': TEAM[k].color }}>
                  <p className="name">{TEAM[k].name}</p>
                  <p className="stat">{active.score[k].players ? `${active.score[k].players} in · ${active.score[k].average} avg` : 'Needs riders'}</p>
                  <i style={{ '--fill': `${Math.min(100, active.score[k].average / 0.8)}%` }} />
                </div>
              ))}
              <div className="words"><p className="big">{words.big}</p><p className="small">{words.small}</p></div>
            </div>
            <JoustStage active={active} now={now} className="joust-canvas" />
            {joining && <div className="joust-scan"><JoinQr className="qr" label="Scan to play the joust" /><p>Scan to play</p></div>}
          </div>
        )}
      </div>
      {!full && <footer className="bar">
        <WallCard posts={state?.wall || []} />
        <div className="join">
          <div>
            <p className="url">{ownQr ? 'live.napanext.co/join' : 'Scan to check in'}</p>
            <p className="how">{ownQr ? 'Or type this on your phone to check in' : 'Phone camera · pick a name · you’re on the screen'}</p>
            {(played || (nextIn != null && !jousting)) && <p className="series">{played ? `OG’s ${j.series.o} · Class of 2026 ${j.series.c}` : ''}{played && nextIn != null && !jousting ? ' · ' : ''}{nextIn != null && !jousting ? `next joust in ${nextIn} min` : ''}</p>}
          </div>
          {!ownQr && <JoinQr className="qr" />}
        </div>
      </footer>}
      {status === 'offline' && <p className="offline">Reconnecting…</p>}
      {LOCAL && flash && <p className="keynote" key={flash.id} role="status"><i />{flash.text}</p>}
      {LOCAL && (linking || (!later && (token === '' || status === 'signin'))) && (
        <form className="locallink" onSubmit={e => { e.preventDefault(); saveLink(e.target.elements.link.value) }}>
          <label htmlFor="link">{status === 'signin' ? 'That screen link has expired. Paste a new one' : 'Paste the screen link from host controls'} to show check-ins and the joust</label>
          <small>Keys: Space pause · S sound · F full screen · arrows skip · L this box</small>
          <span><input id="link" name="link" autoComplete="off" placeholder="https://live.napanext.co/screen#s=…" /><button className="btn small">Connect</button><button type="button" className="btn small quiet" onClick={() => { setLater(true); setLinking(false) }}>Not now</button></span>
        </form>
      )}
    </main>
  )
}
