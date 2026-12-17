import { useEffect, useRef } from 'react'
import { TEAM, phaseAt, smashEnd, smashStart } from './useLive'

// Two Doppelings with candy-cane lances: OG’s on the left, Class of 2026 on the right.
// The run is tied to stride length so feet never slide; the result comes from the server.
const ORDER = ['o', 'c']
const RUN_DELAY = 1600 // ms after the smash ends, by which the server has settled the result

function cane(ctx, x, y, ang, face, size, flip = 1) {
  const len = size * 0.78, w = size * 0.05
  ctx.save(); ctx.translate(x, y); ctx.scale(face, flip); ctx.rotate(-ang)
  const path = () => { ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(-size * 0.12, 0); ctx.arc(-size * 0.12, size * 0.07, size * 0.07, -Math.PI / 2, -Math.PI * 1.5, true) }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#F4F0E8'; ctx.lineWidth = w; path(); ctx.stroke()
  ctx.lineCap = 'butt'; ctx.strokeStyle = '#E8627A'; ctx.setLineDash([w * 1.1, w * 1.5]); path(); ctx.stroke(); ctx.restore()
}

export function paintJoust(ctx, W, H, active, nowMs, still) {
  const DM = typeof window !== 'undefined' && window.Dop
  if (!DM || !active) return
  const M = DM.M, arm = p => { p.arms = [{ a: 0.75, b: 1.35 }, p.arms[1]]; return p }
  const t = still ? 0.2 : nowMs / 1000, size = Math.min(H * 0.55, W * 0.18), floor = H * 0.9, home = [W * 0.14, W * 0.86]
  const travel = (home[1] - home[0] - size * 1.02) / 2, dur = travel / (size * 1.45 / 0.66)
  const phase = phaseAt(active, nowMs)
  const r = active.result, runAt = smashEnd(active) + RUN_DELAY
  const k = r && r.winner !== 'none' && nowMs >= runAt ? (still ? 99 : (nowMs - runAt) / 1000) : -1
  const win = !r ? null : r.winner === 'o' ? 0 : r.winner === 'c' ? 1 : -1
  ctx.fillStyle = '#3A4350'; ctx.fillRect(0, floor, W, Math.max(3, H * 0.012))
  ORDER.forEach((team, i) => {
    const face = i ? -1 : 1, after = k - dur, lost = win !== i
    let x = home[i], y = floor, pose, ang = 1.35, armed = true
    if (k < 0) pose = arm(phase === 'smash' || phase === 'countdown' ? M.squatPose(0.12 + 0.1 * Math.sin(t * 9 + i)) : M.idlePose(t + i))
    else if (after < 0) { const dist = k * size * 1.45 / 0.66; x += face * dist; pose = arm(M.gaitPose('run', dist / (size * 1.45))); ang = 1.35 - 1.3 * Math.min(1, k / (dur * 0.7)) }
    else {
      x += face * travel
      if (lost) { const u = Math.min(1, after / 0.6), q = Math.min(1, Math.max(0, after - 0.6) / 0.5); x -= face * size * 0.75 * u; y -= size * 1.1 * u * (1 - u); pose = u < 1 ? M.flightPose(u) : M.squatPose(0.35 + 0.4 * Math.sin(Math.PI * q / 2)); armed = false }
      else { const q = Math.min(1, after / 0.7); pose = q < 1 ? arm(M.landPose(0.14 * Math.sin(Math.PI * q))) : arm(M.dancePose(t)); ang = 0.05 + 1.3 * q }
    }
    const b = DM.body(pose, face, 0), h = b.sides[0].hand
    if (armed) cane(ctx, x + h.x * size, y - h.y * size, ang, face, size)
    else { const d = Math.min(1, after / 0.45), cx = home[i] + face * (travel - size * 0.1); cane(ctx, cx, floor - size * (0.03 + 0.42 * (1 - d * d)), 0, face, size, -1) }
    DM.draw(ctx, b, x, y, size, TEAM[team].color, TEAM[team].look)
  })
  if (k >= dur && k < dur + 0.28) {
    const u = (k - dur) / 0.28; ctx.strokeStyle = '#F4F0E8'; ctx.lineWidth = 3
    for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4, r0 = size * (0.1 + 0.25 * u), r1 = size * (0.18 + 0.35 * u); ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, floor - size * 0.68 + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a) * r1, floor - size * 0.68 + Math.sin(a) * r1); ctx.stroke() }
  }
}

/** The headline for the moment: countdown seconds, smash timer or the winner. */
export function joustWords(active, nowMs) {
  const phase = phaseAt(active, nowMs), r = active?.result
  if (phase === 'join') return { big: 'Joust!', small: `Scan the code to play · ${Math.max(0, Math.ceil((smashStart(active) - 3000 - nowMs) / 1000))}s` }
  if (phase === 'countdown') return { big: String(Math.max(1, Math.ceil((smashStart(active) - nowMs) / 1000))), small: 'Get ready to smash' }
  if (phase === 'smash') return { big: 'SMASH!', small: (s => `${s} second${s === 1 ? '' : 's'} left`)(Math.max(0, Math.ceil((smashEnd(active) - nowMs) / 1000))) }
  if (phase === 'result') {
    if (!r) return { big: 'And…', small: '' }
    if (r.winner === 'none') return { big: 'Nobody joined', small: 'Scan the code to play the next one' }
    if (nowMs < smashEnd(active) + RUN_DELAY + 1500) return { big: 'Charge!', small: '' }
    return r.winner === 'tie' ? { big: 'Dead heat!', small: 'Both knights down' } : { big: `${TEAM[r.winner].name} win!`, small: `${r.score[r.winner].average} taps per player` }
  }
  return { big: '', small: '' }
}

export default function JoustStage({ active, now, className }) {
  const ref = useRef(null)
  const live = useRef({ active, now })
  live.current = { active, now }
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const ctx = cv.getContext('2d'); let raf = 0
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const frame = () => {
      const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      if (cv.width !== Math.round(b.width * d)) { cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d) }
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, b.width, b.height)
      paintJoust(ctx, b.width, b.height, live.current.active, live.current.now(), still)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className={className} role="img" aria-label="Two Doppelings jousting with candy-cane lances" />
}
