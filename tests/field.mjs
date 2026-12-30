import { bundle } from './bundle.mjs'
import { waitForScene } from './scene.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const touch = process.argv.includes('--touch')
const hard = process.argv.includes('--hard')
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const { open, p, press, errors, requests, close } = await bundle(viewport, touch)
const dir = 'playtest/field/' + viewport.width + (hard ? 'x' : '') + '-'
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
  await mkdir('playtest/field', { recursive: true })
  const time = new Date('2026-10-01T00:00:00Z')
  await p.clock.install({ time })
  await p.clock.pauseAt(new Date(+time + 1000))
  p.setDefaultTimeout(30000)
  await open()
  await press(hard ? '#home-challenge' : '#home-choose')
  await press('#start-oriole')
  await waitForScene(p)
  await checkSize()
  await shot('intro')
  await dlg('deploy')
  await op('speed')
  await idle()
  await checkSize()
  await op('plan')
  await p.clock.fastForward(99)
  await dlg('mark')
  await choose('badge', '隐蔽')
  await op('plan')
  await dlg('recall')
  await shot('scene')
  await op('advance')
  await press(
    '#fieldDialog .foStop:first-of-type[data-op^="stop-"],#fieldDialog [data-op="stop-' +
      (hard ? 40 : 41) +
      '"]',
  )
  await stop(0, null)
  assert.equal(await tick(), hard ? 40 : 41)
  await choose('badge', '售报窗')
  await op('menu')
  await dlg('save')
  await op('menu')
  await dlg('home')
  await press('#home-resume')
  await waitForScene(p)
  await idle()
  await stop(1)
  await shot('turn')
  const strip = p.locator('#foCustom .sightStrip')
  const selected = await strip.locator('.cut').first().getAttribute('data-seek')
  await strip.locator('.cut').first()[touch ? 'tap' : 'click']()
  assert.equal(await p.locator('#foSeeker').inputValue(), selected)
  await shot('cuts')
  await dlg('close')
  await op('review')
  await checkSize()
  await dlg('filmStart')
  await p.clock.fastForward(512)
  await dlg('filmNext')
  await dlg('close')
  await choose('return', '展开巡展板')
  await stop(2)
  await checkSize()
  await choose('paper', '钟楼')
  await choose('tail', '天桥')
  await stop(3)
  await checkSize()
  await shot('paper')
  await choose('answer', '只看清示警')
  await choose('proof', '白圆环')
  await stop(3)
  assert.match(await label('#fieldDialog'), /1000 \/ 1000/)
  await shot('complete')
  await checkSize()
  await dlg('review')
  await dlg('report')
  await dlg('next')
  await p.locator('#fieldDialog[data-mode="foundry"][open]').waitFor()
  assert.match(await label('#fieldDialog'), /钟楼的校样和天桥的存根/)
  await dlg('deploy')
  await op('speed')
  await idle()
  await stop(1)
  await checkSize()
  await choose('rotA', hard ? '逆转' : '顺转')
  await stop(2)
  await op('menu')
  await dlg('save')
  await op('menu')
  await dlg('home')
  await press('#home-resume')
  await idle()
  await choose('rotB', hard ? '逆转' : '顺转')
  await stop(3)
  await choose('mask', '右下')
  await shot('private')
  await stop(4)
  await choose('divide', '左上')
  await checkSize()
  await shot('halves')
  await stop(4)
  assert.match(await label('#fieldDialog'), /1000 \/ 1000/)
  await dlg('review')
  await dlg('filmStart')
  await p.clock.fastForward(300)
  await dlg('filmNext')
  await dlg('report')
  await dlg('home')
  await press('#home-archive')
  const index = await p
    .locator('#archiveList option')
    .evaluateAll((list) => list.findIndex((x) => x.textContent.includes('黄雀在后')))
  assert.ok(index >= 0)
  await p.selectOption('#archiveList', { index })
  await press('[data-cmd=archiveReplay]')
  await dlg('filmStart')
  await p.clock.fastForward(151)
  await dlg('archive')
  assert.match(await label('#pages'), /黄雀在后/)
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  console.log(
    'Offline, three-minute pauses, forecast, A/B, landmark, save, continuity, archive, 05 + 06 at 1000/1000',
    viewport,
    hard,
  )
} catch (e) {
  console.log(errors)
  await p.screenshot({ path: dir + 'fault.jpg' })
  throw e
} finally {
  await close()
}
