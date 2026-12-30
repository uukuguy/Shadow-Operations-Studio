// Exercise real touch taps in a Chromium context. All saved state is created
// through the public game UI. Run against an existing development server.
import { waitForScene } from './scene.mjs'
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
  p.setDefaultNavigationTimeout(30000)
  p.setDefaultTimeout(12000)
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
    [620, 375],
    [568, 320],
    [480, 320],
    [390, 844],
    [360, 720],
    [320, 568],
    [1920, 800],
  ]
  const tap = (selector) => p.locator(selector).tap()
  const act = (cmd) => tap('[data-do="' + cmd + '"]')
  const scan = async (label, scope = 'button') => {
    await p.waitForTimeout(170)
    const blocked = await p.evaluate(
      (query) =>
        [...document.querySelectorAll(query)]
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
            return top?.closest('button, select, input') !== e || r.left < -1 || r.right > innerWidth + 1
          })
          .map((e) => e.id || e.innerText),
      scope,
    )
    if (blocked.length) failures.push([label, blocked])
    if (blocked.length || process.env.SHOTS === '1') await p.screenshot({ path: dir + label + '.png' })
  }
  for (const mode of ['city', 'rail', 'tide']) {
    await tap('#home-choose')
    await tap('#start-' + mode)
    await waitForScene(p)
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
      // Layout scans include live play. Anchor the tunnel check to the
      // actual countdown rather than assuming a particular machine speed.
      const [min, sec] = (await p.locator('#timer').innerText()).split(':').map(Number)
      const elapsed = 320 - min * 60 - sec
      await p.locator('#railSeek').fill(String((36 - (elapsed % 80) + 80) % 80))
      assert.match(await p.locator('#forecastRail').innerText(), /隧道/)
      await act('desk')
      await tap('[data-car="5"]')
      await p.waitForTimeout(460)
      await tap('#mark-casefile')
      await p.waitForTimeout(200)
      assert.match(await p.locator('#agent2 .state').innerText(), /待命/)
    } else if (mode === 'tide') {
      await tap('#routeInfo')
      // In an unmodified rotation every 12 s swaps the heading and keeps
      // the same remaining turn / berth time, at any live starting tick.
      const before = await p.locator('#pierClock b').innerText()
      assert.match(before, /东西|南北/)
      await p.locator('#tideSeek').fill('12')
      assert.equal(
        await p.locator('#pierClock b').innerText(),
        before.replace(/东西|南北/, (a) => (a === '南北' ? '东西' : '南北')),
      )
      await p.locator('#tideSeek').fill('24')
      assert.equal(await p.locator('#pierClock b').innerText(), before)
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
      await tap('#agent1')
      await tap('#mark-clue')
      await tap('#undo')
      await scan('touch-redo')
      await tap('#redo')
      await tap('#syncOpen')
      await p.locator('#signal0').selectOption('clue')
      // Sweep the breakpoints around small landscape, then check real taps.
      const phones = sizes.filter(([w]) => w <= 844)
      await p.setViewportSize({ width: 568, height: 320 })
      await scan('compact-signals', '#syncClock button,#syncClock select,#syncClock input')
      await act('applyTime')
      await tap('#predict')
      await p.locator('#scrub').fill('10')
      for (const [width, height] of phones) {
        await p.setViewportSize({ width, height })
        await scan('forecast-' + width, '#forecast button,#forecast input')
      }
      await tap('#stopForecast')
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
