// Run against the development server to detect overlapping HUD interactions.
import { waitForScene } from './scene.mjs'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
await mkdir('playtest', { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.GAME_URL || 'http://localhost:3000/')
  await page.waitForSelector('#boot', { state: 'hidden', timeout: 5000 })
  await page.tap('#home-choose')
  await page.tap('#start-classic')
  await waitForScene(page)
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [844, 390],
    [667, 375],
    [390, 844],
    [1920, 800],
  ]) {
    await page.setViewportSize({ width, height })
    for (const paused of [false, true]) {
      if ((await page.locator('#execute').isVisible()) !== paused) await page.tap('#pause')
      await page.tap('#center')
      await page.waitForTimeout(180)
      await page.screenshot({ path: 'playtest/' + (paused ? 'pause' : 'start') + width + '.png' })
      const blocked = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return (
              r.width > 0 &&
              r.height > 0 &&
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') !== el
            )
          })
          .map((el) => el.id),
      )
      assert.deepEqual(blocked, [], width + ' px, paused=' + paused + ', blocked: ' + blocked.join())
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS: seven viewports, playing and paused')
} finally {
  await browser.close()
}
