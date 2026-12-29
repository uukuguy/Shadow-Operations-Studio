// Full UI playthrough on a fresh offline bundle with an isolated origin.
// All movement, evidence, timetables and save slots go through game controls.
import { bundle } from './bundle.mjs'
import assert from 'node:assert/strict'
const touch = process.argv.includes('--touch'),
  portrait = process.argv.includes('--portrait')
const hard = process.argv.includes('--hard')
const viewport = touch
  ? portrait
    ? { width: 390, height: 844 }
    : { width: 844, height: 390 }
  : { width: 1440, height: 900 }
const prefix = 'playtest/tide' + viewport.width + (hard ? 'x-' : '-')
const { open, p, press, errors, requests, url, close } = await bundle(viewport, touch)
try {
  const start = new Date('2026-08-15T00:00:00Z')
  await p.clock.install({ time: start })
  await p.clock.pauseAt(new Date(+start + 650))
  await open()
  const tick = async (ms) => {
    while (ms > 0) {
      const dt = Math.min(148, ms)
      await p.clock.fastForward(dt)
      ms -= dt
    }
  }
  const id = (k) => press('#' + k),
    act = (k) => press('[data-do="' + k + '"]')
  const shot = async (k) => {
    if (process.env.FAST === '1') return
    await p.screenshot({ path: prefix + k + '.png' })
  }
  const title = async (name) => {
    const value = await p.locator('#panel h2').innerText()
    console.log(name, await p.locator('#timer').innerText())
    assert.ok(value.includes(name), value + ' instead of ' + name)
  }
  async function sync() {
    const t = await p.locator('#timer').innerText()
    await id('syncOpen')
    await act('autoTime')
    assert.match(await p.locator('#syncGrade').innerText(), /达成目标/)
    assert.equal(await p.locator('#timer').innerText(), t)
  }
  const launch = async () => {
    await act('deploy')
    await tick(250)
  }
  const skills = async () => {
    for (const i of [0, 1]) if (await p.locator('#skill' + i).isEnabled()) await id('skill' + i)
  }
  await id(hard ? 'home-challenge' : 'home-choose')
  await tick(150)
  await shot('choose')
  await id('start-tide')
  await title('潮声里的照片')
  await shot('intro')
  await launch()
  assert.equal(await p.locator('#timer').innerText(), hard ? '02:35' : '04:05')
  await shot('map')
  if (touch && !portrait) await p.touchscreen.tap(55, 180)
  else await id('routeInfo')
  await p.locator('#tideSeek').fill('14')
  assert.match(await p.locator('#pierClock').innerText(), /东西通桥/)
  await act('book')
  await p.locator('#tideSeek').fill('14')
  assert.match(await p.locator('#pierClock').innerText(), /南北通桥/)
  await act('via1deck')
  assert.equal(await p.locator('[data-do=via1deck]').getAttribute('aria-pressed'), 'true')
  await shot('berth')
  await press('#pier + .row button[data-do=close]')
  await id('routeInfo')
  assert.equal(await p.locator('[data-do=via1auto]').getAttribute('aria-pressed'), 'true')
  await act('dispatch')
  await id('mark-towerLog')
  await id('mark-shipLog')
  assert.ok(await p.locator('#predict.caution').isVisible())
  assert.match(await p.locator('#announcement').innerText(), /有风险/)
  await sync()
  await p.locator('#depart1').fill('3.5')
  assert.match(await p.locator('#sync1 output').innerText(), /3.5s/)
  await act('more1')
  assert.match(await p.locator('#sync1 output').innerText(), /4.0s/)
  await act('noDelay')
  await press('#panel .close')
  assert.equal(await p.locator('#delay').innerText(), '延迟 0s')
  await skills()
  await sync()
  await shot('timing')
  await act('applyTime')
  await id('predict')
  await tick(840)
  await id('pinPlan')
  await id('delay')
  await id('compare')
  assert.match(await p.locator('#panel').innerText(), /相差/)
  await shot('compare')
  await act('pickA')
  await id('execute')
  await tick(11500)
  await title('海峡灯语')
  await launch()
  await id('mark-westBeam')
  await id('mark-eastBeam')
  await id('agent0')
  await id('mark-wideShot')
  await tick(250)
  await shot('turn')
  await id('execute')
  await tick(3820)
  await shot('cross')
  // Round trip a save made while the two passengers are already on board.
  await id('pause')
  const at = await p.locator('#timer').innerText()
  await id('settings')
  await act('save')
  await id('execute')
  await tick(2100)
  await id('settings')
  await act('load')
  assert.equal(await p.locator('#timer').innerText(), at)
  await id('execute')
  await tick(10720)
  await shot('light')
  await tick(3400)
  await title('一线平潮')
  await launch()
  await id('mark-cameraDeck')
  await id('mark-gaugeSouth')
  await skills()
  await sync()
  await act('applyTime')
  await id('execute')
  await tick(7600)
  await shot('camera')
  await tick(hard ? 33500 : 11700)
  await title('还原原始画幅')
  await shot('negative')
  if (touch) {
    for (let i = 0; i < 3; i++) await act('left')
    for (let i = 0; i < 2; i++) await act('down')
  } else {
    const box = await p.locator('#printWell').boundingBox()
    await p.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3)
    await p.mouse.down()
    await p.mouse.move(box.x + box.width * 0.51, box.y + box.height * 0.39, { steps: 4 })
    await p.mouse.up()
  }
  assert.match(await p.locator('.printStatus').innerText(), /已复原/)
  await act('buoy')
  await shot('proof')
  await act('home')
  await id('home-resume')
  await title('还原原始画幅')
  assert.equal(await p.locator('[data-do=buoy]').getAttribute('aria-pressed'), 'true')
  await act('confirm')
  await title('两份冲印')
  await launch()
  await id('mark-copyWest')
  await skills()
  await sync()
  await act('applyTime')
  await id('execute')
  await tick(20200)
  await title('同一刻的潮声')
  await launch()
  await id('mark-sendBoat')
  await id('mark-signFox')
  await skills()
  await sync()
  await shot('final-plan')
  await act('applyTime')
  await id('execute')
  await tick(13900)
  await title('行动完成')
  await shot('complete')
  assert.equal(await p.locator('.big').innerText(), 'S')
  assert.match(await p.locator('.debrief').innerText(), /1000 \/ 1000/)
  await act('home')
  await id('home-archive')
  assert.match(await p.locator('.report').innerText(), /同一片海/)
  assert.match(await p.locator('.routeTable').innerText(), /1 \/ 6/)
  await press('.routeTable summary')
  assert.equal(await p.locator('.routeTable td').count(), 6)
  await shot('archive')
  await press('[data-cmd=photo6]')
  assert.match(await p.locator('.photoView').innerText(), /浮标/)
  await press('.return')
  await id('home-agents')
  await press('.fileNav button:last-child')
  assert.match(await p.locator('.file section').innerText(), /沈澜/)
  await press('.return')
  await id(hard ? 'home-challenge' : 'home-choose')
  await id('start-tide')
  assert.match(await p.locator('.cueLine').innerText(), /档案 02/)
  assert.deepEqual(requests, [url])
  assert.deepEqual(errors, [])
  console.log(
    'PASS: all five scenes, bridge schedule, A/B, auto timing, mid-ride save, optical proof, S grade, archive, second run.',
    viewport,
  )
} catch (e) {
  console.log('Errors', errors)
  console.log(
    await p
      .locator('#panel')
      .innerText()
      .catch(() => ''),
  )
  await p.screenshot({ path: prefix + 'failed.png' })
  throw e
} finally {
  await close()
}
