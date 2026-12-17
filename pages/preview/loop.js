import Head from 'next/head'
import { useEffect, useState } from 'react'
import { Loop } from '../screen'
import { DEFAULT_LOOP } from '../../lib/loop.mjs'

/** A rehearsal of the screen loop: the default playlist, full window, with skip controls. No sign-in, no live data. */
export default function LoopRehearsal() {
  const [step, setStep] = useState(0)
  const [now, setNow] = useState({ item: DEFAULT_LOOP[0], index: 0 })
  const go = d => setStep(s => (Math.abs(s) + 1) * d)
  useEffect(() => {
    const key = e => { if (e.key === 'ArrowRight' || e.key === ' ') go(1); if (e.key === 'ArrowLeft') go(-1) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <main className="rehearsal">
      <Head><title>Loop rehearsal · Napa Next</title><meta name="robots" content="noindex" /></Head>
      <div className="stage"><Loop items={DEFAULT_LOOP} paused={false} step={step} onItem={(item, index) => setNow({ item, index })} /></div>
      <footer className="rehearsal-bar">
        <p><strong>{now.index + 1} of {DEFAULT_LOOP.length} · {now.item?.title}</strong><span> Rehearsal of the default loop. The joust, the wall and live numbers only run on the venue screen.</span></p>
        <div className="actions"><button className="btn small" onClick={() => go(-1)}>Back</button><button className="btn small" onClick={() => go(1)}>Next</button></div>
      </footer>
    </main>
  )
}
