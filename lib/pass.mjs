// Signed passes for live.napanext.co. napanext.co issues a short "live-ticket" after it has checked the
// person's account or RSVP; this site swaps it for a 16-hour "live-pass" cookie. Web Crypto only, so the
// same code runs in API routes and tests.
const enc = new TextEncoder()
const b64 = bytes => Buffer.from(bytes).toString('base64url')
const unb64 = text => new Uint8Array(Buffer.from(text, 'base64url'))

async function key(secret) {
  if (!secret || secret.length < 32) throw Error('Live pass secret unavailable')
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function sign(payload, secret) {
  const body = b64(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(body)))
  return `${body}.${b64(sig)}`
}

/** The payload when the signature, audience and expiry all hold; otherwise null. Never throws on bad input. */
export async function verify(token, secret, aud, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 4096 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return null
  const [body, sig] = token.split('.')
  try {
    if (!await crypto.subtle.verify('HMAC', await key(secret), unb64(sig), enc.encode(body))) return null
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (p.aud !== aud || typeof p.exp !== 'number' || p.exp <= now || typeof p.sub !== 'string' || !/^(acct|rsvp):[0-9a-f-]{36}$/.test(p.sub)) return null
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 160) return null
    return { sub: p.sub, name: p.name.trim(), eh: typeof p.eh === 'string' ? p.eh : null, role: ['owner', 'admin'].includes(p.role) ? p.role : null, exp: p.exp }
  } catch { return null }
}

/** The key used to match someone to the Slack export without storing their address: HMAC of the email. */
export async function emailKey(email, secret) {
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), enc.encode('tenure:' + String(email).trim().toLowerCase())))
  return b64(sig).slice(0, 32)
}

export const PASS_COOKIE = 'live_pass'
export const PASS_HOURS = 16
export const secret = () => process.env.LIVE_TICKET_SECRET || ''

export function readCookie(req, name) {
  const header = req.headers?.cookie || ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

export async function passFrom(req, now = Date.now()) {
  return verify(readCookie(req, PASS_COOKIE), secret(), 'live-pass', now)
}
