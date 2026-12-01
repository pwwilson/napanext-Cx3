import test from 'node:test'
import assert from 'node:assert/strict'
import { readMember, refuseEntries } from '../lib/member-session.mjs'

const reply = (status, body) => async () => ({ status, ok: status < 400, json: async () => body })
const member = reply(200, { authenticated: true, access: 'slack_member' })
const req = (method, headers = {}, cookie = 'a.b') => ({ method, headers, cookies: { nnn_member: cookie } })

test('only a current Slack member gets in', async () => {
  assert.equal(await readMember('a.b', member), 'member')
  assert.equal(await readMember('a.b', reply(200, { authenticated: true, access: 'account' })), 'anonymous')
  assert.equal(await readMember('a.b', reply(401, {})), 'anonymous')
})
test('missing and malformed cookies never reach the sign-in service', async () => {
  const never = async () => { throw Error('called') }
  for (const cookie of [undefined, '', 'granted', 'a.b; x=y', 'a.'.repeat(9000)]) assert.equal(await readMember(cookie, never), 'anonymous')
})
test('an outage never opens the app', async () => {
  assert.equal(await readMember('a.b', reply(503, {})), 'unavailable')
  assert.equal(await readMember('a.b', async () => { throw Error('down') }), 'unavailable')
  assert.equal((await refuseEntries(req('GET'), reply(503, {}))).status, 503)
})
test('reading and posting both need a member, and posts must come from this site', async () => {
  assert.equal((await refuseEntries(req('GET', {}, ''), member)).status, 401)
  assert.equal((await refuseEntries(req('POST', {}, ''), member)).status, 401)
  assert.equal(await refuseEntries(req('GET'), member), null)
  assert.equal((await refuseEntries(req('POST', { host: 'live.napanext.co' }), member)).status, 403)
  assert.equal((await refuseEntries(req('POST', { host: 'live.napanext.co', origin: 'https://news.napanext.co' }), member)).status, 403)
  assert.equal(await refuseEntries(req('POST', { host: 'live.napanext.co', origin: 'https://live.napanext.co' }), member), null)
})
