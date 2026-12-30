import { points } from './level.js'
import { playback, relayKeys } from './connections.js'
import { order } from './simulation.js'
import { clearOrders } from './tide.js'
import { takePlan, restorePlan, validPlan } from './planning.js'

// Undo is for edits to a paused instant. Live history is the separate
// 30-second Timeline. No execution, cooldown or score can be rolled back here.
export class Edits {
  constructor() {
    this.clear()
  }
  clear() {
    this.past = []
    this.future = []
  }
  remember(plan) {
    if (!plan) return
    this.past.push(plan)
    if (this.past.length > 40) this.past.shift()
    this.future = []
  }
  swap(s, abilities, redo = false) {
    const source = redo ? this.future : this.past
    if (!validPlan(s, source.at(-1))) return null
    const target = redo ? this.past : this.future
    target.push(takePlan(s, abilities))
    return restorePlan(s, source.pop())
  }
}
const joint = (key) => points[key]?.paired || points[key]?.relay
const has = (a, k) => a.orders.some((o) => o.key === k)
// A shared task cannot be left waiting for a partner whose itinerary no
// longer includes it. Only keep independent approach legs before that task.
export function dropOrphans(s) {
  for (const a of s.team) {
    for (const [index, o] of a.orders.entries()) {
      if (!joint(o.key)) continue
      const peer = s.team[(points[o.key].relay || 3) - a.id]
      if (has(peer, o.key)) continue
      if (!index) clearOrders(a)
      else a.orders.length = index
      break
    }
  }
}
// Joint instructions are transactional. If a route, doorway or queue
// prevents either participant from taking it, keep both earlier plans.
export function direct(s, ids, p, key, append = false) {
  const shared = joint(key)
  const rollback = shared && takePlan(s, {})
  const rail = s.mode === 'rail'
  const relay = rail && relayKeys.includes(key)
  const duet = playback(s) && key === 'tape'
  const linked = relay && s.team[0].orders.some((o) => o.key !== key && relayKeys.includes(o.key))
  if (shared && ids.every((id) => has(s.team[id], key))) return { ok: true, repeat: true }
  let ok = 0,
    prior = '',
    auto = false
  for (const id of ids) {
    const a = s.team[id]
    const keep = a.orders[0]?.key
    // An observation post is a follow-up to proofing. Changing the post
    // should replace only the observation leg, even en route to the desk.
    const thenPost =
      s.hall &&
      ((keep === 'proofEn' && (key?.startsWith('listen') || key?.startsWith('trace'))) ||
        (keep === 'proofCn' && key === 'pressCam'))
    if (thenPost && !append && a.orders.length > 1 && a.orders[1].key?.startsWith('listen'))
      a.orders.length = 1
    if (thenPost && has(a, key)) return { ok: true, repeat: true }
    const side =
      thenPost ||
      (s.tide && keep === 'wideShot' && key && key !== keep) ||
      (rail && keep === 'passenger' && key && key !== keep) ||
      (s.stage === 6 && ['camera', 'fountain'].includes(keep) && points[key]?.who === id && !has(a, key))
    const relayNext = linked && id === 0
    const solo = duet && has(a, 'piano')
    // Switching between a meeting and a relay always replaces the old
    // pair. Queuing incompatible alternatives would deadlock both.
    const replacing = shared && a.orders.some((o) => joint(o.key)) && !relayNext
    const more = solo || relayNext || (side && !replacing) || (append && !replacing)
    const dest = ids.length > 1 && !key ? { x: p.x + (id - 1) * 37, y: p.y + Math.abs(id - 1) * 26 } : p
    if (order(s, id, dest, key, !!more)) {
      ok++
      if (side) prior = keep
      if (solo) auto = true
    }
  }
  if (shared && ok !== ids.length) {
    restorePlan(s, rollback)
    return { ok: false }
  }
  if (ok && s.mode !== 'classic') dropOrphans(s)
  return { ok: !!ok, prior, auto, linked }
}
