import test from 'node:test'
import assert from 'node:assert/strict'
import { openFile, perform, checkTape, orders } from './fieldkit.js'
import {
  hearing as m,
  orders as headlines,
  byline,
  statements,
  predicted,
  stand,
  tags,
  papers,
  speaker,
  members,
} from '../src/hearing.js'
import { openRound, objections, completed, seats, exchange, links } from '../src/exchange.js'
import { report, step } from '../src/simulation.js'
import { selectOrder, beginField } from '../src/field.js'

function solve(root, hard) {
  const q = [{ r: root, path: [] }],
    answers = new Map()
  for (const { r, path } of q) {
    if (completed(r.signed) === 6) {
      if (r.twin) answers.set(path[0].link, path)
      continue
    }
    if (path.length === 4) continue
    for (const link of seats)
      for (const seal of seats) {
        const v = exchange(r, hard, link, seal)
        if (!v.lost && v.ink) q.push({ r: v.next, path: [...path, { link, seal }] })
      }
  }
  return [...answers.values()]
}
// A reference independent of the signed bit masks. Each desk can
// forward a *signed* document, never an unsigned one sitting on its table.
const list = (b) => seats.filter((i) => b & (1 << i))
function hands(q, hard, link, seal) {
  const desks = q.signed.map(list),
    piles = q.waiting.map(list)
  for (const id of links[link]) {
    for (const j of desks[links[link].find((v) => v !== id)])
      if (!desks[id].includes(j) && !piles[id].includes(j)) piles[id].push(j)
  }
  desks[seal].push(...piles[seal])
  piles[seal] = []
  const outgoing = piles.map((a, i) => (i === q.chair || (hard && i === q.last) ? a : []))
  for (const j of seats) if (outgoing[j].length) piles[j] = []
  return [desks, piles, outgoing].map((g) => g.map((a) => a.sort()))
}
test('all 72 opening situations have distinct perfect routes. Each supports all three editorial decisions', () => {
  let runs = 0
  for (const hard of [false, true])
    for (const lead of seats)
      for (let ed = 0; ed < 12; ed++) {
        const ctx = {
          letters: { joint: ed % 2 === 1, first: ed % 3 },
          beacon: { speaker: ed % 4 < 2 ? 'sea' : 'photo', plate: ed % 3 },
          rehearsal: { full: !!(ed % 2) },
          foundry: { keeper: ed % 2 ? 'both' : 'solo' },
        }
        const s = openFile(m, ed, hard, ctx)
        assert.deepEqual(byline(s.ops), [
          ed % 4 < 2 ? '沈澜' : '沃德',
          '林乔安',
          ed % 2 ? '许晴' : '顾南桥',
        ])
        assert.equal(speaker(s.ops).role, 'xu')
        assert.equal(members(s.ops).filter((a) => a.role === 'xu').length, 1)
        assert.equal(beginField(s, m), false)
        perform(s, m, { lead }, !ed)
        assert.equal(s.ops.ruling.chair, lead)
        const solutions = solve(s.ops.ruling, hard)
        assert.ok(solutions.length >= 2, 'multiple opening links ' + JSON.stringify({ lead, hard, ed }))
        for (const [which, [verdict]] of statements.entries()) {
          const v = structuredClone(s)
          for (const p of solutions[which % solutions.length]) {
            const r = structuredClone(v.ops.ruling)
            orders(v, m, p)
            const fore = predicted(v)
            const [signed, waiting, held] = hands(r, hard, p.link, p.seal)
            assert.deepEqual(v.ops.ruling, r)
            assert.deepEqual(fore.held.map(list), held)
            perform(v, m, {}, !ed && !lead && !which)
            assert.deepEqual(v.ops.ruling, fore.next)
            assert.deepEqual(v.ops.ruling.signed.map(list), signed)
            assert.deepEqual(v.ops.ruling.waiting.map(list), waiting)
          }
          assert.equal(v.ops.ruling.turn, 4)
          assert.equal(v.ops.phase, 3)
          assert.match(v.ops.proof.comma[1], new RegExp(headlines[lead][4]))
          assert.equal(v.ops.copy.length, 4)
          assert.equal(beginField(v, m), false)
          perform(v, m, { verdict })
          assert.equal(v.exit, verdict)
          assert.equal(report(v, 0).total, 1000)
          assert.ok(m.story(v).includes('谢谢你等我把话说完'))
          if (ed === 1) checkTape(v, m)
          runs++
        }
      }
  assert.equal(runs, 216)
})
test('a stamp can rescue every non-winning reachable configuration even after a mistake', () => {
  for (const hard of [false, true]) {
    for (const lead of seats) {
      const seen = new Set(),
        q = [openRound(lead, 0)]
      for (const r of q) {
        const id = [r.signed, r.waiting, r.chair, r.last, r.turn % 3].join()
        if (seen.has(id) || completed(r.signed) === 6) continue
        seen.add(id)
        let better = false
        for (const link of seats)
          for (const seal of seats) {
            const v = exchange(r, hard, link, seal)
            for (const i of seats) {
              if (
                (v.next.signed[i] & r.signed[i]) !== r.signed[i] ||
                v.next.signed[i] & v.next.waiting[i]
              )
                throw Error('invalid signature revoked or duplicated')
            }
            if (v.ink) better = true
            q.push(v.next)
          }
        assert.ok(better, id)
      }
      assert.ok(seen.size > 120)
    }
  }
})
test('the newsroom cannot read revised orders and commits to a new objection only after the last exchange', () => {
  const s = openFile(m, 0, true)
  perform(s, m, { lead: 0 })
  const next = new Set()
  for (const link of seats)
    for (const seal of seats) {
      orders(s, m, { link, seal })
      const current = structuredClone(s.ops.ruling)
      const copy = structuredClone(s)
      assert.ok(beginField(copy, m))
      while (copy.ops.live) {
        assert.equal(copy.ops.ruling.chair, 0)
        assert.deepEqual(copy.ops.ruling, current)
        step(copy)
      }
      next.add(copy.ops.ruling.chair)
      assert.equal(copy.ops.ruling.last, 0)
      assert.ok(objections(copy.ops.ruling, true).includes(0))
    }
  assert.ok(next.size > 1)
  perform(s, m, { link: 0, seal: 1 })
  assert.equal(s.ops.ruling.denied, 1)
  assert.deepEqual(s.ops.ruling.signed, [1, 3, 4])
  while (s.ops.phase !== 3) {
    let plan
    for (const link of seats)
      for (const seal of seats) if (exchange(s.ops.ruling, true, link, seal).ink) plan = { link, seal }
    perform(s, m, plan)
    assert.ok(s.ops.ruling.turn <= 6)
  }
  perform(s, m, { verdict: 'name' })
  assert.equal(s.end, 'won')
  assert.ok(report(s, 0).total < 1000)
})
test('the three front pages, room labels and closing cards also accept direct map input', () => {
  const s = openFile(m)
  let picked
  function tap(pt, k, v) {
    assert.ok(
      m.tap(s, pt, {
        choose: (...pair) => {
          picked = pair
        },
      }),
    )
    assert.deepEqual(picked, [k, v])
    assert.ok(selectOrder(s, m, k, v))
  }
  for (const i of seats) tap(papers[i], 'lead', i)
  perform(s, m)
  for (const i of seats) {
    tap(tags[i], 'link', i)
    tap(stand[i], 'seal', i)
  }
  for (const p of solve(s.ops.ruling, false)[0]) perform(s, m, p)
  for (const i of seats) tap({ ...papers[i], y: 863 }, 'verdict', statements[i][0])
})
