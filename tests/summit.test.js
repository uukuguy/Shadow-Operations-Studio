import assert from 'node:assert/strict'
import test from 'node:test'
import { initial, step, order, cast, simulatePlan, report, Timeline } from '../src/simulation.js'
import { halls, hallPoints, profiles, dutyPosts, hallSkills, copyReady } from '../src/atrium.js'
import { hallStage, panels } from '../src/atrium.js'
import { passage } from '../src/navigation.js'
import { pressPose, detailPose } from '../src/gallery.js'
import { direct, Edits } from '../src/orders.js'
import { takePlan, timeline, synchronize } from '../src/planning.js'
import { record, readArchive, progress } from '../src/archive.js'
import { nameGuest, stepProgress, recordCamera, observer } from '../src/summit.js'
import {
  sampleEyes,
  decide,
  visible,
  eyes,
  witness,
  expire,
  strength,
  assess,
  notebook,
  blockers,
  lookAngle,
  glance,
} from '../src/mind.js'
import { signalReady } from '../src/signals.js'

const run = (hard = false, file = 0) => initial(hard, 'summit', file)
const cmd = (s, k) => assert.ok(direct(s, [hallPoints[k].who], null, k).ok, k)
const proof = (s) => {
  cmd(s, 'proofCn')
  cmd(s, 'proofEn')
}
const to = (s, goal, limit = 3200) => {
  while (!goal(s) && !s.end && limit-- > 0) step(s)
  assert.ok(goal(s), 'stalled at ' + s.hall.phase + ', tick ' + s.tick + ', ' + s.end)
}
const reach = (s, phase) => to(s, () => s.hall.phase === phase)
const advance = (s, d) => {
  const end = s.tick + d
  to(s, () => s.tick >= end)
}
const sign = (s) => {
  cmd(s, 'approve')
  to(s, () => s.end)
  assert.equal(s.end, 'won')
}
const post = (s, skill = true) => {
  if (skill) cast(s, 0)
  cast(s, 1)
  proof(s)
  reach(s, 'go')
  cmd(s, 'listen' + s.hall.goal)
}
test('the atrium has two different walkable layouts, the same light occluders and no unreachable duty post', () => {
  const north = { x: 793, y: 261 },
    south = { x: 793, y: 540 }
  for (const closed of [true, false]) {
    const h = { closed, turn: +!closed },
      map = passage(h)
    assert.equal(map.clear(north, south), !closed)
    assert.equal(visible(blockers(h), north, south), !closed)
    assert.ok(map.path(north, south))
    for (const p of panels) assert.equal(map.free(p), false)
    for (const p of [...halls, ...Object.values(hallPoints)]) {
      assert.ok(map.free(p), JSON.stringify(p))
      assert.ok(map.path(south, p), JSON.stringify(p))
    }
    for (let edition = 0; edition < 12; edition++) {
      const s = run(false, edition)
      assert.equal(s.stage, hallStage)
      assert.equal(s.guards.length, 0)
      for (const [x, y] of dutyPosts(edition))
        assert.ok(map.free({ x, y }), edition + ': ' + x + '/' + y)
    }
  }
})
test('no mind reading: two unseen movements and different orders make the same notebook and decision', () => {
  const h = run().hall,
    m = h.mind
  Object.assign(h.courier, { x: 793, y: 515, face: -Math.PI / 2, look: 0 })
  const a = { id: 0, x: 765, y: 482, active: 7 }
  for (let i = 0; i < 5; i++) sampleEyes(h, [a], i, [], blockers(h))
  assert.equal(m.seen[0], null, 'a flash of a badge is not yet a sighting')
  sampleEyes(h, [a], 6, [], blockers(h))
  assert.deepEqual([m.seen[0].x, m.seen[0].y], [765, 482])
  const old = structuredClone(m.seen[0])
  const left = structuredClone(h),
    right = structuredClone(h)
  for (let t = 7; t <= 116; t++) {
    for (const [room, x] of [
      [left, 630],
      [right, 933],
    ]) {
      const player = { id: 0, x, y: 272, active: 7, orders: [{ dest: { x, y: 240 } }] }
      assert.ok(eyes(room.courier, m, player))
      assert.ok(!visible(blockers(room), room.courier, player))
      sampleEyes(room, [player], t, [], blockers(room))
    }
    assert.deepEqual(left.mind, right.mind)
    assert.deepEqual(decide(left.mind, t), decide(right.mind, t))
  }
  const last = left.mind.seen[0]
  assert.equal(last.inView, false)
  assert.deepEqual([last.x, last.y, last.at], [old.x, old.y, old.at])
  assert.ok(last.checked > 0, 'checking an empty location ages the memory')
  assert.ok(strength(left.mind, last, 116) < 1)
  expire(left.mind, left.courier, 601, blockers(left))
  assert.equal(left.mind.seen[0], null)
})
test('sound is a single estimate of a footfall and does not track a hidden operative. The lift requires a witness', () => {
  const h = run().hall,
    a = { x: 823, y: 885, moving: true, stepAt: 50, pace: 2, id: 0 }
  const sample = (t) => sampleEyes(h, [a], t, [], blockers(h))
  assert.equal(sample(50)[0].kind, 'sound')
  assert.equal(h.mind.seen[0], null)
  const p = { ...h.mind.footstep }
  a.x += 68
  sample(52)
  assert.deepEqual(h.mind.footstep, p)
  a.inLift = true
  assert.deepEqual(sample(90), [])
  assert.equal(h.mind.footstep, null)
  assert.equal(h.mind.seen[0], null)
  witness(h.mind, 91, 0, a, true)
  assert.equal(sample(92)[0].kind, 'lift')
  assert.ok(h.mind.seen[0].lift)
  assert.ok(assess(h.mind, 92).every((q) => q.risk === 0))
})
test('turning away, moving press equipment, standing still, cover and a visible badge produce distinct observations', () => {
  const h = run().hall,
    a = { x: 790, y: 488, id: 0, active: 8 }
  h.courier.face = Math.PI / 2
  for (let t = 0; t < 20; t++) sampleEyes(h, [a], t, [], blockers(h))
  assert.equal(h.mind.seen[0], null)
  h.courier.face = -Math.PI / 2
  h.cart = { x: 790, y: 627, fade: 1 }
  for (let t = 21; t < 50; t++) sampleEyes(h, [a], t, [], blockers(h))
  assert.equal(h.mind.seen[0], null)
  h.cart.x = 1060
  for (let t = 51; t < 58; t++) sampleEyes(h, [a], t, [], blockers(h))
  assert.equal(h.mind.seen[0].inView, true)
  a.active = 0
  sampleEyes(h, [a], 62, [], blockers(h))
  a.active = 8
  assert.equal(sampleEyes(h, [a], 464, [], blockers(h))[0].kind, 'pattern')
  assert.ok(h.mind.alertUntil > 464)
  const spy = { id: 1, x: 812, y: 730, active: 10 }
  for (let t = 500; t < 552; t++) sampleEyes(h, [spy], t, [spy], blockers(h))
  assert.equal(h.mind.seen[1], null)
  spy.active = 0
  for (let t = 552; t < 581; t++) sampleEyes(h, [spy], t, [], blockers(h))
  assert.equal(h.mind.seen[1].inView, true)
})
test('four distinct memory spans, preferences and inhibition against repeatedly swapping the same two sites', () => {
  const combinations = new Set()
  for (let ed = 0; ed < 12; ed++) {
    const m = notebook(ed, false)
    combinations.add([m.personality, m.first].join('/'))
    assert.equal(decide(m, 0).site, m.first)
    witness(m, 10, 0, halls[m.first], true)
    m.seen[0].inView = false
    const ttl = profiles[m.personality].span * 30
    assert.ok(strength(m, m.seen[0], ttl + 9) > 0)
    assert.equal(strength(m, m.seen[0], ttl + 10), 0)
    const diverted = decide(m, 11, m.first)
    assert.notEqual(diverted.site, m.first)
    assert.ok(diverted.avoid)
    m.refused[m.first] = 1500
    assert.notEqual(decide(m, ttl + 11, diverted.site).site, m.first)
  }
  assert.equal(combinations.size, 12)
})
test('the moving partitions invalidate routes, hold for people on the sill and do not cancel future tasks', () => {
  const s = run(),
    h = s.hall
  assert.ok(cast(s, 2))
  advance(s, 58)
  assert.equal(h.closed, false)
  assert.ok(order(s, 0, { x: 793, y: 390 }))
  to(s, () => !s.team[0].orders.length)
  to(s, () => !s.team[2].cd)
  assert.ok(cast(s, 2))
  advance(s, 69)
  assert.ok(h.rotate?.wait)
  assert.equal(h.closed, false)
  assert.ok(order(s, 0, { x: 793, y: 269 }))
  to(s, () => !h.rotate)
  assert.ok(h.closed)
  to(s, () => !s.team[0].orders.length)
  assert.ok(passage(h).free(s.team[0]))
})
test('a single sighting changes the first file. The A/B projection and the actual run have matching memories', () => {
  const s = run(),
    a = takePlan(s, {}),
    b = takePlan(s, { 0: true })
  const alone = timeline(s, a),
    badge = timeline(s, b)
  assert.equal(alone.decision.site, 0)
  assert.equal(badge.decision.site, 2)
  assert.equal(badge.rows[0].desc, hallSkills[0].skill)
  assert.equal(badge.rows[0].peak, 1)
  const original = structuredClone(s)
  const preview = simulatePlan(s, { 0: true })
  assert.deepEqual(s, original)
  cast(s, 0)
  advance(s, 360)
  assert.deepEqual(s.hall, preview.frames.at(-1).hall)
  const snap = s.hall.history[0]
  assert.equal(snap.rows[2].score, Math.max(...snap.rows.map((d) => d.score)))
  assert.ok(snap.seen[0])
  const before = structuredClone(snap)
  advance(s, 290)
  assert.deepEqual(before, snap)
})
test('orders preserve ongoing proofing, edits restore camera direction and the lens has a 1.4 s focus cost', () => {
  const s = run(),
    edits = new Edits()
  proof(s)
  cmd(s, 'listen0')
  cmd(s, 'listen2')
  assert.deepEqual(
    s.team[1].orders.map((o) => o.key),
    ['proofEn', 'listen2'],
  )
  cmd(s, 'pressCam')
  assert.deepEqual(
    s.team[2].orders.map((o) => o.key),
    ['proofCn', 'pressCam'],
  )
  const draft = takePlan(s, { 0: true })
  edits.remember(draft)
  assert.ok(recordCamera(s, 2))
  edits.swap(s, { 0: true })
  assert.equal(s.hall.cam, 1)
  edits.swap(s, { 0: true }, true)
  assert.equal(s.hall.cam, 2)
  assert.equal(s.hall.camReady, 42)
  assert.ok(synchronize(s, draft))
  assert.equal(signalReady(s, { signal: 'duals' }), false)
  to(s, () => copyReady(s))
  assert.ok(signalReady(s, { signal: 'duals' }))
})
test('a complete handoff, a dropped observation, and a saved evidence roll are distinct', () => {
  const s = run()
  post(s)
  assert.equal(s.hall.goal, 2)
  reach(s, 'offer')
  assert.ok(signalReady(s, { signal: 'drawing' }))
  assert.equal(observer(s), '白狐')
  assert.equal(pressPose(s, s.hall.courier), 21)
  advance(s, 69)
  const file = JSON.parse(JSON.stringify(s))
  reach(s, 'depart')
  reach(file, 'depart')
  assert.deepEqual(s.hall.proof, file.hall.proof)
  assert.ok(s.hall.proof.roll.length > 75)
  assert.equal(s.hall.proof.method, 'complete')
  assert.equal(nameGuest(s, 1), false)
  assert.equal(nameGuest(s, 0), false)
  assert.equal(s.errors, 1)
  advance(s, 149)
  assert.equal(nameGuest(s, 0), false)
  advance(s, 1)
  assert.ok(nameGuest(s, 0))
  sign(s)
  assert.equal(s.exit, 'steer')
  assert.equal(report(s, 0).total, 925)
  assert.equal(report(s, 1).total, 905)
})
test('an observed partial transfer reverses from the actual pose and opens a blue guide before a fresh decision', () => {
  const s = run()
  post(s, false)
  reach(s, 'offer')
  advance(s, 68)
  assert.ok(cast(s, 0))
  reach(s, 'recoil')
  assert.equal(s.hall.proof.method, 'abort')
  const peak = stepProgress(s),
    frame = pressPose(s, s.hall.courier)
  assert.ok(peak > 0.4 && peak < 0.95)
  advance(s, 17)
  assert.ok(stepProgress(s) < peak)
  assert.ok(pressPose(s, s.hall.courier) < frame)
  reach(s, 'map')
  assert.equal(pressPose(s, s.hall.courier), 39)
  advance(s, 57)
  assert.ok(pressPose(s, s.hall.courier) >= 47)
  const was = s.hall.goal
  reach(s, 'go')
  assert.notEqual(s.hall.goal, was)
  assert.ok(nameGuest(s, s.hall.who))
  sign(s)
  assert.equal(s.exit, 'feint')
  assert.equal(report(s).rank, 'S')
})
test('different sources of evidence make different routes. A missed transfer can still be recovered at the desk', () => {
  const base = run()
  assert.equal(order(base, 0, null, 'approve'), false)
  assert.equal(nameGuest(base, 0), false)
  proof(base)
  to(base, () => copyReady(base))
  sign(base)
  assert.equal(base.exit, 'guard')
  assert.equal(report(base).rank, 'B')
  const watch = run()
  post(watch, false)
  reach(watch, 'release')
  assert.ok(nameGuest(watch, 0))
  sign(watch)
  assert.equal(watch.exit, 'watch')
  const shot = run()
  cast(shot, 0)
  proof(shot)
  cmd(shot, 'pressCam')
  recordCamera(shot, 2)
  reach(shot, 'release')
  assert.equal(shot.hall.proof.by, '主摄')
  assert.ok(shot.found.film)
  const trail = run()
  proof(trail)
  reach(trail, 'depart')
  assert.equal(trail.hall.proof, null)
  cmd(trail, 'trace' + trail.hall.drop)
  to(trail, () => trail.hall.traced)
  assert.equal(trail.hall.proof.method, 'trace')
  assert.deepEqual(trail.hall.proof.roll, [])
  assert.equal(trail.hall.alarm, null)
  assert.ok(nameGuest(trail, trail.hall.who))
  sign(trail)
  assert.equal(trail.exit, 'trail')
  assert.equal(report(trail).total, 1000)
  const log = record(trail, {}, report(trail), '00:49')
  assert.equal(progress(trail.mode, log), '1 / 20')
  assert.ok(readArchive({ summit: log }).includes('他为什么这样选'))
})
test('rewind restores the courier, the contact and moving scenery. Waiting past a delivery really fails', () => {
  const s = run()
  const h = new Timeline(s)
  advance(s, 177)
  assert.ok(lookAngle(s.hall.courier) !== s.hall.courier.face)
  h.save(s)
  advance(s, 150)
  const old = h.back(s, 5)
  advance(old, 150)
  assert.deepEqual(old.hall, s.hall)
  reach(s, 'delivery')
  to(s, () => s.end)
  assert.equal(s.end, 'late')
  assert.equal(s.tick, s.hall.alarm)
  assert.ok(s.hall.failure.includes('替换页'))
  const hard = run(true, 0)
  reach(hard, 'depart')
  cmd(hard, 'trace' + hard.hall.drop)
  to(hard, () => hard.hall.traced)
  to(hard, () => hard.end)
  assert.equal(hard.tick, hard.hall.deadline)
  assert.ok(hard.hall.failure.includes('开场'))
})

test('a head check turns to a stale observation and ignores the true location and lift memories', () => {
  const s = run(false, 2)
  const h = s.hall
  reach(s, 'hold')
  const c = h.courier
  // Leave a memory to his upper left and move no one there.
  const old = { x: c.x - 143, y: c.y - 106 }
  const lift = { x: c.x - 40, y: c.y }
  witness(h.mind, s.tick, 0, old, true)
  h.mind.seen[0].inView = false
  witness(h.mind, s.tick, 1, lift, true)
  Object.assign(h.mind.seen[1], { inView: false, lift: true })
  assert.deepEqual(glance(h.mind, c, s.tick), { ...old, id: 0, at: s.tick })
  reach(s, 'check')
  assert.equal(h.review.id, 0)
  advance(s, 34)
  assert.ok(eyes(c, h.mind, old))
  assert.ok(h.review.checked)
  assert.ok(h.journal.some((q) => q.kind === 'empty'))
})
test('same interruption, different tactics: a visible follower, a disguised follower or a stationary camera', () => {
  const s = run()
  cast(s, 1)
  proof(s)
  cmd(s, 'listen0')
  advance(s, 300)
  assert.ok(cast(s, 2))
  advance(s, 384)
  assert.ok(cast(s, 0))
  advance(s, 276)
  assert.equal(s.tick, 32 * 30)
  const h = s.hall
  assert.equal(h.goal, 2)
  assert.equal(h.proof.method, 'abort')
  assert.ok(h.proof.roll.some((q) => q[2] === 'map'))
  const plain = structuredClone(s),
    disguised = structuredClone(s)
  for (const clone of [plain, disguised]) {
    cmd(clone, 'listen2')
    advance(clone, 180)
    if (clone === disguised) assert.ok(cast(clone, 1))
    advance(clone, 22 * 30)
  }
  assert.equal(plain.hall.goal, 0)
  assert.equal(plain.hall.history.at(-1).changed, true)
  assert.match(plain.hall.history.at(-1).reason, /白狐/)
  assert.equal(disguised.hall.goal, 2)
  assert.equal(disguised.hall.proof.by, '白狐')
  advance(s, 30)
  cmd(s, 'pressCam')
  advance(s, 30)
  recordCamera(s, 2)
  reach(s, 'depart')
  assert.equal(h.earlier[0].method, 'abort')
  assert.equal(h.proof.by, '主摄')
  assert.ok(h.proof.roll.every((q) => q[0] > h.earlier[0].roll.at(-1)[0]))
  assert.ok(h.mind.light.every((x) => x === 0))
  cmd(s, 'trace' + h.drop)
  to(s, () => h.traced)
  assert.equal(h.receipt.method, 'trace')
  assert.ok(nameGuest(s, 0))
  sign(s)
  assert.equal(report(s).total, 1000)
  assert.equal(s.exit, 'trail')
})
test('panning away before the actual handover does not invent a complete recording', () => {
  const s = run()
  cast(s, 0)
  proof(s)
  cmd(s, 'pressCam')
  recordCamera(s, 2)
  reach(s, 'offer')
  advance(s, 96)
  assert.ok(s.hall.probe > 28)
  recordCamera(s, 1)
  reach(s, 'depart')
  assert.equal(s.hall.proof, null)
  assert.ok(!s.found.film)
  assert.ok(!s.found.exchange)
})

test('each public demonstration can follow route changes and collect its own evidence on all 24 starts', () => {
  for (const hard of [false, true])
    for (let ed = 0; ed < 12; ed++) {
      const s = run(hard, ed),
        h = s.hall
      cast(s, 0)
      cast(s, 1)
      proof(s)
      let last = null
      to(s, () => {
        if (last !== h.goal) {
          cmd(s, 'listen' + h.goal)
          last = h.goal
        }
        return h.proof && s.tick - h.proof.at >= 48
      })
      assert.ok(h.proof.roll.length > 0)
      assert.equal(h.proof.by, '白狐')
      assert.ok(nameGuest(s, h.who))
      assert.ok(copyReady(s))
      sign(s)
      assert.ok(['S', 'A'].includes(report(s).rank))
    }
})
test('profile poses meet on the ownership change and retrace the exact arm position when interrupted', () => {
  const s = run(),
    h = s.hall
  const pair = () => [h.courier, h.guests[h.who]].map((a) => detailPose(s, a))
  post(s, false)
  reach(s, 'offer')
  const used = new Set()
  while (h.phase === 'offer') {
    used.add(pair()[0])
    step(s)
  }
  assert.equal(used.size, 36)
  assert.deepEqual(pair(), [36, 20])
  const take = run()
  post(take, false)
  reach(take, 'offer')
  advance(take, 68)
  cast(take, 0)
  reach(take, 'recoil')
  const before = detailPose(take, take.hall.courier)
  assert.ok(before > 9 && before < 35)
  advance(take, 18)
  assert.ok(detailPose(take, take.hall.courier) < before)
  reach(take, 'map')
  assert.equal(detailPose(take, take.hall.courier), 52)
  advance(take, 60)
  assert.ok(detailPose(take, take.hall.courier) >= 66)
})
test('an actual lift crossing can be missed, misread and corrected on sighting the operative again', () => {
  for (const delay of [0, 75]) {
    const s = run(),
      h = s.hall,
      a = s.team[0]
    advance(s, delay)
    cmd(s, 'liftDoor')
    advance(s, 210)
    assert.ok(cast(s, 0))
    to(s, () => a.inLift)
    assert.equal(!!h.mind.seen[0]?.lift, delay === 75)
    assert.equal(
      h.journal.some((q) => q.kind === 'lift'),
      delay === 75,
    )
    to(s, () => s.found.liftDoor)
    assert.ok(!a.inLift && passage(h).free(a))
    if (delay) {
      assert.equal(h.mind.seen[0].lift, true)
      const mind = structuredClone(h.mind)
      const alone = { mind, courier: { x: a.x + 76, y: a.y, face: Math.PI, look: 0 } }
      for (let t = 1; t <= 7; t++) sampleEyes(alone, [a], s.tick + t, [], blockers(h))
      assert.equal(mind.seen[0].inView, true)
      assert.ok(!mind.seen[0].lift)
      assert.equal(mind.seen[0].x, a.x)
    }
  }
})
