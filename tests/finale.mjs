import { bundle } from './bundle.mjs'
import { waitForScene } from './scene.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const touch = process.argv.includes('--touch')
const hard = process.argv.includes('--hard')
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const { open, p, press, errors, requests, close } = await bundle(viewport, touch)
const dir = 'playtest/finale/' + viewport.width + (hard ? 'x' : '') + '-'
const op = (key) => press('#fieldOps [data-op="' + key + '"]')
const dlg = (key) => press('#fieldDialog [data-op="' + key + '"]')
const tick = () => p.locator('#foTime').getAttribute('data-tick').then(Number)
const label = (k) => p.locator(k).innerText()
const shot = async (name) => {
  if (!process.env.FAST) await p.screenshot({ path: dir + name + '.jpg', quality: 94 })
}
const choose = (row, label) =>
  p
    .locator('[data-row="' + row + '"] button')
    .filter({ hasText: label })
    [touch ? 'tap' : 'click']()
const idle = async () => {
  const saved = await tick()
  await p.clock.fastForward(180000)
  assert.equal(await tick(), saved, 'time ran while thinking')
}
const stop = async (phase, option = 'go') => {
  if (option) await op(option)
  for (let i = 0; i < 245; i++) {
    await p.clock.fastForward(158)
    if ((await p.locator('#fieldOps').getAttribute('data-running')) === '0') break
  }
  assert.equal(await p.locator('#fieldOps').getAttribute('data-running'), '0')
  assert.equal(await p.locator('#fieldOps').getAttribute('data-phase'), '' + phase)
  await idle()
}
async function checkSize() {
  for (const view of [
    ...(touch
      ? [
          { width: 320, height: 568 },
          { width: 480, height: 320 },
          { width: 844, height: 390 },
        ]
      : [{ width: 1280, height: 720 }]),
    viewport,
  ]) {
    await p.setViewportSize(view)
    await p.clock.fastForward(182)
    const overflow = await p.evaluate(() =>
      [...document.querySelectorAll('#foForm,#fieldDialog[open],.foTop,.foScroll,.foBottom,.foExecute')]
        .filter((el) => el.scrollWidth > el.clientWidth + 2)
        .map((el) => el.tagName + ':' + el.className + ' ' + el.scrollWidth + '/' + el.clientWidth),
    )
    assert.deepEqual(overflow, [], 'overflow ' + view.width + ' ' + overflow)
  }
}
try {
  await mkdir('playtest/finale', { recursive: true })
  const clock = new Date('2026-10-01T00:00:00Z')
  await p.clock.install({ time: clock })
  await p.clock.pauseAt(new Date(+clock + 1000))
  p.setDefaultTimeout(25000)
  await open()
  const pick = async (k, i) => {
    const btn = p.locator('[data-row="' + k + '"] button').nth(i)
    await btn[touch ? 'tap' : 'click']()
    assert.equal(await btn.getAttribute('aria-pressed'), 'true', k + ' / ' + i)
  }
  const deploy = async (mode) => {
    await p.locator('#fieldDialog[open][data-mode="' + mode + '"]').waitFor()
    await checkSize()
    await shot(mode + '-intro')
    await dlg('deploy')
    await op('speed')
    await idle()
  }
  const resume = async () => {
    const before = await tick()
    await op('menu')
    await dlg('save')
    await op('menu')
    await dlg('home')
    await press('#home-resume')
    await waitForScene(p)
    await idle()
    assert.equal(await tick(), before)
  }
  const review = async () => {
    await dlg('review')
    await dlg('filmStart')
    await p.clock.fastForward(292)
    await dlg('filmNext')
    await dlg('report')
  }
  const perfect = async () => {
    await p.locator('#fieldDialog[open]').waitFor()
    assert.match(await label('#fieldDialog'), /1000 \/ 1000/)
    await checkSize()
    await review()
  }
  await press(hard ? '#home-challenge' : '#home-choose')
  await press('#start-letters')
  await deploy('letters')
  await checkSize()
  await shot('garden')
  await pick('card', 2)
  await op('agent2')
  await idle()
  await op('center')
  await pick('card', 0)
  await op('plan')
  await p.clock.fastForward(290)
  await press('#fieldDialog .primary[data-op="close"]')
  for (const [card, direction, wait, phase] of [
    [0, hard ? 2 : 0, 0, 0],
    [2, hard ? 0 : 2, 1, 1],
    [0, 0, 1, 1],
    [1, 2, 0, 2],
    [0, 2, 0, 3],
  ]) {
    await pick('card', card)
    await pick('step', direction)
    await pick('wait', wait)
    await stop(phase)
    if (phase === 2) await resume()
  }
  await shot('receipts')
  await press('#foCustom [data-seek]:first-child')
  await press('#fieldDialog .primary[data-op="close"]')
  await choose('sign', '师徒同签')
  await stop(3)
  await perfect()
  await dlg('next')
  await deploy('beacon')
  await checkSize()
  await shot('seaboard')
  const currents = hard
    ? [
        [0, 2, 1],
        [0, 1, 1],
        [1, 0, 1],
        [2, 0, 1],
        [1, 0, 3],
      ]
    : [
        [0, 2, 1],
        [2, 1, 1],
        [1, 0, 1],
        [2, 0, 3],
      ]
  for (const [n, [west, east, phase]] of currents.entries()) {
    await pick('west', west)
    await pick('east', east)
    if (n === 0) {
      await op('plan')
      await p.clock.fastForward(1239)
      await press('#fieldDialog .primary[data-op="close"]')
      await idle()
    }
    if (n === currents.length - 1) await shot('double')
    await stop(phase)
    if (n === 0) await resume()
  }
  await pick('face0', 1)
  await pick('film', 1)
  await checkSize()
  await shot('negative')
  await stop(4)
  await shot('two-exposures')
  await choose('sign', '沈澜交日志')
  await stop(4)
  await perfect()
  await dlg('next')
  await p.locator('#fieldDialog[open][data-mode="hearing"]').waitFor()
  assert.match(await label('#fieldDialog'), /顾南桥接受复核，许晴代他出席/)
  assert.match(await label('#fieldDialog'), /沈澜带来了值班日志/)
  await deploy('hearing')
  await checkSize()
  await shot('desk')
  await pick('lead', 0)
  await stop(1)
  await shot('objection')
  assert.match(await label('#foCustom'), /许晴/)
  assert.match(await label('#foCustom'), /沈澜/)
  for (const [link, seal, phase] of [
    [0, 0, 1],
    [1, 1, 2],
    [2, 2, 2],
    [0, 0, 3],
  ]) {
    await pick('link', link)
    await pick('seal', seal)
    assert.match(await label('#foCue'), /无退件/)
    if (link === 1) {
      await shot('paired')
      await op('plan')
      await p.clock.fastForward(1359)
      await press('#fieldDialog .primary[data-op="close"]')
      await idle()
    }
    await stop(phase)
    if (link === 1) await resume()
    if (link === 2) await checkSize()
  }
  await checkSize()
  await shot('red-pencil')
  await press('#foCustom [data-seek]:nth-child(2)')
  await press('#fieldDialog .primary[data-op="close"]')
  await pick('verdict', hard ? 2 : 0)
  await stop(3)
  await perfect()
  assert.match(await label('#fieldDialog'), hard ? /头版留白/ : /许晴执笔/)
  await shot('ending')
  await dlg('next')
  await checkSize()
  await shot('epilogue')
  const pageIndex = async (i) => {
    await dlg('leaf-' + i)
    await checkSize()
  }
  for (const i of [1, 2, 3]) await pageIndex(i)
  await shot('dusk')
  await dlg('clap')
  await idle()
  assert.equal(await p.locator('.leafArt.dim').count(), 1)
  await dlg('clap')
  assert.equal(await p.locator('.leafArt.dim').count(), 0)
  assert.match(await label('.lastLine'), /母亲/)
  await shot('light')
  for (const i of [4, 5, 6]) await pageIndex(i)
  assert.match(await label('.curtain'), /第一季/)
  await dlg('home')
  await press('#home-archive')
  const logs = p.locator('#archiveList option')
  const names = await logs.allTextContents()
  for (const key of ['第三个我', '灯灭以后', '回声之前']) {
    const index = names.findIndex((x) => x.includes(key))
    assert.ok(index >= 0)
    await p.selectOption('#archiveList', { index })
    if (key === '回声之前') {
      await press('[data-cmd=archiveEnding]')
      assert.match(await label('#fieldDialog'), hard ? /没有头条/ : /只代表我自己/)
      await dlg('archive')
    }
    await press('[data-cmd=archiveReplay]')
    await dlg('filmStart')
    await p.clock.fastForward(200)
    await dlg('archive')
    assert.match(await label('#pages'), new RegExp(key))
  }
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  console.log(
    'Offline max scores across 10–12, contacts, saved orders, archive replay, phone and desktop pause checks',
    viewport,
    hard,
  )
} catch (e) {
  console.log(errors)
  console.log((await p.locator('#fieldOps').innerText()).slice(0, 600))
  await p.screenshot({ path: dir + 'fault.jpg' })
  throw e
} finally {
  await close()
}
