// Exhaust every file, difficulty, pair of records, tide gauge and darkroom.
// Choose legal plans using the same timeline as the player, then actually
// execute those orders and compare exact scene times and receipts.
import assert from 'node:assert/strict'
import { stepWithCues } from '../src/tempo.js'
import { initial, launch, answer, report, DT } from '../src/simulation.js'
import { direct } from '../src/orders.js'
import { points } from '../src/level.js'
import { nav } from '../src/navigation.js'
import { registration, shoreKeys } from '../src/coast.js'
import { takePlan, restorePlan, timeline } from '../src/planning.js'
import { bookBridge, reroute, rushBridge } from '../src/tide.js'
import { progress, record } from '../src/archive.js'

function selectPlan(s) {
  const abilities = {}
  for (const id of [0, 1]) if (!s.team[id].cd) abilities[id] = true
  for (const [id, slot] of [
    [0, 0],
    [1, 1],
    [1, 2],
    [2, 2],
    [0, 2],
  ])
    if (!s.team[id].cool[slot]) abilities[id + '.' + slot] = true
  const draft = takePlan(s, abilities)
  const safe = (t) => (t.end === 'won' || t.end === 'stage') && !t.alerts && !t.missed.length
  const forecast = timeline(s, draft)
  if (safe(forecast)) return [draft, forecast]
  const options = [draft]
  const held = structuredClone(s)
  if (bookBridge(held)) options.push(takePlan(held, abilities))
  const turning = structuredClone(s)
  if (rushBridge(turning)) options.push(takePlan(turning, abilities))
  if ([17, 19, 20].includes(s.stage)) {
    const deck = structuredClone(s)
    for (const a of deck.team) assert.ok(reroute(deck, a, nav(s.stage), 'deck'))
    options.push(takePlan(deck, abilities))
  }
  for (const plan of options) {
    for (let d = 0; d <= 23; d++) {
      for (const a of plan.team) if (a.orders.length) a.delay = d
      const t = timeline(s, plan)
      if (safe(t)) return [plan, t]
    }
  }
  assert.fail('No safe deployment found in scene ' + s.stage)
}

function play(omit, hard, file, east, north) {
  const s = initial(hard, 'tide', file)
  s.began = 0
  const job = (k, id = points[k].who) =>
    assert.ok(direct(s, points[k].relay ? [0, points[k].relay] : [id], null, k).ok, k)
  function go() {
    const start = s.tick,
      stage = s.stage
    const [p, t] = selectPlan(s)
    assert.deepEqual(launch(s, restorePlan(s, p)), [])
    const actual = []
    const onTask = (_, o) => {
      if (o.key) actual.push({ key: o.key, at: (s.tick - start) * DT })
    }
    for (let i = 0; i < 1800 && s.stage === stage && !s.puzzle && !s.end; i++) {
      stepWithCues(s, onTask)
      s.events = []
    }
    assert.equal(s.tick - start, Math.round(t.until / DT))
    assert.deepEqual(actual, t.actual)
    assert.equal(s.alarms, 0)
    assert.equal(t.end, s.end || 'stage')
  }
  for (const k of shoreKeys) if (k !== omit) job(k)
  go()
  assert.equal(s.source, omit)
  job('westBeam')
  job('eastBeam')
  job('wideShot', 0)
  go()
  job('cameraDeck')
  if (north === 'both') job('gaugeSouth')
  job(north ? 'gaugeNorth' : 'gaugeSouth')
  go()
  assert.equal(s.puzzle, 'lens')
  // Model the optical controls without reading or modifying any timer.
  const target = registration(s)
  for (const axis of ['x', 'y']) {
    while (s.print[axis] !== target[axis]) s.print[axis] += Math.sign(target[axis] - s.print[axis])
  }
  assert.ok(answer(s, 2))
  assert.equal(s.stereo, north === 'both')
  const k = east === null ? 'copyHub' : east ? 'copyEast' : 'copyWest'
  job(k, 0)
  if (!s.clue) job('wideShot', east ? 1 : 2)
  go()
  if (east === null) {
    job('transmit')
    job('collectNorth')
    job('collectSouth')
  } else {
    job('sendBoat')
    job(east ? 'signMo' : 'signFox')
  }
  go()
  assert.ok(s.clue)
  assert.equal(s.end, 'won')
  assert.equal(report(s, 0).total, 1000)
  return s
}
let count = 0
for (const hard of [false, true]) {
  let journal = {}
  for (const omit of shoreKeys)
    for (let file = 0; file < 12; file++) {
      for (const east of [false, true, null])
        for (const north of east === null ? ['both'] : [false, true, 'both']) {
          try {
            const result = play(omit, hard, file, east, north)
            journal = record(result, journal, report(result, 0), result.tick * DT)
            count++
          } catch (e) {
            console.error({ hard, file, omit, east, north })
            throw e
          }
        }
    }
  assert.equal(progress('tide', journal), '9 / 9')
  assert.equal(journal.logs.length, 12)
  assert.equal(journal.clears, 252)
}
console.log(
  'PASS:',
  count,
  'zero-alarm tide runs. All routes archived, every scene matched its forecast.',
)
