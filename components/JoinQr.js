import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

import { SCREEN_QR } from '../lib/door.mjs'

export const joinUrl = code => `https://live.napanext.co/join#c=${code}`

/** The join QR: the same check-in the printed flyer opens, or a host's rotating room code when `code` is given. */
export default function JoinQr({ code, className = 'qr', label = 'Scan to check in' }) {
  const [svg, setSvg] = useState('')
  const value = code ? joinUrl(code) : SCREEN_QR
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#16130F', light: '#F8F7F3' } })
      .then(setSvg).catch(() => setSvg(''))
  }, [value])
  if (!svg) return null
  return <span className={className} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />
}
