import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, report } from '../src/simulation.js'
import { expose } from '../src/fieldplayer.js'
import { keepMargin } from '../src/summit.js'
import { witness } from '../src/mind.js'
import { compareMemory, tear, startingOffset } from '../src/margins.js'
import { historyFor, numberReport } from '../src/lineage.js'
import { initialField, beginField, fieldTape } from '../src/field.js'
import { record } from '../src/archive.js'
import { oriole, prepareBadge } from '../src/oriole.js'
import { foundry } from '../src/foundry.js'

test('a memory comparison is private and changes neither the courier nor the scene', () => {
  const s = initial(false, 'summit', 0),
    m = s.hall.mind
  assert.equal(compareMemory(s).length, 0)
  witness(m, 0, 0, { x: 281, y: 473 }, true)
  const old = structuredClone(s),
    q = compareMemory(s)[0]
  assert.ok(q.delta > 0)
  assert.notEqual(q.from, q.to)
  assert.deepEqual(s, old)
})
test('an optional margin is earned only after identification and persists across files', () => {
  const records = {}
  for (let n = 0; n < 12; n++) {
    const s = initial(n % 2 === 1, 'summit', n)
    assert.equal(tear(n).length, 13)
    assert.ok(startingOffset(n))
    assert.ok(!keepMargin(s))
    s.hall.identified = true
    if (n !== 3) assert.ok(keepMargin(s))
    if (n !== 3) assert.equal(keepMargin(s), false)
    s.exit = 'guard'
    s.end = 'won'
    const key = 'summit' + (s.hard ? 'X' : '')
    const newer = record(s, records[key] || {}, report(s, 0), '00:01')
    numberReport(records, newer)
    records[key] = newer
    assert.equal(historyFor(records, 5).summit.margin, n !== 3)
    assert.deepEqual(historyFor(records, 4), {})
    assert.equal(historyFor(records, 5).summit.serial, n + 1)
  }
  const context = historyFor(records, 5)
  const s = initialField(oriole, false, 0, context)
  context.summit.margin = false
  assert.match(oriole.leadIn(s), /上午拼过/)
  assert.ok(beginField(s, oriole))
  while (s.ops.live) step(s)
  assert.ok(expose(fieldTape(s))(90).ops.context.summit.margin)
  const alt = initialField(foundry, false, 0, { oriole: { counter: true } })
  assert.match(foundry.leadIn(alt), /误认/)
})
test('the physical register separates a partial reply from the sender reading it', () => {
  const s = initialField(oriole, false, 0)
  s.ops.plan.badge = 'none'
  beginField(s, oriole)
  while (s.tick < 42) step(s)
  assert.ok(prepareBadge(s, 'window'))
  while (s.ops.live) step(s)
  const { gaze, cover } = s.ops
  const before = gaze.find((i) => i.track === 1 && i.shade === 'clear')
  const after = gaze.find((i) => i.track === 1 && i.shade === 'cut')
  assert.equal(before.end, cover - 1)
  assert.equal(after.start, cover)
  assert.ok(!s.ops.reported)
  const at = expose(JSON.parse(JSON.stringify(fieldTape(s))))
  assert.deepEqual(at(cover + 5).ops.gaze.at(-1).start, after.start)
  assert.equal(at(cover - 1).ops.w.sentAt, s.ops.w.sentAt)
})
