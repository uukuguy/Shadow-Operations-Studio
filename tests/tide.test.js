import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DT, initial, order, launch, step, answer, simulatePlan } from '../src/simulation.js'
import { nav, distance, vertices } from '../src/navigation.js'
import { points, objectives } from '../src/level.js'
import {
  advanceBridge,
  bookBridge,
  bridgeClock,
  clearOrders,
  docks,
  hub,
  onBoard,
  radial,
  reroute,
  tidePath,
  tidePatrols,
} from '../src/tide.js'
import { coastPoints, registration, matching, signWindow } from '../src/coast.js'
import { tideChart } from '../src/pier.js'
import { takePlan, timeline, restorePlan, synchronize, grade } from '../src/planning.js'

function harbor(stage = 16, hard = false, edition = 0) {
  const s = initial(hard, 'tide', edition)
  s.stage = stage
  s.began = 0
  return s
}
function tick(s, ticks) {
  for (let i = 0; i < ticks; i++) step(s)
}
function position(a, p) {
  Object.assign(a, { x: p.x, y: p.y, cover: { x: p.x, y: p.y } })
}
const job = (s, key, id = points[key].who, add = false) => assert.ok(order(s, id, null, key, add), key)

test('the quay is continuous and the camera at its centre is accessible only by deck', () => {
  const map = nav(16),
    s = harbor()
  const stops = [
    ...docks.slice(0, 4),
    ...Object.values(coastPoints).filter((p) => p.x !== hub.x),
    ...s.team,
  ]
  for (const p of stops) {
    assert.ok(map.free(p), JSON.stringify(p))
    const path = map.path(docks[2], p)
    assert.ok(path)
    let prev = docks[2]
    for (const q of path) {
      assert.ok(map.clear(prev, q))
      prev = q
    }
  }
  assert.equal(map.path(docks[0], hub), null)
  const a = s.team[0]
  a.route = 'shore'
  assert.ok(tidePath(s, a, map, docks[0], docks[2]).every((p) => p.from == null))
  assert.ok(tidePath(s, a, map, docks[1], hub).some((p) => p.to === 4))
  a.route = 'deck'
  for (const [from, start] of docks.entries())
    for (const [to, dest] of docks.entries()) {
      if (from === to) continue
      const path = tidePath(s, a, map, start, dest)
      assert.ok(path.some((p) => p.from === from && p.to === to))
    }
  for (const [, , line] of tidePatrols()) {
    for (const p of vertices(line)) assert.ok(map.free(p), JSON.stringify(p))
  }
})
test('every forecast second matches the moving deck and flat-tide clock with or without an 8s hold', () => {
  for (let i = 0; i < 12; i++) {
    const s = harbor(16, i % 2 === 1, i)
    const tokens = s.tide.tokens
    const held = bookBridge(s)
    if (held) {
      assert.ok(bookBridge(s))
      assert.equal(s.tide.booked, false)
      bookBridge(s)
    } else assert.ok(bridgeClock(s).turn)
    const before = structuredClone(s)
    const { limit, moments, rows } = tideChart(s)
    assert.equal(limit, 48)
    assert.deepEqual(before, s)
    for (const lane of rows)
      assert.equal(
        lane.reduce((n, r) => n + r.n, 0),
        49,
      )
    for (const moment of moments) {
      assert.deepEqual(moment, bridgeClock(s))
      for (let j = 0; j < 30; j++) {
        s.tick++
        advanceBridge(s)
      }
    }
    assert.equal(s.tide.tokens, tokens - Number(held))
  }
})
test('a hold consumes a single permit on execution and does not stop the water or scenario clocks', () => {
  const s = harbor(16, true)
  const first = bridgeClock(s)
  assert.equal(s.tide.tokens, 1)
  assert.ok(bookBridge(s))
  assert.equal(s.tide.tokens, 1)
  tick(s, 1)
  assert.equal(s.tide.tokens, 0)
  assert.equal(bookBridge(s), false)
  tick(s, 239)
  assert.equal(bridgeClock(s).rotation, first.rotation)
  assert.equal(bridgeClock(s).left, 147)
  assert.equal(bridgeClock(s).flat, false)
  assert.equal(s.tide.locked, 0)
  assert.equal(bookBridge(s), false)
  tick(s, 240)
  assert.ok(bridgeClock(s).turn)
  tick(s, 120)
  assert.equal(bridgeClock(s).label, '东西')
})
test('passengers stay on the turning deck after cancelling, queuing or editing orders', () => {
  const s = harbor()
  s.guards = []
  const a = s.team[0]
  a.route = 'deck'
  position(a, docks[2])
  s.tide.hand = 215
  assert.ok(order(s, 0, docks[1]))
  tick(s, 32)
  const ride = onBoard(a)
  assert.equal(ride.phase, 'in')
  assert.ok(bridgeClock(s).turn)
  const p = radial(bridgeClock(s).rotation, -ride.d / 75)
  assert.ok(distance(a, p) < 1e-7)
  assert.ok(order(s, 0, docks[0]))
  assert.equal(onBoard(a), ride)
  assert.ok(order(s, 0, docks[2], null, true))
  assert.equal(a.orders.length, 2)
  assert.ok(reroute(s, a, nav(s.stage), 'shore'))
  assert.equal(onBoard(a), ride)
  clearOrders(a)
  assert.equal(onBoard(a), ride)
  assert.equal(a.orders.length, 1)
  const saved = JSON.parse(JSON.stringify(s))
  tick(s, 500)
  tick(saved, 500)
  assert.deepEqual(s, saved)
  assert.ok(distance(a, docks[1]) < 0.01)
  assert.equal(a.orders.length, 0)
  assert.equal(s.tide.rides, 1)
})
test('forecast and auto timing are disposable copies, with the same interactions and end tick as real play', () => {
  const s = harbor()
  job(s, 'towerLog')
  assert.equal(synchronize(s, takePlan(s, {})), null)
  job(s, 'shipLog')
  bookBridge(s)
  const source = structuredClone(s)
  const plans = { 0: true, 1: true }
  const kept = takePlan(s, plans)
  const proposed = synchronize(s, kept)
  const projected = timeline(s, proposed)
  simulatePlan(s, plans)
  assert.deepEqual(s, source)
  assert.deepEqual(kept, takePlan(s, plans))
  assert.equal(grade(projected), '达成目标')
  assert.equal(projected.actual.length, 2)
  assert.equal(projected.booked, true)
  assert.ok(projected.rows.slice(1).every((r) => r.arrive < r.finish))
  launch(s, restorePlan(s, proposed))
  const log = []
  tick(s, Math.round(projected.until / DT) - 1)
  assert.equal(s.stage, 16)
  step(s, (id, o) => log.push(o.key))
  assert.equal(log.at(-1), projected.actual.at(-1).key)
  assert.equal(s.stage, 17)
  assert.equal(s.source, 'exhibit')
  assert.equal(s.tide.tokens, 2)
  assert.equal(s.alarms, 0)
  assert.throws(() => restorePlan(s, proposed))
})
test('changing route after starting work preserves interaction progress', () => {
  const s = harbor()
  position(s.team[1], points.towerLog)
  job(s, 'towerLog')
  tick(s, 20)
  const a = s.team[1],
    partial = a.orders[0].work
  assert.ok(partial > 0)
  assert.ok(reroute(s, a, nav(s.stage), 'deck'))
  assert.equal(a.orders[0].work, partial)
  assert.equal(a.orders[0].path.length, 0)
})
test('a reflector bypasses the rotating obstruction but cannot replace a missing operative', () => {
  const s = harbor(17)
  s.tide.hand = 360
  for (const k of ['westBeam', 'eastBeam']) {
    position(s.team[points[k].who], points[k])
    s.found[k] = true
  }
  tick(s, 85)
  assert.equal(s.sync, 0)
  s.found.reflector = true
  tick(s, 49)
  assert.ok(s.sync > 1)
  position(s.team[2], docks[3])
  tick(s, 1)
  assert.equal(s.sync, 0)
  assert.ok(!s.found.westBeam)
  position(s.team[2], points.westBeam)
  s.found.westBeam = true
  tick(s, 60)
  assert.equal(s.stage, 18)
})
test('a photo needs two seconds of uninterrupted flat water, matching registration and the right landmark', () => {
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    const s = harbor(18, false, i)
    s.tick = 600 * 2 - i * 73 + 185
    for (const k of ['cameraDeck', 'gaugeNorth']) {
      position(s.team[points[k].who], points[k])
      s.found[k] = true
    }
    tick(s, 29)
    assert.equal(s.sync, 0)
    assert.equal(s.puzzle, null)
    tick(s, 445)
    assert.equal(s.puzzle, 'lens')
    const t = s.tick
    tick(s, 5)
    assert.equal(s.tick, t)
    assert.equal(answer(s, 2), false)
    assert.equal(matching(s), false)
    s.print = registration(s)
    seen.add(JSON.stringify(s.print))
    assert.equal(answer(s, 0), false)
    assert.equal(s.errors, 2)
    assert.ok(answer(s, 2))
    assert.equal(s.stage, 19)
    assert.deepEqual(s.receipts, ['lens'])
  }
  assert.equal(seen.size, 12)
})
test('a relay requires the right partner, waiting for both before developing a print', () => {
  for (const k of ['copyWest', 'copyEast']) {
    const s = harbor(19),
      buddy = points[k].relay
    assert.equal(order(s, 3 - buddy, null, k), false)
    for (const id of [0, buddy]) {
      position(s.team[id], { x: points[k].x, y: points[k].y + (id ? 26 : -26) })
      job(s, k, id)
    }
    s.team[buddy].delay = 4
    tick(s, 100)
    assert.equal(s.team[0].orders[0].work, 0)
    assert.equal(s.stage, 19)
    tick(s, 110)
    assert.equal(s.stage, 20)
    assert.equal(s.exit, k)
    assert.equal(signWindow(s), buddy === 1 ? 16 : 10)
    if (buddy === 2) assert.ok(s.guards.every((g) => g.chat > 10))
  }
})
test('split deliveries count on the exact deadline, then reopen on a miss and never duplicate the first receipt', () => {
  for (const west of [true, false]) {
    const s = harbor(20)
    s.found[west ? 'copyWest' : 'copyEast'] = true
    const key = west ? 'signFox' : 'signMo',
      partner = points[key].who
    position(s.team[0], points.sendBoat)
    position(s.team[partner], points[key])
    job(s, 'sendBoat')
    job(s, key)
    s.team[partner].delay = signWindow(s)
    const late = structuredClone(s)
    late.team[partner].delay += DT
    const windowTicks = Math.round((signWindow(s) + points[key].time) / DT) + 1
    tick(s, windowTicks)
    assert.equal(s.end, 'won')
    assert.ok(!s.events.some((e) => e.type === 'coastExpired'))
    tick(late, windowTicks)
    assert.ok(late.events.some((e) => e.type === 'coastExpired'))
    assert.ok(objectives(late).includes('sendBoat') && objectives(late).includes(key))
    assert.equal(late.end, null)
    tick(late, 1)
    assert.ok(late.found[key])
    job(late, 'sendBoat')
    tick(late, 100)
    assert.equal(late.end, 'won')
  }
})
test('expiry is predictable on the final second and does not spend the actual clock', () => {
  for (const hard of [true, false]) {
    const s = harbor(16, hard)
    s.tick = (hard ? 155 : 245) * 30 - 9
    assert.equal(tideChart(s).limit, 0)
    const f = timeline(s, takePlan(s, {}))
    assert.equal(f.end, 'late')
    assert.equal(s.end, null)
    tick(s, 9)
    assert.equal(s.end, 'late')
    assert.equal(bridgeClock(s).left, 0)
  }
})

test('every pair of opening records has a safe unassisted timing on the introductory file', () => {
  for (const hard of [false, true])
    for (const omit of ['towerLog', 'shipLog', 'exhibit']) {
      const s = harbor(16, hard)
      for (const k of objectives(s)) if (k !== omit) job(s, k)
      const plan = synchronize(s, takePlan(s, {}))
      const t = timeline(s, plan)
      assert.equal(grade(t), '达成目标')
      assert.ok(t.until < 20, 'should avoid missing the first bridge in the introductory file')
      launch(s, restorePlan(s, plan))
      tick(s, Math.round(t.until / DT))
      assert.equal(s.stage, 17)
      assert.equal(s.source, omit)
      assert.equal(s.skills, 0)
      assert.equal(s.alarms, 0)
    }
})
