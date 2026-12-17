import Head from 'next/head'
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import Snow from '../components/Snow'

// Loop card approved by Patrick on Dec 16: open calls from the California AgTech Alliance's Events & Open Calls.
const MORE = 'https://calagtechalliance.org/events-opportunities'
const ITEMS = [
  { when: 'Apply by Dec. 31', title: 'Small Farm Innovation Challenge', what: 'Ideas and tools that help small farms', who: 'Community Alliance with Family Farmers' },
  { when: 'Starts Jan. 5', title: 'After-work English for vineyard workers', what: 'Practical English for the workplace', who: 'Napa Valley Farmworker Foundation' },
]

/** A static page for the screen loop: readable from across a room, with one QR for the details. */
export default function AgTech() {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toString(MORE, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#16130F', light: '#F8F7F3' } }).then(setQr).catch(() => {})
  }, [])
  return (
    <main className="agtech">
      <Head><title>AgTech opportunities · Napa Next</title></Head>
      <Snow count={18} />
      <header>
        <p className="eyebrow">Napa Next · Holiday Gathering</p>
        <h1>AgTech opportunities</h1>
        <p className="source">From the California AgTech Alliance’s Events &amp; Open Calls</p>
      </header>
      <div className="ag-items">
        {ITEMS.map(i => (
          <section key={i.title} className="ag-item">
            <p className="ag-when">{i.when}</p>
            <h2>{i.title}</h2>
            <p className="ag-what">{i.what}</p>
            <p className="ag-who">{i.who}</p>
          </section>
        ))}
      </div>
      <footer className="ag-more">
        <div><p className="ag-cta">Find details and more open calls</p><p className="ag-url">calagtechalliance.org/events-opportunities</p></div>
        {qr && <span className="ag-qr" role="img" aria-label="QR code for the AgTech Alliance open calls" dangerouslySetInnerHTML={{ __html: qr }} />}
      </footer>
    </main>
  )
}
