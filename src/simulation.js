import { operatives, points, objectives, patrols, starts } from './level.js'
import { distance, clamp, vertices, nav } from './navigation.js'

export const DT = 1 / 30
export const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
export const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export const coneAngle = 0.5
export const where = (p) => ({ x: p.x, y: p.y })
const countDown = (t) => (t <= DT + 1e-8 ? 0 : t - DT)
function turn(a, angle, radians) {
  a.face += clamp(angleDelta(a.face, angle), -radians * DT, radians * DT)
}
function walk(a, p, speed) {
  const d = distance(a, p),
    n = Math.min(d, speed * DT)
  if (d > 0) {
    turn(a, direction(a, p), a.guard ? 3.6 : 12)
    a.x += ((p.x - a.x) * n) / d
    a.y += ((p.y - a.y) * n) / d
    a.stride += n / 6
    a.moving = true
  }
  return n >= d
}
function makeGuards(stage) {
  return patrols(stage).map(([range, speed, coords], i) => {
    let route = vertices(coords)

    return {
      ...route[0],
      guard: true,
      range,
      speed,
      route,
      next: 1,
      dir: 1,
      face: direction(route[0], route[1]),
      stride: 0,
      wait: i * 0.54,
      investigate: 0,
      detour: [],
      returnTo: null,
      concern: 0,
    }
  })
}
function deploy(stage) {
  return starts[Math.max(0, stage - 1)].map(([x, y], i) => ({
    id: i,
    x,
    y,
    face: stage === 3 ? 2.3 : -0.58,
    stride: 0,
    orders: [],
    cd: 0,
    active: 0,
    risk: 0,
    delay: 0,
    gone: false,
    seen: false,
  }))
}
export function initial(hard = false) {
  return {
    stage: 0,
    hard,
    tick: 0,
    stageTick: 0,
    team: deploy(0),
    guards: makeGuards(0),
    clue: false,
    window: 0,
    alarms: 0,
    skills: 0,
    lure: null,
    end: null,
    events: [],
    exit: null,
  }
}
export function order(s, id, p, key = null, append = false) {
  const a = s.team[id]
  if (a.gone || s.end || (key && !objectives(s).includes(key))) return false
  const map = nav(s.stage)
  const start = append && a.orders.length ? a.orders.at(-1).dest : a
  const dest = key ? where(points[key]) : map.nearest(p)
  const path = dest && map.path(start, dest)
  if (!path || (append && a.orders.length >= 10)) return false
  if (!append) a.orders = []
  a.orders.push({ dest, path, key, work: 0 })
  return true
}
export function cast(s, id, target) {
  let a = s.team[id]
  if (s.end || a.cd > 0 || a.gone) return false
  const skill = operatives[id]
  if (id === 2) {
    const p = target && nav(s.stage).nearest(target)
    if (!p) return false
    s.lure = p
    for (let g of s.guards) {
      if (distance(g, p) > 260) continue
      const path = nav(s.stage).path(g, p)
      if (!path) continue
      g.returnTo = g.returnTo || where(g)
      g.detour = path
      g.investigate = skill.duration
      g.wait = 0
      g.concern = 0
    }
  }
  a.cd = skill.cd
  a.active = skill.duration
  s.skills++
  s.events.push({ type: 'skill', id })
  return true
}
function guardStep(s, g) {
  g.moving = false
  g.wait = countDown(g.wait)
  g.concern = countDown(g.concern)
  if (g.concern > 0) {
    turn(g, direction(g, g.lastSeen), 4)
    return
  }
  if (g.investigate > 0) {
    g.investigate = countDown(g.investigate)
    if (!g.investigate) {
      g.detour = nav(s.stage).path(g, g.returnTo) || []
      g.returnTo = null
    } else if (!g.detour.length) {
      g.face += DT * 1.5
      return
    }
  }
  if (g.detour.length) {
    if (walk(g, g.detour[0], g.speed * 1.3)) g.detour.shift()
    return
  }
  const p = g.route[g.next]
  if (g.wait > 0) {
    if (g.wait < 0.95) turn(g, direction(g, p), 3.8)
    return
  }
  if (walk(g, p, g.speed * (s.hard ? 1.15 : 1))) {
    if (g.next === 0 || g.next === g.route.length - 1) {
      g.dir *= -1
      g.wait = 1.75
    }
    g.next += g.dir
  }
}
export function sees(s, g, a) {
  let d = distance(g, a)
  if (d > g.range || a.gone || (a.id === 1 && a.active > 0 && d > 23)) return false
  if (d > 18 && Math.abs(angleDelta(g.face, direction(g, a))) > coneAngle) return false
  return nav(s.stage).clear(g, a, false)
}
function observe(s, a) {
  let level = 0,
    watcher = null
  for (let g of s.guards) {
    if (!sees(s, g, a)) continue
    const amount = 1.3 - (0.64 * distance(a, g)) / g.range
    if (amount > level) {
      level = amount
      watcher = g
    }
  }
  a.seen = !!level
  if (level) {
    const rate = (s.hard ? 0.68 : 0.46) * (s.team[0].active > 0 ? 0.2 : 1)
    a.risk += rate * level * DT
    if (a.risk > 0.38 && watcher.investigate <= 0) {
      watcher.lastSeen = where(a)
      watcher.concern = 1.55
    }
    if (a.risk >= 1 && !a.alert) {
      a.alert = true
      s.alarms++
      s.events.push({ type: 'alarm', id: a.id })
    }
    if (a.risk >= 1.55) {
      s.end = 'lost'
      s.events.push({ type: 'lost', id: a.id })
    }
  } else {
    a.risk = Math.max(0, a.risk - DT * 0.48)
    if (!a.risk) a.alert = false
  }
}
function advance(s) {
  s.stage++
  s.stageTick = 0
  if (s.stage >= 2) {
    s.guards = makeGuards(s.stage)
    s.team = deploy(s.stage)
    s.lure = null
    s.window = 0
  }
  s.events.push({ type: 'stage', stage: s.stage })
}
function interact(s, a, o) {
  const k = o.key
  if (!k || !objectives(s).includes(k)) {
    a.orders.shift()
    return
  }
  if (k === 'tape' && (!s.window || s.operator === a.id)) {
    o.work = 0
    return
  }
  o.work += DT
  if (o.work + 1e-7 < points[k].time) return
  a.orders.shift()
  if (k === 'piano') {
    s.window = 15
    s.operator = a.id
    s.events.push({ type: 'piano' })
  } else if (k === 'clue') {
    s.clue = true
    s.events.push({ type: 'clue' })
  } else if (k === 'boat' || k === 'van') {
    a.gone = true
    a.orders = []
    s.events.push({ type: 'evac', id: a.id })
    a.risk = 0
    a.seen = false
    a.alert = false
    s.exit = s.exit && s.exit !== k ? 'split' : k
    if (s.team.every((t) => t.gone)) {
      s.end = 'won'
      s.events.push({ type: 'won' })
    }
  } else advance(s)
}
export function step(s) {
  if (s.end) return
  s.tick++
  s.stageTick++
  if (s.window > 0) {
    s.window = distance(s.team[s.operator], points.piano) > 26 ? 0 : countDown(s.window)
    if (!s.window) s.events.push({ type: 'expire' })
  }
  for (let g of s.guards) guardStep(s, g)
  for (let a of s.team) {
    a.cd = countDown(a.cd)
    a.active = countDown(a.active)
    if (a.id === 2 && !a.active) s.lure = null
    a.moving = false
    if (a.gone) continue
    if (a.delay > 0) a.delay = countDown(a.delay)
    else if (a.orders.length) {
      const o = a.orders[0]
      if (o.path.length) {
        if (walk(a, o.path[0], (s.team[0].active > 0 ? 85 : 105) * (a.id === 1 ? 1.06 : 1)))
          o.path.shift()
      } else {
        const before = s.stage
        interact(s, a, o)
        if (s.stage !== before || s.end) return
      }
    }
    if (!a.gone) {
      observe(s, a)
      if (s.end) return
    }
  }
}
// Store snapshots every 8 ticks. Events are drained by the host and must not replay.
export class Timeline {
  constructor(s) {
    this.reset(s)
  }
  reset(s) {
    this.frames = []
    this.save(s)
  }
  save(s) {
    this.frames.push(structuredClone({ ...s, events: [] }))
    if (this.frames.length > 116) this.frames.shift()
  }
  back(s, seconds) {
    const t = s.tick - Math.round(seconds / DT)
    while (this.frames.length > 1 && this.frames.at(-1).tick > t) this.frames.pop()
    return structuredClone(this.frames.at(-1))
  }
}
export function report(s, rewinds) {
  const achievements = [
    ['无声行动', !s.alarms],
    ['隐秘航线', s.clue],
    ['一气呵成', !rewinds],
    ['争分夺秒', (s.tick - (s.began || 0)) * DT <= 120],
  ]
  const total = clamp(
    750 +
      (s.clue ? 150 : 0) +
      (!s.alarms ? 100 : 0) -
      s.alarms * 65 -
      Math.min(150, rewinds * 20) -
      Math.floor(Math.max(0, (s.tick - (s.began || 0)) * DT - 120)),
    0,
    1000,
  )
  return {
    achievements,
    total,
    rank: total >= 970 ? 'S' : total >= 830 ? 'A' : total >= 680 ? 'B' : 'C',
  }
}

// A forecast is a disposable branch of the exact fixed-step simulation.
// Stop at the first scene change. Never write the branch into the real history.
export function simulatePlan(source, plans, seconds = 12) {
  const state = structuredClone({ ...source, events: [] })
  for (const [i, p] of Object.entries(plans)) cast(state, +i, p === true ? null : p)
  let frames = [],
    alarmAt = null,
    end = null
  for (let i = 0; i <= Math.round(seconds / DT); i++) {
    if (i > 0) step(state)
    if (state.alarms > source.alarms && alarmAt == null) alarmAt = i * DT
    if (state.stage !== source.stage) {
      end = 'stage'
      break
    }
    state.events = []
    if (i % 3 === 0 || state.end) frames.push(structuredClone(state))
    if (state.end) {
      end = state.end
      break
    }
  }
  return { frames, alarmAt, end }
}
