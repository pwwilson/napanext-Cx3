import Head from 'next/head'
import { useEffect, useState } from 'react'

/** napanext.co sends people here with a short ticket in the fragment, which never reaches a server log. */
export default function Enter() {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const ticket = new URLSearchParams(location.hash.slice(1)).get('t')
    history.replaceState(null, '', '/enter')
    if (!ticket) { setFailed(true); return }
    fetch('/api/enter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket }) })
      .then(r => { if (r.ok) location.replace('/'); else setFailed(true) })
      .catch(() => setFailed(true))
  }, [])
  return (
    <main className="phone landing">
      <Head><title>Live · Napa Next</title></Head>
      <span className="mark" role="img" aria-label="Napa Next" />
      {failed ? <>
        <h1>That link has expired</h1>
        <p className="lede">Links from napanext.co last a few minutes. Get a fresh one.</p>
        <div className="actions"><a className="btn primary" href="https://napanext.co/live/enter">Get in</a><a className="btn" href="/">Back</a></div>
      </> : <p className="lede" role="status">Letting you in…</p>}
    </main>
  )
}
