// Chapters 05 onwards use a shared 30 Hz field clock.
// A turn is a continuous scene with a real walking distance. A decision
// is a boundary on that clock. Waiting for input never consumes a tick.
export const names = ['青龙', '白狐', '墨子']
export const seconds = (t) => (t / 30).toFixed(1)
export const clip = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const axis = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
export const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const point = (x, y) => ({ x, y })
export const here = (a) => point(a.x, a.y)
export const mix = (a, b, t) => a + (b - a) * t
export const between = (a, b, t) => point(mix(a.x, b.x, t), mix(a.y, b.y, t))
export const stamp = (t) =>
  String(Math.floor(t / 1800)).padStart(2, '0') + ':' + String(Math.floor(t / 30) % 60).padStart(2, '0')
export const teamMember = ([x, y, face = 0], id) => ({
  x,
  y,
  id,
  face,
  stride: 0,
  orders: [],
  moving: false,
  speed: 0,
  path: [],
  behavior: 'idle',
  since: 0,
})
export function initialField(m, hard, edition, context = {}) {
  const s = {
    mode: m.key,
    stage: 17 + m.number,
    hard,
    edition: edition % 12,
    tick: 0,
    began: 0,
    stageTick: 0,
    guards: [],
    events: [],
    team: [],
    found: {},
    alarms: 0,
    errors: 0,
    exit: null,
    end: null,
    puzzle: null,
    ops: {
      context: structuredClone(context),
      phase: 0,
      from: 0,
      live: false,
      plan: {},
      history: [],
      film: [],
      proof: {},
      hint: '',
      choices: [],
    },
  }
  m.create(s)
  return s
}
export function stop(s, phase, hint = '') {
  Object.assign(s.ops, { phase, from: s.tick, live: false, hint })
}
export function log(s, who, text, detail = '', tone = 0) {
  const event = { t: s.tick, who, text, detail, tone }
  s.ops.history.push(event)
  return event
}
export function find(s, key, title, desc) {
  if (!s.found[key]) log(s, title, '新物证', desc, 1)
  s.found[key] = true
  s.ops.proof[key] = [title, desc]
}
export function face(a, dir, limit = 0.28) {
  a.face += clip(angle(a.face, dir), -limit, limit)
}
export function act(s, a, behavior, force = false) {
  if (a.behavior !== behavior || force) {
    a.behavior = behavior
    a.since = s.tick
  }
}
export function walkTo(a, ...targets) {
  a.path = targets.filter(Boolean).map(here)
}
export function move(s, a, max = 115) {
  a.moving = false
  while (a.path.length && dist(a, a.path[0]) < 0.001) a.path.shift()
  if (!a.path.length) {
    a.speed = 0
    return true
  }
  const p = a.path[0],
    d = dist(a, p),
    dir = axis(a, p)
  face(a, dir, 0.237)
  const alignment = clip(1 - Math.abs(angle(a.face, dir)) / 1.71, 0.1)
  const braking = a.path.length === 1 ? clip(Math.sqrt(d / 20), 0.27) : 1
  a.speed = Math.min((a.speed || 0) + max * 0.18, max * alignment * braking)
  const distance = Math.min(d, a.speed / 30),
    old = a.stride
  Object.assign(a, between(a, p, distance / d))
  a.stride += distance / 10.15
  a.moving = distance > 0.001
  if (Math.floor(old / Math.PI) !== Math.floor(a.stride / Math.PI)) a.stepAt = s.tick
  if (distance >= d) {
    a.path.shift()
    if (!a.path.length) {
      a.speed = 0
      return true
    }
  }
  return false
}
export function menuRow(key, label, values, extra = {}) {
  return {
    key,
    label,
    items: values.map(([value, text, why, disabled = false]) => ({ value, text, why, disabled })),
    ...extra,
  }
}
export function selectOrder(s, m, key, value) {
  if (s.ops.live || s.end) return false
  const menu = m.board(s)
  const row = [...menu.rows, ...(menu.mapRows || [])].find((x) => x.key === key)
  if (!row || row.locked || !row.items.some((x) => x.value === value && !x.disabled)) return false
  s.ops.plan[key] = value
  m.adjust?.(s, key, value)
  return true
}
export function beginField(s, m) {
  const o = s.ops
  if (o.live || s.end) return false
  const menu = m.board(s)
  if (
    menu.rows.some(
      (row) => !row.locked && !row.items.some((x) => x.value === o.plan[row.key] && !x.disabled),
    ) ||
    menu.block
  )
    return false
  o.hint = ''
  o.live = true
  o.from = s.tick
  o.choices.push({ t: s.tick, phase: o.phase, plan: { ...o.plan } })
  m.begin?.(s)
  return o.live
}
export function advanceField(s, m) {
  if (!s.ops.live || s.end) return false
  s.tick++
  s.stageTick++
  m.tick(s)
  if (s.end) s.ops.live = false
  return true
}
export function score(s, rewinds, items) {
  const total = clip(
    (s.end === 'won' ? 500 : 0) +
      items.reduce((v, [, ok, , points]) => v + (ok ? points : 0), 0) -
      Math.min(160, s.errors * 40) -
      Math.min(80, rewinds * 20),
    0,
    1000,
  )
  return {
    total,
    rank: total >= 950 ? 'S' : total >= 860 ? 'A' : total >= 720 ? 'B' : 'C',
    achievements: items,
  }
}
// For field recordings we store keyframes, never the canvas or transient UI.
export function fieldTape(s) {
  return {
    mode: s.mode,
    hard: s.hard,
    edition: s.edition,
    tick: s.tick,
    team: structuredClone(s.team),
    ops: structuredClone(s.ops),
    found: { ...s.found },
    end: s.end,
    exit: s.exit,
  }
}
