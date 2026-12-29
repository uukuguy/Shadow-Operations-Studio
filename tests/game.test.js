import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  order,
  cast,
  step,
  simulatePlan,
  Timeline,
  report,
  sees,
  DT,
} from '../src/simulation.js'
import { nav, vertices, distance } from '../src/navigation.js'
import { objectives, starts, patrols, points } from '../src/level.js'

function run(s, seconds) {
  const stage = s.stage
  for (let i = 0; i < Math.round(seconds / DT) && stage === s.stage && !s.end; i++) {
    step(s)
    s.events.length = 0
  }
}
function lobby(hard = false) {
  const s = initial(hard)
  order(s, 0, null, 'contact')
  cast(s, 1)
  order(s, 1, null, 'clue')
  run(s, 7)
  assert.equal(s.stage, 1)
  run(s, 4.6)
  assert.ok(s.clue)
  cast(s, 0)
  order(s, 1, null, 'hotel')
  run(s, 18)
  assert.equal(s.stage, 2)
  return s
}
function exit(hard = false) {
  const s = lobby(hard)
  run(s, hard ? 6 : 5)
  order(s, 0, null, 'piano')
  order(s, 1, null, 'tape')
  run(s, 15)
  assert.equal(s.stage, 3)
  return s
}

test('patrol legs are clear and all missions are reachable from deployment', () => {
  for (const stage of [0, 1, 2, 3]) {
    const map = nav(stage)
    for (const [, , coords] of patrols(stage)) {
      let route = vertices(coords)
      for (let i = 1; i < route.length; i++)
        assert.ok(map.clear(route[i - 1], route[i]), 'blocked guard route ' + coords)
    }
    for (const [x, y] of starts[Math.max(0, stage - 1)]) {
      const p = { x, y }
      for (const key of objectives({ stage, clue: stage === 3 })) {
        let from = p
        for (const to of map.path(p, points[key])) {
          assert.ok(map.free(to))
          assert.ok(map.clear(from, to))
          from = to
        }
        assert.ok(distance(from, points[key]) < 1)
      }
    }
  }
})
test('blocked positions cannot receive an order and the kiosk blocks sight', () => {
  const s = initial()
  assert.ok(!order(s, 0, { x: 537, y: 457 }))
  assert.ok(!order(s, 0, null, 'tape'))
  assert.ok(!nav(0).clear({ x: 372, y: 560 }, { x: 770, y: 367 }, false))
  const g = { x: 550, y: 570, range: 330, face: -Math.PI / 2 }
  assert.ok(!sees(s, g, { x: 550, y: 290 }))
  assert.ok(sees(s, g, { x: 550, y: 559 }))
})
test('deployment does not force immediate orders in either difficulty', () => {
  for (const hard of [false, true])
    for (const s of [initial(hard), lobby(hard), exit(hard)]) {
      run(s, 90)
      assert.equal(s.end, null)
      assert.equal(s.alarms, 0)
    }
})
test('a 12 second forecast does not consume skills, change paths, or advance history', () => {
  const s = initial()
  order(s, 1, null, 'contact')
  order(s, 2, null, 'clue')
  const original = structuredClone(s)
  let plan = simulatePlan(s, { 1: true, 2: { x: 937, y: 441 } })
  assert.deepEqual(s, original)
  assert.equal(plan.end, 'stage')
  cast(s, 1)
  cast(s, 2, { x: 937, y: 441 })
  s.events = []
  const frame = plan.frames.at(-1)
  run(s, frame.tick * DT)
  assert.deepEqual(s, frame)
})
test('lure distracts nearby patrols then they rejoin their routes', () => {
  const s = initial()
  assert.ok(cast(s, 2, { x: 850, y: 529 }))
  assert.ok(!cast(s, 2, { x: 850, y: 529 }))
  const diverted = s.guards.filter((g) => g.investigate)
  assert.ok(diverted.length)
  run(s, 6)
  assert.ok(diverted.some((g) => g.detour.length === 0))
  run(s, 16)
  assert.ok(diverted.every((g) => !g.investigate && !g.detour.length))
  assert.equal(s.lure, null)
  assert.ok(!s.team[2].cd)
})
test('a second agent must hold the piano while the recording is collected', () => {
  const s = lobby()
  s.guards = []
  order(s, 0, null, 'piano')
  order(s, 0, null, 'tape', true)
  run(s, 20)
  assert.equal(s.stage, 2)
  assert.equal(s.window, 0)
  order(s, 1, null, 'piano')
  run(s, 12)
  assert.equal(s.stage, 3)
})
test('the 15s timer expires, and the piano can be activated again', () => {
  const s = lobby()
  s.guards = []
  order(s, 0, null, 'piano')
  run(s, 10)
  assert.ok(s.window > 0)
  run(s, 16)
  assert.equal(s.window, 0)
  order(s, 0, null, 'piano')
  run(s, 2)
  assert.ok(s.window > 0)
})
test('rewind restores a playable earlier frame, discarding the future', () => {
  const s = lobby(),
    timeline = new Timeline(s)
  order(s, 0, null, 'piano')
  order(s, 1, null, 'tape')
  for (let i = 0; i < 450 && !s.end; i++) {
    step(s)
    if (!s.end && s.tick % 8 === 0) timeline.save(s)
  }
  assert.equal(s.end, 'lost')
  const restored = timeline.back(s, 5)
  assert.equal(restored.end, null)
  assert.ok(restored.tick <= s.tick - 150)
  assert.ok(timeline.frames.every((f) => f.tick <= restored.tick))
  const before = timeline.frames.at(-1).team[0].x
  restored.team[0].x = 0
  assert.equal(timeline.frames.at(-1).team[0].x, before)
})
test('a full 30 seconds of simulation remain available after a long session', () => {
  const s = initial(),
    timeline = new Timeline(s)
  for (let i = 0; i < 2000; i++) {
    step(s)
    if (s.tick % 8 === 0) timeline.save(s)
  }
  assert.ok(s.tick - timeline.back(s, 30).tick >= 900)
})
for (let hard of [false, true])
  for (let target of ['van', 'boat']) {
    test((hard ? 'expert ' : 'standard ') + target + ' extraction, no alarms, S rank', () => {
      const s = exit(hard)
      if (target === 'van') run(s, hard ? 8 : 7.5)
      else cast(s, 0)
      for (let i = 0; i < 3; i++) assert.ok(order(s, i, null, target))
      run(s, 15)
      assert.equal(s.end, 'won')
      assert.equal(s.exit, target)
      assert.equal(s.alarms, 0)
      assert.ok(s.team.every((a) => a.gone))
      assert.equal(report(s, 0).rank, 'S')
    })
  }
test('no-intel route requires the van and all three team members', () => {
  const s = initial()
  order(s, 0, null, 'contact')
  run(s, 5)
  cast(s, 1)
  order(s, 1, null, 'hotel')
  run(s, 14)
  run(s, 5)
  order(s, 0, null, 'piano')
  order(s, 1, null, 'tape')
  run(s, 15)
  assert.equal(s.stage, 3)
  assert.ok(!order(s, 0, null, 'boat'))
  run(s, 7.5)
  order(s, 0, null, 'van')
  run(s, 15)
  assert.ok(s.team[0].gone)
  assert.equal(s.end, null)
})
