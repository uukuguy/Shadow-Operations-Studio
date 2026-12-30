import test from 'node:test'
import assert from 'node:assert/strict'
import { step, initial, launch, report } from '../src/simulation.js'
import { ticks, stepWithCues, stopList, timeLabel } from '../src/tempo.js'
import { direct } from '../src/orders.js'
import { points } from '../src/level.js'
import { bookBridge } from '../src/tide.js'
import { offerTime } from '../src/summit.js'

const auto = (s) => stepWithCues(s).find((c) => c.automatic)
const when = (s, key) => stopList(s).items.find((c) => c.key === key || c.also?.includes(key))?.tick
const job = (s, key, id = points[key].who) => assert.ok(direct(s, [id], null, key).ok, key)
function beforeCompletion(s, key, id = points[key].who) {
  const { x, y, time } = points[key]
  Object.assign(s.team[id], {
    x,
    y,
    orders: [{ key, dest: { x, y }, work: time - 0.01, path: [], pace: 0 }],
  })
}
function scene(mode, stage) {
  const s = initial(false, mode)
  s.began = 0
  s.stage = stage
  s.guards = []
  return s
}

test('a decision check is observational in every mission and difficulty', () => {
  for (const mode of ['city', 'classic', 'rail', 'tide', 'summit']) {
    for (const hard of [false, true]) {
      const s = initial(hard, mode, 0)
      s.began = 0
      if (s.hall) job(s, 'proofEn')
      if (s.tide) assert.ok(bookBridge(s))
      const plans = { 1: true },
        source = structuredClone(s)
      const { items } = stopList(s, plans)
      assert.deepEqual(s, source)
      assert.deepEqual(plans, { 1: true })
      assert.equal(new Set(items.map((c) => c.tick)).size, items.length)
      const real = structuredClone(s)
      launch(real, plans)
      launch(s, plans)
      for (let i = 0; i < 480; i++) {
        step(real)
        stepWithCues(s)
      }
      assert.deepEqual(s, real)
      assert.deepEqual(report(s, 0), report(real, 0))
    }
  }
  assert.equal(timeLabel(1), '0.03 秒')
  assert.equal(timeLabel(3), '0.1 秒')
  assert.equal(timeLabel(30), '1 秒')
})

test('the first beat waits for the player only if the second order is missing', () => {
  for (const [mode, stage, task, id, peer, partner, expected] of [
    ['classic', 2, 'piano', 0, 'tape', 1, 'piano'],
    ['city', 2, 'piano', 1, 'tape', 0, 'piano'],
    ['rail', 12, 'dispatch', 2, 'seal', 1, 'seal'],
    ['rail', 12, 'seal', 1, 'dispatch', 2, 'seal'],
    ['tide', 20, 'sendBoat', 0, 'signFox', 1, 'seal'],
    ['tide', 20, 'signFox', 1, 'sendBoat', 0, 'seal'],
    ['tide', 20, 'signMo', 2, 'sendBoat', 0, 'seal'],
  ]) {
    const s = scene(mode, stage)
    if (s.tide) s.found[task === 'signMo' ? 'copyEast' : 'copyWest'] = true
    beforeCompletion(s, task, id)
    const solo = structuredClone(s)
    assert.equal(auto(solo)?.key, expected)
    assert.equal(
      solo.window || solo.sealTime,
      mode === 'tide' ? (task === 'signMo' ? 10 : 16) : mode === 'rail' ? 25 : 15,
    )
    assert.equal(auto(solo), undefined, 'do not repeat the same cue')
    beforeCompletion(s, peer, partner)
    s.team[partner].delay = 1
    assert.equal(auto(s), undefined, 'partner is already on the way')
    assert.equal(s.tick, 1)
  }
})

test('a missing piano is a decision when the partner reaches the front desk', () => {
  const s = scene('city', 2)
  beforeCompletion(s, 'tape', 1)
  s.team[1].orders[0].path = [{ x: s.team[1].x, y: s.team[1].y }]
  assert.equal(auto(s)?.key, 'waiting')
  assert.equal(auto(s), undefined)
})

test('alerts stop before detection, never twice for one rising risk', () => {
  const s = initial()
  const g = s.guards[0]
  g.wait = 10
  Object.assign(s.team[0], { x: g.x, y: g.y })
  const predicted = stopList(s)
  assert.equal(predicted.items[0].key, 'attention')
  assert.equal(predicted.items[0].tick, predicted.firstRisk - ticks / 2)
  const actual = []
  for (let i = 0; i < 100 && !s.end; i++) {
    const c = auto(s)
    if (c) actual.push([c.key, s.tick, s.alarms])
  }
  assert.deepEqual(actual, [
    ['attention', 30, 0],
    ['alarm', 51, 1],
  ])
})

test('short, self-resolving sightings do not interrupt a safe deployment', () => {
  const s = initial()
  job(s, 'contact', 0)
  job(s, 'clue', 1)
  launch(s, { 1: true })
  for (let i = 0; i < 200; i++) stepWithCues(s)
  assert.equal(s.stage, 1)
  assert.ok(s.clue)
  job(s, 'hotel', 1)
  launch(s, { 0: true })
  let peak = 0
  for (let i = 0; i < 400 && s.stage === 1; i++) {
    assert.equal(auto(s), undefined)
    peak = Math.max(peak, s.team[1].risk)
  }
  assert.equal(s.stage, 2)
  assert.ok(peak > 0.7)
  assert.equal(s.alarms, 0)
})

test('timetable follows the actual clock, including a booked bridge delay', () => {
  const s = initial(false, 'rail')
  assert.equal(when(s, 'meal'), 8 * ticks)
  assert.equal(when(s, 'tunnel'), 30 * ticks)
  assert.equal(when(s, 'trainStop'), 62 * ticks)
  const other = initial(true, 'rail', 1)
  assert.equal(when(other, 'meal'), 5 * ticks)
  const t = initial(false, 'tide')
  assert.equal(when(t, 'rotate'), 7 * ticks)
  assert.equal(when(t, 'east'), 12 * ticks)
  assert.equal(when(t, 'flat'), 20 * ticks)
  assert.equal(when(t, 'north'), 24 * ticks)
  assert.ok(bookBridge(t))
  assert.equal(when(t, 'east'), 20 * ticks)
  assert.equal(when(t, 'flat'), 20 * ticks)
  assert.ok(t.tide.booked)
  const city = scene('city', 2)
  city.entry = 'hotel'
  city.found.bell = true
  assert.equal(when(city, 'bell'), 5 * ticks)
})

test('every summit file projects the actual first decision without revealing the guest', () => {
  for (const hard of [false, true])
    for (let ed = 0; ed < 12; ed++) {
      const s = initial(hard, 'summit', ed)
      s.began = 0
      const next = stopList(s).items.find((c) => c.key === 'choice')
      assert.equal(next.label, '送稿人选定去向')
      assert.equal(s.hall.history.length, 0)
      for (let i = 1; i < next.tick; i++) assert.notEqual(auto(s)?.key, 'choice')
      assert.equal(auto(s)?.key, 'choice')
      assert.equal(s.hall.history.length, 1)
      assert.equal(s.tick, next.tick)
    }
})

test('both difficulties stop in mid-gesture with time still on the clock', () => {
  for (const hard of [false, true]) {
    const s = initial(hard, 'summit')
    job(s, 'proofCn')
    job(s, 'proofEn')
    job(s, 'listen0')
    const plans = { 1: true }
    const target = stopList(s, plans).items.find((c) => c.key === 'offer')
    assert.ok(target)
    if (!hard) assert.equal(target.tick, 680)
    launch(s, plans)
    let count = 0
    while (s.tick <= target.tick) {
      const decision = auto(s)
      if (decision?.key !== 'offer') continue
      count++
      assert.equal(s.hall.phase, 'offer')
      assert.equal(s.tick, target.tick)
      assert.equal(s.tick - s.hall.from, Math.round(offerTime(s) * ticks * 0.4))
      assert.equal(s.hall.proof, null)
    }
    assert.equal(count, 1)
  }
})

test('no forecast or step can advance a frozen puzzle or debrief', () => {
  for (const state of [{ puzzle: 'voice' }, { end: 'won' }, { end: 'late' }]) {
    const s = Object.assign(initial(false, 'city'), state)
    assert.deepEqual(stepWithCues(s), [])
    assert.deepEqual(stopList(s).items, [])
    assert.equal(s.tick, 0)
  }
})
