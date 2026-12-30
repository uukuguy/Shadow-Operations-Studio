import { openFile, orders, perform, checkTape } from './fieldkit.js'
import {
  aperture as m,
  measure,
  project,
  rethink,
  scan,
  track,
  distinct,
  stations,
  position,
} from '../src/aperture.js'
import { report, step } from '../src/simulation.js'
import { beginField } from '../src/field.js'
import assert from 'node:assert/strict'
import test from 'node:test'

const options = (s, light) => {
  const out = []
  for (let screen = 0; screen < 5; screen++)
    for (let shutter = 0; shutter < 3; shutter++) {
      const p = { light, screen, shutter }
      const a = scan(s, [position(0, screen), position(1, shutter), position(2, light)])
      if (a.safe && a.clear) out.push(p)
    }
  return out
}
function solve(s, sequence) {
  if (!sequence.length) return []
  const [light, ...rest] = sequence
  for (const p of options(s, light)) {
    if (s.ops.frames.some((x) => x.angle === p.shutter)) continue
    const copy = structuredClone(s)
    perform(copy, m, p)
    const tail = solve(copy, rest)
    if (tail) return [p, ...tail]
  }
  return null
}
test('each station offers two safe optical paths throughout the moving exposure', () => {
  const s = openFile(m)
  for (const hard of [false, true])
    for (let k = 0; k < 3; k++)
      for (let lock = 0; lock < 5; lock++) {
        s.hard = hard
        Object.assign(s.ops, { lock, phase: k })
        for (let i = 0; i < 3; i++) assert.equal(options(s, i).length, 2)
      }
  const o = s.ops
  Object.assign(o.plan, options(s, 2)[0])
  const a = stations(s)
  assert.ok(scan(s, a).safe)
  a[0].y += 188
  assert.ok(!scan(s, a).safe)
})
test('a failed angle protects the volunteer and forces the photographer to look again', () => {
  const s = openFile(m, 1, true)
  const lock = s.ops.lock,
    seed = [...s.team]
  perform(s, m, { light: 0, screen: 4, shutter: 1 }, true)
  assert.equal(s.ops.foul, 1)
  assert.notEqual(s.ops.lock, lock)
  assert.equal(s.ops.roll[0].exposed, 0)
  assert.equal(s.ops.phase, 0)
  const plan = solve(s, [0, 1, 2]) || solve(s, [1, 2, 0])
  for (const p of plan) perform(s, m, p, true)
  perform(s, m, { verdict: 'plain' })
  assert.equal(s.end, 'won')
  assert.equal(s.exit, 'plain')
  assert.ok(report(s, 0).total < 1000)
  checkTape(s, m)
})
test('all edition, difficulty and carried-over sight lines support perfect runs in both endings', () => {
  for (const hard of [false, true])
    for (let n = 0; n < 12; n++)
      for (const prev of [{ counter: true }, { nod: true }, { seen: true }, {}]) {
        const s = openFile(m, n, hard, { oriole: prev })
        const sequences = [
          [0, 1, 2],
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ]
        const plan = sequences.map((seq) => solve(s, seq)).filter(Boolean)
        assert.equal(new Set(plan.map((q) => q[0].light)).size, 3)
        for (const p of plan[n % plan.length]) perform(s, m, p)
        assert.equal(distinct(s.ops), 3)
        for (const verdict of ['author', 'plain']) {
          const v = perform(structuredClone(s), m, { verdict }, !n)
          assert.equal(v.end, 'won')
          assert.equal(report(v, 0).total, 1000)
          if (n === 1) checkTape(v, m)
        }
      }
})
test('what follows the same sighting cannot depend on the yet-to-be-chosen framing', () => {
  const s = openFile(m, 3)
  perform(s, m, { light: 0, screen: 4 })
  const copy = structuredClone(s)
  Object.assign(copy.ops.plan, { light: 1, screen: 2 })
  copy.team[1].y += 78
  rethink(s)
  rethink(copy)
  assert.deepEqual(s.ops.rank, copy.ops.rank)
})
