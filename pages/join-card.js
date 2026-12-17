import Head from 'next/head'
import Snow from '../components/Snow'
import JoinPrompt from '../components/JoinPrompt'

/** "Get on the screen": a loop card that is nothing but the join code and how to use it. */
export default function JoinCard() {
  return (
    <main className="tally joincard">
      <Head><title>Join in · Napa Next</title></Head>
      <Snow />
      <p className="eyebrow">Check in from your phone</p>
      <JoinPrompt />
    </main>
  )
}
