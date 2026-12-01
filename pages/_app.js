import '../styles/globals.css'
import Header from '../components/Header'
import { useRouter } from 'next/router'
import { Analytics } from '@vercel/analytics/next'

export default function App({ Component, pageProps }) {
  const router = useRouter()
  const showHeader = !['/feed', '/denied'].includes(router?.pathname)

  return (
    <>
      {showHeader && <Header />}
      <Component {...pageProps} />
      <Analytics />
    </>
  )
}
