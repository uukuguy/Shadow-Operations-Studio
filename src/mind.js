// Only sampleEyes can see the world. The decision functions below take
// a private notebook and time, never the squad, its orders or its plans.
import { halls, profiles, panels } from './atrium.js'
const PI = Math.PI
export const angleOf = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const span = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const sat = (n) => Math.max(0, Math.min(1, n))
export const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
export const visionAngle = (m) => (m.hard ? 1.21 : 1.08)
export const visionLength = (m) => (m.hard ? 685 : 625)
export const lookAngle = (c) => c.face + (c.look || 0)
export const eyes = (c, m, p, limit = visionLength(m)) =>
  span(c, p) <= limit && Math.abs(delta(lookAngle(c), angleOf(c, p))) <= visionAngle(m)
export const panelSegments = (h) =>
  panels.map(({ x, y }, i) => {
    const a = (h.turn * (i === 0 ? 1 : -1) * PI) / 2
    const w = 107 * Math.cos(a),
      d = 65 * Math.sin(a)
    return [
      { x: x - w, y: y - d },
      { x: x + w, y: y + d },
    ]
  })
// The gallery is transparent. Tall hedges, the lift, moving press cart
// and the two bronze-backed walls share this ray model with the overlay.
const fixed = [
  [149, 166, 163, 200],
  [163, 200, 316, 200],
  [316, 200, 328, 165],
  [396, 263, 407, 311],
  [135, 272, 201, 292],
  [129, 284, 92, 342],
  [363, 513, 375, 545],
  [1224, 470, 1257, 507],
  [1332, 285, 1370, 310],
  [1161, 272, 1192, 306],
  [153, 646, 130, 729],
  [1439, 657, 1423, 734],
].map(([x, y, u, v]) => [
  { x, y },
  { x: u, y: v },
])
export function blockers(h) {
  const list = [...fixed, ...panelSegments(h)]
  if (h.turn < 0.08)
    list.push([
      { x: 773, y: 390 },
      { x: 813, y: 390 },
    ])
  if (h.cart && h.cart.fade > 0.25)
    list.push([
      { x: h.cart.x - 48, y: h.cart.y },
      { x: h.cart.x + 48, y: h.cart.y },
    ])
  return list
}
export function firstHit(list, x, y, dx, dy, max) {
  let r = max
  for (let i = 0; i < list.length; i++) {
    const pair = list[i],
      a = pair[0],
      b = pair[1]
    const ex = b.x - a.x,
      ey = b.y - a.y,
      denom = dx * ey - dy * ex
    if (Math.abs(denom) < 1e-7) continue
    const ax = a.x - x,
      ay = a.y - y,
      t = (ax * ey - ay * ex) / denom
    if (t <= 0.0001 || t >= r) continue
    const along = (ax * dy - ay * dx) / denom
    if (along >= 0 && along <= 1) r = t
  }
  return r
}
export const visible = (obstacles, p, q) => firstHit(obstacles, p.x, p.y, q.x - p.x, q.y - p.y, 1) === 1
export function notebook(edition, hard) {
  // Each of the 12 files has a different combination of temperament and habitual meeting point.
  return {
    personality: edition % 4,
    first: (edition + Math.floor(edition / 4)) % 3,
    alternative: edition % 2 ? 1 : 2,
    hard,
    seen: [null, null, null],
    glimpse: [0, 0, 0],
    light: [0, 0, 0],
    footstep: null,
    inspectUntil: 0,
    flow: [null, null, null],
    avoid: [0, 0, 0],
    refused: [0, 0, 0],
    views: 0,
    lastBadge: null,
    alertUntil: 0,
    reason: '刚进场，还没有认出核验人员。',
    visual: 0,
  }
}
export function strength(m, v, tick) {
  if (!v) return 0
  if (v.inView) return 1
  const life = profiles[m.personality].span * (m.hard ? 1.25 : 1) * (v.badge ? 1 : 0.69)
  return sat(1 - ((tick - v.at) / 30 + v.checked) / life)
}
export function witness(m, tick, id, p, badge) {
  const old = m.seen[id]
  const fresh = !old || !old.inView || (!old.display && badge) || !!old.lift
  if (badge && fresh) {
    // Two different public displays in quick succession make him wary of
    // being steered. A sightline briefly occluded within one display
    // cannot be counted as a new use of a skill.
    if (m.lastBadge != null && tick - m.lastBadge > 8 * 30 && tick - m.lastBadge <= 32 * 30)
      m.alertUntil = tick + 13 * 30
    if (m.lastBadge == null || tick - m.lastBadge > 8 * 30) m.lastBadge = tick
  }
  m.seen[id] = {
    x: p.x,
    y: p.y,
    at: tick,
    checked: 0,
    badge: !!(badge || old?.badge),
    display: !!badge,
    inView: true,
  }
  if (fresh) {
    m.views++
    m.visual = tick
    return !old || (badge && !old.display) || tick - old.at > 30 || !!old.lift
  }
  return false
}
export function expire(m, c, tick, obstacles) {
  for (const [id, v] of m.seen.entries()) {
    if (!v || v.inView) continue
    if (!v.lift && tick - v.at > 30 && eyes(c, m, v, 285) && visible(obstacles, c, v))
      v.checked += 2 / 30
    if (strength(m, v, tick) <= 0) m.seen[id] = null
  }
  if (m.footstep && tick >= m.inspectUntil) m.footstep = null
}
function density(people, p, r) {
  let n = 0
  for (const a of people)
    if ((a.fade == null || a.fade > 0.4) && Math.abs(a.x - p.x) < r && span(a, p) < r) n++
  return n
}
export function sampleEyes(h, team, tick, people, obstacles) {
  const c = h.courier,
    m = h.mind
  const notices = []
  for (const a of team) {
    const id = a.id
    const last = m.seen[id]
    const d = span(c, a)
    const pass = id === 0 && a.active > 0
    const blend = id === 1 && a.active > 0
    const run = a.moving && (a.orders?.[0]?.pace ?? a.pace) === 2
    const slow = a.moving && (a.orders?.[0]?.pace ?? a.pace) === 1
    const busy = id === 2 && a.active > 0
    if (a.inLift) {
      if (last?.inView) {
        // Even knowledge about the elevator must come from a sighting.
        last.inView = false
        if (span(last, a) < 35) {
          last.lift = true
          notices.push({ id, kind: 'lift' })
        }
      }
      m.glimpse[id] = m.light[id] = 0
      continue
    }
    const clear = visible(obstacles, c, a)
    const ahead = eyes(c, m, a) || d < 37
    const crowd = density(people, a, 86)
    const range = pass
      ? visionLength(m)
      : blend
        ? 32
        : run
          ? 310
          : busy
            ? 216
            : last?.badge
              ? 339
              : last
                ? 209
                : slow
                  ? 73
                  : 118
    const canSee =
      clear && ahead && d <= range * (pass ? 1 : (m.hard ? 1.26 : 1) * Math.max(0.53, 1 - 0.14 * crowd))
    if (canSee) {
      m.glimpse[id] = sat(
        m.glimpse[id] + (pass ? 0.19 : run ? 0.094 : blend ? 0.038 : 0.058) * (m.hard ? 1.35 : 1),
      )
      if (m.glimpse[id] >= 1) {
        const wasAlert = m.alertUntil
        if (witness(m, tick, id, a, pass))
          notices.push({ id, kind: m.alertUntil > wasAlert ? 'pattern' : pass ? 'badge' : 'notice' })
      }
    } else {
      m.glimpse[id] = Math.max(0, m.glimpse[id] - 0.072)
      if (last?.inView) last.inView = false
      if (
        run &&
        a.stepAt === tick &&
        d < (m.hard ? 229 : 189) &&
        !blend &&
        (!m.inspectUntil || tick > m.inspectUntil + 40)
      ) {
        m.footstep = { x: Math.round(a.x / 36) * 36, y: Math.round(a.y / 36) * 36 }
        m.inspectUntil = tick + 34
        notices.push({ kind: 'sound', id })
      }
    }
    m.light[id] = canSee ? m.glimpse[id] : 0
  }
  // Changes in the crowd affect only parts of the building the courier has seen.
  if (tick % 12 === 0)
    for (const [i, p] of halls.entries()) {
      if (eyes(c, m, p) && visible(obstacles, c, p))
        m.flow[i] = { at: tick, n: Math.min(5, density(people, p, 193)) }
    }
  expire(m, c, tick, obstacles)
  return notices
}
// A glance for confirmation is directed at a memory, never at the actor.
// A player who slips out of view can make him spend time checking empty space.
export function glance(m, here, tick) {
  let best = null,
    weight = 0
  for (const [id, v] of m.seen.entries()) {
    if (!v || v.lift || v.inView || span(here, v) > visionLength(m)) continue
    const value = (strength(m, v, tick) * (v.badge ? 1.4 : 1)) / (1 + span(here, v) / 320)
    if (value > weight) {
      weight = value
      best = { id, x: v.x, y: v.y, at: v.at }
    }
  }
  return best
}
export function rememberedFlow(m, i, tick) {
  const f = m.flow[i]
  return f ? Math.round(f.n * sat(1 - (tick - f.at) / 540)) : 0
}
export function heat(m, v, tick, i) {
  if (!v || v.lift) return 0
  const p = halls[i]
  // A witness by an entrance affects all three approaches, most strongly the
  // one by which they were last seen. There is no advance knowledge of a move.
  const horizontal = sat(1 - Math.abs(p.x - v.x) / 565)
  const local = sat(1 - span(v, p) / 478)
  const proximity = 0.63 * local + 0.37 * horizontal * sat((1020 - Math.abs(v.y - p.y)) / 895)
  return strength(m, v, tick) * (v.badge ? 1.52 : 0.96) * proximity
}
export function assess(m, tick) {
  const profile = profiles[m.personality]
  const hurry = m.personality === 1 && tick > 780
  const wary = tick < m.alertUntil
  return halls.map((p, i) => {
    const n = rememberedFlow(m, i, tick)
    const pressures = m.seen.map((v) => heat(m, v, tick, i))
    const risk = Math.min(1.5, Math.max(...pressures) + pressures.reduce((a, b) => a + b, 0) * 0.12)
    const closed = m.avoid[i] > tick
    const recentlyRefused = sat((m.refused[i] - tick) / (30 * 27))
    const likes = m.first === i ? 21 : (m.first + m.alternative) % 3 === i ? 7 : 0
    const direct = i === 1 && m.personality === 1 ? 6 : 0
    const cover = (m.personality === 3 ? -2.1 : 1.45) * n
    const base = 48 + likes + direct
    const penalty = (hurry ? 56 : 100) * risk * profile.bias * (wary ? 0.64 : 1)
    const hesitation = recentlyRefused * 67
    const score = Math.round(base + cover - penalty - hesitation - (closed ? 100 : 0))
    return {
      i,
      n,
      risk,
      closed,
      score,
      base,
      crowd: Math.round(cover),
      pressure: Math.round(penalty),
      hesitation: Math.round(hesitation),
      source: pressures.indexOf(Math.max(...pressures)),
    }
  })
}
export function decide(m, tick, current = null) {
  const rows = assess(m, tick)
  const profile = profiles[m.personality]
  // A recently rejected meeting place is a last resort, not an
  // ordinary alternative on the very next sweep.
  const open = rows.filter((r) => !r.closed && m.refused[r.i] <= tick)
  const best = (open.length ? open : rows.slice()).sort((a, b) => b.score - a.score || a.i - b.i)[0]
  const old = current == null ? null : rows[current]
  const chasing = m.alertUntil > tick
  const inertia = profile.inertia + (chasing ? 18 : 0)
  const pick =
    old && !old.closed && (old.risk < profile.limit || chasing) && best.score - old.score < inertia
      ? old
      : best
  const risky = old && old.i !== pick.i ? old : rows[m.first]
  const avoid = pick.i !== risky.i && risky.risk > 0.085 && !risky.closed
  const reason =
    chasing && pick === old
      ? '重复亮证，先守住原路线'
      : avoid
        ? ['青龙', '白狐', '墨子'][risky.source] + '在' + halls[risky.i].short + '附近露过面'
        : rows.some((q) => q.closed)
          ? '上次交接中断，换个位置'
          : pick.i === m.first
            ? '按原先约定前往'
            : pick.n && m.personality !== 3
              ? '人群能挡住视线'
              : '选择较少人留意的路'
  return { site: pick.i, rows, reason, avoid, wait: pick.risk >= profile.limit && !pick.closed }
}
