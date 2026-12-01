import { useRouter } from 'next/router'

const action = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 10, background: '#E8627A', color: '#14161C', fontWeight: 700, textDecoration: 'none' }
const link = { color: 'inherit', display: 'inline-flex', alignItems: 'center', minHeight: 48 }

export default function Denied() {
  const retry = useRouter().query.retry === '1'
  return (
    <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ maxWidth: 420, textAlign: 'center' }}>
        <img src="/logo.svg" alt="Napa Next" style={{ width: 72, height: 'auto', marginBottom: 20 }} />
        <h1 style={{ fontSize: 30, lineHeight: 1.15, margin: '0 0 12px', textWrap: 'balance' }}>{retry ? 'Sign-in is taking a break' : 'Members only, for now'}</h1>
        <p style={{ fontSize: 17, lineHeight: 1.5, margin: '0 0 24px' }}>
          {retry
            ? 'We couldn’t check your account. Try again in a moment.'
            : 'Use your Napa Next account to get in. Once you’re signed in, come back to live.napanext.co.'}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'center' }}>
          {retry ? <a href="/" style={action}>Try again</a> : <a href="https://napanext.co/account?modal=login&next=%2Faccount" style={action}>Sign in</a>}
          {retry ? <a href="https://napanext.co" style={link}>Napa Next home</a> : <a href="/" style={link}>I’m signed in</a>}
        </div>
      </div>
    </main>
  )
}
