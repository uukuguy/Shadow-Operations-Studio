import { openFile, perform, checkTape, orders } from './fieldkit.js'
import { rehearsal as m, inspect, voices, row } from '../src/rehearsal.js'
import { step, report } from '../src/simulation.js'
import { beginField, fieldTape } from '../src/field.js'
import { expose } from '../src/fieldplayer.js'
import assert from 'node:assert/strict'
import test from 'node:test'

// Cross-check against a separate enumerator: one row at a time, ignoring
// the game's planner, conflict labels and occupancy shortcuts.
const seats = [0, 1, 2, 3]
function choreography(o) {
  let paths = [[[], [], []]]
  for (const fixed of o.gap) {
    let after = []
    for (const parts of paths)
      for (const a of seats) {
        if (a === fixed) continue
        for (const b of seats) {
          if (a === b || b === fixed) continue
          const c = 6 - a - b - fixed
          const p = [a, b, c],
            prior = parts.map((x) => x.at(-1))
          if (p.some((x, i) => Math.abs(prior[i] - x) === 2)) continue
          if (p.some((x, i) => p.some((y, k) => i !== k && x === prior[k] && y === prior[i]))) continue
          after.push(parts.map((q, i) => [...q, p[i]]))
        }
      }
    paths = after
  }
  return paths.filter((p) => p.every((v, i) => v.includes(o.marks[i])))
}
const order = (arr) => Object.fromEntries(arr.map((x, i) => [row(i), x]))
test('all twelve scripts, mirrored, four or five cues, both points of entry and both outcomes', () => {
  let n = 0
  for (const hard of [false, true])
    for (let i = 0; i < 12; i++)
      for (const live of [true, false]) {
        const context = { ferry: { live, name: 0 } }
        const o = openFile(m, i, hard, context).ops
        const all = choreography(o)
        assert.ok(all.every((p) => inspect(o, p).legal))
        for (const first of [true, false]) {
          const solution = all.find(
            (p) =>
              p.some((part) => part[o.silence] === part[o.silence - 1]) &&
              (p[0][0] === o.marks[0]) === first,
          )
          assert.ok(solution)
          const s = openFile(m, i, hard, context)
          for (const [k, p] of solution.entries()) {
            perform(s, m, order(p), !i)
            const a = s.ops.play[0].at.map((t) => t - s.ops.play[0].t)
            assert.deepEqual(
              s.ops.play.at(-1).at.map((t) => t - s.ops.play.at(-1).t),
              a,
            )
            assert.equal(s.ops.phase, k + 1)
          }
          assert.ok(s.found.whisper)
          const offer = live ? 'full' : 'private'
          perform(s, m, { offer }, !i)
          assert.deepEqual(m.path(s), [first ? 'first' : 'later', offer])
          assert.equal(report(s, 0).total, 1000)
          n++
        }
      }
  assert.equal(n, 96)
})
test('revision of a locked take affects only the new recording and survives save + backward seeking', () => {
  const s = openFile(m)
  const best = choreography(s.ops).filter((p) => inspect(s.ops, p).quiet)
  const p = best[0],
    old = best.find((v) => v[0].join() !== p[0].join())
  for (const arr of old.slice(0, 2)) perform(s, m, order(arr))
  assert.deepEqual(s.ops.parts, old.slice(0, 2))
  for (let i of [2, 0, 1]) orders(s, m, { edit: i, ...order(p[i]) })
  assert.deepEqual(voices(s.ops), p)
  assert.deepEqual(s.ops.parts, old.slice(0, 2))
  assert.ok(beginField(s, m))
  const time = s.tick
  for (let i = 0; i < 160; i++) step(s)
  const reloaded = JSON.parse(JSON.stringify(s))
  while (s.ops.live) {
    step(s)
    step(reloaded)
  }
  assert.deepEqual(s, reloaded)
  assert.deepEqual(s.ops.parts, p)
  assert.deepEqual(s.ops.notes[0].parts[0], old[0])
  perform(s, m, { offer: 'private' })
  const tape = checkTape(s, m)
  const at = expose(tape)
  assert.deepEqual(at(time + 12).ops.current.parts, p)
  assert.deepEqual(at(12).ops.current.parts, [old[0]])
  assert.deepEqual(at(time + 12).ops.current.parts, p)
})
test('audio drops only the whispered cue if everyone moves at once, and does not lock out completion', () => {
  const s = openFile(m)
  const loud = choreography(s.ops).find((p) => !inspect(s.ops, p).quiet)
  for (const arr of loud) perform(s, m, order(arr))
  assert.equal(s.ops.phase, 3)
  assert.ok(!s.found.whisper)
  assert.ok(!s.ops.history.some((e) => e.text === '我怕她肯。'))
  perform(s, m, { offer: 'full' })
  assert.equal(s.end, 'won')
  assert.ok(report(s, 0).total < 950)
})
test('no diagonal cuts, occupied places, or opposing swaps. Invalid proposals can be previewed then revised.', () => {
  const s = openFile(m)
  const o = s.ops
  assert.ok(!beginField(s, m))
  assert.ok(inspect(o, [[1, 3, 0, 2]]).faults.some((e) => e.reason.includes('相邻')))
  assert.ok(
    inspect(o, [
      [1, 1, 0, 3],
      [1, 1, 2, 2],
    ]).faults.some((e) => e.reason.includes('两人站')),
  )
  assert.ok(
    inspect(o, [
      [1, 1, 0, 3],
      [2, 0, 1, 2],
    ]).faults.some((e) => e.reason.includes('交换')),
  )
  const perfect = choreography(o).find((p) => inspect(o, p).quiet)
  perform(s, m, order([1, 3, 0, 2]))
  assert.equal(o.phase, 0)
  assert.equal(o.retakes, 1)
  assert.deepEqual(s.found, {})
  for (const arr of perfect) perform(s, m, order(arr))
  perform(s, m, { offer: 'full' })
  checkTape(s, m)
  assert.equal(s.end, 'won')
  assert.ok(report(s, 0).total < 1000)
})
