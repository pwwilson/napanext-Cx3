import Head from 'next/head'
import { useEffect, useRef } from 'react'

// Patrick's AgTech card (Dec 16), kept exactly as designed and brought to life for the screen loop:
// the field lines and a stand of tall grass sway in the wind, a leaf or two tumbles across, and the
// sections arrive in turn each time the card comes round. Everything holds still for reduced motion.
const GROUPS = [
  ['NAPA NEXT  /  HOLIDAY GATHERING', 'AgTech opportunities', 'From the California AgTech Alliance’s events & open calls'],
  ['COMPETITION', 'APPLY BY DEC. 31', 'Small Farm', 'Innovation Challenge', 'Ideas and tools that help small farms.', 'Community Alliance with Family Farmers'],
  ['NAPA WORKFORCE', 'STARTS JAN. 5', 'After-work English', 'for vineyard workers', 'Practical English for the workplace.', 'Napa Valley Farmworker Foundation'],
  ['Find details and more open calls', 'calagtechalliance.org/events-opportunities', 'QR code'],
]
const NS = 'http://www.w3.org/2000/svg'
const el = (name, attrs = {}) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e }

// A leaf drawn tip-up: two halves in slightly different tones (the fold along the midrib), a stem,
// and side veins that sweep toward the tip.
const LEAF = {
  left: 'M0 13C-10.5 8.5 -11 -5 0 -19C-1.2 -8 -1 3 0 13Z',
  right: 'M0 13C9 8 10.5 -6 0 -19C1.4 -8 1.2 3 0 13Z',
  rib: 'M0.4 19C0.2 14 0 10 0 -17',
  veins: [9, 5, 1, -3, -7, -11].map((y, i) => { const r = 6.2 - i * 0.75; return `M0 ${y}q${-r * 0.55} ${-r * 0.25} ${-r} ${-r * 0.85}M0 ${y - 1}q${r * 0.5} ${-r * 0.25} ${r * 0.92} ${-r * 0.85}` }).join(''),
}
const LEAF_TONES = [
  { left: '#f5ba76', right: '#d99a55', vein: '#9c6a34' }, // late-autumn gold
  { left: '#8da695', right: '#678073', vein: '#3f5a4b' }, // sage
]

const BASE = 1090 // just below the frame, so no blade shows its foot
const STEPS = 9
const HOLD = 12200, OUT = 1800 // on screen, then building off: 14 seconds in all, matching the loop

export default function AgTech() {
  const host = useRef(null)
  useEffect(() => {
    let stop = false, frame = 0, last = 0
    const timers = []
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    fetch('/live/agtech-card.svg').then(r => r.text()).then(text => {
      if (stop || !host.current) return
      host.current.innerHTML = text
      const svg = host.current.querySelector('svg')
      svg.removeAttribute('width'); svg.removeAttribute('height')
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
      // Sections arrive in order; the rules draw across.
      // Animate a wrapper, never the element, so a drawn position (the QR's own transform) is kept.
      const animate = (node, cls, i) => {
        const g = el('g', { class: cls })
        node.parentNode.insertBefore(g, node); g.appendChild(node)
        g.style.setProperty('--i', i)
      }
      svg.querySelectorAll('path[aria-label]').forEach(node => {
        const g = GROUPS.findIndex(list => list.includes(node.getAttribute('aria-label')))
        if (g >= 0) animate(node, 'ag-in', g)
      })
      svg.querySelectorAll('rect').forEach((node, i) => {
        if (i === 0) return
        const tile = Number(node.getAttribute('width')) === Number(node.getAttribute('height'))
        animate(node, tile ? 'ag-in' : 'ag-rule', tile ? GROUPS.length - 1 : Math.max(0, i - 1))
      })
      // The field lines, as numbers we can move.
      const lines = [...svg.querySelectorAll('path:not([aria-label])')].map(node => {
        const n = node.getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number)
        return { el: node, n }
      }).filter(l => l.n.length === 8)
      const anchor = lines.length ? lines[lines.length - 1].el.nextSibling : svg.children[1]

      // ---- Tall grass: three depths of thin blades, behind the words. ----
      // Each blade fades into the ground, so the stand reads as depth rather than a hedge.
      const defs = el('defs')
      const DEPTHS = [
        { tone: '#2c4136', count: 70, tall: [200, 430], wide: [1.6, 2.8], flex: 0.75, opacity: 0.8 },
        { tone: '#3d5849', count: 58, tall: [170, 480], wide: [1.8, 3.2], flex: 1, opacity: 0.85 },
        { tone: '#587565', count: 34, tall: [150, 400], wide: [2, 3.6], flex: 1.2, opacity: 0.9 },
      ]
      DEPTHS.forEach((d, i) => {
        const g = el('linearGradient', { id: `ag-blade-${i}`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: BASE, x2: 0, y2: BASE - 420 })
        g.append(el('stop', { offset: 0, 'stop-color': '#172822' }), el('stop', { offset: 0.45, 'stop-color': d.tone }), el('stop', { offset: 1, 'stop-color': d.tone }))
        defs.append(g)
      })
      svg.insertBefore(defs, svg.firstChild)
      const meadow = el('g', { class: 'ag-grass' })
      svg.insertBefore(meadow, anchor)
      const blades = []
      DEPTHS.forEach((d, depth) => {
        const layer = el('g', { opacity: d.opacity })
        meadow.append(layer)
        for (let i = 0; i < d.count; i++) {
          const rand = k => { const v = Math.sin((i + 1) * 12.9898 + (depth + 1) * 37.719 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
          // Grass grows in clumps: blades gather around a few crowns, and a clump shares a lean.
          const clump = Math.floor(rand(1) * 26)
          const crown = (clump + 0.5) / 26 * 2000 - 40 + Math.sin(clump * 7.3 + depth) * 30
          const x = crown + (rand(2) - 0.5) * 120
          const h = d.tall[0] + (d.tall[1] - d.tall[0]) * rand(3) ** 1.7
          const blade = el('path', { fill: `url(#ag-blade-${depth})` })
          layer.append(blade)
          // Some of the tall blades carry a seed head, drawn as fine strokes.
          let head = null
          if (h > 300 && rand(8) < 0.45) { head = el('path', { fill: 'none', stroke: depth === 2 ? '#8da695' : d.tone, 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.9 }); layer.append(head) }
          blades.push({ blade, head, x, h, w: d.wide[0] + (d.wide[1] - d.wide[0]) * rand(4), lean: (rand(5) - 0.5) * 0.3 + Math.sin(clump * 3.1) * 0.12, droop: 0.15 + rand(6) * 0.5, flex: d.flex * (0.7 + rand(7) * 0.6) * (h / 330), phase: rand(9) * 6.28 })
        }
      })
      // A blade is a springy rod: its angle grows from root to tip, so it arcs instead of hinging,
      // and it keeps its length as it bends. Gusts travel across the stand as a wave.
      const drawGrass = (t, gust) => {
        for (const b of blades) {
          const wave = Math.sin(t * 1.25 - b.x * 0.0042) * 0.55 + Math.sin(t * 0.47 - b.x * 0.0017 + 1.3) * 0.45
          const wind = (0.16 + (wave * 0.5 + 0.5) * 0.5 * gust) * b.flex
          const flutter = Math.sin(t * 3.4 + b.phase) * 0.035 * b.flex
          let x = b.x, y = BASE
          const L = [], R = [], C = []
          for (let k = 0; k <= STEPS; k++) {
            const s = k / STEPS
            const a = b.lean + (b.droop + wind) * s ** 1.6 + flutter * s * s
            if (k) { x += Math.sin(a) * b.h / STEPS; y -= Math.cos(a) * b.h / STEPS }
            const half = b.w * (1 - s) ** 0.7
            const nx = Math.cos(a) * half, ny = Math.sin(a) * half
            L.push(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`); R.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); C.push([x, y, a])
          }
          b.blade.setAttribute('d', `M${L.join('L')}L${R.reverse().join('L')}Z`)
          if (b.head) {
            let d = ''
            for (let k = STEPS - 2; k <= STEPS; k++) for (const f of [0, 0.5]) {
              const [cx, cy, a] = C[k], [px, py] = C[k - 1]
              const hx = px + (cx - px) * (f + 0.5), hy = py + (cy - py) * (f + 0.5)
              const side = (k * 2 + f * 2) % 2 ? 1 : -1, len = 9 - (k - (STEPS - 2)) * 2
              d += `M${hx.toFixed(1)} ${hy.toFixed(1)}l${(Math.sin(a + side * 0.5) * len).toFixed(1)} ${(-Math.cos(a + side * 0.5) * len).toFixed(1)}`
            }
            b.head.setAttribute('d', d)
          }
        }
      }

      // ---- A leaf or two on the wind, tumbling as it goes. ----
      const drift = el('g', { class: 'ag-leaves' })
      svg.insertBefore(drift, anchor)
      const leaves = LEAF_TONES.map((tone, i) => {
        const g = el('g', { opacity: 0 })
        g.append(el('path', { d: LEAF.left, fill: tone.left }), el('path', { d: LEAF.right, fill: tone.right }),
          el('path', { d: LEAF.veins, fill: 'none', stroke: tone.vein, 'stroke-width': 0.45, 'stroke-linecap': 'round', opacity: 0.8 }),
          el('path', { d: LEAF.rib, fill: 'none', stroke: tone.vein, 'stroke-width': 0.8, 'stroke-linecap': 'round' }))
        drift.append(g)
        return { g, start: -200 - i * 1300, y: 250 + i * 330, speed: 120 + i * 26, size: 2.3 - i * 0.35, phase: i * 2.4 }
      })
      const drawLeaves = (t, gust) => {
        for (const l of leaves) {
          const travel = t * l.speed * (0.8 + 0.2 * gust)
          const x = ((l.start + travel) % 2700 + 2700) % 2700 - 300
          // Falls in swoops: slides one way, stalls, slides back, sinking a little each time.
          const swoop = t * 1.15 + l.phase
          const y = l.y + Math.sin(swoop) * 46 + Math.sin(swoop * 0.37) * 60 + x * 0.05
          const tilt = 70 + Math.cos(swoop) * 42 + Math.sin(swoop * 0.5) * 18
          const flip = Math.cos(swoop * 1.6) // turns edge-on as it tumbles
          const fade = Math.min(1, Math.max(0, Math.min(x + 200, 2100 - x) / 260))
          l.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${(l.size * (0.25 + 0.75 * Math.abs(flip))).toFixed(2)} ${l.size})`)
          l.g.setAttribute('opacity', (0.78 * fade).toFixed(2))
        }
      }

      drawGrass(0, 0.7)
      if (still) return
      // The loop shows this card for 14 seconds. Build off just before that, then build on again
      // (the loop has moved on by then; a standalone preview simply keeps cycling).
      const cycle = () => {
        if (stop || !host.current) return
        host.current.classList.add('ag-out')
        timers.push(setTimeout(() => {
          if (stop || !host.current) return
          host.current.classList.add('ag-reset'); host.current.classList.remove('ag-out')
          void host.current.getBoundingClientRect() // restart the entrance
          host.current.classList.remove('ag-reset')
          timers.push(setTimeout(cycle, HOLD))
        }, OUT))
      }
      timers.push(setTimeout(cycle, HOLD))
      const tick = now => {
        if (stop) return
        frame = requestAnimationFrame(tick)
        if (now - last < 33) return // about 30 frames a second is plenty for a breeze
        last = now
        const t = now / 1000
        const gust = 0.55 + 0.45 * Math.sin(t * 0.23) * Math.sin(t * 0.071 + 1)
        drawGrass(t, gust)
        drawLeaves(t, gust)
        for (let i = 0; i < lines.length; i++) {
          const [x0, y0, x1, y1, x2, y2, x3, y3] = lines[i].n
          const w = k => Math.sin(t * 0.9 - i * 0.35 + k * 1.1) * 9 * gust
          lines[i].el.setAttribute('d', `M${x0} ${(y0 + w(0) * 0.3).toFixed(1)} C${x1} ${(y1 + w(1)).toFixed(1)} ${x2} ${(y2 + w(2)).toFixed(1)} ${x3} ${(y3 + w(3) * 0.6).toFixed(1)}`)
        }
      }
      frame = requestAnimationFrame(tick)
    }).catch(() => {})
    return () => { stop = true; cancelAnimationFrame(frame); timers.forEach(clearTimeout) }
  }, [])
  return (
    <main className="agtech-card">
      <Head><title>AgTech opportunities · Napa Next</title></Head>
      <div ref={host} className="agtech-svg" />
    </main>
  )
}
