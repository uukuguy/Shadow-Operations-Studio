import test from 'node:test'
import { openingDraft } from '../src/manual.js'
import { signalChoices, missingSignal } from '../src/signals.js'
import assert from 'node:assert/strict'
import {
  initial,
  launch,
  order,
  step,
  cast,
  report,
  simulatePlan,
  DT,
  answer,
  Timeline,
} from '../src/simulation.js'
import { objectives, points, operatives } from '../src/level.js'
import { takePlan, restorePlan, timeline } from '../src/planning.js'
import { Edits, direct, dropOrphans } from '../src/orders.js'
import { paceOf, changePace, walker, besideWalker } from '../src/stride.js'
import {
  bookBridge,
  rushBridge,
  bridgeClock,
  advanceBridge,
  docks,
  hub,
  onBoard,
  clearOrders,
} from '../src/tide.js'
import {
  approaches,
  afterHours,
  bothReceipts,
  playback,
  bonus,
  chime,
  mastery,
} from '../src/connections.js'
import { coastSync, delivery, registration } from '../src/coast.js'
import { poseFor, spriteFrame } from '../src/poses.js'
import { soundNames, makeFoley, Foley } from '../src/foley.js'
import { nav } from '../src/navigation.js'
import { proofFor } from '../src/cases.js'
import { spaceTeam } from '../src/render.js'
import { yieldAisle, trafficAt, foreground, underRoof } from '../src/scenery.js'
import { coach } from '../src/rail.js'
import { endText } from '../src/campaign.js'
import { progress, record, readArchive, routeResult } from '../src/archive.js'

const run = (s, n = 1800) => {
  const origin = s.stage
  for (let i = 0; i < n && !s.end && !s.puzzle && s.stage === origin; i++) step(s)
}
function go(s, k, id = points[k].who ?? 0) {
  const r = direct(s, points[k].relay ? [0, points[k].relay] : points[k].paired ? [1, 2] : [id], null, k)
  assert.equal(r.ok, true, k)
  return r
}
function hotel(door, clue, hard = false) {
  const s = initial(hard, 'city')
  if (clue) s.found[clue] = true
  s.stage = 1
  s.guards = []
  const id = points[door].who ?? 0
  Object.assign(s.team[id], points[door], { id })
  go(s, door)
  run(s)
  assert.equal(s.stage, 2)
  return s
}
test('ticket and service together arm a self-playing piano with a real deadline', () => {
  for (const [door, clue] of [
    ['service', 'flower'],
    ['concierge', 'ticket'],
    ['service', 'ticket'],
  ]) {
    const s = hotel(door, clue)
    s.guards = []
    const a = s.team[0]
    go(s, 'piano')
    const enabled = playback(s)
    if (enabled) assert.ok(go(s, 'tape').auto)
    else assert.ok(order(s, 0, null, 'tape', true))
    const t = timeline(s, takePlan(s, {}))
    assert.equal(a.orders.length, 2)
    while (!s.window) step(s)
    assert.equal(s.window, door === 'service' ? 25 : 15)
    run(s)
    assert.equal(s.stage, enabled ? 5 : 2)
    assert.equal(!!s.soloTape, enabled)
    assert.equal(t.end, enabled ? 'stage' : null)
    assert.equal(mastery(s)[1], enabled)
  }
  const s = hotel('service', 'ticket')
  s.guards = []
  go(s, 'piano')
  while (!s.window) step(s)
  run(s, 750)
  assert.equal(s.window, 0)
  go(s, 'tape')
  run(s, 500)
  assert.equal(s.stage, 2)
})
test('the flower extends the reception and the clock opens a periodic five-second break only at the main entrance', () => {
  const welcomed = hotel('concierge', 'flower')
  assert.equal(bonus(welcomed, 'concierge'), '花店引荐')
  assert.ok(welcomed.guards.every((g) => g.chat === 18))
  assert.ok(hotel('concierge', 'ticket').guards.every((g) => g.chat === 12))
  assert.equal(chime(hotel('service', 'bell')), null)
  const s = hotel('hotel', 'bell')
  assert.equal(chime(s).left, 5)
  run(s, 149)
  assert.ok(s.guards.every((g) => g.range))
  step(s)
  assert.ok(s.guards.every((g) => !g.range && g.chime))
  run(s, 150)
  assert.ok(s.guards.every((g) => g.range && !g.chime))
  run(s, 330)
  assert.ok(s.guards.every((g) => !g.range && g.chime))
})
function train(source = 'window') {
  const s = initial(false, 'rail')
  s.stage = 15
  s.guards = []
  s.began = 0
  s.found = { casefile: true, cabin: true, seal: true, dispatch: true, [source]: true }
  s.proofSource = source
  return s
}
test('both relay directions finish each joint task once and preserve the second leg for the runner', () => {
  let journal = {}
  for (const source of ['window', 'bulletin'])
    for (const first of ['relayCase', 'relayCafe']) {
      const s = train(source)
      const last = first === 'relayCase' ? 'relayCafe' : 'relayCase'
      go(s, first)
      assert.ok(go(s, last).linked)
      assert.ok(go(s, last).repeat)
      assert.deepEqual(
        s.team[0].orders.map((o) => o.key),
        [first, last],
      )
      assert.ok(s.team.every((a) => a.orders.every((o) => nav(15).free(o.dest))))
      const before = structuredClone(s)
      const t = timeline(s, takePlan(s, {}))
      assert.deepEqual(s, before)
      assert.deepEqual(
        t.rows[0].done.map((d) => d.key),
        [first, last],
      )
      assert.equal(t.rows[points[first].relay].finish, t.actual[0].at)
      assert.equal(t.rows[points[last].relay].finish, t.actual[1].at)
      while (!s.found[first] && !s.end && s.tick < 1800) step(s)
      assert.equal(s.team[0].orders[0].key, last)
      assert.ok(!objectives(s).includes('meet4') && !objectives(s).includes(first))
      assert.ok(objectives(s).includes(last))
      assert.equal(s.relayFirst, first)
      assert.equal(s.team[points[first].relay].orders.length, 0)
      run(s)
      assert.equal(s.stage, 13)
      assert.equal(s.tick, Math.round(t.until / DT))
      assert.ok(bothReceipts(s))
      assert.equal(objectives(s).includes('frontDesk'), first === 'relayCase')
      go(s, 'terrace')
      run(s)
      assert.equal(s.end, 'won')
      journal = record(s, journal, report(s, 0), '02:00')
      assert.equal(journal.logs[0].medal, '流动接力')
      assert.ok(journal.routes[source + '-relay'])
    }
  assert.equal(progress('rail', journal), '2 / 8')
})
test('only a final café signature lets the card holder deliver the original in car 01', () => {
  let journal = {}
  for (const source of ['window', 'bulletin']) {
    const s = train(source)
    go(s, 'relayCase')
    go(s, 'relayCafe')
    assert.equal(order(s, 1, null, 'frontDesk'), false)
    run(s)
    assert.equal(s.stage, 13)
    assert.deepEqual(objectives(s), ['frontDesk', 'terrace', 'passenger'])
    for (const id of [0, 2]) assert.equal(order(s, id, null, 'frontDesk'), false)
    s.found.cabin = false
    assert.equal(order(s, 1, null, 'frontDesk'), false)
    s.found.cabin = true
    go(s, 'frontDesk')
    const t = timeline(s, takePlan(s, {}))
    const before = s.tick
    run(s)
    assert.equal(s.tick - before, Math.round(t.until / DT))
    assert.equal(s.end, 'won')
    assert.equal(s.exit, 'front')
    assert.match(endText(s), /白狐凭座位卡回到 01 车/)
    assert.equal(s.events.filter((e) => e.type === 'won').length, 1)
    journal = record(s, journal, report(s, 0), '02:00')
    assert.equal(journal.logs[0].medal, '流动接力')
    assert.ok(journal.routes[source + '-front'])
  }
  assert.equal(progress('rail', journal), '2 / 8')
})
test('redirecting the original keeps independent testimony and remains reversible until execution', () => {
  const s = train()
  go(s, 'relayCase')
  go(s, 'relayCafe')
  run(s)
  go(s, 'passenger', 1)
  go(s, 'frontDesk')
  const plan = takePlan(s, {})
  assert.deepEqual(
    plan.team[1].orders.map((o) => o.key),
    ['passenger', 'frontDesk'],
  )
  assert.ok(order(s, 0, null, 'terrace', true))
  assert.deepEqual(
    s.team[1].orders.map((o) => o.key),
    ['passenger'],
  )
  assert.equal(s.team[0].orders[0].key, 'terrace')
  go(s, 'frontDesk')
  assert.equal(s.team[0].orders.length, 0)
  assert.deepEqual(takePlan(s, {}), plan)
  go(s, 'terrace')
  restorePlan(s, plan)
  run(s, 2700)
  assert.ok(s.clue)
  assert.equal(s.exit, 'front')
})
test('service hours apply to café relay, station record, double-stamp and luggage-first all bypass the wait', () => {
  for (const key of ['none', 'bulletin', 'flex', 'relayCase']) {
    const s = train(key === 'bulletin' ? key : 'window')
    if (key === 'relayCase') s.found.relayCase = true
    if (key === 'flex') s.flex = 35
    go(s, 'relayCafe')
    for (const a of s.team.slice(0, 2)) {
      const o = a.orders[0]
      Object.assign(a, o.dest)
      o.path.length = 0
    }
    assert.equal(afterHours(s), key !== 'none')
    run(s, 60)
    assert.equal(!!s.found.relayCafe, key !== 'none')
    if (key === 'none') {
      run(s, 240)
      assert.ok(s.found.relayCafe)
    }
  }
})
test('a new meeting cancels orphaned reservations, queue overflow restores the whole joint plan', () => {
  const s = train()
  go(s, 'relayCase')
  go(s, 'relayCafe')
  go(s, 'meet5')
  assert.deepEqual(
    s.team.map((a) => a.orders.map((o) => o.key)),
    [[], ['meet5'], ['meet5']],
  )
  clearOrders(s.team[1])
  dropOrphans(s)
  assert.ok(s.team.every((a) => !a.orders.length))
  for (let n = 0; n < 10; n++) assert.ok(order(s, 1, coach(2, 740 + n, 623), null, true))
  const prev = structuredClone(s)
  assert.equal(direct(s, [0, 1], null, 'relayCafe', true).ok, false)
  assert.deepEqual(s, prev)
})
test('a paused plan retains pace per leg, roles, skills, and bridge requests through undo/redo', () => {
  const s = initial(false, 'tide')
  const edits = new Edits()
  edits.remember(takePlan(s, {}))
  const a = s.team[0]
  changePace(a, 1, true)
  assert.ok(order(s, 0, { x: 722, y: 844 }))
  assert.ok(order(s, 0, { x: 704, y: 830 }, null, true))
  changePace(a, 2, true)
  assert.deepEqual(
    a.orders.map((o) => o.pace),
    [1, 2],
  )
  assert.equal(paceOf(a), 1)
  changePace(a, 0, false)
  assert.equal(paceOf(a), 0)
  assert.ok(rushBridge(s))
  const p = takePlan(s, { 0: true })
  assert.deepEqual(edits.swap(s, { 0: true }), {})
  assert.equal(s.tide.rush, false)
  assert.equal(a.orders.length, 0)
  assert.deepEqual(edits.swap(s, {}, true), { 0: true })
  assert.deepEqual(takePlan(s, { 0: true }), p)
  assert.ok(edits.swap(s, { 0: true }))
  edits.remember(takePlan(s, {}))
  assert.equal(edits.swap(s, {}, true), null)
  step(s)
  assert.equal(edits.swap(s, {}), null)
})
function pass(pace, stationary = false) {
  const s = initial(false, 'rail')
  s.began = 0
  const a = s.team[0]
  Object.assign(a, coach(2, 720, 631), { pace, cover: null })
  s.guards = [s.guards[1]]
  Object.assign(s.guards[0], coach(2, 870, 631), { wait: 15, face: stationary ? 0 : Math.PI })
  order(s, 0, coach(2, 230, 631))
  return s
}
test('the same walk trades travel time for exposure, with real footfall investigation and no effect through doors', () => {
  const [normal, quiet, fast] = [0, 1, 2].map((i) => pass(i))
  for (const s of [normal, quiet, fast]) run(s, 8)
  assert.ok(quiet.team[0].x > normal.team[0].x && fast.team[0].x < normal.team[0].x)
  assert.ok(quiet.team[0].risk < normal.team[0].risk * 0.55)
  assert.ok(fast.guards[0].heard > 0)
  const a = pass(2, true)
  const t = timeline(a, takePlan(a, {}), 4)
  assert.ok(t.warning.sound && t.warning.id === 0)
  const clone = simulatePlan(a, {}, 0.5).frames.at(-1)
  assert.equal(a.tick, 0)
  run(a, 15)
  assert.deepEqual(a.team, clone.team)
  assert.deepEqual(a.guards, clone.guards)
  const b = pass(2, true)
  cast(b, 0)
  run(b, 20)
  assert.ok(!b.guards[0].heard)
  const c = pass(2)
  Object.assign(c.guards[0], coach(1, 1515, 589))
  Object.assign(c.team[0], coach(2, 97, 595))
  c.team[0].orders = []
  order(c, 0, coach(2, 360, 623))
  run(c, 6)
  assert.ok(!c.guards[0].heard)
})
test('only visible umbrellas on the actual moving tracks provide distance cover', () => {
  const s = initial(false, 'city')
  s.stage = 4
  const p = walker(0, 0)
  Object.assign(s.team[1], { x: p.x, y: p.y, pace: 1, cover: null })
  assert.ok(besideWalker(s, s.team[1]))
  s.guards = [s.guards[0]]
  Object.assign(s.guards[0], { x: p.x - 84, y: p.y, face: 0, wait: 10 })
  step(s)
  assert.equal(s.team[1].risk, 0)
  s.team[1].pace = 0
  step(s)
  assert.ok(s.team[1].risk > 0)
  s.team[1].pace = 1
  Object.assign(s.guards[0], { x: p.x - 25 })
  const risk = s.team[1].risk
  step(s)
  assert.ok(s.team[1].risk > risk)
  s.tick = 110
  assert.equal(besideWalker(s, s.team[1]), false)
})

test('rush preview and actual bridge clock agree at every tick with rotating passengers, cancel and token accounting', () => {
  for (const hard of [false, true])
    for (let edition = 0; edition < 12; edition++) {
      const s = initial(hard, 'tide', edition)
      while (bridgeClock(s).turn) {
        s.tick++
        advanceBridge(s)
      }
      const tokens = s.tide.tokens,
        before = bridgeClock(s)
      assert.ok(bookBridge(s))
      assert.ok(rushBridge(s))
      assert.ok(!s.tide.booked && s.tide.rush && bridgeClock(s).turn)
      assert.equal(bridgeClock(s).next, 4)
      assert.equal(s.tide.tokens, tokens)
      assert.ok(rushBridge(s))
      assert.deepEqual(bridgeClock(s), before)
      assert.ok(rushBridge(s))
      const snapshot = structuredClone(s)
      for (let i = 0; i <= 650; i++) {
        assert.deepEqual(bridgeClock(s), bridgeClock(snapshot, i / 30))
        advanceBridge(s)
        s.tick++
      }
      assert.equal(s.tide.tokens, tokens - 1)
    }
})
test('a rush cannot strand a disembarking traveller, inbound steps remain glued to the deck', () => {
  const s = initial(false, 'tide')
  const a = s.team[0]
  s.guards = []
  Object.assign(a, docks[2], { route: 'deck' })
  assert.ok(order(s, 0, docks[0]))
  for (let i = 0; i < 12 && !onBoard(a); i++) step(s)
  assert.equal(onBoard(a).phase, 'in')
  const before = structuredClone(s)
  assert.ok(rushBridge(s))
  step(s)
  assert.ok(Math.hypot(a.x - before.team[0].x, a.y - before.team[0].y) < 8)
  assert.equal(a.deckStep, s.tick)
  while (onBoard(a)?.phase === 'in') step(s)
  step(s)
  assert.ok(!a.moving)
  assert.equal(onBoard(a)?.phase, 'hub')
  for (let i = 0; i < 720 && onBoard(a)?.phase !== 'out'; i++) step(s)
  assert.equal(onBoard(a)?.phase, 'out')
  assert.equal(rushBridge(s), false)
  const plan = takePlan(s, {})
  const h = new Timeline(s)
  run(s, 76)
  assert.ok(!onBoard(a))
  assert.ok(Math.hypot(a.x - docks[0].x, a.y - docks[0].y) < 0.1)
  const back = h.back(s, 3)
  assert.deepEqual(takePlan(back, {}), plan)
  assert.equal(rushBridge(back), false)
})
function stage18() {
  const s = initial(false, 'tide')
  s.guards = []
  s.stage = 18
  for (const k of ['cameraDeck', 'gaugeNorth', 'gaugeSouth']) {
    const { x, y, who } = points[k]
    Object.assign(s.team[who], { x, y })
  }
  s.found = { cameraDeck: true, gaugeNorth: true }
  return s
}
test('a late second reader restarts the common exposure, while cancelling that order can still finish the normal route', () => {
  for (const cancel of [false, true]) {
    const s = stage18()
    run(s, 40)
    assert.ok(s.sync > 1 && !s.puzzle)
    go(s, 'gaugeSouth')
    run(s, 5)
    assert.equal(s.sync, 0)
    if (cancel) clearOrders(s.team[2])
    run(s, 55)
    assert.ok(!s.puzzle)
    run(s, 55)
    assert.equal(s.puzzle, 'lens')
    assert.equal(s.stereo, !cancel)
    s.print = registration(s)
    assert.ok(answer(s, 2))
    assert.equal(objectives(s).includes('copyHub'), !cancel)
    if (cancel) assert.equal(order(s, 0, null, 'copyHub'), false)
    else assert.ok(objectives(s).includes('copyEast') && objectives(s).includes('copyWest'))
  }
})
test('bridge delivery resets on rotation or leaving a station and wins only after an uninterrupted transfer', () => {
  const s = initial(false, 'tide')
  s.stage = 20
  s.guards = []
  s.found = { copyHub: true }
  s.stereo = true
  for (const k of delivery) {
    s.found[k] = true
    const { x, y, who } = points[k]
    Object.assign(s.team[who], { x, y })
  }
  run(s, 60)
  assert.ok(s.sync > 1.9 && !s.end && !s.sealTime)
  assert.ok(rushBridge(s))
  step(s)
  assert.equal(s.sync, 0)
  run(s, 479)
  assert.ok(!s.end)
  s.team[1].x -= 58
  coastSync(s)
  assert.ok(!s.found.collectNorth)
  go(s, 'collectNorth')
  const t = timeline(s, takePlan(s, {}))
  assert.equal(t.end, 'won')
  run(s, Math.round(t.until / DT) - 1)
  assert.equal(s.end, null)
  step(s)
  assert.equal(s.end, 'won')
  assert.deepEqual(mastery(s), ['两岸同潮', true])
})
test('the action sheets cover every view angle and motion, including the seat and an uninterrupted camera hold', () => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 90; j++)
      for (let h = -8; h < 8; h++) {
        const f = spriteFrame(i, j, (h * Math.PI) / 4)
        const base = j < 30
        assert.ok(f.index === (base ? 8 : 19) + i)
        assert.ok(f.sx >= 0 && f.sx + f.sw <= (base ? 2304 : 3024))
        assert.ok(f.sy >= 0 && f.sy + f.sh <= (base ? 2760 : 3220))
      }
  const s = stage18()
  const a = s.team[0]
  assert.equal(poseFor(a, s, true), 65)
  s.stage = 2
  s.found = {}
  a.orders = [{ key: 'piano', path: [], work: 0.1 }]
  assert.equal(poseFor(a, s, true), 86)
  a.orders[0].work = 0.8
  assert.ok(poseFor(a, s, true) >= 66 && poseFor(a, s, true) < 72)
  a.orders = []
  s.operator = 0
  s.window = 14
  assert.ok(poseFor(a, s, true) >= 66 && poseFor(a, s, true) < 72)
  for (const [k, lo, hi] of [
    ['bell', 78, 81],
    ['camera', 60, 65],
    ['seal', 72, 77],
    ['casefile', 54, 59],
    ['terrace', 48, 53],
    ['console', 82, 85],
  ]) {
    a.orders = [{ key: k, path: [], work: points[k].time * 0.7 }]
    const pose = poseFor(a, s, true)
    assert.ok(pose >= lo && pose <= hi, k)
  }
})
test('short physical sounds have finite peaks, natural tails and never fire from a muted or suspended context', () => {
  for (const hz of [44100, 48000])
    for (const name of soundNames) {
      const pcm = makeFoley(name, hz)
      assert.ok(pcm.length > 100 && pcm.length <= hz * 2)
      assert.ok(pcm.every(Number.isFinite))
      const peak = pcm.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
      assert.ok(peak > 0.75 && peak <= 0.89)
      assert.ok(Math.abs(pcm.at(-1)) < 0.01)
    }
  const s = initial(false, 'city')
  const fx = new Foley()
  let sounds = []
  fx.emit = (_, name) => sounds.push(name)
  const view = { width: 1230, height: 750, screen: (a) => a }
  s.team[0].stepAt = s.tick
  fx.play({ state: 'suspended' }, s, view, 0, 1)
  fx.play({ state: 'running' }, s, view, 0, 0)
  assert.deepEqual(sounds, [])
  fx.play({ state: 'running' }, s, view, 0, 1)
  assert.deepEqual(sounds, ['wet'])
})

test('a contact can depart on the evidence cue without counting seconds or moving the real clock during preview', () => {
  const s = initial(false, 'city')
  s.began = 0
  go(s, 'clue', 1)
  go(s, 'contact', 0)
  const a = s.team[0],
    o = a.orders[0]
  assert.deepEqual(signalChoices(s, s.team, 0), ['clue'])
  assert.deepEqual(signalChoices(s, s.team, 1), [])
  o.signal = 'clue'
  const plans = { 1: true }
  const t = timeline(s, takePlan(s, plans))
  assert.equal(t.end, 'stage')
  assert.equal(t.alerts, 0)
  assert.equal(s.tick, 0)
  assert.ok(t.rows[0].wait > 6.5)
  assert.equal(t.actual[0].key, 'clue')
  const x = a.x,
    y = a.y
  cast(s, 1)
  run(s, 168)
  assert.equal(a.x, x)
  assert.equal(a.y, y)
  assert.equal(o.signal, 'clue')
  clearOrders(s.team[1])
  assert.equal(missingSignal(s, s.team, o), true)
  assert.match(timeline(s, takePlan(s, {}), 12).reason, /缺少指令/)
  run(s, 30)
  assert.equal(a.x, x)
  go(s, 'clue', 1)
  run(s)
  assert.equal(s.stage, 4)
  assert.ok(s.clue)
  assert.ok(!o.signal)
})
test('environmental departure cues are one-shot, delayed, and valid across an A/B restore', () => {
  const s = train()
  s.tick = 27 * 30
  go(s, 'relayCafe')
  const a = s.team[0]
  assert.ok(signalChoices(s, s.team, a.id).includes('tunnel'))
  a.orders[0].signal = 'tunnel'
  a.delay = 1.5
  const plan = takePlan(s, {})
  const t = timeline(s, plan)
  assert.ok(t.rows[0].wait >= 1.4)
  delete a.orders[0].signal
  restorePlan(s, plan)
  const { x } = a
  run(s, 89)
  assert.equal(a.x, x)
  step(s)
  assert.notEqual(a.x, x)
  assert.equal(a.orders[0].signal, undefined)
  const coast = initial(false, 'tide')
  coast.guards = []
  go(coast, 'towerLog')
  const fox = coast.team[1]
  fox.orders[0].signal = 'horizontal'
  assert.ok(rushBridge(coast))
  const prev = structuredClone(coast)
  run(coast, 119)
  assert.equal(fox.x, prev.team[1].x)
  step(coast)
  assert.notEqual(fox.x, prev.team[1].x)
  assert.ok(!fox.orders[0].signal)
})
test('a participant already at a shared station still waits for a partner’s signal before putting pen to paper', () => {
  const s = train()
  go(s, 'relayCase')
  for (const i of [0, 2]) {
    const a = s.team[i]
    Object.assign(a, a.orders[0].dest)
    a.orders[0].path = []
  }
  s.team[2].orders[0].signal = 'tunnel'
  run(s, 899)
  assert.equal(s.team[0].orders[0].work, 0)
  assert.ok(!s.found.relayCase)
  run(s, 56)
  assert.equal(s.found.relayCase, true)
})

test('a playing operative leaves the stool in the same four poses live and in preview, without changing navigation', () => {
  const s = hotel('service', 'ticket')
  s.guards = []
  go(s, 'piano', 1)
  go(s, 'tape', 1)
  while (!s.window) step(s)
  const a = s.team[1]
  const timeline = simulatePlan(s, {}, 1)
  const poses = []
  for (let i = 0; i <= 12; i++) {
    const pos = [a.x, a.y]
    const rendered = spaceTeam(s, 1)[1]
    const frame = poseFor(rendered, s, true)
    if (i % 3 === 0) {
      const preview = timeline.frames[i / 3]
      const copy = spaceTeam(preview, 1)[1]
      assert.equal(frame, poseFor(copy, preview, true))
      assert.deepEqual([rendered.x, rendered.y], [copy.x, copy.y])
    }
    assert.deepEqual([a.x, a.y], pos)
    if (i === 0) assert.equal(rendered.bench, 1)
    if (i === 12) assert.equal(rendered.bench, undefined)
    if (frame >= 86 && frame < 90) poses.push(frame)
    step(s)
  }
  assert.deepEqual([...new Set(poses)], [89, 88, 87, 86])
})
test('a passing passenger yields in the aisle and stays inside the playable car', () => {
  const walker = { ...coach(3, 550, 540), moving: true }
  const agent = { ...coach(3, 557, 546) }
  const prior = structuredClone(agent)
  const far = structuredClone(walker)
  yieldAisle(far, [coach(3, 904, 546)])
  assert.deepEqual(far, walker)
  yieldAisle(walker, [agent])
  assert.ok(walker.y < 521)
  assert.ok(nav(15).free(walker))
  assert.deepEqual(agent, prior)
})

test('each original voice source moves only its lead to the roof entrance and permits a detour before the three stations', () => {
  for (const [name, d] of Object.entries(approaches)) {
    const s = initial(false, 'city')
    s.stage = 5
    s.found[name] = true
    s.puzzle = 'voice'
    assert.ok(answer(s, proofFor(s).answer))
    assert.equal(s.stage, 6)
    const a = s.team[d.id]
    assert.deepEqual([a.x, a.y], [d.x, d.y])
    assert.deepEqual(a.cover, { x: d.x, y: d.y })
    assert.ok(nav(6).free(a))
    assert.ok(s.team.filter((b) => b.id !== a.id).every((b) => b.y > 800))
    const detour = [null, 'fountain', 'camera'][a.id]
    if (detour) go(s, detour, a.id)
    const key = ['podium', 'editor', 'console'][a.id]
    go(s, key)
    assert.deepEqual(
      a.orders.map((o) => o.key),
      [detour, key].filter(Boolean),
    )
  }
})

test('the challenge PB outlives case rotation and equal-scoring routes compare their finish times', () => {
  const s = initial(false, 'city')
  Object.assign(s, { soloTape: true, entry: 'service', exit: 'split', end: 'won', clue: true })
  const stamp = (old, t, score = 1000) =>
    record(s, old, { rank: score === 1000 ? 'S' : 'A', total: score }, t)
  const first = stamp({}, '01:17')
  const slow = stamp(first, '01:22')
  assert.equal(routeResult({}, first), '新路线')
  assert.equal(routeResult(first, slow), '最快 01:17')
  const fast = stamp(slow, '01:13')
  assert.equal(routeResult(slow, fast), '用时新低')
  const replay = stamp(fast, '01:03', 875)
  assert.deepEqual(replay.challenge, fast.challenge)
  assert.equal(routeResult(fast, replay), '最佳 1000')
  s.soloTape = false
  let journal = replay
  for (let i = 1; i <= 12; i++) {
    s.edition = i % 12
    journal = stamp(journal, '00:59')
  }
  assert.ok(journal.logs.every((d) => !d.medal))
  assert.equal(journal.challenge.time, '01:13')
  assert.match(readArchive({ city: journal }), /独奏取证.*最佳.*01:13/)
  assert.equal(journal.routes['service-split'].time, '00:59')
})

test('a pedestrian behind the convenience store is occluded but actors in front, at the keyboard and at reception remain visible', () => {
  const s = initial(false, 'city')
  const shop = foreground(s)
  assert.ok(underRoof(shop, { x: 537, y: 326 }))
  for (const k of ['contact', 'clue', 'hotel', 'van', 'service', 'concierge', 'taxi']) {
    assert.equal(underRoof(shop, points[k]), false, k)
  }
  s.stage = 2
  const lobby = foreground(s)
  assert.ok(underRoof(lobby, { x: 585, y: 242 }))
  assert.ok(!underRoof(lobby, { x: 580, y: 381 }))
  assert.ok(!underRoof(lobby, { x: 458, y: 239 }))
  assert.ok(!underRoof(lobby, points.tape))
})
test('the sedan eases to an exact stop through the entire red light, then resumes on the same lane', () => {
  let last = -Infinity
  for (let tick = 0; tick < 600; tick++) {
    const f = tick / 30
    const car = trafficAt(f)
    assert.ok(car.x >= last)
    assert.equal(car.y, 509 - 0.42 * car.x)
    if (f >= 6 && f < 10) {
      assert.equal(car.x, 712)
      assert.ok(!car.moving && car.brake)
    }
    last = car.x
  }
  assert.ok(trafficAt(6).x - trafficAt(5.99).x < 0.01)
  assert.ok(trafficAt(10.01).x - trafficAt(10).x < 0.01)
})

test('two operatives step into document range only while signing, with no drift of their saved destinations', () => {
  const s = train('bulletin')
  go(s, 'relayCafe')
  let n = 0
  while (s.team[0].orders[0]?.work < 0.9 && n++ < 1200) step(s)
  assert.ok(n < 1200)
  const x1 = s.team[0].x,
    x2 = s.team[1].x
  for (const size of [1.65, 1.85, 2.38]) {
    const [a, b] = spaceTeam(s, size)
    assert.equal(a.x + b.x, points.relayCafe.x * 2)
    assert.ok(Math.abs((b.x - a.x) / size - 41) < 0.01)
    assert.equal(a.face, 0)
    assert.equal(b.face, Math.PI)
  }
  assert.deepEqual([s.team[0].x, s.team[1].x], [x1, x2])
})

test('the three editable examples preserve the original plan and work on all 72 starting files', () => {
  assert.equal(openingDraft(initial()), null)
  for (const mode of ['city', 'rail', 'tide']) {
    for (const hard of [false, true])
      for (let file = 0; file < 12; file++) {
        const s = initial(hard, mode, file)
        s.began = 0
        const prior = mode === 'city' ? 'contact' : mode === 'rail' ? 'casefile' : 'exhibit'
        assert.ok(direct(s, [points[prior].who ?? 0], null, prior).ok)
        s.team[0].delay = 3
        if (s.tide && !bridgeClock(s).turn) assert.ok(rushBridge(s))
        const original = structuredClone(s)
        const { draft, prompt } = openingDraft(s)
        assert.ok(prompt.length)
        assert.deepEqual(s, original)
        const prediction = timeline(s, draft)
        assert.equal(prediction.end, 'stage')
        assert.equal(prediction.alerts, 0)
        assert.equal(prediction.missed.length, 0)
        assert.equal(prediction.actual.length, 2)
        if (mode === 'city')
          assert.deepEqual(
            prediction.actual.map((x) => x.key),
            ['clue', 'contact'],
          )
        const before = s.stage
        assert.deepEqual(launch(s, restorePlan(s, draft)), [])
        for (let i = 0; i < 1800 && !s.end && !s.puzzle && s.stage === before; i++) step(s)
        assert.equal(s.tick, Math.round(prediction.until / DT))
        assert.equal(s.alarms, 0)
        assert.notEqual(s.stage, before)
        assert.equal(openingDraft(s), null)
      }
  }
})
