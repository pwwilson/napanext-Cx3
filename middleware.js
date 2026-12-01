import { NextResponse } from 'next/server'
import { readMember } from './lib/member-session.mjs'

// Pages are members only. /api/entries makes the same check in its own handler.
export async function middleware(req) {
  const member = await readMember(req.cookies.get('nnn_member')?.value)
  if (member === 'member') {
    const res = NextResponse.next()
    res.headers.set('Cache-Control', 'private, no-store')
    return res
  }
  const url = req.nextUrl.clone()
  url.pathname = '/denied'
  url.search = member === 'unavailable' ? '?retry=1' : ''
  const res = NextResponse.redirect(url)
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}

export const config = { matcher: ['/', '/feed', '/display', '/compliments', '/confessions', '/captions', '/((?!api/|_next/|_vercel/|denied$|[^/]+\\.(?:png|jpg|jpeg|svg|ico|mp4)$).*)'] }
