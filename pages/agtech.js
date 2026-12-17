import Head from 'next/head'
import { useEffect, useRef } from 'react'

// Patrick's AgTech card (Dec 16), kept exactly as designed and brought to life for the screen loop:
// the field lines and a band of tall grass sway in the wind, a leaf or two drifts across, and the sections arrive in turn each time
// the card comes round. Everything holds still for reduced motion.
const GROUPS = [
  ['NAPA NEXT  /  HOLIDAY GATHERING', 'AgTech opportunities', 'From the California AgTech Alliance’s events & open calls'],
  ['COMPETITION', 'APPLY BY DEC. 31', 'Small Farm', 'Innovation Challenge', 'Ideas and tools that help small farms.', 'Community Alliance with Family Farmers'],
  ['NAPA WORKFORCE', 'STARTS JAN. 5', 'After-work English', 'for vineyard workers', 'Practical English for the workplace.', 'Napa Valley Farmworker Foundation'],
  ['Find details and more open calls', 'calagtechalliance.org/events-opportunities', 'QR code'],
]
const NS = 'http://www.w3.org/2000/svg'
// A five-lobed vine leaf: lobes from a cosine around the centre, a sinus where the stem joins, and a
// fine saw edge. Veins run from the base to each lobe tip.
const VINE = (() => {
  const pts = []
  for (let k = 0; k <= 180; k++) {
    const a = k / 180 * Math.PI * 2
    const sinus = 1 - 0.6 * Math.exp(-((a - Math.PI) ** 2) / 0.05)
    const r = 9 * (0.86 + 0.14 * Math.cos(5 * a)) * sinus
    pts.push(`${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r + 1.5).toFixed(2)}`)
  }
  const edge = 'M' + pts.join('L') + 'Z'
  const veins = [0, 72, -72, 144, -144].map(d => {
    const a = d * Math.PI / 180, r = 7.6
    return `M0 4L${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r + 1.5).toFixed(2)}`
  }).join('') + 'M0 4L0 11'
  return { edge, veins }
})()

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
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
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
      const leaves = Array.from({ length: 2 }, (_, i) => {
        const p = document.createElementNS(NS, 'g')
        const leaf = document.createElementNS(NS, 'path'), veins = document.createElementNS(NS, 'path')
        leaf.setAttribute('d', VINE.edge)
        leaf.setAttribute('fill', i ? '#678073' : '#f5ba76')
        veins.setAttribute('d', VINE.veins)
        veins.setAttribute('stroke', '#172822'); veins.setAttribute('stroke-width', '0.7'); veins.setAttribute('fill', 'none'); veins.setAttribute('stroke-linecap', 'round')
        p.append(leaf, veins)
        p.setAttribute('opacity', '0')
        layer.appendChild(p)
        return { p, x: -60 - i * 1150, y: 300 + i * 260, speed: 44 + i * 9, spin: i ? -24 : 28, size: 2.4 + i * 0.4, phase: i * 1.7 }
      })
      // Tall grass along the bottom edge, behind the words, bending with the same gusts.
      const meadow = document.createElementNS(NS, 'g')
      meadow.setAttribute('class', 'ag-grass')
      layer.parentNode.insertBefore(meadow, layer)
      const blades = Array.from({ length: 84 }, (_, i) => {
        const rand = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
        const el = document.createElementNS(NS, 'path')
        el.setAttribute('fill', ['#2b3f34', '#32453a', '#3f5a4b', '#4f6b5c'][Math.floor(rand(1) * 4)])
        el.setAttribute('opacity', (0.55 + rand(2) * 0.35).toFixed(2))
        meadow.appendChild(el)
        return { el, x: i * 23.2 + rand(3) * 16 - 8, h: 90 + rand(4) * 170 * (0.6 + 0.4 * Math.sin(i * 0.21) ** 2), w: 3 + rand(5) * 4, lean: rand(6) * 24 - 12, phase: rand(7) * 6 }
      })
      const drawGrass = (t, gust) => {
        for (const b of blades) {
          const bend = b.lean + (Math.sin(t * 1.1 + b.x * 0.004 + b.phase * 0.3) * 0.7 + 0.5) * 34 * gust * (b.h / 220)
          const base = 1084, tipX = b.x + bend, tipY = base - b.h + Math.abs(bend) * 0.25, midY = base - b.h * 0.55
          b.el.setAttribute('d', `M${(b.x - b.w).toFixed(1)} ${base}Q${(b.x - b.w * 0.4 + bend * 0.35).toFixed(1)} ${midY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}Q${(b.x + b.w * 0.4 + bend * 0.35).toFixed(1)} ${midY.toFixed(1)} ${(b.x + b.w).toFixed(1)} ${base}Z`)
        }
      }
      drawGrass(0, 0.7)
      if (still) return
      const tick = now => {
        if (stop) return
        frame = requestAnimationFrame(tick)
        if (now - last < 33) return // about 30 frames a second is plenty for a breeze
        last = now
        const t = now / 1000
        const gust = 0.6 + 0.4 * Math.sin(t * 0.23)
        drawGrass(t, gust)
        for (let i = 0; i < lines.length; i++) {
          const [x0, y0, x1, y1, x2, y2, x3, y3] = lines[i].n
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
