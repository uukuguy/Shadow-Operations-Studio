// Use ordinary UI interactions and interrupt individual asset requests to
// verify retry, cancellation, save integrity and lazy loading on the web.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { waitForScene } from './scene.mjs'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
const errors = [],
  requests = []
const src = process.env.GAME_URL || 'http://localhost:3000/'
const tap = (s) => p.locator(s).tap()
const cmd = (key) => tap('[data-do="' + key + '"]')
const shot = async (k) => {
  if (process.env.FAST !== '1') await p.screenshot({ path: 'playtest/v4/loading/' + k + '.png' })
}
try {
  await mkdir('playtest/v4/loading', { recursive: true })
  p.setDefaultTimeout(16000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => requests.push(r.url().split('/').pop()))
  // A failed action sheet should leave every successfully decoded sheet cached.
  await p.route('**/assets/action2.webp', (r) => r.abort('failed'), { times: 1 })
  await p.goto(src)
  await p.waitForSelector('#home-choose')
  const time = Math.round(await p.evaluate(() => performance.now()))
  assert.ok(!requests.some((name) => /^(cast|action)\d+\.webp$/.test(name)))
  await tap('#home-dial')
  await tap('#moor4')
  await tap('[data-dial="leave"]')
  assert.ok(!requests.some((name) => /^(cast|action)\d+\.webp$/.test(name)))
  await tap('#home-campaign')
  await p.waitForSelector('#retryScene')
  await shot('retry')
  assert.equal(await p.locator('#sceneLoad output').innerText(), '15 / 16')
  assert.ok(!requests.includes('car1.webp'))
  await tap('#retryScene')
  await waitForScene(p)
  await cmd('deploy')
  assert.equal(requests.filter((x) => x === 'action2.webp').length, 2)
  assert.equal(requests.filter((x) => x === 'action1.webp').length, 1)
  await tap('#mark-contact')
  await tap('#delay')
  await tap('#settings')
  await cmd('save')
  await tap('#settings')
  await cmd('home')
  // Cancel a transition while one frame is still in flight. Escape and
  // ordinary commands must not start the previous scene or replace resume.
  let release
  const gate = new Promise((resolve) => (release = resolve))
  await p.route(
    '**/assets/car4.webp',
    async (r) => {
      await gate
      await r.continue().catch(() => {})
    },
    { times: 1 },
  )
  await tap('#home-choose')
  const requested = p.waitForRequest('**/assets/car4.webp')
  await tap('#start-rail')
  await requested
  await p.setViewportSize({ width: 320, height: 568 })
  await shot('pending')
  await p.keyboard.press('Space')
  await tap('#leaveScene')
  await waitForScene(p)
  assert.ok(await p.locator('#start-rail').isVisible())
  await tap('#base .return')
  release()
  await tap('#home-resume')
  await waitForScene(p)
  assert.equal(await p.locator('#delay').innerText(), '延迟 1s')
  assert.equal(await p.locator('#brief strong').innerText(), '霓虹之下')
  assert.equal(await p.locator('#timer').innerText(), '00:00')
  await tap('#settings')
  await cmd('home')
  await p.setViewportSize({ width: 1280, height: 720 })
  await tap('#home-choose')
  await tap('#start-rail')
  await waitForScene(p)
  await cmd('deploy')
  assert.equal(await p.locator('#brief strong').innerText(), '午夜特快')
  // Reload to drop the in-memory sheets. Start on a train, then read the
  // manual city slot. The second mode must be restored only after decoding.
  await p.reload()
  await tap('#home-choose')
  await tap('#start-rail')
  await waitForScene(p)
  await cmd('deploy')
  await tap('#settings')
  await cmd('load')
  await waitForScene(p)
  assert.equal(await p.locator('#delay').innerText(), '延迟 1s')
  assert.equal(await p.locator('#brief strong').innerText(), '霓虹之下')
  await tap('#predict')
  await tap('#stopForecast')
  assert.deepEqual(errors, [])
  console.log(
    'PASS: menu and chess without actor sheets, one-sheet retry, cancel, resume and cross-mission manual load. Menu ready (ms)',
    time,
  )
} catch (error) {
  console.log('Page errors', errors)
  await p.screenshot({ path: 'playtest/v4/loading/error.png' })
  throw error
} finally {
  await browser.close()
}
