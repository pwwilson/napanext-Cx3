// Snowfall with generated flakes: six-fold symmetric, each arm grown from its own seed, so no two match.
// Deterministic, so the server and the browser draw the same flakes. Decorative and still for reduced motion.

function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = n => Math.round(n * 100) / 100

/** One arm pointing up from the centre: a spine with mirrored branches, sometimes a plate or a fork at the tip. */
function arm(rand) {
  const R = 10
  const d = [`M0 0V${-R}`]
  const branches = 2 + Math.floor(rand() * 3)
  for (let i = 0; i < branches; i++) {
    const at = R * (0.28 + rand() * 0.6)
    const len = R * (0.14 + rand() * 0.34) * (1 - at / R * 0.45)
    const angle = (32 + rand() * 30) * Math.PI / 180
    const x = Math.sin(angle) * len, y = -at - Math.cos(angle) * len
    d.push(`M0 ${f(-at)}L${f(x)} ${f(y)}M0 ${f(-at)}L${f(-x)} ${f(y)}`)
    if (rand() < 0.35) {
      // A small twig on each branch.
      const mx = x * 0.55, my = -at + (y + at) * 0.55, t = len * 0.35
      d.push(`M${f(mx)} ${f(my)}l${f(t * 0.2)} ${f(-t)}M${f(-mx)} ${f(my)}l${f(-t * 0.2)} ${f(-t)}`)
    }
  }
  const tip = rand()
  if (tip < 0.3) d.push(`M${f(-1.4)} ${f(-R + 1.6)}L0 ${-R}L${f(1.4)} ${f(-R + 1.6)}`)
  else if (tip < 0.5) d.push(`M${f(-1.1)} ${-R + 1}h${f(2.2)}`)
  return d.join('')
}

export function flake(seed) {
  const rand = seeded(seed * 2654435761)
  const path = arm(rand)
  const hub = rand() < 0.4 ? 1 + rand() * 1.6 : 0
  return { path, hub }
}

function Flake({ seed }) {
  const { path, hub } = flake(seed)
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map(r => <path key={r} d={path} transform={`rotate(${r})`} />)}
        {hub > 0 && <polygon points={[0, 60, 120, 180, 240, 300].map(a => `${f(Math.sin(a * Math.PI / 180) * hub)},${f(-Math.cos(a * Math.PI / 180) * hub)}`).join(' ')} />}
      </g>
    </svg>
  )
}

export default function Snow({ count = 26 }) {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const r = seeded(i + 1)
        const size = 9 + Math.floor(r() * 4) * 4
        return (
          <i key={i} style={{ '--x': `${f(r() * 100)}%`, '--d': `${f(9 + r() * 9)}s`, '--delay': `${f(-r() * 18)}s`, '--s': `${size}px`, '--spin': `${r() < 0.5 ? -1 : 1}`, '--drift': `${f(r() * 4 - 2)}vw` }}>
            <Flake seed={i + 1} />
          </i>
        )
      })}
    </div>
  )
}
