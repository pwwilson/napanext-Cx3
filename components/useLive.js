import { useCallback, useEffect, useRef, useState } from 'react'

export const TEAM = {
  o: { name: 'Originals', note: 'in Slack before 2026', color: '#E5B244', look: 'mop' },
  c: { name: 'Class of 2026', note: 'joined in 2026', color: '#86B0D8', look: 'beanie' },
}
export const STEPS = { join: 60_000, countdown: 3_000, smash: 8_000, result: 18_000 }
export const ACTIVE = new Set(['join', 'countdown', 'smash', 'result'])

/** Polls the live state. Faster while a joust runs. Keeps the server's clock so every phone counts down together. */
export function useLive({ screenToken = null, fast = 700, slow = 2500, enabled = true } = {}) {
  const [state, setState] = useState(null)
  const [status, setStatus] = useState('loading')
  const offset = useRef(0)
  const timer = useRef(null)
  const generation = useRef(0)
  const load = useCallback(async () => {
    clearTimeout(timer.current)
    if (!enabled) return
    const mine = ++generation.current
    let delay = slow
    try {
      const r = await fetch('/api/state', { cache: 'no-store', headers: screenToken ? { 'x-screen-token': screenToken } : {} })
      if (mine !== generation.current) return // a newer request owns the state
      if (r.status === 401) { setStatus('signin'); setState(null); delay = 15_000 }
      else if (!r.ok) { setStatus('offline'); delay = 4000 }
      else {
        const s = await r.json()
        offset.current = s.now - Date.now()
        setState(s); setStatus('ready')
        if (ACTIVE.has(s.joust?.active?.phase)) delay = fast
      }
    } catch { if (mine !== generation.current) return; setStatus('offline'); delay = 4000 }
    timer.current = setTimeout(load, delay)
  }, [screenToken, fast, slow, enabled])
  useEffect(() => { load(); return () => { clearTimeout(timer.current); generation.current++ } }, [load])
  const now = useCallback(() => Date.now() + offset.current, [])
  return { state, status, reload: load, now }
}

export async function act(body) {
  const r = await fetch('/api/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  return r.json().catch(() => ({ error: 'unavailable' }))
}

/** The phase as of the server's clock, so a phone that polls late still flips on time. */
export function phaseAt(active, now) {
  if (!active || active.cancelled) return 'done'
  const e = now - active.start
  if (e < STEPS.join) return 'join'
  if (e < STEPS.join + STEPS.countdown) return 'countdown'
  if (e < STEPS.join + STEPS.countdown + STEPS.smash) return 'smash'
  if (e < STEPS.join + STEPS.countdown + STEPS.smash + STEPS.result) return 'result'
  return 'done'
}
export const smashStart = a => a.start + STEPS.join + STEPS.countdown
export const smashEnd = a => smashStart(a) + STEPS.smash
export const secondsLeft = (until, now) => Math.max(0, Math.ceil((until - now) / 1000))
