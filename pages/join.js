import Head from 'next/head'
import { useEffect, useState } from 'react'
import Snow from '../components/Snow'

const TENURE = [
  { id: 'o', label: 'Before 2026', note: 'You’re an OG' },
  { id: 'c', label: 'In 2026', note: 'You’re Class of 2026' },
  { id: 'n', label: 'Not yet!', note: 'We’ll save you a seat' },
]
const ERR = {
  code: 'That code has gone stale. Scan the QR on the flyer instead.',
  closed: 'The room opens on event nights. See you at the next one.',
  name: 'Tell us your name, even a funny one.',
  vulgar: 'Keep it party-friendly. Try another name.',
  tenure: 'Pick when you joined the Napa Next Slack.',
  unavailable: 'Couldn’t reach the party. Try again.',
}

/** Scan the flyer, say your name, say when you joined Slack, and you're in. No account. */
export default function Join() {
  const [code, setCode] = useState(null)
  const [name, setName] = useState('')
  const [tenure, setTenure] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const c = new URLSearchParams(location.hash.slice(1)).get('c')
    history.replaceState(null, '', '/join')
    setCode(c || '')
  }, [])
  const submit = async e => {
    e.preventDefault()
    if (!tenure) { setError(ERR.tenure); return }
    setBusy(true); setError('')
    try {
      const r = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, name, tenure }) })
      if (r.ok) { location.replace('/'); return }
      const b = await r.json().catch(() => ({}))
      setError(ERR[b.error] || ERR.unavailable)
    } catch { setError(ERR.unavailable) }
    setBusy(false)
  }
  if (code === null) return null
  return (
    <main className="phone festive join-page">
      <Head><title>Join the party · Napa Next</title></Head>
      <Snow />
      <header className="festive-head">
        <span className="mark" role="img" aria-label="Napa Next" />
        <p className="eyebrow">Holiday Gathering · live</p>
        <h1>Check in and join the fun.</h1>
        <p className="lede">Post to the big screen and joust for your team.</p>
      </header>
      {(
        <form className="card join-form" onSubmit={submit}>
          <label>Your name
            <input type="text" value={name} maxLength={40} autoComplete="nickname" autoCapitalize="words" enterKeyHint="next"
              onChange={e => setName(e.target.value)} placeholder="Real or ridiculous" required />
          </label>
          <fieldset className="tenure">
            <legend>When did you join the Napa Next Slack?</legend>
            {TENURE.map(t => (
              <label key={t.id} className={`choice${tenure === t.id ? ' on' : ''}`}>
                <input type="radio" name="tenure" value={t.id} checked={tenure === t.id} onChange={() => setTenure(t.id)} />
                <span className="choice-label">{t.label}</span>
                <span className="choice-note">{t.note}</span>
              </label>
            ))}
          </fieldset>
          {error && <p className="alert" role="alert">{error}</p>}
          <div className="row"><p className="note">Your name shows with your posts.</p><button className="btn primary" disabled={busy}>Let me in</button></div>
        </form>
      )}
      <p className="note">Not in the Napa Next Slack yet? <a href="https://join.napanext.co">Click here to join</a>.</p>
    </main>
  )
}
