// Use the exported game with the network disconnected. Give the player
// three minutes to think between decisions. Only the browser's wall clock
// changes while they read. No deadline, move, save or score is patched.
import { bundle } from './bundle.mjs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const touch = process.argv.includes('--touch')
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const rotations = [
  { width: 320, height: 568 },
  { width: 480, height: 320 },
  { width: 844, height: 390 },
  viewport,
]
const { open, p, press, url, errors, requests, close } = await bundle(viewport, touch)
const dir = 'playtest/turns/' + viewport.width + '-'
const id = (k) => press('#' + k)
const act = (k) => press('#panel [data-do="' + k + '"]')
const byCue = (k) => press('[data-cue="' + k + '"]')
const key = (k) => p.keyboard.press(k)
const label = (k) => p.locator(k).innerText()
const visible = (k) => p.locator(k).isVisible()
const tick = async () => Number(await p.locator('#timer').getAttribute('data-tick'))
const reason = () => p.locator('#game').getAttribute('data-stop')
const snap = async (name) => p.screenshot({ path: dir + name + '.png' })
const think = async () => {
  assert.ok((await visible('#execute')) || (await visible('#panel[open]')))
  const before = [await tick(), await label('#timer'), await reason()]
  await p.clock.fastForward(180000)
  assert.deepEqual(
    [await tick(), await label('#timer'), await reason()],
    before,
    'thinking changed the simulation',
  )
}
async function stop(why, at = null) {
  // Only watch the clock. No keyboard, pointer or game action until it stops.
  for (let i = 0; i < 310; i++) {
    await p.clock.fastForward(159)
    if (await visible('#panel[open], #execute')) break
  }
  const now = await tick()
  console.log(
    viewport.width,
    why,
    now,
    await label('#timer'),
    (await p.locator('#announcement:visible').allTextContents()).join(''),
  )
  if (why) {
    assert.equal(await reason(), why)
    assert.ok(await visible('#execute'))
  } else assert.ok(await visible('.debrief'))
  if (at !== null) assert.equal(now, at)
  await think()
}
async function start(mode) {
  await id('home-choose')
  await id('start-' + mode)
  if (mode !== 'classic') await act('deploy')
  await p.clock.fastForward(250)
  assert.ok(await visible('#execute'))
  assert.equal(await tick(), 0)
  await id('speed')
  assert.equal(await label('#speed'), '2×')
  await think()
}
async function home() {
  await id('settings')
  await act('home')
}
try {
  await mkdir('playtest/turns', { recursive: true })
  p.setDefaultTimeout(10000)
  const time = new Date('2026-10-01T00:00:00Z')
  await p.clock.install({ time })
  await p.clock.pauseAt(new Date(+time + 1000))
  await open()
  await start('summit')
  await id('skill1')
  await id('mark-proofCn')
  await id('mark-proofEn')
  await id('listen0')
  if (!touch) await key('d')
  if (touch) await id('advance')
  else await key('n')
  assert.ok(await p.locator('#cueEnabled').isChecked())
  assert.match(await label('[data-cue=offer]'), /22\.67/)
  assert.doesNotMatch(await label('#advancePanel'), /唐榆|接应者是/)
  assert.doesNotMatch(await label('[data-cue=choice]'), /西厅|廊桥|东厅|休息厅/)
  await think()
  await snap('plan')
  if (touch) {
    for (const screen of rotations) {
      await p.setViewportSize(screen)
      await p.clock.fastForward(130)
      const panel = p.locator('#panel')
      assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    }
    // Picking a specific moment deliberately bypasses the earlier generic stops.
    await byCue('offer')
    await stop('target', 680)
    // Resume from an ordinary save, not a fresh copy of the simulation.
    await home()
    await open()
    await id('home-resume')
    for (const screen of rotations) {
      await p.setViewportSize(screen)
      await p.clock.fastForward(180000)
      assert.equal(await tick(), 680)
      assert.equal(await reason(), 'target')
      const hidden = await p.evaluate(() => {
        const notice = document.getElementById('announcement').getBoundingClientRect()
        return Array.from(document.querySelectorAll('#game button'))
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return (
              r.width &&
              r.height &&
              !el.closest('[hidden]') &&
              getComputedStyle(el).visibility !== 'hidden' &&
              r.right > notice.left + 1 &&
              r.left < notice.right - 1 &&
              r.bottom > notice.top + 1 &&
              r.top < notice.bottom - 1
            )
          })
          .map((el) => el.id)
      })
      assert.deepEqual(hidden, [], screen.width + 'px decision notice obscures controls')
    }
    await id('speed')
  } else {
    await key('n')
    await id('execute')
    await stop('choice', 243)
    await id('skill2')
    await key('j')
    await think()
    await id('execute')
    await stop('offer', 680)
  }
  assert.match(await label('#announcement'), /亮证/)
  await snap('offer')
  await id('skill0')
  await think()
  await id('execute')
  await stop('choice')
  if (!touch) await key('j')
  await id('kitOpen')
  await act('cam2')
  await act('pressCam')
  await think()
  await id('execute')
  await stop('offer')
  await id('execute')
  await stop('depart')
  await id('traceDesk')
  await think()
  await id('execute')
  await stop('receipt')
  await snap('receipt')
  if (!touch) {
    const at = await tick()
    await key('s')
    await key('l')
    await p.clock.fastForward(350)
    assert.equal(await tick(), at)
    assert.equal(await reason(), 'receipt')
    await id('advance')
    assert.match(await label('#lastCue'), /回执/)
    await press('#advancePanel [data-do=close]')
  }
  await id('identify')
  assert.equal(await p.locator('.proofTabs button').count(), 3)
  await think()
  await act('guest0')
  assert.match(await label('#panel h2'), /唐榆/)
  await act('approve')
  await stop(null)
  assert.equal(await tick(), 2578)
  assert.equal(await label('.debrief .big'), 'S')
  assert.match(await label('.debrief'), /1000 \/ 1000/)
  assert.match(await label('.debrief'), /顺藤摸瓜/)
  await snap('finish')
  await act('home')
  if (!touch) {
    await start('rail')
    await key('n')
    await snap('rail')
    await byCue('meal')
    await stop('target', 240)
    assert.equal(await label('#timer'), '05:12')
    await id('execute')
    await stop('rest', 600)
    await home()
    await start('tide')
    await id('advance')
    await snap('tide')
    await byCue('flat')
    await stop('target', 600)
    assert.equal(await label('#timer'), '03:45')
    await home()
    await start('classic')
    await id('mark-contact')
    await key('p')
    await p.clock.fastForward(790)
    await id('executeTo')
    await stop('target')
    assert.ok((await tick()) > 0 && (await tick()) < 96)
    await home()
    await start('city')
    await id('advance')
    await act('forward1')
    await stop('target', 1)
    await key('.')
    await stop('target', 4)
    await key('n')
    await act('forward30')
    await stop('target', 34)
    assert.equal(await label('#timer'), '00:01')
    await key('n')
    await id('cueEnabled')
    await press('#advancePanel [data-do=close]')
    await id('settings')
    assert.ok(!(await p.locator('#autoPause').isChecked()))
    await id('autoPause')
    await press('#panel .primary[data-do=close]')
    await id('advance')
    assert.ok(await p.locator('#cueEnabled').isChecked())
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(
    requests.filter((u) => u.startsWith('http')),
    touch ? [url, url] : [url],
  )
  console.log('PASS: offline, decision stops, unhurried deployment and perfect score', viewport)
} catch (e) {
  await snap('error').catch(() => {})
  console.error(errors, await reason(), await tick())
  throw e
} finally {
  await close()
}
