// Public inputs only. Walk through the actual stand-alone game with its
// network disconnected and an ordinary local save origin. No test hooks.
import { bundle } from './bundle.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const touch = process.argv.includes('--touch')
const portrait = process.argv.includes('--portrait')
const viewport = touch
  ? portrait
    ? { width: 390, height: 844 }
    : { width: 844, height: 390 }
  : { width: 1440, height: 900 }
const { open, p, press, errors, requests, close, url } = await bundle(viewport, touch)
const dir = 'playtest/summit/'
const id = (k) => press('#' + k)
const act = (k) => press('#panel [data-do="' + k + '"]')
const label = (k) => p.locator(k).innerText()
const key = (k) => p.keyboard.press(k)
const done = () => press('#panel .pressActions [data-do="close"]')
const tick = async (ms) => {
  while (ms > 0) {
    const d = Math.min(ms, 159)
    await p.clock.fastForward(d)
    ms -= d
  }
}
const snap = async (k, force = false) => {
  if (force || process.env.FAST !== '1')
    await p.screenshot({ path: dir + viewport.width + '-' + k + '.jpg', quality: 91 })
  console.log(
    viewport.width,
    k,
    await label('#timer'),
    await p.locator('#panel[open] h2').allTextContents(),
  )
}
const review = async () => {
  await p.locator('#filmView').waitFor()
  const slider = p.locator('#frameSlider')
  const count = +(await slider.getAttribute('max'))
  assert.ok(count > 22)
  const last = Math.round(count * 0.78)
  await slider.fill(String(last))
  assert.equal(await label('#filmToggle'), '播放')
  const stamp = await label('#filmAt')
  await id('filmToggle')
  await tick(550)
  assert.notEqual(await label('#filmAt'), stamp)
}
const journal = async () => {
  await press('#panel .judgeHistory summary')
  const a = await label('#panel .judgeHistory')
  assert.match(a, /目击/)
  assert.match(a, /8\.1s/)
  assert.equal(await p.locator('#panel .judgeHistory tbody .chosen').count(), touch ? 1 : 2)
}
try {
  await mkdir(dir, { recursive: true })
  p.setDefaultTimeout(12000)
  p.setDefaultNavigationTimeout(40000)
  const time = new Date('2026-10-01T00:00:00Z')
  await p.clock.install({ time })
  await p.clock.pauseAt(new Date(+time + 1000))
  await open()
  if (!touch) {
    // This regression follows the original, continuous-timing route.
    // The same scene with no live inputs is covered by tests/turns.mjs.
    await id('home-prefs')
    await press('[data-pref=autoPause]')
    assert.equal(await p.locator('[data-pref=autoPause]').isChecked(), false)
    await press('#base .return')
  }
  await id('home-choose')
  await id('start-summit')
  assert.match(await label('#panel h2'), /请君入镜/)
  await act('help')
  assert.match(await label('#panel'), /回看/)
  await act('back')
  if (touch) {
    await act('guided')
    await tick(8600)
    assert.match(await label('#panel h2'), /玻璃廊桥/)
    await snap('choice')
    await act('post')
    await tick(4800)
    assert.equal(await label('#followLens b'), '全景')
    await id('mindSwitch')
    await tick(90)
    assert.match(await label('#mindRead'), /谨慎/)
    await id('mindSwitch')
    await tick(10700)
    await snap('offer')
    await tick(6000)
    await review()
    await snap('review')
    await act('guest0')
  } else {
    await act('deploy')
    await tick(370)
    await key('d')
    await id('skill1')
    await id('mark-proofCn')
    await id('mark-proofEn')
    await key('b')
    await id('skill0')
    await key('b')
    const reasons = await p.locator('.planWhy').allTextContents()
    assert.match(reasons[0], /休息厅/)
    assert.match(reasons[1], /廊桥/)
    await snap('comparison')
    await act('pickA')
    await id('listen0')
    await id('execute')
    await tick(10000)
    await id('skill2')
    await tick(3850)
    await key('j')
    await tick(8950)
    await id('skill0')
    await tick(3800)
    assert.match(await label('#mindRead'), /改问路线/)
    await snap('retraction')
    await key('j')
    await tick(6400)
    await id('pause')
    await id('kitOpen')
    await journal()
    await act('cam2')
    await act('pressCam')
    await id('execute')
    await tick(18500)
    await id('followLens')
    await tick(6400)
    assert.match(await label('#mindRead'), /正在递页/)
    await snap('second')
    await tick(4140)
    await id('traceDesk')
    await tick(16000)
    await id('pause')
    await key('s')
    await id('identify')
    assert.equal(await p.locator('.proofTabs button').count(), 3)
    await act('record0')
    await review()
    await act('record1')
    await review()
    await act('record2')
    assert.match(await label('.receiptCopy'), /退回/)
    await snap('receipt')
    await done()
    await key('l')
    await tick(180)
    await id('identify')
    assert.equal(await p.locator('.proofTabs button').count(), 3)
    await act('guest0')
  }
  assert.match(await label('#panel h2'), /唐榆/)
  await act('edge')
  await snap('split')
  assert.equal(await p.locator('[data-do="file"]').isDisabled(), true)
  for (let i = 0; i < 3; i++) await id('nudgeR')
  assert.match(await label('#tearWords'), /七路电车/)
  await snap('matched')
  await act('file')
  assert.match(await label('#panel'), /已合缝/)
  await act('approve')
  await tick(12800)
  await snap('finish')
  assert.equal(await label('.debrief .big'), 'S')
  assert.match(await label('.debrief'), /1000 \/ 1000/)
  assert.match(await label('.debrief'), /七路车/)
  assert.match(await label('.debrief'), touch ? /请君入镜/ : /顺藤摸瓜/)
  await journal()
  await act('replay')
  assert.ok(await p.locator('#reviewOnly').isVisible())
  await id('filmNext')
  assert.equal(await label('#filmToggle'), '播放')
  await id('filmSpeed')
  assert.equal(await label('#filmSpeed'), '0.5×')
  await act('returnTo')
  assert.equal(await label('.debrief .big'), 'S')
  await act('home')
  await id('home-archive')
  assert.match(await label('#base'), /1 \/ 20/)
  assert.match(await label('#base'), /唐榆/)
  assert.match(await label('#base'), /七路电车/)
  assert.match(await label('#base'), /他为什么这样选/)
  if (!touch) {
    await open()
    await id('home-archive')
  }
  await press('[data-cmd=archiveReplay]')
  await p.locator('#reviewOnly').waitFor({ timeout: 20000 })
  await review()
  await act('returnTo')
  assert.ok(await p.locator('#archiveList').isVisible())
  assert.deepEqual(errors, [])
  assert.deepEqual(
    requests.filter((u) => u.startsWith('http')),
    touch ? [url] : [url, url],
  )
  console.log('PASS: summit, evidence, identification, S, journal and archive', viewport)
} catch (e) {
  await snap('ERROR', true).catch(() => {})
  console.error(errors)
  throw e
} finally {
  await close()
}
