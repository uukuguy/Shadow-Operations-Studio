// The bridge is a moving link, not a walkable mask. Its clock, rotation,
// passengers, navigation estimates, HUD and future timetable all use ticks.
import { paces } from './stride.js'
const FPS = 30
const berth = 8 * FPS
const interval = 12 * FPS
const hold = 8 * FPS
const radius = 526,
  depth = 279
export const hub = { x: 784, y: 456 }
export const quayNames = ['北馆', '东船', '南埠', '西塔', '桥心']
export function radial(angle, length = 1) {
  return { x: hub.x + radius * length * Math.sin(angle), y: hub.y - depth * length * Math.cos(angle) }
}
export const docks = [0, 1, 2, 3].map((n) => radial((n * Math.PI) / 2))
docks.push(hub)
export const shore = [
  Array.from({ length: 84 }, (_, i) => {
    const a = (i * Math.PI * 2) / 84
    return [hub.x + Math.sin(a) * 488, hub.y - Math.cos(a) * 256]
  }).flat(),
  [
    0, 0, 1586, 0, 1586, 630, 1500, 625, 1399, 610, 1390, 548, 1456, 531, 1405, 488, 1380, 391, 1332,
    229, 1454, 186, 1347, 172, 1256, 190, 1170, 174, 1118, 132, 994, 132, 965, 152, 932, 138, 680, 140,
    639, 153, 594, 139, 470, 143, 329, 195, 152, 170, 184, 328, 195, 402, 181, 468, 142, 501, 118, 561,
    0, 564,
  ],
  [
    0, 560, 142, 652, 266, 694, 226, 746, 362, 798, 385, 876, 456, 889, 489, 828, 542, 853, 590, 853,
    647, 883, 656, 992, 0, 992,
  ],
  [
    973, 992, 980, 877, 1050, 860, 1081, 821, 1110, 860, 1193, 870, 1201, 807, 1293, 732, 1379, 769,
    1404, 687, 1466, 608, 1586, 601, 1586, 992,
  ],
]
export const tideStarts = [
  [799, 829],
  [704, 807],
  [895, 812],
]
export const tidePatrols = () => [
  [196, 53, [455, 702, 616, 773, 844, 796, 1028, 761, 1198, 680]],
  [186, 49, [315, 289, 474, 213, 597, 180, 881, 168, 1091, 200]],
  [192, 47, [230, 361, 199, 463, 218, 570, 326, 658]],
  [193, 48, [1210, 259, 1304, 358, 1354, 487, 1270, 620, 1166, 682]],
  [160, 41, [1112, 180, 1228, 224, 1301, 298]],
]
export function tideState(edition, hard) {
  return {
    hand: (edition * 137) % (4 * interval),
    locked: 0,
    booked: false,
    rush: false,
    tokens: hard ? 1 : 2,
    rides: 0,
  }
}
export function bridgeClock(s, ahead = 0) {
  const ticks = Math.round(ahead * FPS)
  const frozen = s.tide.locked + (s.tide.booked ? hold : 0)
  const hand =
    s.tide.hand + (s.tide.rush ? berth - (s.tide.hand % interval) : 0) + Math.max(0, ticks - frozen)
  const locked = Math.max(0, frozen - ticks)
  const q = Math.floor(hand / interval)
  const phase = hand % interval
  const turn = phase >= berth
  const k = turn ? (phase - berth) / (interval - berth) : 0
  const rotation = ((q + k * k * (3 - 2 * k)) * Math.PI) / 2
  const remain = locked + (turn ? interval : berth) - phase
  const tide = (s.tick + ticks + s.edition * 73) % (20 * FPS)
  const flat = tide < 7 * FPS
  return {
    turn,
    q: q % 4,
    rotation,
    remain,
    next: Math.ceil(remain / FPS),
    label: turn ? '转向' + (q % 2 ? '南北' : '东西') : q % 2 ? '东西' : '南北',
    locked: Math.ceil(locked / FPS),
    flat,
    wave: tide / (20 * FPS),
    tideNext: Math.ceil(((flat ? 7 : 20) * FPS - tide) / FPS),
    left: Math.max(0, (s.hard ? 155 : 245) - (s.tick + ticks - (s.began ?? 0)) / FPS),
  }
}
export function bookBridge(s) {
  const t = s.tide
  if (!t || t.locked || !t.tokens || t.hand % interval >= berth) return false
  t.rush = false
  t.booked = !t.booked
  return true
}
// Entry and the rotating hub are safe to carry. Once a passenger commits
// to walking OUT, protect the whole exit, even if only one tick remains.
export const leaving = (s) => s.team.some((a) => onBoard(a)?.phase === 'out')
export function rushBridge(s) {
  const h = s.tide
  if (!h || h.locked || !h.tokens || h.hand % interval >= berth || leaving(s)) return false
  h.booked = false
  h.rush = !h.rush
  return true
}
export function advanceBridge(s) {
  const h = s.tide
  if (h.rush) {
    h.rush = false
    h.hand += berth - (h.hand % interval)
    h.tokens--
  }
  if (h.booked) {
    h.booked = false
    h.tokens--
    h.locked = hold
  }
  if (h.locked) h.locked--
  else h.hand++
}
const onHub = (p) => Math.hypot(p.x - hub.x, p.y - hub.y) < 1
function nearestDock(p) {
  if (onHub(p)) return 4
  return (4 + Math.round((Math.atan2((p.x - hub.x) / radius, (hub.y - p.y) / depth) * 2) / Math.PI)) % 4
}
const aligned = (clock, n) => !clock.turn && (n + clock.q) % 2 === 0
const crossing = 75 // ticks from either landing to centre
// Also used for route estimates. A boarded passenger rides the actual half
// of the deck on which they stand. Disembark only after a stable connection.
function transit(o, clock) {
  if (!o.phase) {
    if (o.from !== 4 && (!aligned(clock, o.from) || clock.remain < 12)) return
    o.side = o.from === 4 ? 1 : o.from === clock.q ? 1 : -1
    o.d = o.from === 4 ? 0 : crossing
    o.phase = o.from === 4 ? 'hub' : 'in'
  }
  if (o.phase === 'in') {
    if (--o.d === 0) o.phase = 'hub'
  }
  if (o.phase === 'hub') {
    if (o.to === 4) return true
    if (aligned(clock, o.to) && clock.remain >= crossing + 1) {
      o.side = o.to === clock.q ? 1 : -1
      o.phase = 'out'
    }
  } else if (o.phase === 'out' && ++o.d >= crossing) return true
  return false
}
const pathLength = (a, path) =>
  path.reduce((sum, p, i) => sum + Math.hypot(p.x - (path[i - 1] || a).x, p.y - (path[i - 1] || a).y), 0)
export const onBoard = (a) => (a.orders[0]?.path[0]?.phase ? a.orders[0].path[0] : null)
export function clearOrders(a) {
  const leg = onBoard(a)
  a.orders = leg ? [{ dest: { x: leg.x, y: leg.y }, path: [leg], key: null, work: 0 }] : []
  a.delay = 0
}
export function tidePath(s, a, map, start, dest) {
  const from = nearestDock(start),
    to = nearestDock(dest)
  const across = from === 4 || to === 4
  if (from === 4 && to === 4) return []
  const path = across ? null : map.path(start, dest)
  if (!across && (a.route === 'shore' || from === to)) return path
  if (across && a.route !== 'deck') {
    // At the camera the direct arm can be a full turn away. Consider getting
    // off at a different stop, then walking the rest of the way, and vice versa.
    let best = null,
      bestTime = Infinity
    for (let i = 0; i < 4; i++) {
      const before = from === 4 ? [] : map.path(start, docks[i])
      const after = to === 4 ? [] : map.path(docks[i], dest)
      if (!before || !after) continue
      const f = from === 4 ? 4 : i,
        t = to === 4 ? 4 : i
      const leg = { ...docks[t], from: f, to: t },
        copy = { ...leg }
      const speed = (a.id === 1 ? 111.3 : 105) * paces[a.pace || 0].speed
      const first = pathLength(start, before) / speed,
        last = pathLength(docks[t], after) / speed
      if (first + last + crossing / FPS >= bestTime) continue
      for (let n = 1; n <= 40 * FPS; n++) {
        if (transit(copy, bridgeClock(s, first + a.delay + n / FPS))) {
          const elapsed = first + last + n / FPS
          if (elapsed < bestTime) {
            best = [...before, leg, ...after]
            bestTime = elapsed
          }
          break
        }
      }
    }
    return best
  }
  const begin = docks[from],
    end = docks[to]
  const before = from === 4 ? [] : map.path(start, begin)
  const after = to === 4 ? [] : map.path(end, dest)
  if (!before || !after) return path
  const leg = { ...end, from, to }
  if (a.route !== 'deck' && path) {
    // Compare a normal walk to waiting and riding, preferring the sheltered
    // bridge for close calls. Once issued, a route stays fixed until edited.
    const speed = (a.id === 1 ? 111.3 : 105) * paces[a.pace || 0].speed
    const first = pathLength(start, before) / speed
    const last = pathLength(end, after) / speed
    const spare = pathLength(start, path) / speed - first - last + 1.4
    if (spare < 5) return path
    const copy = { ...leg }
    let arrived = false
    for (let n = 1; n <= spare * FPS; n++) {
      if (transit(copy, bridgeClock(s, first + a.delay + n / FPS))) {
        arrived = true
        break
      }
    }
    if (!arrived) return path
  }
  return [...before, leg, ...after]
}
export function cross(s, a, o) {
  const leg = o.path[0],
    clock = bridgeClock(s)
  const before = leg.phase
  const oldD = leg.d
  const done = transit(leg, clock)
  if (!leg.phase) {
    a.cover = { x: a.x, y: a.y }
    return
  }
  if (!before) s.tide.rides++
  const p = done ? leg : radial(clock.rotation, (leg.side * leg.d) / crossing)
  // Subtract motion of the deck itself. Waiting at the hub shouldn't
  // animate a walk cycle and a rotating bridge must not turn feet sideways.
  const delta = leg.d - (oldD ?? (leg.from === 4 ? 0 : crossing))
  if (delta) {
    const step = radial(clock.rotation, (leg.side * delta) / crossing)
    const dx = step.x - hub.x,
      dy = step.y - hub.y
    a.moving = true
    a.face = Math.atan2(dy, dx)
    const phase = Math.floor(a.stride / Math.PI)
    a.stride += Math.hypot(dx, dy) / 6
    if (phase !== Math.floor(a.stride / Math.PI)) a.stepAt = s.tick
    a.deckStep = s.tick
  } else if (leg.to !== 4) {
    a.face = Math.atan2(leg.y - hub.y, leg.x - hub.x)
  }
  a.x = p.x
  a.y = p.y
  if (done) {
    a.cover = { x: a.x, y: a.y }
    o.path.shift()
  }
}
export function routeLine(a) {
  return [
    a,
    ...a.orders.flatMap((o) =>
      o.path.flatMap((p) => (p.from != null && p.phase !== 'out' ? [hub, p] : [p])),
    ),
  ]
}
export const rideLabel = (a) => {
  const leg = a.orders[0]?.path[0]
  return leg?.from == null ? '' : !leg.phase ? '候桥' : leg.phase === 'hub' ? '候岸' : '过桥'
}

// Edit future legs in place on a planning copy. Never restart a boarding,
// force someone off a turning deck or erase partially completed work.
export function reroute(s, a, map, preference) {
  const keep = onBoard(a)
  const candidate = { ...a, route: preference }
  let start = keep || a
  const paths = []
  for (const [i, o] of a.orders.entries()) {
    if (!o.path.length) {
      paths.push([])
      start = o.dest
      continue
    }
    candidate.pace = o.pace ?? a.pace
    const path = tidePath(s, candidate, map, start, o.dest)
    if (!path) return false
    if (i === 0 && keep) path.unshift(keep)
    paths.push(path)
    start = o.dest
  }
  a.route = preference
  a.orders.forEach((o, i) => {
    o.path = paths[i]
  })
  return true
}
