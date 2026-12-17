import Head from 'next/head'
import { useState } from 'react'

/** A shareable look at the AgTech screen cards: the live animations in clean 16:9 frames. */
const CARDS = [
  { src: '/agtech', name: 'AgTech opportunities', note: 'This card plays in the big-screen loop at the gathering, with open calls from the California AgTech Alliance.' },
  { src: '/agtech-2', name: 'AgTech in Napa', note: 'A second card later in the loop, with two Napa dates from the same listings.' },
]
export default function AgTechPreview() {
  const [run, setRun] = useState(0)
  return (
    <main className="showcase">
      <Head>
        <title>AgTech opportunities · screen card previews · Napa Next</title>
        <meta name="robots" content="noindex" />
      </Head>
      <header className="showcase-head">
        <span className="mark small" role="img" aria-label="Napa Next" />
        <p className="eyebrow">Napa Next · Holiday Gathering · December 17</p>
      </header>
      {CARDS.map(card => (
        <figure className="showcase-frame" key={card.src}>
          <div className="showcase-screen">
            <iframe key={run} src={card.src} title={`${card.name} screen card, animated`} />
          </div>
          <figcaption>
            <p><strong>{card.name}.</strong> {card.note}</p>
            <button className="btn small" onClick={() => setRun(n => n + 1)}>Replay</button>
          </figcaption>
        </figure>
      ))}
    </main>
  )
}
