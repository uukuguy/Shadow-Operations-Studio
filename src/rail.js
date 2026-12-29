// Train space is continuous. Each car uses the same local pixel coordinates,
// with a narrow doorway between cars and wider passing places in the cabins.
export const CAR = 1586,
  LENGTH = CAR * 8
export const cars = ['会议车', '卧铺车', '餐车', '观景车', '客车', '行李车', '乘务车', '车尾露台']
export const carOf = (x) => Math.min(7, Math.max(0, Math.floor(x / CAR)))
export const coach = (number, x, y) => ({ x: (number - 1) * CAR + x, y })
export const railY = [573, 622, 547, 555, 519, 561, 578, 581]
// Bounds of aisle at local x, including recesses. The train artwork occupies
// heights 215..710. Each listed node is the left edge of a new aisle span.
export const spans = [
  [
    [0, 565, 625],
    [110, 409, 597],
    [485, 535, 606],
    [1075, 438, 594],
    [1460, 565, 625],
  ],
  [
    [0, 572, 640],
    [118, 576, 660],
    [1460, 572, 640],
  ],
  [
    [0, 557, 628],
    [105, 443, 587],
    [412, 513, 579],
    [1250, 424, 587],
    [1460, 557, 628],
  ],
  [
    [0, 560, 628],
    [101, 508, 592],
    [488, 508, 661],
    [1074, 508, 590],
    [1460, 560, 628],
  ],
  [
    [0, 560, 629],
    [100, 455, 582],
    [167, 463, 546],
    [1420, 455, 589],
    [1460, 560, 629],
  ],
  [
    [0, 560, 625],
    [103, 522, 603],
    [1460, 560, 625],
  ],
  [
    [0, 560, 631],
    [98, 481, 575],
    [385, 528, 657],
    [1198, 483, 575],
    [1460, 560, 631],
  ],
  [
    [0, 557, 627],
    [117, 547, 581],
    [510, 551, 651],
    [944, 550, 581],
    [1225, 530, 652],
  ],
]
// Build safe intermediate points at each boundary for the path smoother.
const zones = spans.flatMap((list, i) => list.map(([x, top, bottom]) => [i * CAR + x, top, bottom]))
function bound(x) {
  let lo = 0,
    hi = zones.length
  while (hi - lo > 1) {
    const j = (lo + hi) >> 1
    if (zones[j][0] > x) hi = j
    else lo = j
  }
  return zones[lo]
}
const limit = (x, a, b) => Math.min(b, Math.max(a, x))
export const trainNav = {
  polys: zones.flatMap(([x, top, bottom], i) => {
    const r = zones[i + 1]?.[0] ?? LENGTH
    return [
      [
        { x, y: 215 },
        { x: r, y: 215 },
        { x: r, y: top },
        { x, y: top },
      ],
      [
        { x, y: bottom },
        { x: r, y: bottom },
        { x: r, y: 710 },
        { x, y: 710 },
      ],
    ]
  }),
  free({ x, y }) {
    const [, a, b] = bound(x)
    return x >= 84 && x <= LENGTH - 80 && y >= a && y <= b
  },
  nearest({ x, y }, r = 145) {
    const dx = limit(x, 84, LENGTH - 80),
      [, a, b] = bound(dx)
    const dy = limit(y, a + 1, b - 1)
    return Math.hypot(x - dx, y - dy) <= r ? { x: dx, y: dy } : null
  },
  clear(a, b, move = true) {
    if (!this.free(a) || !this.free(b) || (!move && carOf(a.x) !== carOf(b.x))) return false
    if (a.x > b.x) return this.clear(b, a, move)
    for (let i = 1; i < zones.length; i++) {
      const [x, top, bottom] = zones[i]
      if (x <= a.x || x > b.x) continue
      const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
      if (y < Math.max(top, zones[i - 1][1]) || y > Math.min(bottom, zones[i - 1][2])) return false
    }
    return true
  },
  ray(x, y, angle, len) {
    const car = carOf(x),
      vx = Math.cos(angle),
      vy = Math.sin(angle)
    for (let i = 0; i < len; i += 3) {
      const p = { x: x + vx * i, y: y + vy * i }
      if (carOf(p.x) !== car || !this.free(p)) return i
    }
    return len
  },
  path(start, goal) {
    if (!this.free(start) || !this.free(goal)) return null
    if (this.clear(start, goal)) return [goal]
    const reverse = start.x > goal.x,
      a = reverse ? goal : start,
      b = reverse ? start : goal
    const route = [a]
    for (let i = 1; i < zones.length; i++) {
      const [x, t, h] = zones[i]
      if (x <= a.x || x > b.x) continue
      const top = Math.max(t, zones[i - 1][1]),
        bottom = Math.min(h, zones[i - 1][2])
      if (top <= bottom) {
        route.push({ x, y: (top + bottom) / 2 })
      } else {
        // No overlap means the two walkable spans are disconnected.
        return null
      }
    }
    route.push(b)
    if (reverse) route.reverse()
    const result = []
    for (let i = 0; i < route.length - 1;) {
      let j = route.length - 1
      while (j > i + 1 && !this.clear(route[i], route[j])) j--
      result.push(route[j])
      i = j
    }
    return result
  },
}
export function railClock(s, ahead = 0) {
  const t = (s.tick - (s.began ?? s.tick)) / 30 + ahead
  const cycle = t % 80,
    stop = cycle >= 62 && cycle < 74,
    tunnel = cycle >= 30 && cycle < 46
  const bridge = cycle >= 46 && cycle < 62,
    mountains = cycle >= 74 || (t >= 80 && cycle < 30)
  // Later files rotate the restaurant's service roster. The visible dining
  // crowd, crew clock, timetable and interaction use this same phase.
  const mealOffset = [0, -3, 4, -4, 3, 1][(s.edition ?? 0) % 6]
  const service = (cycle - mealOffset + 80) % 80
  const dining = (service >= 8 && service < 35) || (service >= 53 && service < 75)
  const period = cycle < 30 ? 30 : cycle < 46 ? 46 : cycle < 62 ? 62 : cycle < 74 ? 74 : 110
  const nextMealChange = service < 8 ? 8 : service < 35 ? 35 : service < 53 ? 53 : service < 75 ? 75 : 88
  return {
    t,
    cycle,
    stop,
    tunnel,
    bridge,
    mountains,
    dining,
    service,
    mealChange: Math.ceil(nextMealChange - service - 1e-7),
    lap: Math.floor(t / 80),
    left: Math.max(0, (s.hard ? 210 : 320) - t),
    next: Math.ceil(period - cycle),
    label: stop
      ? '临时停靠'
      : tunnel
        ? '穿越隧道'
        : bridge
          ? '跨海大桥'
          : mountains
            ? '穿越山麓'
            : '滨江夜行',
  }
}
export function railPatrols() {
  return [
    [245, 57, [314, 575, 1231, 575]],
    [236, 54, [CAR + 1120, 631, CAR + 522, 631]],
    [232, 53, [CAR * 2 + 502, 541, CAR * 2 + 1090, 541]],
    [244, 58, [CAR * 3 + 1100, 556, CAR * 3 + 1260, 556]],
    [220, 58, [CAR * 4 + 350, 499, CAR * 4 + 1190, 499]],
    [218, 51, [CAR * 5 + 1372, 566, CAR * 5 + 1120, 566]],
    [234, 55, [CAR * 6 + 505, 607, CAR * 6 + 1076, 607]],
    [202, 60, [CAR * 7 + 882, 604, CAR * 7 + 597, 604]],
  ]
}

export function receivingDesk(s, ahead = 0) {
  const { cycle } = railClock(s, ahead)
  // A collecting officer changes cars at the tunnel and the station.
  const observation = cycle >= 30 && cycle < 62
  const stopIn = cycle < 30 ? 30 - cycle : cycle < 62 ? 62 - cycle : 110 - cycle
  const held = s.reservation > ahead + 1e-7
  return {
    coach: held || observation ? 4 : 5,
    both: s.stage === 15 ? Math.max(0, Math.ceil((s.flex || 0) - ahead - 1e-7)) : 0,
    remaining: Math.ceil(held ? s.reservation - ahead - 1e-7 : stopIn),
    held,
  }
}
