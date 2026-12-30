import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, report } from '../src/simulation.js'
import { beginField, selectOrder } from '../src/field.js'
import { foundry as m, flipCell, turnCell, placement, paperWork, halves } from '../src/foundry.js'
import { expose } from '../src/fieldplayer.js'
const ready = (edition = 0, hard = false) => initial(hard, 'foundry', edition)
const decide = (s, choices) => {
  for (const [k, v] of Object.entries(choices)) assert.ok(selectOrder(s, m, k, v), k + ' = ' + v)
}
const run = (s, choices = {}) => {
  decide(s, choices)
  assert.ok(beginField(s, m))
  do {
    step(s)
  } while (s.ops.live && s.tick < 2000)
  assert.ok(s.tick < 2000)
  const at = structuredClone(s)
  for (let i = 0; i < 5400; i++) step(s)
  assert.deepEqual(s, at)
}
function register(s) {
  const key = s.ops.phase === 1 ? 'rotA' : 'rotB'
  for (let i = 0; i < 4; i++) {
    decide(s, { [key]: i })
    if (placement(s).good) return run(s)
  }
  assert.fail('cannot align')
}
function fold(s) {
  for (const direction of [0, 1]) {
    decide(s, { fold: direction, mask: s.ops.blueprint.source })
    const { intact, privateCopy } = paperWork(s)
    if (intact && privateCopy) return run(s)
  }
  assert.fail('no way to protect the source')
}
test('a side flip and a top flip leave different, reversible imprints', () => {
  for (let i = 0; i < 9; i++) {
    assert.equal(flipCell(flipCell(i, 'book'), 'book'), i)
    assert.equal(turnCell(turnCell(i, 1), 3), i)
    assert.equal(turnCell(flipCell(i, 'book'), 2), flipCell(i, 'pad'))
  }
  assert.notEqual(flipCell(0, 'pad'), flipCell(0, 'book'))
})
test('all 24 files support either print order, waiting and fast blotting without lost evidence', () => {
  for (let i = 0; i < 12; i++)
    for (const hard of [false, true])
      for (const first of [0, 1])
        for (const firstCrew of ['fox', 'engineer']) {
          const s = ready(i, hard)
          run(s, { first, firstCrew })
          register(s)
          decide(s, { wash: firstCrew === 'fox' ? 'dry' : 'wet' })
          register(s)
          fold(s)
          const valid = [0, 1, 2, 3].filter((v) => {
            decide(s, { divide: v })
            return halves(s).valid
          })
          assert.equal(valid.length, 1, 'one balanced cut ' + i)
          run(s, { release: 'both', divide: valid[0] })
          assert.equal(s.end, 'won')
          assert.equal(report(s, 0).total, 1000)
          assert.ok(s.ops.intact && s.ops.dry)
        }
})
test('a misprint consumes a sample, never a proof, and it can be replayed', () => {
  const s = ready()
  run(s)
  run(s)
  assert.equal(s.ops.reject, 1)
  assert.ok(!s.found.hand)
  const at = s.tick
  register(s)
  register(s)
  assert.equal(expose(s)(at).ops.reject, 1)
  assert.ok(s.found.hand && s.found.verb)
})
test('privacy gate, loss of ink and a personal guarantee have different consequences', () => {
  const s = ready()
  run(s)
  register(s)
  decide(s, { wash: 'wet' })
  register(s)
  assert.equal(s.ops.dry, false)
  decide(s, { mask: 4 })
  assert.ok(!beginField(s, m))
  run(s, { fold: 2, mask: s.ops.blueprint.source })
  const bad = [0, 1, 2, 3].find((v) => {
    decide(s, { divide: v })
    return !halves(s).valid
  })
  decide(s, { divide: bad })
  assert.ok(!beginField(s, m))
  run(s, { release: 'solo' })
  assert.equal(s.exit, 'solo')
  assert.ok(report(s, 0).total < 840)
})
