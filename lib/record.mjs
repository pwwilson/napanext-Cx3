// The permanent record of what people did on the screen, kept for later use, plus live alerts to Slack.
// The record is an append-only list that never expires. Slack is optional: with no webhook it is skipped.
import { TEAMS, TENURE } from './names.mjs'

const escape = text => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const quote = text => escape(text).split('\n').map(l => '> ' + l).join('\n')
const LABEL = { compliment: 'Compliment', wish: 'Wish for 2027', caption: 'Caption' }

/** Slack mrkdwn only: *bold* and > quote. Returns null for events that should stay quiet. */
export function slackText(e) {
  if (e.t === 'arrive') return `:wave: *${escape(e.name)}* checked in · ${TENURE_NOTE[e.tenure] || 'guest'}`
  if (e.t === 'post') return `*${LABEL[e.type] || 'Post'}* from ${escape(e.name)}${e.to ? ` to ${escape(e.to)}` : ''}\n${quote(e.message)}`
  if (e.t === 'joust') {
    const s = e.score, line = `${TEAMS.o} ${s.o.average} (${s.o.players} in) · ${TEAMS.c} ${s.c.average} (${s.c.players} in)`
    if (e.winner === 'none') return null
    return `:crossed_swords: *Joust* · ${e.winner === 'tie' ? 'Dead heat' : `${TEAMS[e.winner]} win`}\n${line} taps per player`
  }
  return null
}
const TENURE_NOTE = { o: `${TENURE.o} · ${TEAMS.o}`, c: `${TENURE.c} · ${TEAMS.c}`, n: 'yet to join Slack' }

async function notify(text) {
  const url = process.env.SLACK_WEBHOOK_URL
  if (!url || !text) return
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, unfurl_links: false, unfurl_media: false }), signal: AbortSignal.timeout(4000) }).catch(() => {})
}

/** Write one event to the record, then tell Slack. Never throws: the party goes on if either fails. */
export async function record(store, event, now) {
  const e = { ...event, at: now }
  try { await store.lpush('live:log', JSON.stringify(e)) } catch {}
  await notify(slackText(e))
}

/** The whole record, oldest first. */
export async function readLog(store) {
  const out = []
  for (const raw of await store.lrange('live:log', 0, -1)) { try { out.push(JSON.parse(raw)) } catch {} }
  return out.reverse()
}
