import Head from 'next/head'
import { useEffect, useRef } from 'react'

// Patrick's AgTech card (Dec 16), kept exactly as designed and brought to life for the screen loop:
// the field lines sway in the wind, a few leaves drift across, and the sections arrive in turn each time
// the card comes round. Everything holds still for reduced motion.
const GROUPS = [
  ['NAPA NEXT  /  HOLIDAY GATHERING', 'AgTech opportunities', 'From the California AgTech Alliance’s events & open calls'],
  ['COMPETITION', 'APPLY BY DEC. 31', 'Small Farm', 'Innovation Challenge', 'Ideas and tools that help small farms.', 'Community Alliance with Family Farmers'],
  ['NAPA WORKFORCE', 'STARTS JAN. 5', 'After-work English', 'for vineyard workers', 'Practical English for the workplace.', 'Napa Valley Farmworker Foundation'],
  ['Find details and more open calls', 'calagtechalliance.org/events-opportunities', 'QR code'],
]
const NS = 'http://www.w3.org/2000/svg'
const LEAF = 'M0 -9C6 -6 7 3 0 9C-7 3 -6 -6 0 -9ZM0 -9V9'

export default function AgTech() {
  const host = useRef(null)
  useEffect(() => {
    let stop = false, frame = 0, last = 0
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    fetch('/live/agtech-card.svg').then(r => r.text()).then(text => {
      if (stop || !host.current) return
      host.current.innerHTML = text
      const svg = host.current.querySelector('svg')
      svg.removeAttribute('width'); svg.removeAttribute('height')
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice')
      // Sections arrive in order; the rules draw across.
      // Animate a wrapper, never the element, so a drawn position (the QR's own transform) is kept.
      const animate = (el, cls, i) => {
        const g = document.createElementNS(NS, 'g')
        el.parentNode.insertBefore(g, el); g.appendChild(el)
        g.setAttribute('class', cls); g.style.setProperty('--i', i)
      }
      svg.querySelectorAll('path[aria-label]').forEach(el => {
        const g = GROUPS.findIndex(list => list.includes(el.getAttribute('aria-label')))
        if (g >= 0) animate(el, 'ag-in', g)
      })
      svg.querySelectorAll('rect').forEach((el, i) => {
        if (i === 0) return
        const tile = Number(el.getAttribute('width')) === Number(el.getAttribute('height'))
        animate(el, tile ? 'ag-in' : 'ag-rule', tile ? GROUPS.length - 1 : Math.max(0, i - 1))
      })
      // The field lines, as numbers we can move.
      const lines = [...svg.querySelectorAll('path:not([aria-label])')].map(el => {
        const n = el.getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number)
        return { el, n }
      }).filter(l => l.n.length === 8)
      // A few leaves on the wind, behind the words.
      const layer = document.createElementNS(NS, 'g')
      layer.setAttribute('class', 'ag-leaves')
      svg.insertBefore(layer, lines.length ? lines[lines.length - 1].el.nextSibling : svg.children[1])
      const leaves = Array.from({ length: 9 }, (_, i) => {
        const p = document.createElementNS(NS, 'path')
        p.setAttribute('d', LEAF)
        p.setAttribute('fill', i % 3 ? '#678073' : '#f5ba76')
        p.setAttribute('stroke', '#172822'); p.setAttribute('stroke-width', '1')
        p.setAttribute('opacity', '0')
        layer.appendChild(p)
        return { p, x: -60 - i * 260, y: 120 + (i * 137) % 760, speed: 38 + (i * 13) % 26, spin: (i % 2 ? 1 : -1) * (20 + i * 3), size: 2 + (i % 4) * 0.5, phase: i * 1.7 }
      })
      if (still) return
      const tick = now => {
        if (stop) return
        frame = requestAnimationFrame(tick)
        if (now - last < 33) return // about 30 frames a second is plenty for a breeze
        last = now
        const t = now / 1000
        for (let i = 0; i < lines.length; i++) {
          const [x0, y0, x1, y1, x2, y2, x3, y3] = lines[i].n
          const gust = 0.6 + 0.4 * Math.sin(t * 0.23)
          const w = k => Math.sin(t * 0.9 - i * 0.35 + k * 1.1) * 9 * gust
          lines[i].el.setAttribute('d', `M${x0} ${(y0 + w(0) * 0.3).toFixed(1)} C${x1} ${(y1 + w(1)).toFixed(1)} ${x2} ${(y2 + w(2)).toFixed(1)} ${x3} ${(y3 + w(3) * 0.6).toFixed(1)}`)
        }
        for (const l of leaves) {
          const x = ((l.x + t * l.speed * 3) % 2300) - 120
          const y = l.y + Math.sin(t * 0.8 + l.phase) * 34 + x * 0.06
          const fade = Math.min(1, Math.max(0, Math.min(x + 120, 2060 - x) / 260))
          l.p.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((t * l.spin) % 360).toFixed(1)}) scale(${l.size})`)
          l.p.setAttribute('opacity', (0.38 * fade).toFixed(2))
        }
      }
      frame = requestAnimationFrame(tick)
    }).catch(() => {})
    return () => { stop = true; cancelAnimationFrame(frame) }
  }, [])
  return (
    <main className="agtech-card">
      <Head><title>AgTech opportunities · Napa Next</title></Head>
      <div ref={host} className="agtech-svg" />
    </main>
  )
}
