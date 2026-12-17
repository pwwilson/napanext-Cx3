import { useEffect, useState } from 'react'

/** Loop cards run in a frame on the screen. This reads the screen's own view-only link from the tab and polls state. */
export function useScreenState(every = 3000) {
  const [state, setState] = useState(null)
  useEffect(() => {
    let token = ''
    try { token = sessionStorage.getItem('live-screen') || '' } catch {}
    let stop = false, timer
    const load = async () => {
      try {
        const r = await fetch('/api/state', { cache: 'no-store', headers: token ? { 'x-screen-token': token } : {} })
        if (r.ok) { const s = await r.json(); if (!stop) setState(s) }
      } catch {}
      if (!stop) timer = setTimeout(load, every)
    }
    load()
    return () => { stop = true; clearTimeout(timer) }
  }, [every])
  return state
}
