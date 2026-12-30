import { openFile, perform, checkTape, orders } from './fieldkit.js'
import { beginField, advanceField, dist } from '../src/field.js'
import { ferry as m, projectDeparture, north, south, post, wharfs } from '../src/ferry.js'
import { report } from '../src/simulation.js'
import test from 'node:test'
import assert from 'node:assert/strict'
const ids = [0, 1, 2, 3]
function expand(s, o) {
  const out = []
  for (const rider of ids) {
    if (o.aboard.includes(rider)) continue
    for (const ticket of ids) {
      if (o.sent.includes(ticket)) continue
      const v = projectDeparture({ ...s, ops: o }, { rider, ticket })
      if (v.block || v.risk || (v.empty && !v.spare && !v.proof)) continue
      out.push([
        { rider, ticket },
        {
          ...o,
          aboard: v.empty ? o.aboard : [...o.aboard, rider],
          sent: v.blank ? o.sent : [...o.sent, ticket],
          watch: v.follow,
          misdirect: o.misdirect ?? (v.proof ? { name: ticket } : null),
        },
      ])
    }
  }
  return out
}
const done = (o) => o.aboard.length === 3 && o.sent.length === 3 && o.misdirect != null
const key = (o) =>
  [
    ...ids.slice(0, -1).map((i) => (o.aboard.includes(i) ? 1 : 0)),
    ...ids.slice(0, -1).map((i) => (o.sent.includes(i) ? 1 : 0)),
    o.watch,
    +(o.misdirect != null),
  ].join('')
function graph(s) {
  const q = [s.ops]
  const seen = new Set([key(s.ops)]),
    ends = new Set(),
    adj = new Map()
  for (let i = 0; i < q.length; i++) {
    const o = q[i],
      from = key(o)
    if (done(o)) {
      ends.add(from)
      continue
    }
    const next = expand(s, o)
    adj.set(
      from,
      next.map(([, o]) => key(o)),
    )
    for (const [, o] of next) {
      const k = key(o)
      if (!seen.has(k)) {
        seen.add(k)
        q.push(o)
      }
    }
  }
  let more = true
  while (more) {
    more = false
    for (const [from, list] of adj) {
      if (!ends.has(from) && list.some((x) => ends.has(x))) {
        ends.add(from)
        more = true
      }
    }
  }
  assert.deepEqual(
    [...seen].filter((k) => !ends.has(k)),
    [],
  )
  return seen.size
}
function findAll(s) {
  const paths = []
  function dfs(o, path) {
    if (path.length === 4) {
      if (done(o)) paths.push({ plan: path, name: o.misdirect.name })
      return
    }
    for (const [p, after] of expand(s, o)) {
      if (p.rider === 3 && p.ticket === 3) continue
      if (after.aboard.length < path.length || after.sent.length < path.length) continue
      dfs(after, path.concat(p))
    }
  }
  dfs(s.ops, [])
  return paths
}
const path = [
  { rider: 3, ticket: 2 },
  { rider: 1, ticket: 0 },
  { rider: 2, ticket: 3 },
  { rider: 0, ticket: 1 },
]
test('all 24 schedules have recoverable wharfs, including after a non-optimal dispatch', () => {
  for (const hard of [false, true])
    for (let i = 0; i < 12; i++) assert.ok(graph(openFile(m, i, hard)) > 110)
})
test('any of the three tickets can prove a false story within four crossings, across earlier choices', () => {
  for (const hard of [false, true])
    for (let i = 0; i < 12; i++)
      for (const author of [true, false]) {
        const context = { aperture: { author, sequence: [i % 3] } }
        const paths = findAll(openFile(m, i, hard, context))
        assert.ok(paths.length >= 10)
        for (let name = 0; name < 3; name++) {
          const optimal = paths.find((p) => p.name === name)
          assert.ok(optimal, [i, author, hard, name].join('/'))
          const s = openFile(m, i, hard, context)
          for (const p of optimal.plan) {
            perform(s, m, p, i === 2)
            assert.equal(dist(s.ops.ward, post(s.ops.watch)), 0)
            for (const a of s.team)
              assert.equal(
                dist(a, s.ops.aboard.includes(a.id) ? north(s.ops.targets[a.id]) : south(a.id)),
                0,
              )
          }
          assert.ok(s.ops.misdirect)
          assert.equal(s.ops.misdirect.name, name)
          assert.equal(s.ops.phase, 4)
          const promise = author ? 'live' : 'reel'
          perform(s, m, { promise }, i === 2)
          assert.equal(report(s, 0).total, 1000)
          assert.deepEqual(m.path(s), [String(name), promise])
        }
      }
})
test('Ward holds his frame until docking. The named person never boards the proof boat.', () => {
  const s = openFile(m)
  orders(s, m, path[0])
  assert.ok(beginField(s, m))
  let valid = 0
  while (s.ops.live) {
    const v = s.ops.run
    advanceField(s, m)
    if (!v.land && v.stage === 'sail') {
      valid++
      assert.deepEqual(
        s.team.map((a) => [a.x, a.y]),
        s.team.map((a) => [south(a.id).x, south(a.id).y]),
      )
      assert.equal(dist(s.ops.ward, post(v.watch)), 0)
    }
  }
  assert.ok(valid > 65)
  assert.equal(s.ops.watch, 1)
  assert.equal(s.ops.aboard.length, 0)
  assert.ok(s.found.empty)
  for (const p of path.slice(1)) perform(s, m, p, true)
  perform(s, m, { promise: 'reel' }, true)
  checkTape(s, m)
})
test('misdispatch is recoverable without a lost ticket or a hidden photograph', () => {
  const s = openFile(m)
  orders(s, m, { rider: 0, ticket: 0 })
  assert.equal(beginField(s, m), false)
  perform(s, m, { rider: 2, ticket: 0 })
  perform(s, m, { rider: 3, ticket: 1 })
  assert.equal(s.errors, 2)
  assert.deepEqual(s.ops.sent, [])
  assert.ok(!s.ops.misdirect)
  assert.equal(s.ops.watch, 0)
  for (const p of path) perform(s, m, p)
  perform(s, m, { promise: 'live' })
  assert.equal(s.end, 'won')
  assert.ok(report(s, 0).total < 1000)
  checkTape(s, m)
})
test('the camera acts on ticket evidence, never the hidden passenger', () => {
  const a = openFile(m, 2),
    b = structuredClone(a)
  const orders = [
    { rider: 0, ticket: 1 },
    { rider: 2, ticket: 1 },
  ]
  for (const [i, s] of [a, b].entries()) perform(s, m, orders[i])
  assert.equal(a.errors + b.errors, 0)
  assert.equal(a.ops.watch, b.ops.watch)
  assert.equal(a.ops.watch, 2)
  assert.notDeepEqual(a.ops.aboard, b.ops.aboard)
})
