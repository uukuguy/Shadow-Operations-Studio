import { gesture, holding } from './gestures.js'
import { points } from './level.js'
import { paceOf } from './stride.js'

const cycle = (time, speed, count) => Math.floor(time * speed) % count
const fraction = (p, n) => Math.min(n - 1, Math.floor(Math.max(0, p) * n))
// Pose IDs 0..29 live on the cast sheets. 30..89 are the new action
// sheets. Use simulation time for loops, work fraction for one-shot actions.
// A faster interview therefore still contains the actual pen / stamp beat.
export function poseFor(a, s, agent) {
  const t = s.tick / 30
  const low = agent && !s.hall && !!s.team[0].active
  const pace = agent && a.deckStep !== s.tick ? paceOf(a) : 0
  if (agent && a.rise != null && a.rise < 0.72) return 89 - fraction(a.rise / 0.72, 4)
  if (a.moving) {
    const phase = ((a.stride || 0) / (s.mode === 'rail' ? 2.2 : 1) / (Math.PI * 2)) % 1
    return low || pace === 1 ? 13 + fraction(phase, 8) : (pace === 2 ? 30 : 1) + fraction(phase, 12)
  }
  if (!agent) return a.chat || a.handover || a.talking || a.chime ? 13 + cycle(t, 3, 4) : 0
  const job = a.orders[0]
  const working = job?.key && !job.path.length && job.work > 0
  const held = holding(s, a)
  const after = a.lastJob && a.lastJob.key !== 'piano' && s.tick - a.lastJob.tick < 10
  const key = working ? job.key : held || (after ? a.lastJob.key : null)
  if (key) {
    const f = working ? job.work / points[key].time : 1
    const tail = working || held ? 0 : (s.tick - a.lastJob.tick) / 10
    const style = gesture(key, a.id)
    switch (style) {
      case 'file':
        return 48 + fraction(Math.min(f * 1.45, 1) - tail, 6)
      case 'case':
        return 54 + fraction(Math.min(f * 1.35, 1) - tail, 6)
      case 'lens':
        return 60 + fraction(Math.min(f * 1.45, 1) - tail, 6)
      case 'piano':
        return f < 0.43 ? 86 + fraction(f / 0.43, 4) : 66 + cycle(t, 8, 6)
      case 'sign':
        return 72 + fraction(f, 6)
      case 'radio':
        return 78 + fraction(Math.min(f * 2.4, 1) - tail, 4)
      case 'scan':
        return 82 + cycle(t, 6, 4)
      default:
        return 26 + cycle(t, 4, 4)
    }
  }
  if (low || pace === 1) return 21
  if (job?.key && !job.path.length && (points[job.key].relay || points[job.key].paired)) return 81
  return 42 + cycle(t + a.id * 1.26, 1.75, 6)
}
export const facingIndex = (angle) => ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
export function spriteFrame(role, pose, face) {
  const action = pose >= 30
  const cols = action ? 24 : 16
  const frame = (pose - (action ? 30 : 0)) * 8 + facingIndex(face)
  const sw = action ? 126 : 144,
    sh = action ? 161 : 184
  return {
    index: (action ? 19 : 8) + role,
    sx: (frame % cols) * sw,
    sy: Math.floor(frame / cols) * sh,
    sw,
    sh,
  }
}
