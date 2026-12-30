import assert from 'node:assert/strict'
import test from 'node:test'
import { initial, step, report } from '../src/simulation.js'
import { beginField, selectOrder } from '../src/field.js'
import {
  oriole as mission,
  crossing,
  kiosk,
  prepareBadge,
  streetOpen,
  visible,
  tramAt,
} from '../src/oriole.js'
import { expose } from '../src/fieldplayer.js'
import { record } from '../src/archive.js'

const open = (edition = 0, hard = false) => initial(hard, 'oriole', edition)
function select(s, choices) {
  for (const [k, v] of Object.entries(choices)) assert.ok(selectOrder(s, mission, k, v), k)
}
function run(s, choices = {}) {
  select(s, choices)
  const track = s.tick
  assert.ok(beginField(s, mission))
  while (s.ops.live && s.tick < 1600) step(s)
  assert.ok(s.tick > track && s.tick < 1600)
  const frozen = JSON.stringify(s)
  for (let i = 0; i < 10; i++) step(s)
  assert.equal(frozen, JSON.stringify(s))
}
function arrive(s) {
  const o = s.ops
  run(s, { paper: o.g.intention, tail: o.w.intention })
  assert.ok(o.gShot && o.wShot)
}
function solve(s) {
  const o = s.ops
  const read = o.history.some((e) => e.text === '点头回示')
  const answer = read
    ? o.history.some((e) => e.text === '看清点头')
      ? 'both'
      : 'one'
    : o.history.some((e) => e.text === '以为收到回应')
      ? 'false'
      : o.w.sentAt
        ? 'miss'
        : 'none'
  const proof = mission
    .board(s)
    .rows[1].items.find(
      (q) => o.proof.copy[1].includes(q.text) && o.proof.stub[1].includes(q.text),
    ).value
  run(s, { answer, proof })
  assert.equal(s.end, 'won')
}
test('the four newspaper landmarks create four belief pairs on file 01', () => {
  const expected = {
    left: ['clock', 'stay'],
    window: ['clock', 'bridge'],
    right: ['press', 'bridge'],
    none: ['press', 'stay'],
  }
  let records = {}
  for (const [badge, pair] of Object.entries(expected)) {
    const s = open()
    run(s, { badge })
    assert.deepEqual(s.ops.first, pair)
    run(s)
    assert.deepEqual(mission.path(s), pair)
    arrive(s)
    solve(s)
    records = record(s, records, report(s, 0), '00:20')
  }
  assert.equal(Object.keys(records.routes).length, 4)
  assert.ok(records.challenge)
})
test('moving the actual actors changes transmission with unchanged orders', () => {
  const a = open(),
    b = open(),
    c = open()
  for (const v of [b.ops.w, b.ops.g]) v.x += 86
  c.team[0].x = 261
  run(a)
  run(b)
  run(c)
  assert.deepEqual(a.ops.first, ['clock', 'bridge'])
  assert.deepEqual(b.ops.first, ['clock', 'stay'])
  assert.deepEqual(c.ops.first, ['press', 'stay'])
  assert.ok(!c.ops.w.sentAt)
  const o = a.ops
  assert.ok(o.g.firstNod)
  assert.ok(o.w.sight.response.best > 0)
  assert.equal(visible(a, o.w, o.g, o.cover - 1), true)
  assert.equal(visible(a, o.w, o.g, o.cover), false)
  assert.ok(tramAt(a, o.cover) >= o.g.x)
})
test('a glance is a mistake until the watcher sees the opposite course', () => {
  const s = open(0, true)
  run(s, { badge: 'left', fox: 'ink' })
  assert.equal(s.ops.counter, true)
  assert.equal(s.ops.initialRead, false)
  assert.deepEqual(s.ops.first, ['press', 'stay'])
  run(s, { return: 'pass' })
  assert.ok(s.ops.w.memory.some((x) => x.k === 'east'))
  assert.equal(s.ops.w.intention, 'bridge')
  arrive(s)
  solve(s)
})
test('a repeat call needs a new observer, and a north-side proof can override a prior warning', () => {
  for (const [badge, retry, expected] of [
    ['right', 'assure', ['clock', 'stay']],
    ['window', 'pass', ['clock', 'stay']],
    ['window', 'screen', ['clock', 'bridge']],
  ]) {
    const s = open()
    run(s, { badge })
    run(s, { return: retry })
    assert.deepEqual(mission.path(s), expected)
    if (retry === 'assure') assert.ok(s.ops.g.secondNod && s.ops.w.memory.some((x) => x.k === 'late'))
  }
  const s = open()
  run(s)
  run(s, { north: 'verify' })
  assert.equal(s.ops.g.intention, 'press')
  assert.ok(s.ops.g.memory.some((x) => x.k === 'proof'))
})
test('preorder and landmark wait have identical physics, even after a JSON checkpoint', () => {
  const s = open(),
    baseline = open()
  run(baseline)
  select(s, { badge: 'none' })
  beginField(s, mission)
  for (let i = 0; i < crossing(s, kiosk.window); i++) step(s)
  assert.ok(!prepareBadge(s, 'left'))
  assert.ok(prepareBadge(s, 'window'))
  const resume = JSON.parse(JSON.stringify(s))
  while (resume.ops.live) step(resume)
  for (const key of ['g', 'w', 'history', 'first']) assert.deepEqual(resume.ops[key], baseline.ops[key])
})
test('all 24 files can score 1000, using only paused commands and documented evidence', () => {
  for (const hard of [false, true])
    for (let i = 0; i < 12; i++) {
      let perfect = false
      for (const badge of ['left', 'window', 'right']) {
        const s = open(i, hard)
        run(s, { badge })
        run(s)
        arrive(s)
        solve(s)
        if (report(s, 0).total === 1000) perfect = true
      }
      assert.ok(perfect, 'no perfect field route for ' + i + '/' + hard)
    }
})
test('the tape preserves real motion and does not mutate the finished result', () => {
  const s = open()
  run(s)
  const first = structuredClone(s)
  run(s, { return: 'assure' })
  const second = structuredClone(s)
  arrive(s)
  solve(s)
  const copy = JSON.stringify(s)
  const archived = record(s, {}, report(s, 0), '00:22').logs[0].recording
  const at = expose(JSON.parse(JSON.stringify(archived)))
  for (const snap of [second, first, second]) {
    const shown = at(snap.tick)
    assert.deepEqual(shown.ops.g, snap.ops.g)
    assert.deepEqual(shown.ops.w, snap.ops.w)
  }
  assert.equal(copy, JSON.stringify(s))
})
test('partial evidence remains solvable and an incorrect report cannot skip verification', () => {
  const s = open()
  run(s)
  run(s)
  assert.equal(beginField(s, mission), false)
  run(s, { paper: 'press', tail: 'stay' })
  assert.ok(!s.ops.gShot && !s.ops.wShot)
  select(s, { answer: 'both', proof: 0 })
  assert.equal(beginField(s, mission), false)
  assert.equal(s.errors, 1)
  solve(s)
  assert.ok(report(s, 0).total < 900)
})
