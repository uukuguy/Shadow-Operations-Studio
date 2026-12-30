import { openFile, perform, orders, checkTape } from './fieldkit.js'
import {
  letters as m,
  visible,
  spot,
  outside,
  shadeTrees,
  groups,
  ids,
  after,
  imagine,
  cards,
} from '../src/letters.js'
import { report, step } from '../src/simulation.js'
import { beginField, selectOrder } from '../src/field.js'
import assert from 'node:assert/strict'
import test from 'node:test'

// Solve on station numbers. This uses neither the contact's line-of-sight
// solver nor the forecast. The northern and southern pots break two edges.
const wrap = (x) => (x + 8) % 8
function seen(a, b) {
  if (a === b) return true
  if (wrap(a - b) !== 1 && wrap(b - a) !== 1) return false
  return ![0, 4].some((k) => Math.min(a, b) === k && Math.max(a, b) === k + 1)
}
function* actions(o, hard) {
  for (const card of ids)
    if (!(o.archive & (1 << card))) {
      for (const wait of [0, 1])
        for (const step of [-1, 0, 1]) {
          const target = wrap(o.seat + step)
          const at = o.at.map((p, i) =>
            (wait && i === card) || o.archive & (1 << i) ? p : wrap(p + o.rate[i]),
          )
          const rate = o.rate.map((v, i) => (wait && i === card ? -v : v))
          const meet = at[card] === target
          const trouble = ids.filter(
            (i) =>
              i !== card &&
              !(o.archive & (1 << i)) &&
              (at[i] === target || ((hard || meet) && seen(target, at[i]))),
          )
          const success = meet && !trouble.length
          yield {
            plan: { card, step, wait },
            trouble,
            success,
            next: {
              at,
              rate,
              seat: trouble.length ? o.seat : target,
              archive: o.archive | (success ? 1 << card : 0),
            },
          }
        }
    }
}
function solve(o, hard, limit = 6, allow = false) {
  const visits = new Set(),
    out = new Map(),
    q = [{ o, path: [], first: -1 }]
  for (const v of q) {
    if (v.o.archive === 7) {
      if (!out.has(v.first)) out.set(v.first, v.path)
      if (out.size === 3 || allow) return out
      continue
    }
    if (v.path.length >= limit) continue
    const key = [v.o.archive, v.o.seat, ...v.o.at, ...v.o.rate, v.first].join('/')
    if (visits.has(key)) continue
    visits.add(key)
    for (const { plan, next, success, trouble } of actions(v.o, hard)) {
      if (!allow && trouble.length) continue
      const first = v.first === -1 && success ? plan.card : v.first
      if (out.has(first)) continue
      q.push({ o: next, first, path: [...v.path, plan] })
    }
  }
  return out
}
test('every contract can go first in the twelve garden scripts, both directions and both difficulties', () => {
  let runs = 0
  for (const hard of [false, true])
    for (const full of [false, true])
      for (let i = 0; i < 12; i++) {
        const past = { rehearsal: { empty: 0, full } }
        const seed = openFile(m, i, hard, past)
        const routes = solve(seed.ops, hard)
        assert.equal(
          routes.size,
          3,
          'script ' + i + ' full ' + full + ' hard ' + hard + ' has ' + [...routes.keys()],
        )
        for (const [k, plans] of routes) {
          const s = openFile(m, i, hard, past)
          for (const p of plans) {
            const expected = imagine(s.ops, p, hard)
            assert.deepEqual(expected.noticed, [])
            const next = after(s.ops, expected)
            perform(s, m, p, !i && k === 0)
            for (const key of Object.keys(next)) assert.deepEqual(s.ops[key], next[key])
          }
          assert.equal(s.ops.phase, 3)
          assert.equal(s.ops.doubts, 0)
          assert.equal(s.ops.seals[0].k, k)
          assert.ok(s.found.erratum)
          const sign = full ? 'joint' : 'single'
          perform(s, m, { sign })
          assert.deepEqual(m.path(s), [groups[k], sign])
          assert.equal(report(s, 0).total, 1000)
          if (!i && k === 2) checkTape(s, m)
          runs++
        }
      }
  assert.equal(runs, 144)
})
test('both rings clear the fountain, four palms and both citrus pots. One pot screens each end of the garden', () => {
  for (let i = 0; i < 8; i++)
    for (const d of [-1, 1]) assert.equal(visible(outside(i), spot(i + d)), seen(i, wrap(i + d)))
  for (const path of [spot, outside])
    for (let j = 0; j < 480; j++) {
      const a = path(j / 60)
      for (const [x, y, rx, ry] of shadeTrees) assert.ok(Math.hypot((x - a.x) / rx, (y - a.y) / ry) > 1)
    }
})
test('each letter checks the real addressee without exposing the other two or spending a turn', () => {
  const s = openFile(m)
  for (const i of ids) {
    let selection
    assert.ok(
      m.tap(s, cards[i], {
        choose: (...pair) => {
          selection = pair
        },
      }),
    )
    assert.deepEqual(selection, ['card', i])
    assert.ok(selectOrder(s, m, ...selection))
    assert.equal(s.tick, 0)
  }
  const old = structuredClone(s.ops.last[1])
  perform(s, m, { card: 0, step: -1, wait: 0 })
  assert.deepEqual(s.ops.last[1], old)
  assert.notEqual(old.at, s.ops.at[1])
  assert.deepEqual(m.follow(s, 1), outside(old.at))
  orders(s, m, { card: 1 })
  assert.equal(m.follow(s, 1), s.team[1])
})
test('a witness forces only the courier to turn back. Meeting can be recovered after reloading in mid-stride', () => {
  for (const hard of [false, true]) {
    const s = openFile(m, 1, hard),
      o = s.ops
    const found = Array.from(actions(o, hard)).find((x) => x.trouble.length && x.plan.step !== 0)
    orders(s, m, found.plan)
    assert.ok(beginField(s, m))
    for (let j = 0; j < 51; j++) step(s)
    const copy = JSON.parse(JSON.stringify(s))
    assert.equal(copy.ops.session.stage, 'walk')
    while (o.live) {
      step(s)
      step(copy)
    }
    assert.deepEqual(s, copy)
    assert.equal(o.seat, 4)
    assert.equal(o.doubts, 1)
    assert.deepEqual(o.at, found.next.at)
    assert.equal(o.archive, 0)
    const path = solve(o, hard, 12, true).values().next().value
    for (const p of path) perform(s, m, p)
    perform(s, m, { sign: 'single' })
    assert.equal(s.end, 'won')
    assert.ok(report(s, 0).total < 950)
    checkTape(s, m)
  }
})

// Ignore the location of any person who has taken their letter and left.
// Explore the entire reduced state space, including turns where a
// bystander saw the handover and made Duan double back.
test('all garden positions have a path back to a finish, even after repeated mistakes', () => {
  const value = (o) =>
    ids.reduce(
      (n, i) => n * 17 + (o.archive & (1 << i) ? 16 : o.at[i] + (o.rate[i] === 1 ? 8 : 0)),
      o.seat,
    )
  for (const hard of [false, true]) {
    const graph = new Map(),
      queue = []
    for (let i = 0; i < 12; i++)
      for (const full of [true, false]) {
        const s = openFile(m, i, hard, { rehearsal: { empty: 0, full } })
        const code = value(s.ops)
        if (!graph.has(code)) {
          queue.push(s.ops)
          graph.set(code, [])
        }
      }
    const done = [],
      ok = new Set()
    for (const o of queue) {
      const code = value(o)
      if (o.archive === 7) {
        done.push(code)
        ok.add(code)
        continue
      }
      for (const { next } of actions(o, hard)) {
        const to = value(next)
        if (!graph.has(to)) {
          queue.push(next)
          graph.set(to, [])
        }
        graph.get(to).push(code)
      }
    }
    for (const v of done)
      for (const prev of graph.get(v))
        if (!ok.has(prev)) {
          done.push(prev)
          ok.add(prev)
        }
    assert.ok(graph.size > 4000)
    assert.equal(graph.size, ok.size)
  }
})
