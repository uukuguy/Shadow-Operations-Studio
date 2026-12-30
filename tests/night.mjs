import { bundle } from './bundle.mjs'
import { waitForScene } from './scene.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const touch = process.argv.includes('--touch')
const hard = process.argv.includes('--hard')
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const { open, p, press, errors, requests, close } = await bundle(viewport, touch)
const dir = 'playtest/night/' + viewport.width + (hard ? 'x' : '') + '-'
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
  await mkdir('playtest/night', { recursive: true })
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
  await press('#start-aperture')
  await deploy('aperture')
  await pick('screen', 1)
  await pick('shutter', 0)
  await checkSize()
  await shot('lenses')
  await op('plan')
  await p.clock.fastForward(123)
  await dlg('mark')
  await pick('screen', 2)
  await op('plan')
  await dlg('recall')
  await stop(1)
  await resume()
  await pick('screen', hard ? 1 : 3)
  await pick('shutter', hard ? 2 : 1)
  await stop(2)
  await pick('screen', hard ? 4 : 2)
  await pick('shutter', hard ? 1 : 2)
  await stop(3)
  await shot('proof')
  await choose('verdict', '顾南桥出镜')
  await stop(3)
  await perfect()
  await dlg('next')
  await deploy('ferry')
  await pick('rider', 3)
  await pick('ticket', 2)
  await checkSize()
  await shot('boat')
  await stop(1)
  await resume()
  for (const [a, b, j] of [
    [1, 0, 2],
    [2, 3, 3],
    [0, 1, 4],
  ]) {
    await pick('rider', a)
    await pick('ticket', b)
    await stop(j)
  }
  await press('#foCustom .foTicket')
  await idle()
  await shot('proof-at-shutter')
  await dlg('close')
  await choose('promise', '本人出席')
  await stop(4)
  await perfect()
  await dlg('next')
  await deploy('rehearsal')
  const sheet = [
    [0, 3, 3, 0, 0],
    [3, 2, 2, 2, 3],
    [1, 1, 0, 1, 1],
  ]
  for (let id = 0; id < 3; id++) {
    assert.match(await label('#foTask, .foTask'), /至少到一次/)
    const row = sheet[id]
    for (let j = 0; j < (hard ? 5 : 4); j++) await pick('beat' + j, row[j])
    await checkSize()
    if (id === 2) {
      await pick('edit', 0)
      await pick('beat1', 1)
      if (touch) {
        await op('menu')
        await dlg('undoPlan')
      } else await op('undo')
      await pick('edit', 2)
      await resume()
      await shot('three-takes')
    }
    await stop(id + 1)
  }
  await choose('offer', '向全场公开')
  await stop(3)
  await perfect()
  await shot('complete')
  await dlg('home')
  await press('#home-archive')
  const logs = p.locator('#archiveList option')
  const names = await logs.allTextContents()
  for (const key of ['借我一双眼', '第三张船票', '无名席位']) {
    const index = names.findIndex((x) => x.includes(key))
    assert.ok(index >= 0)
    await p.selectOption('#archiveList', { index })
    await press('[data-cmd=archiveReplay]')
    await dlg('filmStart')
    await p.clock.fastForward(200)
    await dlg('archive')
    assert.match(await label('#pages'), new RegExp(key))
  }
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  console.log(
    'Offline max scores across 07–09, A/B, saved tracks, archive replay, phone and desktop pause checks',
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
