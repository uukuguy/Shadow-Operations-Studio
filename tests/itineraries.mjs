// Exhaust all city entry/exit/lead pairs and both ways of running a rail
// relay. Every proposal uses public, legal orders and the game's timeline.
// Play the selected proposal tick-by-tick. A matching result on its own
// would not catch an error that moved a receipt a single frame earlier.
import assert from 'node:assert/strict'
import { stepWithCues } from '../src/tempo.js'
import { initial, launch, report, answer, DT } from '../src/simulation.js'
import { takePlan, timeline, restorePlan, synchronize } from '../src/planning.js'
import { direct } from '../src/orders.js'
import { points, roofKeys, stationKeys } from '../src/level.js'
import { caseFile, proofFor } from '../src/cases.js'
import { playback } from '../src/connections.js'
import { progress, record } from '../src/archive.js'

const job = (s, key, id = points[key].who ?? 0) => {
  const p = points[key]
  const ids = p.relay ? [0, p.relay] : p.paired ? [1, 2] : [id]
  assert.ok(direct(s, ids, null, key).ok, key)
}
function abilityBag(s) {
  const bag = {}
  for (const i of [0, 1]) if (!s.team[i].cd) bag[i] = true
  for (const [id, j] of [
    [0, 0],
    [0, 2],
    [1, 1],
    [1, 2],
    [2, 2],
  ])
    if (!s.team[id].cool[j]) bag[id + '.' + j] = true
  return bag
}
const details = process.env.TRACE === '1'
function choose(s) {
  const base = takePlan(s, {})
  const skills = abilityBag(s)
  const safe = (t) =>
    (t.end === 'won' || t.end === 'stage') && !t.alerts && !t.reason && !t.missed.length
  const plans = [base, { ...structuredClone(base), abilities: skills }]
  if (s.stage === 12) plans.unshift(synchronize(s, base))
  if (s.stage === 15 && s.team[0].orders.length > 1) {
    // On longer journeys it can pay to spend time on the quieter walk.
    for (const pace of [1, 2]) {
      const trial = structuredClone(plans[1])
      for (const a of trial.team) for (const o of a.orders) o.pace = pace
      plans.push(trial)
    }
  }
  const delays = [0, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 23]
  for (const d of delays)
    for (const plan of plans) {
      if (!plan) continue
      const test = structuredClone(plan)
      for (const a of test.team) if (a.orders.length) a.delay += d
      const t = timeline(s, test)
      if (!safe(t)) continue
      if (s.stage === 0 && !t.actual.some((x) => x.key === 'clue')) continue
      return [test, t]
    }
  throw Error(
    'No safe plan at ' +
      s.stage +
      ' ' +
      JSON.stringify({
        hard: s.hard,
        edition: s.edition,
        found: s.found,
        entry: s.entry,
        tick: s.tick,
        jobs: base.team.map((a) => a.orders.map((o) => o.key)),
      }),
  )
}
function execute(s) {
  const [p, t] = choose(s)
  const stage = s.stage,
    start = s.tick,
    actual = []
  assert.deepEqual(launch(s, restorePlan(s, p)), [])
  const onTask = (_, o) => {
    if (o.key) actual.push({ key: o.key, at: (s.tick - start) * DT })
  }
  for (let i = 0; i < 1800 && !s.puzzle && !s.end && s.stage === stage; i++) {
    stepWithCues(s, onTask)
    s.events.length = 0
  }
  assert.equal(s.tick - start, Math.round(t.until / DT))
  assert.deepEqual(actual, t.actual)
  assert.equal(s.alarms, 0)
  assert.equal(t.end, s.end || 'stage')
  if (details)
    console.log(
      s.mode,
      stage,
      Object.keys(p.abilities),
      p.team.map((a) => [a.delay, ...a.orders.map((o) => o.key + ' ' + (o.pace || 0))]),
      t.actual,
      Math.round(s.tick / 30),
    )
  if (s.puzzle) {
    if (s.puzzle === 'align') s.adjustment = caseFile(s).offset
    assert.ok(answer(s, proofFor(s)?.answer ?? 0))
    s.events.length = 0
  }
}
function start(mode, hard, edition) {
  const s = initial(hard, mode, edition)
  s.began = 0
  return s
}
function city(hard, file, review) {
  const first = start('city', hard, file)
  job(first, 'clue', 1)
  job(first, 'contact')
  first.team[0].delay = 5
  execute(first)
  for (const omit of stationKeys) {
    const plaza = structuredClone(first)
    for (const k of stationKeys) if (k !== omit) job(plaza, k)
    execute(plaza)
    for (const door of ['hotel', 'concierge', 'service']) {
      const lobby = structuredClone(plaza)
      job(lobby, door, door === 'service' ? 2 : 1)
      execute(lobby)
      const solo = playback(lobby)
      job(lobby, 'piano', 0)
      job(lobby, 'tape', solo ? 0 : 1)
      execute(lobby)
      assert.equal(!!lobby.soloTape, solo)
      for (const voice of ['logbook', 'interview', 'projector']) {
        const roof = structuredClone(lobby)
        job(roof, voice)
        execute(roof)
        const side = { interview: 'fountain', projector: 'camera' }[voice]
        if (side) job(roof, side, points[voice].who)
        for (const k of roofKeys) job(roof, k)
        execute(roof)
        if (side) assert.ok(roof.found[side])
        for (const vehicle of ['van', 'boat', 'split']) {
          const s = structuredClone(roof)
          for (let i = 0; i < 3; i++)
            job(s, vehicle === 'split' ? (i === 1 ? 'boat' : 'van') : vehicle, i)
          execute(s)
          assert.equal(s.exit, vehicle)
          review(s)
        }
      }
    }
  }
}
function train(hard, file, review) {
  const first = start('rail', hard, file)
  for (const k of ['cabin', 'casefile']) job(first, k)
  execute(first)
  for (const k of ['bar', 'witness']) job(first, k)
  job(first, 'passenger', 2)
  execute(first)
  for (const proof of ['window', 'bulletin']) {
    const signed = structuredClone(first)
    job(signed, 'fixture')
    job(signed, proof)
    execute(signed)
    assert.equal(signed.proofSource, proof)
    job(signed, 'seal')
    job(signed, 'dispatch')
    execute(signed)
    for (const desk of ['meet4', 'meet5', 'relayCafe', 'relayCase']) {
      const s = structuredClone(signed)
      job(s, desk)
      if (points[desk].relay) job(s, desk === 'relayCafe' ? 'relayCase' : 'relayCafe')
      execute(s)
      if (points[desk].relay) assert.equal(s.relayFirst, desk)
      if (desk === 'relayCase') {
        const front = structuredClone(s)
        job(front, 'frontDesk')
        execute(front)
        assert.equal(front.exit, 'front')
        review(front)
      }
      job(s, 'terrace')
      execute(s)
      review(s)
    }
  }
}
for (const mode of ['city', 'rail']) {
  if (process.env.MODE && mode !== process.env.MODE) continue
  for (const hard of [false, true]) {
    let journal = {}
    let longest = 0
    const review = (s) => {
      assert.equal(s.end, 'won')
      const summary = report(s, 0)
      assert.equal(summary.total, 1000)
      longest = Math.max(longest, s.tick * DT)
      journal = record(s, journal, summary, s.tick * DT)
    }
    for (let file = 0; file < 12; file++) (mode === 'city' ? city : train)(hard, file, review)
    assert.equal(progress(mode, journal), mode === 'city' ? '9 / 9' : '8 / 8')
    assert.equal(journal.logs.length, 12)
    assert.equal(journal.clears, mode === 'city' ? 972 : 120)
    console.log(
      'PASS:',
      mode,
      hard ? 'expert' : 'standard',
      journal.clears,
      'zero-alarm S runs. Max seconds:',
      longest.toFixed(1),
    )
  }
}
