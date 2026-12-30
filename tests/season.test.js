import test from 'node:test'
import assert from 'node:assert/strict'
import { record, readArchive } from '../src/archive.js'
import { historyFor, numberReport } from '../src/lineage.js'
import { pagesFor, afterword } from '../src/afterword.js'
import { caseFile } from '../src/cases.js'
import { selectOrder, beginField, fieldTape } from '../src/field.js'
import { episodes, files } from '../src/episodes.js'
import {
  folders,
  personal,
  jumps,
  extraFiles,
  reached,
  seasonTally,
  continueExpert,
} from '../src/season.js'
import { openFile, perform } from './fieldkit.js'
const oldReports = () => ({
  city: { clears: 1, best: 1000, logs: [{ key: 'service-van', file: '档案 04', evidence: {} }] },
  railX: { clears: 1, best: 1000, logs: [{ key: 'window-front', file: '档案 01', evidence: {} }] },
  tide: {
    clears: 1,
    best: 1000,
    logs: [{ key: 'exhibit-copyHub', file: '档案 01', evidence: { wideShot: '✓' } }],
  },
  summit: {
    clears: 1,
    best: 1000,
    logs: [{ key: '1-trail', file: '档案 01', evidence: { trail: '✓' } }],
  },
})
const sample = (mode, facts = {}, serial = 1) => ({
  clears: 1,
  best: 1000,
  logs: [{ imprint: { mode, number: folders.indexOf(mode) + 1, edition: 0, serial, ...facts } }],
})
function previous() {
  const records = oldReports()
  for (const key of folders.slice(4, 11)) records[key] = sample(key)
  return records
}
const hearing = files.hearing
function trial(context, verdict) {
  const s = openFile(hearing, 0, false, context)
  for (const row of [
    { lead: 0 },
    { link: 0, seal: 0 },
    { link: 1, seal: 1 },
    { link: 2, seal: 0 },
    { link: 2, seal: 2 },
    { verdict },
  ]) {
    perform(s, hearing, row)
  }
  assert.equal(s.exit, verdict)
  assert.equal(hearing.report(s, 0).total, 1000)
  return s
}
test('season index covers exactly the playable campaign, records both difficulties once and never counts drills', () => {
  assert.deepEqual(
    folders.slice(4),
    episodes.map((m) => m.key),
  )
  assert.equal(new Set(folders).size, 12)
  assert.equal(extraFiles.length, 6)
  assert.deepEqual(seasonTally({}), { closed: 0, medal: 0, next: 'city', heads: 0 })
  const records = {
    ...oldReports(),
    cityX: { ...sample('city'), challenge: { score: 1000 } },
    classic: { clears: 10 },
    hearing: { ...sample('hearing'), routes: { 'west-voice': {}, 'both-name': {} } },
    hearingX: { ...sample('hearing'), routes: { 'east-voice': {}, 'east-blank': {} } },
  }
  assert.deepEqual(seasonTally(records), { closed: 5, medal: 1, next: 'oriole', heads: 3 })
  assert.match(jumps(records, true), /集齐前十一份/)
  assert.equal(jumps(records, true).match(/class="lit"/g).length, 3)
  assert.doesNotMatch(jumps({}, false), /第八页|尾声/)
})
test('continue from home retains the last completed campaign difficulty across both sets of reports', () => {
  const records = oldReports()
  assert.equal(continueExpert(records), false)
  records.foundryX = sample('foundry', { expert: true }, 1)
  assert.equal(continueExpert(records), true)
  records.classic = { clears: 2, logs: [{ file: '档案 01' }] }
  assert.equal(continueExpert(records), true)
  records.tide = sample('tide', { expert: false }, 2)
  assert.equal(continueExpert(records), false)
  records.tideX = sample('tide', { expert: true }, 3)
  assert.equal(continueExpert(records), true)
})
test('pre-imprint rotating files carry the original line, ticket, printed picture and receipt into a later case', () => {
  const records = oldReports()
  const before = structuredClone(records)
  const past = historyFor(records, 5)
  assert.equal(past.city.entry, 'service')
  assert.equal(past.city.edition, 3)
  assert.equal(past.rail.expert, true)
  assert.ok(past.rail.relay)
  assert.ok(past.tide.full && past.tide.two && past.summit.receipt)
  assert.equal(past.summit.margin, false)
  const earlier = {
    oriole: {
      clears: 1,
      logs: [
        {
          file: '档案 02',
          key: 'clock-bridge',
          recording: {
            ops: { initialRead: true, reported: false, split: true, plate: 1, pair: 'clock-bridge' },
          },
        },
      ],
    },
  }
  const recollection = historyFor(earlier, 6)
  assert.equal(recollection.oriole.split, true)
  assert.equal(recollection.oriole.stamp, 1)
  assert.equal(recollection.oriole.seen, true)
  assert.equal(recollection.oriole.nod, false)
  assert.match(files.foundry.leadIn(openFile(files.foundry, 0, false, recollection)), /钟楼/)
  assert.deepEqual(historyFor(records, 1), {})
  assert.deepEqual(records, before)
  records.cityX = sample('city', { entry: 'hotel', edition: 1 }, 6)
  assert.equal(historyFor(records, 5).city.entry, 'hotel')
  assert.equal(past.city.entry, 'service')
})
test('personnel never reveal testimony from a future case or the opposing choice on an older file', () => {
  for (let id = 0; id < 13; id++) assert.equal(personal(id, {}), '')
  const records = { oriole: sample('oriole'), hearing: sample('hearing', { exit: 'voice' }) }
  assert.ok(reached(records, 'oriole'))
  assert.match(personal(1, records), /存根/)
  assert.doesNotMatch(personal(1, records), /栀子|报纸/)
  assert.match(personal(3, records), /代笔人/)
  assert.doesNotMatch(personal(3, records), /我爸|答了整夜/)
  records.foundryX = sample('foundry', { keeper: 'solo' }, 5)
  assert.match(personal(1, records), /栀子/)
  records.foundry = sample('foundry', { keeper: 'both' }, 7)
  assert.doesNotMatch(personal(1, records), /栀子/)
  assert.match(personal(1, records), /章留在纸上/)
})
test('three equal-score choices persist as different albums, including the original first case wording', () => {
  const records = previous()
  for (const [i, exit] of ['voice', 'name', 'blank'].entries()) {
    const ctx = historyFor(records, 12)
    const s = trial(ctx, exit)
    const card = record(s, records.hearing || {}, hearing.report(s, 0), '00:38')
    numberReport(records, card)
    records.hearing = card
    const tape = JSON.parse(JSON.stringify(card.logs[0].recording))
    const pages = pagesFor(tape)
    assert.equal(pages.length, 8)
    assert.equal(pages[0][0], i)
    assert.equal(pages.at(-1)[0], 9)
    assert.match(pages.at(-1)[3], /开放采访，另行约时/)
    assert.match(pages.at(-1)[3], /检修通道/)
    ctx.city.entry = 'hotel'
    assert.deepEqual(pagesFor(tape), pages)
    delete tape.exit
    assert.deepEqual(pagesFor(tape), pages)
    assert.match(afterword(tape, 7, 0, true).content, /回到档案/)
    assert.doesNotMatch(afterword(tape, 7, 0, true).content, /主菜单|回到结案/)
    assert.match(jumps(records, false), /尾声第八页/)
    assert.match(readArchive({ hearing: card }), /尾声 · 天亮以后/)
  }
  assert.deepEqual(seasonTally(records), { closed: 12, heads: 3, next: undefined, medal: 1 })
})
test('no skipped file can expose the final reveal. Two unhurried claps light the window without rewriting the replay', () => {
  const s = trial({}, 'voice')
  const tape = fieldTape(s),
    old = structuredClone(tape)
  assert.match(afterword(tape, 3, 0).content, /dim/)
  assert.match(afterword(tape, 3, 1).content, /再拍一下/)
  assert.doesNotMatch(afterword(tape, 3, 1).content, /母亲/)
  assert.doesNotMatch(afterword(tape, 3, 2).content, /dim|再拍一下/)
  assert.match(afterword(tape, 3, 2).content, /母亲/)
  assert.deepEqual(tape, old)
  const context = historyFor(previous(), 12)
  for (const k of Object.keys(context)) {
    tape.ops.context = structuredClone(context)
    delete tape.ops.context[k]
    assert.equal(pagesFor(tape).length, 7)
  }
  tape.ops.context = context
  for (let i = 0; i < 12; i++) {
    context.city.edition = i
    const proof = caseFile(context.city).proof.voice
    assert.ok(pagesFor(tape)[7][3].includes(proof.options[proof.answer]))
  }
  assert.equal(pagesFor(s).length, 7)
})
test('unpublished orders cannot change during a committed exchange or after a verdict', () => {
  const s = openFile(hearing)
  assert.ok(selectOrder(s, hearing, 'lead', 1))
  assert.ok(beginField(s, hearing))
  const before = structuredClone(s)
  assert.equal(selectOrder(s, hearing, 'lead', 2), false)
  assert.deepEqual(s, before)
  const end = trial({}, 'blank')
  assert.equal(selectOrder(end, hearing, 'verdict', 'voice'), false)
  assert.equal(end.exit, 'blank')
})
