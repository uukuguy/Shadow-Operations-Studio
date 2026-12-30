import { passage } from './navigation.js'
import { angleOf, span, delta } from './mind.js'

// Timetabled pedestrian traffic. Follower paths are baked once against the
// real closed hall floor so nobody has to teleport when a screen rotates.
const lanes = [
  [
    [275, 831],
    [453, 692],
    [274, 626],
    [298, 510],
    [256, 620],
    [456, 603],
    [553, 346],
    [521, 226],
  ],
  [
    [986, 865],
    [1021, 745],
    [638, 685],
    [442, 597],
    [337, 463],
    [223, 605],
    [489, 649],
    [550, 237],
  ],
  [
    [690, 873],
    [897, 760],
    [1151, 668],
    [1147, 607],
    [1131, 507],
    [1107, 316],
    [1057, 242],
    [983, 236],
  ],
  [
    [1142, 846],
    [1160, 715],
    [1316, 599],
    [1388, 405],
    [1279, 320],
    [1233, 263],
    [1145, 225],
    [1047, 249],
  ],
  [
    [436, 820],
    [590, 667],
    [897, 610],
    [659, 516],
    [504, 475],
    [523, 373],
    [583, 227],
    [681, 237],
  ],
  [
    [850, 844],
    [1039, 727],
    [1180, 592],
    [1391, 516],
    [1434, 416],
    [1355, 592],
    [1112, 610],
    [1070, 253],
  ],
  [
    [619, 836],
    [450, 733],
    [695, 652],
    [1101, 604],
    [1059, 478],
    [810, 478],
    [497, 472],
    [514, 233],
  ],
]
const slots = [0, 10, 19, 27, 36, 43, 52, 60, 64]
const tracks = []
function build(id) {
  const map = passage({ closed: true }),
    index = id % lanes.length
  const route = lanes[index].map(([x, y], j) =>
    map.nearest(
      { x: x + Math.sin(id * 2.204 + j * 0.41) * 24, y: y + Math.cos(id * 0.89 - j * 0.21) * 25 },
      65,
    ),
  )
  const parts = []
  for (let i = 1; i < route.length; i++) {
    const start = route[i - 1],
      end = route[i],
      path = map.path(start, end)
    if (!path) throw new Error('Unreachable visitor path ' + id + ' · ' + i)
    let prev = start
    const length = path.reduce((d, p) => {
      const n = span(prev, p)
      prev = p
      return d + n
    }, 0)
    const speed = Math.max(46 + (id % 4) * 5, length / (slots[i] - slots[i - 1] - 0.25))
    let t = slots[i - 1],
      stride = 0
    prev = start
    for (const next of path) {
      const d = span(prev, next),
        dt = d / speed
      if (d > 0)
        parts.push({ a: prev, b: next, t0: t, t1: t + dt, stride, angle: angleOf(prev, next), d })
      stride += d / 6.5
      t += dt
      prev = next
    }
  }
  return parts
}
export function visitors(tick, edition) {
  const now = tick / 30,
    result = []
  for (let i = 0; i < 22; i++) {
    const t =
      (now +
        ((i * 31 + edition * 7) % 16) * 0.53 +
        (i % 5 === 0 ? 11 : i % 4 === 1 ? 28 : i % 4 === 2 ? 51 : 0)) %
      64
    const route = (tracks[i] ??= build(i))
    const leg = route.find((leg) => leg.t1 >= t) || route[route.length - 1]
    const f = Math.min(1, Math.max(0, (t - leg.t0) / (leg.t1 - leg.t0)))
    const moving = f > 0 && f < 1
    const face = moving
      ? leg.angle
      : leg.angle + delta(leg.angle, i % 2 ? 0.2 : -2.8) * 0.45 * Math.sin(i + t * 0.8)
    const fade = Math.min(1, t / 2, (64 - t) / 2)
    if (fade < 0.05) continue
    result.push({
      x: leg.a.x + (leg.b.x - leg.a.x) * f,
      y: leg.a.y + (leg.b.y - leg.a.y) * f,
      face,
      stride: leg.stride + (leg.d * f) / 6.5,
      moving,
      civilian: true,
      style: [1, 2, 5, 0, 3, 1, 3][(i * 19 + edition) % 7],
      talking: !moving && i % 2 === 0,
      staff: (i + Math.floor(i / 6) + edition) % 6,
      idx: i,
      fade,
    })
  }
  return result
}
export function pressCart(tick, edition) {
  const t = (tick / 30 + ((edition * 7) % 19)) % 32
  if (t > 18) return null
  const east = Math.floor((tick / 30 + ((edition * 7) % 19)) / 32) % 2 === 0
  const x = 168 + t * 68
  return { x: east ? x : 1586 - x, y: 627, face: east ? 0 : Math.PI, fade: Math.min(1, t, 18 - t) }
}
