import Head from 'next/head'
import { useEffect, useRef } from 'react'
import JoinQr from '../components/JoinQr'

// A thank-you to the wine sponsors of the January evening at the Napa Valley Car Club, whose wine is
// poured again tonight. Their own marks, each on a plate that suits it; the photo is the one from that
// night's deck. Builds on plate by plate and builds off before the loop moves on, like the AgTech cards.
const DIR = '/live/sponsors'
const SPONSORS = [
  { name: 'Opal Moon Crush', file: 'opal-moon-crush.png', dark: true },
  { name: 'Atlas Vineyard Management', file: 'atlas-vineyard-management.png' },
  { name: 'Gaderian Wines', file: 'gaderian-wines.png' },
  { name: 'Strategic Piece', file: 'strategic-piece.png', dark: true },
  { name: 'Paper Planes Wine Company', file: 'paper-planes.png' },
  { name: 'Belong Wine Co.', file: 'belong-wine-co.png' },
]
const HOLD = 14200, OUT = 1800 // on screen, then building off: 16 seconds in all, matching the loop

export default function Sponsors() {
  const host = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let stop = false
    const timers = []
    const cycle = () => {
      if (stop || !host.current) return
      host.current.classList.add('sp-out')
      timers.push(setTimeout(() => {
        if (stop || !host.current) return
        host.current.classList.add('sp-reset'); host.current.classList.remove('sp-out')
        void host.current.getBoundingClientRect() // restart the entrance
        host.current.classList.remove('sp-reset')
        timers.push(setTimeout(cycle, HOLD))
      }, OUT))
    }
    timers.push(setTimeout(cycle, HOLD))
    return () => { stop = true; timers.forEach(clearTimeout) }
  }, [])
  return (
    <main className="sponsors" ref={host}>
      <Head><title>Thank you to our wine sponsors · Napa Next</title></Head>
      <div className="sp-photo" style={{ backgroundImage: `url(${DIR}/napa-riverfront.jpg)` }} role="img" aria-label="Downtown Napa’s riverfront at dusk" />
      <div className="sp-shade" />
      <header className="sp-in" style={{ '--i': 0 }}>
        <p className="sp-eyebrow"><i />Napa Next  /  Holiday Gathering</p>
        <h1><span>Special thank you to</span> Our wine sponsors</h1>
      </header>
      <ul className="sp-grid">
        {SPONSORS.map((s, i) => (
          <li key={s.name} className={`sp-in sp-plate${s.dark ? ' dark' : ''}`} style={{ '--i': i + 2 }}>
            <img src={`${DIR}/${s.file}`} alt={s.name} />
          </li>
        ))}
      </ul>
      <footer className="sp-in sp-foot" style={{ '--i': 9 }}>
        <div>
          <p className="sp-touch">Let’s keep in touch</p>
          <p className="sp-mail">hello@napanext.co</p>
        </div>
        <div className="sp-scan">
          <p>Scan to check in<br />and joust</p>
          <JoinQr className="qr sp-qr" />
        </div>
      </footer>
    </main>
  )
}
