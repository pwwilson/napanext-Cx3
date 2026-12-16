/** Gentle snowfall: decorative, behind everything, and still for reduced motion. */
export default function Snow() {
  return <div className="snow" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${7 + (i % 6)}s`, '--delay': `${-(i * 1.3) % 9}s`, '--s': `${4 + (i % 4) * 2}px` }} />)}</div>
}
