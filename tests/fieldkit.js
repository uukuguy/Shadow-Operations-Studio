import { initialField, beginField, fieldTape, selectOrder } from '../src/field.js'
import { step, report } from '../src/simulation.js'
import { expose } from '../src/fieldplayer.js'
import { record } from '../src/archive.js'
import assert from 'node:assert/strict'

export const openFile = (m, edition = 0, hard = false, context = {}) =>
  initialField(m, hard, edition, context)
export function orders(s, m, choices) {
  for (const [k, v] of Object.entries(choices))
    assert.ok(
      selectOrder(s, m, k, v),
      s.mode + ' #' + s.edition + ' phase ' + s.ops.phase + ' ' + k + '=' + v,
    )
}
export function perform(s, m, choices = {}, verify = false) {
  orders(s, m, choices)
  assert.ok(beginField(s, m), s.mode + ' / ' + s.ops.phase + ' ' + s.ops.hint)
  const start = s.tick
  do {
    step(s)
  } while (s.ops.live && s.tick < start + 2500)
  assert.ok(s.tick > start && s.tick < start + 2500)
  if (verify) {
    const old = JSON.stringify(s)
    for (let i = 0; i < 5400; i++) step(s)
    assert.equal(JSON.stringify(s), old)
  }
  return s
}
export function checkTape(s, m) {
  const before = JSON.stringify(s)
  const archived = record(s, {}, report(s, 0), '00:50').logs[0].recording
  const at = expose(JSON.parse(JSON.stringify(archived)))
  const snap = structuredClone(at(Math.floor(s.tick * 0.83)))
  at(Math.floor(s.tick * 0.12))
  assert.deepEqual(at(snap.tick), snap)
  const prior = at(s.tick - 1)
  assert.equal(prior.tick, s.tick - 1)
  step(prior)
  assert.deepEqual(prior.found, s.found)
  assert.equal(m.story(prior), m.story(s))
  assert.equal(JSON.stringify(s), before)
  return archived
}
