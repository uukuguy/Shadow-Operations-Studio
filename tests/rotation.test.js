import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  axis,
  beam,
  change,
  codedBoard,
  dailyCode,
  destination,
  drills,
  finished,
  fromSpec,
  incident,
  initialDial,
  options,
  rating,
  replay,
  solve,
} from '../src/rotation.js'

function checkChart(b) {
  const start = initialDial(b),
    path = solve(b)
  assert.equal(path.length, b.par)
  const frames = replay(b, path)
  assert.equal(frames.length, b.par + 1)
  for (const [i, s] of frames.entries()) {
    assert.equal(s.n, i)
    assert.equal(new Set(s.pos).size, 3)
    assert.ok(s.pos.every((p) => p >= 0 && p < 8))
    assert.ok(!s.pos.includes(beam(b, s)))
    assert.equal(axis(b, s), ((b.bridge + i) % 2) * 2)
    const done = i === path.length
    assert.equal(finished(b, s), done)
    assert.equal(rating(b, s), done ? 3 : 0)
    if (done) assert.deepEqual(options(b, s), [])
    else assert.ok(options(b, s).includes(path[i]))
  }
  assert.deepEqual(start, initialDial(b))
  assert.deepEqual(frames.at(-1).pos, b.goal)
  if (b.film >= 0) assert.ok(frames.at(-1).film)
  assert.equal(replay(b, [...path, 0]), null)
  return frames
}

test('all twelve clockwork exercises have verified optimal scores and hints after each move', () => {
  assert.deepEqual(
    drills.map((d) => fromSpec(d).par),
    [3, 4, 5, 6, 7, 5, 6, 8, 9, 10, 11, 15],
  )
  for (const d of drills) {
    const b = fromSpec(d)
    for (const s of checkChart(b)) assert.equal(solve(b, s).length, b.par - s.n)
  }
})
test('same local day or six-digit code produces the same solvable challenge', () => {
  assert.equal(dailyCode(new Date(2026, 11, 29, 23, 59, 59)), '261229')
  assert.equal(dailyCode(new Date(2003, 0, 7, 0, 0, 0)), '030107')
  for (const key of [null, 123456, '../789', '00000', ' 12345', '1234567'])
    assert.equal(codedBoard(key), null)
  assert.deepEqual(codedBoard('261229'), codedBoard('261229'))
  assert.equal(codedBoard('261229').par, 8)
  for (let i = 0; i <= 100; i++) {
    const key = String(Math.floor((i * 999999) / 100)).padStart(6, '0')
    const b = codedBoard(key)
    assert.equal(b.code, key)
    assert.ok(b.par >= 6 && b.par <= 18)
    checkChart(b)
  }
})
test('the bridge may exchange two passengers, but a walk must end at an empty mooring', () => {
  const b = fromSpec(drills[1]),
    s = initialDial(b)
  assert.equal(change(b, s, 0), null)
  assert.equal(change(b, s, 2), null)
  assert.equal(destination(s, 5), 6)
  const z = change(b, s, 5)
  assert.deepEqual(z.pos, [7, 6, 2])
  assert.deepEqual(z, change(b, s, 8))
  assert.deepEqual(s, initialDial(b))
  const plain = replay(b, solve(b, s, false)).at(-1)
  assert.equal(plain.film, false)
  assert.equal(rating(b, plain), 1)
  const detour = replay(b, [1, 0, ...solve(b)])
  assert.equal(rating(b, detour.at(-1)), 2)
  assert.equal(rating(b, change(b, s, 1)), 0)
})
test('light blocks arrivals, idle pieces and attempted swaps leaving someone in the beam', () => {
  const b = fromSpec(drills[5]),
    s = initialDial(b)
  assert.deepEqual(options(b, s), [6])
  assert.match(incident({ ...b, light: 4 }, s, 1), /灯光/)
  assert.match(incident(b, s, 2), /预警/)
  assert.equal(change(b, s, 5), null)
  assert.equal(change(b, s, 6).pos[2], 2)
  const swap = fromSpec(drills[1])
  swap.light = 1
  swap.turn = 1
  assert.equal(beam(swap, initialDial(swap), 1), 2)
  assert.match(incident(swap, initialDial(swap), 5), /换位/)
  for (const code of [NaN, -1, 9, 0.2, '1', null]) assert.equal(change(b, s, code), null)
})
test('no solution is returned if an initial position is trapped, and undo restores collected film', () => {
  const b = fromSpec(drills[1])
  assert.equal(replay(b, [5, 7])[2].film, true)
  assert.equal(replay(b, [5])[1].film, false)
  assert.equal(replay(b, [99]), null)
  const trapped = { ...b, start: [0, 1, 2], light: 0, turn: 1 }
  assert.deepEqual(options(trapped, initialDial(trapped)), [])
  assert.equal(solve(trapped), null)
})
