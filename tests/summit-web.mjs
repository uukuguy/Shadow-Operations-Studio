// The shared #summit link must be safe for people who are halfway through a
// different case. Check this against the dev server, including a new plate retry.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { waitForScene } from './scene.mjs'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const source = process.env.GAME_URL || 'http://localhost:3000/'
const url = new URL('#summit', source).href
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = [],
  loads = []
const hit = (selector) => p.locator(selector).click()
const text = (selector) => p.locator(selector).innerText()
const act = (key) => hit('#panel [data-do="' + key + '"]')
const go = async () => {
  await p.goto('about:blank')
  await p.goto(url)
}
p.on('pageerror', (e) => errors.push(e.message))
p.on('request', (r) => loads.push(r.url().split('/').pop()))
p.setDefaultTimeout(25000)
try {
  await p.route('**/assets/press7.webp', (r) => r.abort('failed'), { times: 1 })
  await go()
  await p.locator('#retryScene').waitFor()
  await hit('#retryScene')
  await waitForScene(p)
  await p.locator('.hallSplash').waitFor()
  assert.match(await text('#panel h2'), /请君入镜/)
  for (let i = 0; i < 9; i++)
    assert.equal(loads.filter((x) => x === 'press' + i + '.webp').length, i === 7 ? 2 : 1)
  await act('deploy')
  await hit('#mark-proofEn')
  await hit('#settings')
  await act('home')
  await go()
  await p.waitForSelector('#hallDock:visible')
  await waitForScene(p)
  assert.match(await text('#brief strong'), /请君入镜/)
  assert.ok(await p.locator('#game.isPaused').isVisible())
  await hit('#settings')
  await act('home')
  await hit('#home-choose')
  await hit('#start-rail')
  await waitForScene(p)
  await act('deploy')
  await hit('#mark-cabin')
  await hit('#settings')
  await act('home')
  await go()
  await p.waitForSelector('#start-summit')
  assert.equal(await p.locator('#panel').isVisible(), false)
  await hit('#pages .return')
  await hit('#home-resume')
  await waitForScene(p)
  assert.match(await text('#brief strong'), /午夜特快/)
  assert.deepEqual(errors, [])
  console.log(
    'PASS: #summit starts a new case, retries only one missing HD sheet, resumes chapter 4 or preserves a chapter 2 save.',
  )
} finally {
  await browser.close()
}
