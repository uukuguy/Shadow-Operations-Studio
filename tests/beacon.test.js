import test from 'node:test'
import assert from 'node:assert/strict'
import { openFile, perform, checkTape, orders } from './fieldkit.js'
import {
  beacon as m,
  berth,
  pole,
  plot,
  negative,
  posts,
  viewNote,
  stream,
  targetMoves,
} from '../src/beacon.js'
import { beginField, selectOrder } from '../src/field.js'
import { report, step } from '../src/simulation.js'
function independent(o, left, right) {
  const a = berth(0, left),
    b = berth(1, right)
  let mask = 0
  for (const i of posts) {
    const p = pole(o, i)
    const cross = (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y)
    if (Math.abs(cross) < 0.001) mask |= 1 << i
  }
  return mask
}
const many = (n) => Boolean(n && n & (n - 1))
function* edges(o, node, hard) {
  const [a, b, m, k, c] = node
  const tide = o.wave[k]
  for (const west of [0, 1, -1])
    for (const east of [0, 1, -1]) {
      if (west + east === -2) continue
      const tow = Math.min(west, east) === -1
      if (c && tow) continue
      const x = a + west * tide,
        y = b + east * tide
      if (x < 0 || y < 0 || x > 4 || y > 4) continue
      const gains = independent(o, x, y) & ~m
      yield {
        plan: { west, east },
        gains,
        next: [x, y, m | gains, (k + 1) % o.wave.length, +(tow && hard)],
      }
    }
}
const start = (o) => [...o.station, 0, 0, 0]
function solve(s) {
  const o = s.ops,
    seen = new Set(),
    q = [{ v: start(o), path: [], first: -1, both: false }],
    solutions = new Map()
  for (const { v, path, first, both } of q) {
    if (v[2] === 7) {
      if (both && !solutions.has(first)) solutions.set(first, path)
      continue
    }
    const id = [...v, first, both].join()
    if (seen.has(id) || path.length >= targetMoves(s)) continue
    seen.add(id)
    for (const { plan, next, gains } of edges(o, v, s.hard))
      q.push({
        v: next,
        first: first < 0 && gains ? gains : first,
        both: both || many(gains),
        path: [...path, { plan, next }],
      })
  }
  return solutions
}
test('both directions of the cove have multiple opening shots in each maritime script, time and testimony', () => {
  let tested = 0
  const routes = new Set()
  for (const hard of [false, true])
    for (const joint of [false, true])
      for (let i = 0; i < 12; i++) {
        const context = { letters: { joint, first: i % 3 }, ferry: { live: !!(i % 2), name: i % 3 } }
        const src = openFile(m, i, hard, context)
        const options = solve(src)
        assert.ok(options.size >= 2, 'map ' + i + ' joint ' + joint + ' hard ' + hard)
        for (const path of [...options.values()].slice(0, 2)) {
          const s = openFile(m, i, hard, context),
            o = s.ops
          for (const { plan, next } of path) {
            const projected = plot(o, plan)
            assert.equal(projected.reason, '')
            assert.equal(projected.bits, next[2] & ~o.kept)
            perform(s, m, plan, !i)
            assert.deepEqual([...o.station, o.kept, o.moves % o.wave.length, +o.cooling], next)
          }
          assert.equal(o.phase, 3)
          assert.equal(o.photos.length, 3)
          // Normalize each physical plate, then choose using only the exposed image.
          for (const film of posts) {
            orders(s, m, { film })
            if (negative(o, film).back) orders(s, m, { ['face' + film]: 1 })
            assert.match(viewNote(o, film), /^灯塔在左/)
          }
          const clues = posts.filter((id) => negative(o, id).stringLeft)
          assert.equal(clues.length, 1)
          perform(s, m, { film: clues[0] }, !i)
          assert.equal(o.phase, 4)
          perform(s, m, { sign: joint ? 'sea' : 'photo' }, !i)
          assert.equal(s.end, 'won')
          routes.add(m.path(s).join())
          assert.equal(report(s, 0).total, 1000)
          if (i === 2) checkTape(s, m)
          tested++
        }
      }
  assert.equal(routes.size, 4)
  assert.equal(tested, 96)
})
test('no unrecoverable tide, drift or towing cooldown even after skipping multiple windows', () => {
  for (const hard of [false, true])
    for (let i = 0; i < 12; i++) {
      const o = openFile(m, i, hard).ops
      const q = [start(o)],
        finish = [],
        graph = new Map([[q[0].join(), []]])
      for (const v of q) {
        const id = v.join()
        if (v[2] === 7) {
          finish.push(id)
          continue
        }
        for (const { plan, gains, next } of edges(o, v, hard)) {
          const projected = plot(
            { ...o, station: v.slice(0, 2), moves: v[3], kept: v[2], cooling: !!v[4] },
            plan,
          )
          assert.ok(!projected.reason)
          assert.equal(projected.bits, gains)
          const key = next.join()
          if (!graph.has(key)) {
            q.push(next)
            graph.set(key, [])
          }
          graph.get(key).push(id)
        }
      }
      const ok = new Set(finish)
      for (const v of finish)
        for (const prev of graph.get(v))
          if (!ok.has(prev)) {
            ok.add(prev)
            finish.push(prev)
          }
      assert.equal(ok.size, graph.size)
    }
})
test('no observation during motion or preview. Shared tug cannot help both. Correct a mistaken identification in place', () => {
  const s = openFile(m, 0, true)
  const o = s.ops
  orders(s, m, { east: 1 })
  assert.ok(beginField(s, m))
  for (let i = 0; i < 55; i++) step(s)
  const clone = JSON.parse(JSON.stringify(s))
  assert.equal(o.kept, 0)
  assert.notEqual(o.boats[1].y, berth(1, o.station[1]).y)
  while (o.live) {
    step(s)
    step(clone)
  }
  assert.deepEqual(s, clone)
  perform(s, m, { east: 1 })
  orders(s, m, { east: -1, west: -1 })
  assert.ok(!beginField(s, m))
  perform(s, m, { west: 0 })
  assert.ok(o.both)
  assert.equal(o.cooling, true)
  assert.ok(!selectOrder(s, m, 'east', -1))
  perform(s, m)
  assert.equal(stream(o), 1)
  perform(s, m, { west: 1 })
  assert.equal(o.phase, 3)
  perform(s, m, { film: 0 })
  assert.equal(o.phase, 3)
  assert.equal(s.found.glue, undefined)
  assert.equal(o.wrong, 1)
  perform(s, m, { film: 1 })
  perform(s, m, { sign: 'photo' })
  assert.equal(s.end, 'won')
  assert.equal(report(s, 0).total, 740)
  checkTape(s, m)
})
