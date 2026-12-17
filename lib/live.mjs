// Live Night core: joust timeline, sticky teams, capped taps, wall posts and the screen playlist.
// Everything takes the store and the time as arguments so it can be tested without Redis or a clock.
import { randomUUID, createHash } from 'node:crypto'
import { isVulgar } from './words.mjs'

import { TEAMS, TENURE } from './names.mjs'
import { record } from './record.mjs'
export { TEAMS, TENURE }
export const STEPS = { join: 60_000, countdown: 3_000, smash: 8_000, result: 18_000 }
export const TOTAL = STEPS.join + STEPS.countdown + STEPS.smash + STEPS.result
export const INTERVAL = 10 * 60_000
const TAPS_PER_SECOND = 9
const DAY = 86400
const POST_DELAY = 10_000
export const POST_TYPES = { compliment: 'Compliment', wish: 'Wish for 2027', caption: 'Caption the photo' }
export { DEFAULT_LOOP } from './loop.mjs'
import { DEFAULT_LOOP } from './loop.mjs'

export function phaseOf(j, now) {
  if (!j) return null
  if (j.cancelled) return 'done'
  const e = now - j.start
  if (e < 0) return 'scheduled'
  if (e < STEPS.join) return 'join'
  if (e < STEPS.join + STEPS.countdown) return 'countdown'
  if (e < STEPS.join + STEPS.countdown + STEPS.smash) return 'smash'
  if (e < TOTAL) return 'result'
  return 'done'
}
export const smashStart = j => j.start + STEPS.join + STEPS.countdown
export const smashEnd = j => smashStart(j) + STEPS.smash

const parse = text => { try { return text ? JSON.parse(text) : null } catch { return null } }

export async function currentJoust(store) { return parse(await store.get('live:joust')) }

async function startJoust(store, now) {
  // One request wins the right to start; the rest see its tournament.
  if (!await store.set('live:joust:lock', '1', { nx: true, px: 5000 })) return currentJoust(store)
  const j = { id: randomUUID(), start: now }
  await store.set('live:joust', JSON.stringify(j))
  await store.set('live:next', String(now + TOTAL + INTERVAL))
  await store.del('live:joust:lock')
  return j
}

/** Advance the automatic schedule. The first joust starts one interval after the night's first visit. */
export async function tick(store, now) {
  let j = await currentJoust(store)
  if (j && phaseOf(j, now) !== 'done') return j
  const auto = (await store.get('live:auto')) !== 'off'
  let next = Number(await store.get('live:next'))
  if (!next) { next = now + INTERVAL; await store.set('live:next', String(next), { nx: true }); next = Number(await store.get('live:next')) }
  if (auto && now >= next) j = await startJoust(store, now)
  return j
}

export async function hostAction(store, action, now) {
  const j = await currentJoust(store)
  const active = j && phaseOf(j, now) !== 'done'
  if (action === 'joust-now') return active ? j : startJoust(store, now)
  if (action === 'skip') {
    if (active && phaseOf(j, now) === 'join') { await store.set('live:joust', JSON.stringify({ ...j, cancelled: true })); await store.set('live:next', String(now + INTERVAL)) }
    return currentJoust(store)
  }
  if (action === 'auto-off' || action === 'auto-on') { await store.set('live:auto', action === 'auto-off' ? 'off' : 'on'); return j }
  return { error: 'invalid_step' }
}

/** Sticky team: the Slack export decides when it knows the person; everyone else joins the smaller side. */
export async function teamFor(store, me) {
  const known = await store.hget('live:team', me.sub)
  if (known) return known
  // Guests say when they joined Slack; members come from the Slack export when it is loaded.
  const tenure = me.tenure === 'o' || me.tenure === 'c' ? me.tenure : me.eh ? await store.hget('live:tenure', me.eh) : null
  let team = tenure === 'o' || tenure === 'c' ? tenure : null
  if (!team) {
    const counts = await store.hgetall('live:teamcount')
    const o = Number(counts.o || 0), c = Number(counts.c || 0)
    team = o === c ? (createHash('sha256').update(me.sub).digest()[0] % 2 ? 'o' : 'c') : o < c ? 'o' : 'c'
  }
  if (await store.hsetnx('live:team', me.sub, team)) await store.hincrby('live:teamcount', team, 1)
  return store.hget('live:team', me.sub)
}

export async function join(store, me, now) {
  const j = await tick(store, now)
  if (!j || phaseOf(j, now) !== 'join') return { error: 'not_joining' }
  const team = await teamFor(store, me)
  if (await store.hsetnx(`live:j:${j.id}:players`, me.sub, team)) await record(store, { t: 'ride', joust: j.id, sub: me.sub, name: me.name, team }, now)
  await store.expire(`live:j:${j.id}:players`, DAY)
  return { joined: true, team }
}

/** Phones send running counts; the server keeps the larger of what was claimed and what was humanly possible. */
export async function taps(store, me, id, count, now) {
  const j = await currentJoust(store)
  if (!j || j.id !== id || j.cancelled) return { error: 'not_smashing' }
  const start = smashStart(j)
  if (now < start || now > smashEnd(j) + 1500) return { error: 'not_smashing' }
  if (!await store.hget(`live:j:${j.id}:players`, me.sub)) return { error: 'not_joined' }
  const allowed = Math.ceil((Math.min(now, smashEnd(j)) - start) / 1000 * TAPS_PER_SECOND) + 1
  const key = `live:j:${j.id}:taps`
  const current = Number(await store.hget(key, me.sub) || 0)
  const next = Math.min(allowed, Math.max(current, Math.min(Number(count) || 0, 200)))
  if (next > current) await store.hset(key, me.sub, next)
  await store.expire(key, DAY)
  return { taps: Math.max(current, next) }
}

export async function score(store, j) {
  const players = await store.hgetall(`live:j:${j.id}:players`), counts = await store.hgetall(`live:j:${j.id}:taps`)
  const t = { o: { players: 0, taps: 0 }, c: { players: 0, taps: 0 } }
  for (const [sub, team] of Object.entries(players)) { if (!t[team]) continue; t[team].players++; t[team].taps += Number(counts[sub] || 0) }
  for (const k of ['o', 'c']) t[k].average = t[k].players ? Math.round(t[k].taps / t[k].players * 10) / 10 : 0
  return t
}

/** Settled once, after the smash: the higher average per player wins. Ties are ties. */
export async function result(store, j, now) {
  if (!j || j.cancelled || now < smashEnd(j) + 1500) return null
  const saved = parse(await store.get(`live:j:${j.id}:result`))
  if (saved) return saved
  const s = await score(store, j)
  const winner = s.o.players + s.c.players === 0 ? 'none' : s.o.average === s.c.average ? 'tie' : s.o.average > s.c.average ? 'o' : 'c'
  const r = { winner, score: s }
  if (await store.set(`live:j:${j.id}:result`, JSON.stringify(r), { nx: true })) {
    if (winner === 'o' || winner === 'c') await store.hincrby('live:series', winner, 1)
    // The per-player hashes expire after a day; the record keeps who rode and how hard they tapped.
    const players = await store.hgetall(`live:j:${j.id}:players`), counts = await store.hgetall(`live:j:${j.id}:taps`)
    await record(store, { t: 'joust', joust: j.id, winner, score: s, riders: Object.entries(players).map(([sub, team]) => ({ sub, team, taps: Number(counts[sub] || 0) })) }, now)
  }
  return parse(await store.get(`live:j:${j.id}:result`))
}

export async function joustView(store, me, now) {
  const j = await tick(store, now)
  const phase = phaseOf(j, now)
  const series = await store.hgetall('live:series')
  const view = { next: Number(await store.get('live:next')) || null, auto: (await store.get('live:auto')) !== 'off', series: { o: Number(series.o || 0), c: Number(series.c || 0) } }
  if (!j || phase === 'done' && now - j.start > TOTAL + 60_000) return { ...view, active: null }
  const [players, counts] = [await store.hgetall(`live:j:${j.id}:players`), await store.hgetall(`live:j:${j.id}:taps`)]
  const s = await score(store, j)
  return { ...view, active: { id: j.id, start: j.start, phase, cancelled: Boolean(j.cancelled), score: s, joined: me ? Boolean(players[me.sub]) : false, myTaps: me ? Number(counts[me.sub] || 0) : 0, result: await result(store, j, now) } }
}

const clean = (text, max) => String(text ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)

export async function addPost(store, me, input, now) {
  if (!POST_TYPES[input?.type]) return { error: 'invalid_type' }
  const message = clean(input.message, 280), to = input.type === 'compliment' ? clean(input.to, 80) : ''
  if (!message) return { error: 'empty' }
  if (isVulgar(message) || isVulgar(to)) return { error: 'vulgar' }
  const recent = await store.incr(`live:rate:${me.sub}:${Math.floor(now / 60_000)}`)
  await store.expire(`live:rate:${me.sub}:${Math.floor(now / 60_000)}`, 120)
  if (recent > 4) return { error: 'rate_limited' }
  const team = await teamFor(store, me)
  const post = { id: randomUUID(), type: input.type, to, message, name: me.name, team, sub: me.sub, at: now }
  await store.lpush('live:posts', JSON.stringify(post))
  await store.ltrim('live:posts', 0, 499)
  await record(store, { t: 'post', id: post.id, sub: me.sub, name: me.name, team, type: post.type, to, message }, now)
  return { post }
}

export async function moderate(store, me, id, hide) {
  if (!me.role) return { error: 'forbidden' }
  if (hide) await store.hset('live:hidden', id, me.sub); else await store.hdel('live:hidden', id)
  await record(store, { t: hide ? 'hide' : 'restore', id, by: me.sub }, Date.now())
  return { ok: true }
}

/** Others see a post after its 10-second window; authors see their own at once; hosts also see hidden ones. */
export async function wall(store, me, now, { limit = 40 } = {}) {
  const hidden = await store.hgetall('live:hidden')
  const out = []
  for (const raw of await store.lrange('live:posts', 0, 199)) {
    const p = parse(raw)
    if (!p) continue
    const mine = me && p.sub === me.sub, isHidden = Boolean(hidden[p.id])
    if (isHidden && !me?.role) continue
    if (!mine && !me?.role && now - p.at < POST_DELAY) continue
    out.push({ id: p.id, type: p.type, to: p.to, message: p.message, name: p.name, team: p.team, at: p.at, mine: Boolean(mine), hidden: isHidden, onScreen: now - p.at >= POST_DELAY && !isHidden })
    if (out.length >= limit) break
  }
  return out
}

export async function loop(store) {
  const items = parse(await store.get('live:loop'))
  return Array.isArray(items) && items.length ? items : DEFAULT_LOOP
}

export async function setLoop(store, me, items) {
  if (!me.role) return { error: 'forbidden' }
  if (!Array.isArray(items) || items.length < 1 || items.length > 40) return { error: 'invalid_loop' }
  const safe = []
  for (const it of items) {
    const kind = it?.kind === 'page' ? 'page' : it?.kind === 'video' ? 'video' : null
    const url = String(it?.url || '')
    const local = /^\/[A-Za-z0-9._/-]+$/.test(url)
    let remote = false
    try { const u = new URL(url); remote = u.protocol === 'https:' && !u.username && !u.password } catch {}
    if (!kind || !(local || remote)) return { error: 'invalid_loop' }
    let captions
    try { const c = new URL(String(it?.captions || '')); if (kind === 'video' && c.protocol === 'https:' && !c.username && !c.password) captions = c.href } catch {}
    safe.push({ title: clean(it.title, 80) || 'Untitled', kind, url, seconds: kind === 'page' ? Math.min(900, Math.max(10, Number(it.seconds) || 60)) : undefined, ...(captions ? { captions } : {}) })
  }
  await store.set('live:loop', JSON.stringify(safe))
  return { loop: safe }
}

/** A view-only link for the venue screen, made by a host. Stored only as a hash; it lasts the night. */
export async function makeScreenToken(store, me, now) {
  if (!me.role) return { error: 'forbidden' }
  const token = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '')
  await store.set(`live:screen:${createHash('sha256').update(token).digest('hex')}`, String(now + 14 * 3600_000))
  await store.expire(`live:screen:${createHash('sha256').update(token).digest('hex')}`, 14 * 3600)
  return { token }
}
export async function screenAllowed(store, token, now) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return false
  const until = Number(await store.get(`live:screen:${createHash('sha256').update(token).digest('hex')}`))
  return Boolean(until && until > now)
}

/** A guest who scanned the room code: named, not anonymous, and counted by when they joined Slack. */
export function guestName(input) {
  const name = clean(input, 40).replace(/\s+/g, ' ')
  if (name.length < 2) return { error: 'name' }
  if (isVulgar(name)) return { error: 'vulgar' }
  return { name }
}

export async function arrive(store, me, now) {
  if (!me.tenure || !await store.hsetnx('live:arrived', me.sub, String(now))) return
  await store.hincrby('live:tenurecount', me.tenure, 1)
  await record(store, { t: 'arrive', sub: me.sub, name: me.name, tenure: me.tenure, via: me.via || 'code' }, now)
  // Everyone who hasn't joined Slack yet, for a friendly invitation after the party.
  if (me.tenure === 'n') await store.hset('live:prospects', me.sub, JSON.stringify({ name: me.name, at: now }))
}

export async function prospects(store) {
  return Object.values(await store.hgetall('live:prospects')).map(parse).filter(Boolean).sort((a, b) => a.at - b.at)
}

/** Live numbers for the screen's "Who's here" card. */
export async function tally(store) {
  const counts = await store.hgetall('live:tenurecount'), teams = await store.hgetall('live:teamcount'), series = await store.hgetall('live:series')
  const posts = await store.lrange('live:posts', 0, 499)
  const n = k => Number(counts[k] || 0)
  return { tenure: { o: n('o'), c: n('c'), n: n('n') }, teams: { o: Number(teams.o || 0), c: Number(teams.c || 0) }, posts: posts.length, series: { o: Number(series.o || 0), c: Number(series.c || 0) } }
}
