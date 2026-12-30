import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  cast,
  boost,
  order,
  launch,
  step,
  answer,
  report,
  simulatePlan,
  Timeline,
  travel,
  DT,
} from '../src/simulation.js'
import {
  objectives,
  points,
  patrols,
  roofKeys,
  railStarts,
  roofStarts,
  rejoin,
  starts,
  plazaStarts,
} from '../src/level.js'
import { railClock, trainNav, CAR, carOf, receivingDesk } from '../src/rail.js'
import { proofFor, caseFile } from '../src/cases.js'
import { advanced, endText } from '../src/campaign.js'
import { vertices, nav, distance } from '../src/navigation.js'
import { supplements } from '../src/district.js'
import { takePlan, restorePlan, validPlan, timeline, synchronize, grade } from '../src/planning.js'
import { itinerary } from '../src/timetable.js'
import { record, progress } from '../src/archive.js'
import { inhabitants } from '../src/scenery.js'

function run(s, seconds = 42) {
  const before = s.stage
  for (let i = 0; i < Math.round(seconds / DT) && s.stage === before && !s.puzzle && !s.end; i++) {
    step(s)
    s.events.length = 0
  }
}
function doJob(s, k, id = points[k].who ?? 0, add = false) {
  assert.ok(order(s, id, null, k, add), 'cannot assign ' + k + ' at ' + s.stage)
}
function solve(s, key) {
  assert.equal(s.puzzle, key)
  if (key === 'align') s.adjustment = caseFile(s).offset
  assert.ok(answer(s, proofFor(s)?.answer ?? 0))
}
function city(hard = false, missing = false, edition = 0) {
  const s = initial(hard, 'city', edition)
  s.began = 0
  if (!missing) {
    cast(s, 1)
    doJob(s, 'clue', 1)
    run(s, 7)
    assert.ok(s.clue)
  }
  doJob(s, 'contact')
  run(s)
  assert.equal(s.stage, 4)
  cast(s, 1)
  boost(s, 0, 0)
  doJob(s, 'flower')
  doJob(s, 'ticket')
  run(s)
  solve(s, 'time')
  return s
}
function lobby(s, entry = 'concierge') {
  cast(s, 1)
  boost(s, 1, 1)
  doJob(s, entry, entry === 'service' ? 2 : 1)
  run(s)
  assert.equal(s.stage, 2)
  if (entry !== 'concierge') run(s, s.hard ? 6 : 5)
  doJob(s, 'piano', 0)
  doJob(s, 'tape', 1)
  run(s)
  assert.equal(s.stage, 5)
  doJob(s, 'projector')
  run(s)
  solve(s, 'voice')
  assert.equal(s.stage, 6)
  return s
}
function rooftop(s, photo = false) {
  cast(s, 0)
  if (photo) doJob(s, 'camera', 2)
  for (const k of roofKeys) doJob(s, k, points[k].who, photo)
  run(s)
  solve(s, 'align')
  assert.equal(s.stage, 3)
}
function exit(s, key) {
  cast(s, 0)
  boost(s, 1, 1)
  boost(s, 0, 0)
  for (let i = 0; i < 3; i++) doJob(s, key, i)
  run(s)
  assert.equal(s.end, 'won')
  assert.equal(s.exit, key)
}
function board(hard = false, e = 0) {
  const s = initial(hard, 'rail', e)
  s.began = 0
  doJob(s, 'cabin')
  doJob(s, 'casefile')
  run(s)
  assert.equal(s.stage, 11)
  return s
}
function rail(hard = false, witness = true, window = 'window', e = 0) {
  const s = board(hard, e)
  doJob(s, 'witness')
  doJob(s, 'bar')
  if (witness) doJob(s, 'passenger', 2)
  run(s)
  solve(s, 'id')
  assert.equal(s.stage, 14)
  doJob(s, 'fixture', 2, true)
  doJob(s, window)
  run(s)
  solve(s, 'section')
  assert.equal(s.stage, 12)
  assert.equal(s.clue, witness)
  return s
}
function stamps(s) {
  doJob(s, 'seal')
  doJob(s, 'dispatch')
  run(s)
  assert.equal(s.stage, 15)
}
function meet(s, k) {
  doJob(s, k, 1)
  doJob(s, k, 2)
  run(s, 70)
  assert.equal(s.stage, 13)
}
test('all patrols and assigned interaction points have a valid path on every set', () => {
  for (const [stage, spawn] of [
    [0, starts[0]],
    [1, rejoin],
    [2, starts[1]],
    [3, starts[2]],
    [4, plazaStarts],
    [5, starts[1]],
    [6, roofStarts],
    [7, starts[0]],
    [8, plazaStarts],
    [9, starts[1]],
    ...[10, 11, 12, 13, 14, 15].map((i) => [i, railStarts]),
  ]) {
    const map = nav(stage)
    const state = { stage, mode: stage >= 10 ? 'rail' : 'city', clue: stage === 3, found: {} }
    for (const [, , coords] of patrols(stage)) {
      const g = vertices(coords)
      for (let i = 1; i < g.length; i++)
        assert.ok(map.clear(g[i - 1], g[i]), stage + ' patrol ' + coords)
    }
    for (const key of objectives(state)) {
      const dest = points[key]
      assert.ok(map.free(dest), 'bad destination ' + key)
      for (const [x, y] of spawn) {
        const path = map.path({ x, y }, dest)
        assert.ok(path, stage + ' ' + key)
        let prev = { x, y }
        for (const p of path) {
          assert.ok(map.clear(prev, p), 'blocked segment ' + key)
          prev = p
        }
        assert.ok(distance(prev, dest) < 1)
      }
    }
  }
})
test('train navigation respects all thresholds, including both directions', () => {
  const a = { x: 125, y: 478 },
    b = { x: 7 * CAR + 1420, y: 638 }
  for (const [from, to] of [
    [a, b],
    [b, a],
  ]) {
    let p = from
    for (const q of trainNav.path(from, to)) {
      assert.ok(trainNav.clear(p, q))
      p = q
    }
    assert.equal(p.x, to.x)
  }
  assert.ok(!trainNav.clear({ x: CAR - 22, y: 597 }, { x: CAR + 18, y: 597 }, false))
})
test('safe deployment does not force the player to micromanage inactive operatives', () => {
  for (const mode of ['city', 'rail']) {
    const s = initial(true, mode)
    run(s, 120)
    assert.ok(!s.end && !s.alarms)
  }
})
test('time, voice, identity and footage variants never change while rewinding', () => {
  const seen = new Set()
  for (let n = 0; n < 12; n++) {
    const s = initial(false, 'city', n)
    const c = caseFile(s)
    assert.deepEqual(c, caseFile(structuredClone(s)))
    for (let q of Object.values(c.proof)) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length)
      assert.equal(new Set(q.options).size, 3)
    }
    seen.add([c.facts.bell, c.facts.logbook].join())
  }
  assert.equal(seen.size, 12)
})
test('an incorrect answer records an error, halts time and allows correction', () => {
  const s = initial(false, 'city')
  doJob(s, 'contact')
  run(s)
  doJob(s, 'ticket')
  doJob(s, 'bell')
  run(s)
  assert.equal(s.puzzle, 'time')
  const original = s.tick
  assert.ok(!answer(s, 0))
  step(s)
  assert.equal(s.errors, 1)
  assert.equal(s.tick, original)
  assert.ok(!order(s, 1, null, 'flower'))
  solve(s, 'time')
  assert.equal(s.stage, 1)
})
test('the synchronized roof recording requires all three operators to stay on station', () => {
  const s = lobby(city())
  boost(s, 2, 2)
  doJob(s, 'editor')
  doJob(s, 'console')
  run(s, 14)
  assert.equal(s.sync, 0)
  assert.ok(s.found.editor && s.found.console)
  assert.ok(order(s, 1, { x: 317, y: 669 }))
  run(s, 1)
  assert.ok(!s.found.editor)
})
test('the fountain pauses observers and the camera unlocks a photo hint', () => {
  const s = lobby(city())
  doJob(s, 'fountain', 0)
  run(s, 3.5)
  assert.ok(s.spray > 8 && s.guards.every((g) => g.chat > 0))
  doJob(s, 'camera', 2)
  run(s, 8)
  assert.ok(s.found.camera)
})
test('district travel restores a frozen deployment, queued skills and shared evidence', () => {
  const s = lobby(city())
  doJob(s, 'editor')
  const main = structuredClone(s.team)
  assert.deepEqual(travel(s, 7, { 0: true }), {})
  cast(s, 1)
  boost(s, 0, 0)
  doJob(s, 'till')
  doJob(s, 'cabSlip')
  run(s, 13)
  assert.ok(s.found.cabSlip)
  const moment = s.stageTick
  travel(s, 8)
  boost(s, 0, 0)
  doJob(s, 'stationLog')
  run(s, 22)
  assert.ok(s.found.stationLog)
  assert.equal(travel(s, 7)[0], undefined)
  assert.equal(s.stageTick, moment)
  travel(s, 9)
  cast(s, 1)
  doJob(s, 'pressDesk')
  doJob(s, 'pressPass')
  run(s, 14)
  assert.ok(s.found.pressPass)
  assert.deepEqual(travel(s, 6), { 0: true })
  assert.deepEqual(s.team, main)
  assert.ok(!s.returnTo)
  rooftop(s, true)
  exit(s, 'boat')
  assert.equal(supplements(s), 4)
  assert.match(endText(s), /四方印证/)
  assert.ok(JSON.stringify(s).length < 50000)
})
test('all nine additional abilities keep independent numeric timers and forecast without consuming the real plan', () => {
  const s = initial(false, 'city')
  Object.assign(s.team[1], { x: 810, y: 612 })
  const plan = {}
  for (let id = 0; id < 3; id++) for (let i = 0; i < 3; i++) plan[id + '.' + i] = true
  const before = structuredClone(s)
  const f = simulatePlan(s, plan, 1)
  assert.deepEqual(s, before)
  assert.equal(f.frames[0].skills, 9)
  assert.deepEqual(launch(s, plan), [])
  for (let id = 0; id < 3; id++) {
    assert.deepEqual(
      s.team[id].boosts,
      advanced[id].map((a) => a[2]),
    )
    assert.deepEqual(
      s.team[id].cool,
      advanced[id].map((a) => a[3]),
    )
  }
  assert.ok(s.shield)
  assert.ok(!boost(s, 2, 1))
  run(s, 10)
  assert.ok(!s.shield)
})
for (const hard of [false, true]) {
  for (const entry of ['hotel', 'concierge', 'service'])
    test((hard ? 'expert ' : 'standard ') + entry + ' S rank city route', () => {
      const s = lobby(city(hard), entry)
      assert.equal(s.entry, entry)
      rooftop(s)
      exit(s, 'boat')
      assert.equal(s.alarms, 0)
      assert.equal(report(s, 0).rank, 'S')
    })
  test((hard ? 'expert ' : 'standard ') + ' van without a spare boat', () => {
    const s = lobby(city(hard, true, 5))
    rooftop(s)
    exit(s, 'van')
    assert.ok(!s.clue)
  })
  for (const key of ['window', 'bulletin'])
    test((hard ? 'expert ' : 'standard ') + ' train S rank via ' + key, () => {
      const s = rail(hard, true, key, 7)
      stamps(s)
      if (hard) cast(s, 0)
      doJob(s, 'reserve')
      meet(s, 'meet4')
      doJob(s, 'terrace')
      run(s, 60)
      assert.equal(s.end, 'won')
      assert.equal(s.alarms, 0)
      assert.equal(report(s, 0).rank, 'S')
      assert.match(endText(s), /双份见证/)
    })
}
test('the other receiving desk works without a reservation or a passenger statement', () => {
  const s = rail(false, false)
  stamps(s)
  meet(s, 'meet5')
  assert.ok(s.found.meet5 && !s.found.reserve)
  doJob(s, 'terrace')
  run(s, 60)
  assert.equal(s.end, 'won')
  assert.match(endText(s), /缺少独立证词/)
})
test('passenger evidence remains available right up to handover', () => {
  const s = rail(false, false)
  stamps(s)
  doJob(s, 'reserve')
  meet(s, 'meet4')
  assert.ok(objectives(s).includes('passenger'))
  doJob(s, 'passenger', 0)
  doJob(s, 'terrace', 0, true)
  run(s, 70)
  assert.ok(s.clue)
  assert.equal(s.end, 'won')
})
test('train entry restrictions, cross-car decoy and automatic roles are enforced by the engine', () => {
  const s = initial(false, 'rail')
  assert.ok(!order(s, 1, { x: 750, y: 558 }))
  assert.ok(!order(s, 0, { x: CAR * 6 + 821, y: 572 }))
  assert.ok(!cast(s, 2, { x: CAR * 3 + 928, y: 568 }))
  assert.ok(!order(s, 0, null, 'casefile'))
  assert.ok(!boost(s, 1, 0))
  const active = board()
  assert.ok(order(active, 1, { x: 750, y: 558 }))
  assert.ok(order(active, 2, { x: CAR * 6 + 821, y: 572 }))
  assert.ok(!order(active, 0, { x: CAR * 6 + 821, y: 572 }))
})
test('an expired single signature becomes actionable again', () => {
  const s = rail()
  doJob(s, 'seal')
  run(s, 23)
  assert.ok(s.sealTime > 0)
  run(s, 21)
  assert.ok(!s.found.seal && !s.sealTime)
  assert.ok(objectives(s).includes('seal'))
  stamps(s)
})
test('restaurant, dimming, route clock and deadline are reversible', () => {
  const s = initial(true, 'rail')
  s.began = 0
  const line = new Timeline(s)
  run(s, 9)
  assert.ok(railClock(s).dining)
  run(s, 24)
  assert.ok(railClock(s).tunnel)
  assert.ok(s.guards[0].range < s.guards[0].baseRange)
  run(s, 16)
  assert.ok(railClock(s).bridge)
  assert.equal(receivingDesk(s).coach, 4)
  run(s, 14)
  assert.ok(railClock(s).stop)
  assert.equal(receivingDesk(s).coach, 5)
  run(s, 17)
  assert.ok(railClock(s).mountains)
  run(s, 122)
  line.save(s)
  run(s, 9)
  assert.equal(s.end, 'late')
  const past = line.back(s, 5)
  assert.ok(!past.end && railClock(past).left > 0)
  assert.equal(carOf(past.team[0].x), 3)
})

test('two plan forecasts keep command queues, plans and cooldowns independent', () => {
  const s = city()
  doJob(s, 'concierge')
  const plan = takePlan(s, { 1: true })
  const before = structuredClone(s)
  doJob(s, 'service')
  assert.equal(s.team[2].orders.length, 1)
  const changed = structuredClone(s)
  const alt = takePlan(s, { '0.0': true })
  const pa = timeline(s, plan)
  const pb = timeline(s, alt)
  assert.deepEqual(s, changed)
  assert.equal(pa.rows[2].desc, '原地待命')
  assert.match(pb.rows[2].desc, /检修入口/)
  assert.deepEqual(restorePlan(s, plan), { 1: true })
  assert.deepEqual(before, s)
  step(s)
  assert.ok(!validPlan(s, plan))
  assert.throws(() => restorePlan(s, plan))
})

test('a timetable projection matches every simulated second and never advances the actual mission', () => {
  const s = initial(true, 'rail')
  s.began = 0
  run(s, 5.3333)
  s.reservation = 19.8
  const before = structuredClone(s)
  const { moments, limit } = itinerary(s)
  assert.deepEqual(s, before)
  assert.equal(limit, 80)
  for (const { clock, desk } of moments) {
    const actual = railClock(s)
    for (const k of ['dining', 'tunnel', 'bridge', 'label', 'mealChange', 'next', 'stop'])
      assert.equal(clock[k], actual[k])
    assert.deepEqual(desk, receivingDesk(s))
    run(s, 1)
  }
  run(s, 123.1)
  const last = itinerary(s)
  assert.ok(last.limit < 1 && last.moments[0].clock.left > 0)
})

test('all nine city and four train route combinations can be completed and archived', () => {
  let urban = {},
    express = {}
  for (const entry of ['hotel', 'concierge', 'service']) {
    for (const vehicle of ['boat', 'van', 'split']) {
      const s = lobby(city(), entry)
      rooftop(s)
      if (vehicle !== 'split') exit(s, vehicle)
      else {
        cast(s, 0)
        boost(s, 1, 1)
        boost(s, 0, 0)
        doJob(s, 'boat', 0)
        doJob(s, 'van', 1)
        doJob(s, 'boat', 2)
        run(s)
        assert.equal(s.end, 'won')
        assert.equal(s.exit, 'split')
      }
      urban = record(s, urban, report(s, 0), '02:00')
      assert.equal(urban.logs.length, 1)
      const key = entry + '-' + vehicle
      const best = urban.routes[key]
      const slower = record(s, urban, report(s, 0), '03:30')
      assert.deepEqual(slower.routes[key], best)
    }
  }
  assert.equal(progress('city', urban), '9 / 9')
  for (const evidence of ['window', 'bulletin']) {
    for (const desk of ['meet4', 'meet5']) {
      const s = rail(false, true, evidence)
      stamps(s)
      meet(s, desk)
      doJob(s, 'terrace')
      run(s, 60)
      assert.equal(s.end, 'won')
      express = record(s, express, report(s, 0), '02:00')
      assert.ok(express.routes[evidence + '-' + desk])
    }
  }
  assert.equal(progress('rail', express), '4 / 8')
})
test('a lapsed booking reopens the option to call the collecting officer', () => {
  const s = rail()
  stamps(s)
  doJob(s, 'reserve')
  run(s, 5)
  assert.ok(receivingDesk(s).held)
  assert.ok(!objectives(s).includes('reserve'))
  run(s, 36)
  assert.ok(!receivingDesk(s).held && objectives(s).includes('reserve'))
  doJob(s, 'reserve')
  run(s, 3)
  assert.ok(receivingDesk(s).held)
})
test('all twelve evidence files remain solvable on both difficulties after crew changes', () => {
  const rosters = new Set()
  for (const hard of [false, true])
    for (let file = 0; file < 12; file++) {
      const s = initial(hard, 'city', file)
      s.began = 0
      rosters.add(s.guards.map((g) => [g.x, g.y, g.wait].join()).join())
      cast(s, 1)
      doJob(s, 'clue', 1)
      run(s, 7)
      assert.ok(s.clue)
      doJob(s, 'contact')
      run(s)
      cast(s, 1)
      boost(s, 0, 0)
      boost(s, 1, 1)
      boost(s, 1, 2)
      boost(s, 2, 2)
      doJob(s, 'flower')
      doJob(s, 'ticket')
      run(s)
      solve(s, 'time')
      cast(s, 1)
      boost(s, 1, 1)
      doJob(s, 'concierge')
      run(s)
      doJob(s, 'piano', 0)
      doJob(s, 'tape', 1)
      run(s)
      cast(s, 1)
      doJob(s, 'interview')
      run(s)
      solve(s, 'voice')
      boost(s, 0, 0)
      boost(s, 1, 2)
      boost(s, 1, 1)
      boost(s, 2, 2)
      rooftop(s)
      exit(s, 'boat')
      const train = rail(hard, true, 'window', file)
      stamps(train)
      if (hard) cast(train, 0)
      doJob(train, 'reserve')
      meet(train, 'meet4')
      doJob(train, 'terrace')
      run(train, 60)
      assert.equal(train.end, 'won')
    }
  assert.equal(rosters.size, 12)
})
test('boarding is staggered, and a scene recovery preserves people and timing', () => {
  const s = initial(false, 'rail')
  s.began = 0
  run(s, 62.5)
  const restored = structuredClone(s)
  const inCoach = (p) => carOf(p.x) === 4
  const people = inhabitants(s, railClock(s).t)
  assert.equal(people.filter(inCoach).length, 3)
  run(s, 3.8)
  assert.ok(inhabitants(s, railClock(s).t).filter(inCoach).length < 3)
  run(s, 5)
  assert.equal(inhabitants(s, railClock(s).t).filter(inCoach).length, 3)
  assert.deepEqual(inhabitants(restored, railClock(restored).t), people)
})

test('meeting within one second opens two simultaneous handover desks for 35s on the train', () => {
  for (const hard of [false, true]) {
    const s = rail(hard)
    doJob(s, 'seal')
    doJob(s, 'dispatch')
    const source = structuredClone(s)
    const original = takePlan(s, {})
    const proposal = synchronize(s, original)
    const forecast = timeline(s, proposal)
    assert.deepEqual(s, source)
    assert.deepEqual(takePlan(s, {}), original)
    assert.ok(forecast.spread <= 1)
    assert.equal(grade(forecast), '同秒双签')
    launch(s, restorePlan(s, proposal))
    run(s, 60)
    assert.equal(s.stage, 15)
    assert.equal(s.flex, 35)
    const forecastDesks = itinerary(s).moments
    assert.equal(forecastDesks[0].desk.both, 35)
    assert.equal(forecastDesks[34].desk.both, 1)
    assert.equal(forecastDesks[35].desk.both, 0)
    const noMeeting = structuredClone(s)
    run(noMeeting, 35)
    assert.equal(receivingDesk(noMeeting).both, 0)
    const which = receivingDesk(s).coach === 4 ? 'meet5' : 'meet4'
    const start = s.tick
    meet(s, which)
    assert.ok((s.tick - start) * DT < 35)
    assert.equal(s.flex, 0)
    doJob(s, 'terrace')
    run(s, 60)
    assert.equal(s.end, 'won')
    assert.ok(report(s, 0).achievements.some(([k, ok]) => k === '同秒双签' && ok))
    assert.ok(record(s, {}, report(s, 0), s.tick * DT).logs[0].parallel)
  }
})
