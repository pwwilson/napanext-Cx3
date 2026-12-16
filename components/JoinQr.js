import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export const joinUrl = code => `https://live.napanext.co/join#c=${code}`

/** The rotating join QR. Light modules on a soft ivory tile so any phone camera reads it on a dark screen. */
export default function JoinQr({ code, className = 'qr', label = 'Scan to join the party' }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    if (!code) return
    QRCode.toString(joinUrl(code), { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#16130F', light: '#F8F7F3' } })
      .then(setSvg).catch(() => setSvg(''))
  }, [code])
  if (!svg) return null
  return <span className={className} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />
}
