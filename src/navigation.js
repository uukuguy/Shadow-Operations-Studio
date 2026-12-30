import { hallStage, hallFootprints, gate } from './atrium.js'
import { shore } from './tide.js'
import { trainNav } from './rail.js'
import { W, H, outdoor, indoor, station, roof, atHotel, atPlaza } from './level.js'
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const vertices = (a) =>
  Array.from({ length: a.length / 2 }, (_, i) => ({ x: a[2 * i], y: a[2 * i + 1] }))

const cell = 8,
  cols = Math.ceil(W / cell),
  rows = Math.ceil(H / cell),
  N = rows * cols
const center = (i) => ({ x: (i % cols) * cell + 4, y: Math.floor(i / cols) * cell + 4 })
const index = (x, y) => Math.floor(y / cell) * cols + Math.floor(x / cell)

// Pre-rasterize the geometry once. Rays use the original footprint, movement
// uses an expanded footprint to keep shoulders clear of obstacles.
export class Navigation {
  constructor(polys) {
    this.polys = polys.map(vertices)
    const solid = (this.solid = new Uint8Array(W * H))
    for (const poly of this.polys) {
      for (let y = 0; y < H; y++) {
        let cuts = []
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i],
            b = poly[(i + 1) % poly.length]
          if (a.y > y != b.y > y) cuts.push(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y))
        }
        cuts.sort((a, b) => a - b)
        for (let i = 0; i < cuts.length; i += 2)
          solid.fill(1, y * W + Math.floor(cuts[i]), y * W + Math.ceil(cuts[i + 1]))
      }
    }
    const pad = (this.pad = new Uint8Array(W * H))
    for (let y = 0; y < H; y++) {
      let n = solid.subarray(y * W, y * W + 7).reduce((sum, x) => sum + x, 0)
      for (let x = 0; x < W; x++) {
        n += (solid[y * W + x + 7] || 0) - (x >= 8 ? solid[y * W + x - 8] : 0)
        if (x < 12 || x > W - 12 || y < 25 || y > H - 15 || n > 0) pad[y * W + x] = 1
      }
    }
    for (let x = 0; x < W; x++) {
      let last = -100
      for (let y = 0; y < H; y++) {
        const i = x + y * W
        if (pad[i] === 1) last = y
        else if (y - last <= 7) pad[i] = 2
      }
      last = H + 100
      for (let y = H - 1; y >= 0; y--) {
        const i = x + y * W
        if (pad[i] === 1) last = y
        else if (last - y <= 7) pad[i] = 2
      }
    }
    this.pass = new Uint8Array(N)
    for (let i = 0; i < N; i++) this.pass[i] = +this.free(center(i))
  }
  free({ x, y }) {
    return x >= 0 && y >= 0 && x < W && y < H && !this.pad[(y | 0) * W + (x | 0)]
  }
  ray(x, y, angle, len, move = false) {
    let dx = Math.cos(angle) * 2,
      dy = Math.sin(angle) * 2,
      mask = move ? this.pad : this.solid
    for (let n = 0; n < len; n += 2, x += dx, y += dy)
      if (x < 0 || y < 0 || x >= W || y >= H || mask[(y | 0) * W + (x | 0)]) return n
    return len
  }
  clear(a, b, move = true) {
    let d = distance(a, b)
    return this.ray(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d, move) >= d
  }
  nearest(p, radius = 45) {
    if (this.free(p)) return p
    let out = null
    for (let i = 0; i < N; i++)
      if (this.pass[i]) {
        let q = center(i),
          d = distance(q, p)
        if (d <= radius) {
          radius = d
          out = q
        }
      }
    return out
  }
  // Eight-neighbour A* with a binary min-heap and line-of-sight smoothing.
  path(a, b) {
    if (!this.free(a) || !this.free(b)) return null
    if (this.clear(a, b)) return [b]
    const nearby = (p) => {
      let s = index(p.x, p.y)
      return [
        s,
        s - 1,
        s + 1,
        s + cols,
        s - cols,
        s + cols - 1,
        s + cols + 1,
        s - cols - 1,
        s - cols + 1,
      ].find((i) => this.pass[i] && this.clear(p, center(i)))
    }
    const start = nearby(a),
      goal = nearby(b)
    if (start == null || goal == null) return null
    let score = new Float64Array(N).fill(Infinity),
      parent = new Int32Array(N).fill(-1),
      heap = []
    const push = (i, g) => {
      const v = { i, g, f: g + distance(center(i), center(goal)) / cell }
      let c = heap.length
      while (c && heap[(c - 1) >> 1].f > v.f) {
        heap[c] = heap[(c - 1) >> 1]
        c = (c - 1) >> 1
      }
      heap[c] = v
    }
    score[start] = 0
    push(start, 0)
    while (heap.length) {
      const { i, g } = heap[0],
        v = heap.pop()
      if (heap.length) {
        let p = 0
        while (2 * p + 1 < heap.length) {
          let c = 2 * p + 1
          if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++
          if (heap[c].f >= v.f) break
          heap[p] = heap[c]
          p = c
        }
        heap[p] = v
      }
      if (score[i] < g) continue
      if (i === goal) {
        const list = [b]
        for (let j = i; j >= 0; j = parent[j]) list.push(center(j))
        const path = []
        for (let j = list.length - 1; j >= 0;) {
          let prev = path.at(-1) || a,
            k = 0
          while (k < j && !this.clear(prev, list[k])) k++
          path.push(list[k])
          j = k - 1
        }
        return path
      }
      for (const d of [-cols - 1, -cols, -cols + 1, -1, 1, cols - 1, cols, cols + 1]) {
        const j = i + d,
          cost = g + (Math.abs(d) === 1 || Math.abs(d) === cols ? 1 : Math.SQRT2)
        if (!this.pass[j] || cost >= score[j] || !this.clear(center(i), center(j))) continue
        parent[j] = i
        score[j] = cost
        push(j, cost)
      }
    }
    return null
  }
}
const cache = []
export function passage(h) {
  return h.closed ? (cache[6] ??= new Navigation([...hallFootprints, gate])) : nav(hallStage)
}
export function nav(stage) {
  if (stage === hallStage) return (cache[5] ??= new Navigation(hallFootprints))
  if (stage >= 16) return (cache[4] ??= new Navigation(shore))
  if (stage >= 10) return trainNav
  const i = stage === 6 ? 3 : atPlaza(stage) ? 2 : +atHotel(stage)
  return (cache[i] ??= new Navigation(i === 3 ? roof : i === 2 ? station : i ? indoor : outdoor))
}
