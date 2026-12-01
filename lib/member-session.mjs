const SESSION_URL = 'https://auth.napanext.co/auth/session'
const COOKIE = 'nnn_member'

// 'member' is the only result that opens anything. A signed-in account that is not a
// current Napa Next Slack member is 'anonymous' here, and an outage never grants access.
export async function readMember(cookie, fetchImpl = fetch) {
  if (!cookie || cookie.length > 16384 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(cookie)) return 'anonymous'
  try {
    const response = await fetchImpl(SESSION_URL, {
      headers: { Cookie: `${COOKIE}=${cookie}`, Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    })
    if (response.status === 401) return 'anonymous'
    if (!response.ok) return 'unavailable'
    const body = await response.json()
    return body?.authenticated === true && body.access === 'slack_member' ? 'member' : 'anonymous'
  } catch {
    return 'unavailable'
  }
}

// Returns null when the request may continue, otherwise the refusal to send.
export async function refuseEntries(req, fetchImpl = fetch) {
  const member = await readMember(req.cookies?.[COOKIE], fetchImpl)
  if (member === 'unavailable') return { status: 503, error: 'Sign-in is unavailable. Try again in a moment.' }
  if (member !== 'member') return { status: 401, error: 'Sign in to Napa Next to continue.' }
  if (req.method === 'POST') {
    let sameSite = false
    try { sameSite = new URL(req.headers.origin).host === req.headers.host } catch {}
    if (!sameSite) return { status: 403, error: 'Post from the event page.' }
  }
  return null
}
