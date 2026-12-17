import Head from 'next/head'
import { useState } from 'react'

/** A shareable look at the AgTech screen card: the live animation in a clean 16:9 frame. */
export default function AgTechPreview() {
  const [run, setRun] = useState(0)
  return (
    <main className="showcase">
      <Head>
        <title>AgTech opportunities · screen card preview · Napa Next</title>
        <meta name="robots" content="noindex" />
      </Head>
      <header className="showcase-head">
        <span className="mark small" role="img" aria-label="Napa Next" />
        <p className="eyebrow">Napa Next · Holiday Gathering · December 17</p>
      </header>
      <figure className="showcase-frame">
        <div className="showcase-screen">
          <iframe key={run} src="/agtech" title="AgTech opportunities screen card, animated" />
        </div>
        <figcaption>
          <p><strong>AgTech opportunities.</strong> This card plays in the big-screen loop at the gathering, with open calls from the California AgTech Alliance.</p>
          <button className="btn small" onClick={() => setRun(n => n + 1)}>Replay</button>
        </figcaption>
      </figure>
    </main>
  )
}
