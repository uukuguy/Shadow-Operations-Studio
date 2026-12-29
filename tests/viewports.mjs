// Exercise real touch taps in a Chromium context. All saved state is created
// through the public game UI. Run against an existing development server.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const dir = 'playtest/devices/'
await mkdir(dir, { recursive: true })
const failures = []
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => failures.push(e.message))
  await p.goto(process.env.GAME_URL || 'http://localhost:3000/')
  await p.waitForSelector('#home-campaign')
  const sizes = [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [920, 550],
    [844, 390],
    [720, 360],
    [667, 375],
    [390, 844],
    [360, 720],
    [320, 568],
    [1920, 800],
  ]
  const tap = (selector) => p.locator(selector).tap()
  const act = (cmd) => tap('[data-do="' + cmd + '"]')
  const scan = async (label) => {
    await p.waitForTimeout(170)
    const blocked = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((e) => {
          const r = e.getBoundingClientRect()
          if (
            e.disabled ||
            !r.width ||
            !r.height ||
            e.closest('[hidden],[inert]') ||
            getComputedStyle(e).visibility === 'hidden'
          )
            return false
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return top?.closest('button') !== e
        })
        .map((e) => e.id || e.innerText),
    )
    if (blocked.length) failures.push([label, blocked])
    if (blocked.length || process.env.SHOTS === '1') await p.screenshot({ path: dir + label + '.png' })
  }
  for (const mode of ['city', 'rail', 'tide']) {
    await tap('#home-choose')
    await tap('#start-' + mode)
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      if (process.env.SHOTS === '1' || width === 1440 || width === 667 || width === 390)
        await p.screenshot({ path: dir + mode + '-brief' + width + '.png' })
    }
    await p.setViewportSize({ width: 667, height: 375 })
    await act('deploy')
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      for (const paused of [true, false]) {
        if ((await p.locator('#execute').isVisible()) !== paused) await tap('#pause')
        await tap('#center')
        await scan(mode + '-' + width + (paused ? '-paused' : '-active'))
      }
    }
    await tap('#pause')
    await p.setViewportSize({ width: 390, height: 844 })
    await tap('#teamOpen')
    await act('choose2')
    await act('write1')
    await tap('#panel .primary')
    await tap('#kitOpen')
    await act('pick0')
    await act('use0')
    assert.match(await p.locator('#kitOpen').innerText(), /\+1/)
    if (mode === 'rail') {
      await tap('#routeInfo')
      await p.locator('#railSeek').fill('31')
      assert.match(await p.locator('#forecastRail').innerText(), /隧道/)
      await act('desk')
      await tap('[data-car="5"]')
      await p.waitForTimeout(460)
      await tap('#mark-casefile')
      await p.waitForTimeout(200)
      assert.match(await p.locator('#agent2 .state').innerText(), /待命/)
    } else if (mode === 'tide') {
      await tap('#routeInfo')
      await p.locator('#tideSeek').fill('14')
      assert.match(await p.locator('#pierClock').innerText(), /东西/)
      await act('via1deck')
      await act('dispatch')
      await tap('#mark-exhibit')
      await tap('#mark-towerLog')
      await tap('#syncOpen')
      await act('autoTime')
      await act('applyTime')
    } else {
      await tap('#district')
      await tap('#panel .close')
      await tap('#mark-contact')
    }
    await tap('#settings')
    await act('home')
    await p.setViewportSize({ width: 1440, height: 900 })
  }
  console.log('Viewport failures', failures)
  assert.deepEqual(failures, [])
  console.log(
    'PASS: city, train & harbour controls on ' +
      sizes.length +
      ' screen sizes, pause, groups and skills',
  )
} finally {
  await browser.close()
}
