// Every cell in the 4 temperaments × 5 resolutions archive is earned from
// the real starting positions and public orders, on both difficulty settings.
import assert from 'node:assert/strict'
import { initial, step, cast, order, report, simulatePlan } from '../src/simulation.js'
import { direct } from '../src/orders.js'
import { record, progress } from '../src/archive.js'
import { hallPoints, copyReady } from '../src/atrium.js'
import { age, nameGuest } from '../src/summit.js'
import { passage } from '../src/navigation.js'

const list = {
  guard: [0, 1, 2, 3],
  watch: [4, 1, 2, 3],
  steer: [0, 5, 6, 11],
  feint: [0, 1, 2, 7],
  trail: Array.from({ length: 12 }, (_, i) => i),
}
for (const hard of [false, true]) {
  let data = {},
    count = 0
  const placements = new Set()
  for (const [exit, files] of Object.entries(list))
    for (const ed of files) {
      const label = (hard ? 'expert' : 'standard') + ' ' + exit + ' ' + ed
      const s = initial(hard, 'summit', ed),
        h = s.hall
      const job = (k) => assert.ok(direct(s, [hallPoints[k].who], null, k).ok, label + ' ' + k)
      const both = () => {
        job('proofCn')
        job('proofEn')
      }
      const wait = (fn) => {
        while (!s.end && !fn()) {
          step(s)
          s.events.length = 0
          assert.ok(s.tick <= h.deadline)
          if (s.tick % 21 === 0)
            for (const a of [h.courier, ...h.guests, ...s.team]) {
              assert.ok(Number.isFinite(a.x + a.y + a.face + a.stride))
              assert.ok(a.x >= 0 && a.y >= 0 && a.x < 1586 && a.y < 992, label)
            }
        }
        assert.ok(fn(), label + ' stopped in ' + h.phase + ' at tick ' + s.tick)
      }
      if (exit === 'feint') {
        cast(s, 1)
        job('listen' + h.mind.first)
        if (ed) {
          const post = [
            { x: 475, y: 654 },
            { x: 1023, y: 510 },
            { x: 1436, y: 581 },
          ][h.mind.first]
          assert.ok(passage(h).free(post))
          assert.ok(order(s, 0, post))
        }
        wait(() => h.phase === 'offer' && age(s) >= (hard ? 1.64 : 2.2))
        assert.ok(cast(s, 0))
        wait(() => h.phase === 'recoil')
        assert.equal(h.proof?.method, 'abort', label)
        both()
      } else {
        both()
        if (exit === 'trail') {
          wait(() => h.phase === 'depart')
          job('trace' + h.drop)
          wait(() => h.traced)
        } else if (exit !== 'guard') {
          cast(s, 0)
          cast(s, 1)
          const { frames } = simulatePlan(s, {})
          const pred = frames.find((frame) => frame.hall.goal != null)
          wait(() => h.goal != null)
          assert.deepEqual(h.history[0], pred.hall.history[0])
          placements.add(h.goal)
          job('listen' + h.goal)
          wait(() => !!h.proof)
          assert.equal(h.proof.method, 'complete', label)
        }
      }
      if (exit !== 'guard') assert.ok(nameGuest(s, h.who), label)
      wait(() => copyReady(s))
      job('approve')
      const prediction = simulatePlan(s, {}, 18).frames.at(-1)
      wait(() => s.end)
      assert.equal(s.end, 'won', label)
      assert.deepEqual(s.hall, prediction.hall, label + ' execution differs from preview')
      assert.equal(s.exit, exit, label)
      const result = report(s)
      assert.equal(
        result.total,
        { guard: 660, watch: 920, feint: 1000, steer: 1000, trail: 1000 }[exit],
        label,
      )
      data = record(s, data, result, (s.tick / 30).toFixed(1))
      count++
    }
  assert.equal(placements.size, 3)
  assert.equal(progress('summit', data), '20 / 20')
  assert.equal(data.logs.length, 12)
  console.log(
    'PASS: summit',
    hard ? 'expert' : 'standard',
    count,
    'wins, all 20 routes, all 12 files, both judgements and outcomes matched forecasts.',
  )
}
