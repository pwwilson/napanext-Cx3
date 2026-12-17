import Head from 'next/head'
import Snow from '../components/Snow'
import JoinPrompt from '../components/JoinPrompt'
import { useScreenState } from '../components/useScreenState'

/** "Get on the screen": a loop card that is nothing but the join code and how to use it. */
export default function JoinCard() {
  const state = useScreenState(20000)
  return (
    <main className="tally joincard">
      <Head><title>Join in · Napa Next</title></Head>
      <Snow />
      <p className="eyebrow">Join in from your phone</p>
      <JoinPrompt code={state?.join} />
    </main>
  )
}
