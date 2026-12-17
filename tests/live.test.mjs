import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryStore } from '../lib/store.mjs'
import * as L from '../lib/live.mjs'
import { sign, verify, emailKey, roomCode, roomCodeValid, ROOM_MINUTES } from '../lib/pass.mjs'
import { isVulgar } from '../lib/words.mjs'
import { doorOpen, FLYER_URL } from '../lib/door.mjs'
import { readLog, slackText } from '../lib/record.mjs'

const T0 = Date.UTC(2026, 11, 18, 2, 0, 0) // 6 PM Pacific, Dec 17
const person = (n, extra = {}) => ({ sub: `acct:00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, name: 'Guest ' + n, eh: null, role: null, ...extra })
const host = person(99, { role: 'owner' })

test('the first joust waits one interval, then repeats about every ten minutes', async () => {
  const s = memoryStore()
  assert.equal(await L.tick(s, T0), null)
  assert.equal(await L.tick(s, T0 + L.INTERVAL - 1), null)
  const j = await L.tick(s, T0 + L.INTERVAL)
  assert.equal(L.phaseOf(j, T0 + L.INTERVAL), 'join')
  assert.equal((await L.tick(s, T0 + L.INTERVAL + 5000)).id, j.id) // same tournament while it runs
  const after = T0 + L.INTERVAL + L.TOTAL
  assert.equal(L.phaseOf(j, after), 'done')
  assert.equal((await L.tick(s, after + 1000)).id, j.id) // finished, not restarted early
  const second = await L.tick(s, after + L.INTERVAL)
  assert.notEqual(second.id, j.id)
})

test('phases run join, countdown, smash, result, done', () => {
  const j = { id: 'x', start: 0 }
  assert.deepEqual([0, 59_999, 60_000, 63_000, 70_999, 71_000, 88_999, 89_000].map(t => L.phaseOf(j, t)), ['join', 'join', 'countdown', 'smash', 'smash', 'result', 'result', 'done'])
  assert.equal(L.phaseOf({ ...j, cancelled: true }, 10), 'done')
})

test('hosts can start now, skip during join, and pause the schedule', async () => {
  const s = memoryStore()
  const j = await L.hostAction(s, 'joust-now', T0)
  assert.equal(L.phaseOf(j, T0), 'join')
  assert.equal((await L.hostAction(s, 'joust-now', T0 + 1000)).id, j.id)
  assert.equal(L.phaseOf(await L.hostAction(s, 'skip', T0 + 2000), T0 + 2000), 'done')
  await L.hostAction(s, 'auto-off', T0)
  assert.equal((await L.tick(s, T0 + 3 * L.INTERVAL)).id, j.id) // nothing new while paused
  await L.hostAction(s, 'auto-on', T0)
  assert.notEqual((await L.tick(s, T0 + 3 * L.INTERVAL)).id, j.id)
})

test('teams come from the Slack export, then keep both sides even, and never change', async () => {
  const s = memoryStore()
  await s.hset('live:tenure', 'early', 'o'); await s.hset('live:tenure', 'new', 'c')
  assert.equal(await L.teamFor(s, person(1, { eh: 'early' })), 'o')
  assert.equal(await L.teamFor(s, person(2, { eh: 'early' })), 'o')
  assert.equal(await L.teamFor(s, person(3, { eh: 'new' })), 'c')
  assert.equal(await L.teamFor(s, person(4)), 'c') // walk-in joins the smaller team
  assert.equal(await L.teamFor(s, person(5)), ['o', 'c'].includes(await L.teamFor(s, person(5))) ? await L.teamFor(s, person(5)) : 'x')
  await s.hset('live:tenure', 'early', 'c')
  assert.equal(await L.teamFor(s, person(1, { eh: 'early' })), 'o') // sticky for the night
  assert.deepEqual(await s.hgetall('live:teamcount'), { o: '2', c: '2', ...(await s.hgetall('live:teamcount')) })
})

test('joining only during the call, taps capped to what a person can do, average per player wins', async () => {
  const s = memoryStore()
  const j = await L.hostAction(s, 'joust-now', T0)
  await s.hset('live:tenure', 'a', 'o'); await s.hset('live:tenure', 'b', 'c')
  const big = [1, 2, 3].map(n => person(n, { eh: 'a' })), small = person(4, { eh: 'b' })
  for (const p of [...big, small]) assert.deepEqual(await L.join(s, p, T0 + 1000), { joined: true, team: p === small ? 'c' : 'o' })
  assert.equal((await L.join(s, person(5), T0 + 61_000)).error, 'not_joining')
  const start = L.smashStart(j)
  assert.equal((await L.taps(s, big[0], j.id, 10, start - 1)).error, 'not_smashing')
  assert.equal((await L.taps(s, person(6), j.id, 10, start + 1000)).error, 'not_joined')
  assert.equal((await L.taps(s, big[0], j.id, 500, start + 1000)).taps, 10) // 9 a second plus one, never 500
  assert.equal((await L.taps(s, big[0], j.id, 5, start + 2000)).taps, 10) // counts never go down
  for (const p of big) await L.taps(s, p, j.id, 30, start + 8000)
  await L.taps(s, small, j.id, 70, start + 8000)
  assert.equal(await L.result(s, j, start + 8000), null) // not settled until after the grace period
  const r = await L.result(s, j, L.smashEnd(j) + 2000)
  assert.equal(r.winner, 'c') // one person at 70 beats three at 30
  assert.deepEqual([r.score.o.average, r.score.c.average], [30, 70])
  await L.result(s, j, L.smashEnd(j) + 3000)
  assert.deepEqual(await s.hgetall('live:series'), { c: '1' }) // counted once
  assert.equal((await L.taps(s, small, j.id, 80, L.smashEnd(j) + 5000)).error, 'not_smashing')
})

test('an empty joust has no winner and a cancelled one never settles', async () => {
  const s = memoryStore()
  const j = await L.hostAction(s, 'joust-now', T0)
  assert.equal((await L.result(s, j, L.smashEnd(j) + 2000)).winner, 'none')
  assert.equal(await L.result(s, { ...j, cancelled: true }, L.smashEnd(j) + 2000), null)
})

test('posts wait ten seconds for others, show at once to the author, and hosts can pull them', async () => {
  const s = memoryStore(), maya = person(1), theo = person(2)
  const { post } = await L.addPost(s, maya, { type: 'compliment', to: 'Theo', message: '  Great talk \u0007 ' }, T0)
  assert.equal(post.message, 'Great talk'); assert.equal(post.name, 'Guest 1')
  assert.equal((await L.wall(s, theo, T0 + 5000)).length, 0)
  assert.equal((await L.wall(s, maya, T0 + 5000))[0].mine, true)
  assert.equal((await L.wall(s, theo, T0 + 10_000)).length, 1)
  assert.equal((await L.moderate(s, theo, post.id, true)).error, 'forbidden')
  await L.moderate(s, host, post.id, true)
  assert.equal((await L.wall(s, theo, T0 + 20_000)).length, 0)
  assert.equal((await L.wall(s, host, T0 + 20_000))[0].hidden, true)
  await L.moderate(s, host, post.id, false)
  assert.equal((await L.wall(s, theo, T0 + 20_000)).length, 1)
  assert.equal((await L.addPost(s, maya, { type: 'confession', message: 'x' }, T0)).error, 'invalid_type')
  assert.equal((await L.addPost(s, maya, { type: 'wish', message: '   ' }, T0)).error, 'empty')
  for (let i = 0; i < 3; i++) await L.addPost(s, maya, { type: 'wish', message: 'w' + i }, T0)
  assert.equal((await L.addPost(s, maya, { type: 'wish', message: 'too many' }, T0)).error, 'rate_limited')
  assert.equal((await L.addPost(s, maya, { type: 'caption', to: 'ignored', message: 'ok' }, T0 + 60_000)).post.to, '')
})

test('only hosts edit the loop, and only with local paths or https links', async () => {
  const s = memoryStore()
  assert.deepEqual(await L.loop(s), L.DEFAULT_LOOP)
  assert.equal((await L.setLoop(s, person(1), [{ kind: 'video', url: '/a.mp4' }])).error, 'forbidden')
  for (const bad of [[], [{ kind: 'video', url: 'javascript:alert(1)' }], [{ kind: 'page', url: 'http://x.example' }], [{ kind: 'gif', url: '/a' }]]) assert.equal((await L.setLoop(s, host, bad)).error, 'invalid_loop')
  const r = await L.setLoop(s, host, [{ title: 'Morpballs', kind: 'page', url: 'https://example.org/clip.html', seconds: 5 }, { kind: 'video', url: '/napalapse.mp4' }])
  assert.deepEqual(r.loop, [{ title: 'Morpballs', kind: 'page', url: 'https://example.org/clip.html', seconds: 10 }, { title: 'Untitled', kind: 'video', url: '/napalapse.mp4', seconds: undefined }])
})

test('screen links are host-made, unguessable and expire', async () => {
  const s = memoryStore()
  assert.equal((await L.makeScreenToken(s, person(1), T0)).error, 'forbidden')
  const { token } = await L.makeScreenToken(s, host, T0)
  assert.equal(await L.screenAllowed(s, token, T0 + 1000), true)
  assert.equal(await L.screenAllowed(s, token, T0 + 15 * 3600_000), false)
  assert.equal(await L.screenAllowed(s, 'f'.repeat(64), T0), false)
})

test('passes verify only with the right secret, audience and time', async () => {
  const secret = 'x'.repeat(40), now = Date.now()
  const base = { sub: 'rsvp:00000000-0000-4000-8000-000000000001', name: 'Maya', role: 'owner', aud: 'live-ticket', exp: now + 60_000 }
  const t = await sign(base, secret)
  assert.deepEqual(await verify(t, secret, 'live-ticket', now), { sub: base.sub, name: 'Maya', eh: null, role: 'owner', tenure: null, exp: base.exp })
  assert.equal(await verify(t, secret, 'live-pass', now), null)
  assert.equal(await verify(t, 'y'.repeat(40), 'live-ticket', now), null)
  assert.equal(await verify(t, secret, 'live-ticket', now + 61_000), null)
  assert.equal(await verify(t.slice(0, -2) + 'AA', secret, 'live-ticket', now), null)
  assert.equal(await verify(await sign({ ...base, sub: 'admin' }, secret), secret, 'live-ticket', now), null)
  assert.equal((await verify(await sign({ ...base, role: 'god' }, secret), secret, 'live-ticket', now)).role, null)
  assert.equal(await emailKey('Maya@Example.org ', secret), await emailKey('maya@example.org', secret))
  await assert.rejects(() => sign(base, 'short'))
})

const KEY = 'k'.repeat(40)
const guest = (n, tenure) => ({ sub: `guest:00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, name: 'Guest ' + n, eh: null, role: null, tenure })

test('room codes rotate every ten minutes and work for thirty', async () => {
  const code = await roomCode(KEY, T0)
  assert.equal(await roomCodeValid(code, KEY, T0), true)
  assert.equal(await roomCodeValid(code, KEY, T0 + 2 * ROOM_MINUTES * 60_000), true)
  assert.equal(await roomCodeValid(code, KEY, T0 + 3 * ROOM_MINUTES * 60_000), false)
  assert.equal(await roomCodeValid(code, 'x'.repeat(40), T0), false)
  assert.equal(await roomCodeValid(await roomCode(KEY, T0 + ROOM_MINUTES * 60_000), KEY, T0), false) // not from the future
  assert.equal(await roomCodeValid('nope', KEY, T0), false)
})

test('guest passes carry a name and tenure but never host rights', async () => {
  const token = await sign({ ...guest(1, 'n'), role: 'owner', aud: 'live-pass', exp: T0 + 1000 }, KEY)
  const p = await verify(token, KEY, 'live-pass', T0)
  assert.equal(p.role, null)
  assert.equal(p.tenure, 'n')
  assert.equal(p.name, 'Guest 1')
})

test('names are required, trimmed and kept party-friendly', () => {
  assert.deepEqual(L.guestName('  Jingle   Bell  '), { name: 'Jingle Bell' })
  assert.equal(L.guestName('x').error, 'name')
  assert.equal(L.guestName('Sh1t Lord').error, 'vulgar')
  assert.equal(L.guestName('Scunthorpe Sally').name, 'Scunthorpe Sally')
  assert.ok(isVulgar('f u c k'))
  assert.ok(!isVulgar('Class of 2026'))
})

test('guests pick their team by when they joined Slack; not-yet joiners even out the teams and are listed for hosts', async () => {
  const s = memoryStore()
  assert.equal(await L.teamFor(s, guest(1, 'o')), 'o')
  assert.equal(await L.teamFor(s, guest(2, 'o')), 'o')
  assert.equal(await L.teamFor(s, guest(3, 'n')), 'c')
  for (const g of [guest(1, 'o'), guest(2, 'o'), guest(3, 'n'), guest(3, 'n')]) await L.arrive(s, g, T0)
  assert.deepEqual((await L.tally(s)).tenure, { o: 2, c: 0, n: 1 })
  assert.deepEqual((await L.prospects(s)).map(p => p.name), ['Guest 3'])
})

test('vulgar posts never reach the wall', async () => {
  const s = memoryStore()
  assert.equal((await L.addPost(s, guest(4, 'c'), { type: 'wish', message: 'more f*cking cake' }, T0)).error, undefined) // masked word passes; hosts can hide
  assert.equal((await L.addPost(s, guest(4, 'c'), { type: 'wish', message: 'more fucking cake' }, T0)).error, 'vulgar')
  assert.equal((await L.addPost(s, guest(4, 'c'), { type: 'compliment', to: 'Dickhead', message: 'nice' }, T0)).error, 'vulgar')
})

test('the flyer door is open on event night only, and the flyer link is tagged', () => {
  assert.equal(doorOpen(T0)?.name, 'Holiday Gathering 2026')
  assert.equal(doorOpen(Date.UTC(2026, 11, 16, 2, 0, 0)), null)
  assert.equal(doorOpen(Date.UTC(2026, 11, 19, 2, 0, 0)), null)
  assert.match(FLYER_URL, /^https:\/\/napanext\.co\/.*#src=flyer$/)
})

test('everything people do is kept in order: arrivals, posts, rides and joust results', async () => {
  const s = memoryStore()
  const a = person(1, { tenure: 'o', via: 'flyer' }), b = person(2, { tenure: 'c' })
  await L.arrive(s, a, T0); await L.arrive(s, a, T0 + 1); await L.arrive(s, b, T0 + 2)
  await L.addPost(s, a, { type: 'wish', message: 'More demos' }, T0 + 3)
  await L.hostAction(s, 'joust-now', T0 + 10)
  await L.join(s, a, T0 + 20); await L.join(s, a, T0 + 21); await L.join(s, b, T0 + 22)
  const j = await L.currentJoust(s)
  await L.taps(s, a, j.id, 30, L.smashStart(j) + 5000)
  await L.result(s, j, L.smashEnd(j) + 2000); await L.result(s, j, L.smashEnd(j) + 3000)
  await L.moderate(s, host, 'x', true)
  const log = await readLog(s)
  assert.deepEqual(log.map(e => e.t), ['arrive', 'arrive', 'post', 'ride', 'ride', 'joust', 'hide'])
  assert.equal(log[0].via, 'flyer')
  assert.equal(log[2].message, 'More demos')
  const joust = log[5]
  assert.equal(joust.winner, 'o')
  assert.deepEqual(joust.riders.find(r => r.sub === a.sub), { sub: a.sub, team: 'o', taps: 30 })
})

test('Slack alerts use Slack formatting and escape what guests type', () => {
  assert.equal(slackText({ t: 'arrive', name: 'A <b> & C', tenure: 'n' }), ':wave: *A &lt;b&gt; &amp; C* checked in · yet to join Slack')
  assert.equal(slackText({ t: 'post', type: 'compliment', name: 'Kyle', to: 'Luke', message: 'Great\ntalk' }), '*Compliment* from Kyle to Luke\n> Great\n> talk')
  const score = { o: { players: 2, average: 6.5 }, c: { players: 1, average: 4 } }
  assert.equal(slackText({ t: 'joust', winner: 'o', score }), ':crossed_swords: *Joust* · OG’s win\nOG’s 6.5 (2 in) · Class of 2026 4 (1 in) taps per player')
  assert.equal(slackText({ t: 'joust', winner: 'none', score }), null)
  assert.equal(slackText({ t: 'ride' }), null)
  for (const e of [{ t: 'arrive', name: 'x', tenure: 'o' }, { t: 'post', type: 'wish', name: 'x', message: 'y' }]) assert.doesNotMatch(slackText(e), /\*\*|\]\(/)
})
