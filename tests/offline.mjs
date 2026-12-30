// Exercise the standalone payload with networking already disabled and no
// persistent origin. Local file navigation is restricted on managed hosts.
import { waitForScene } from './scene.mjs'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const html = await readFile('dist/index.html', 'utf8')
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const context = await browser.newContext({ offline: true, viewport: { width: 1280, height: 720 } })
  const p = await context.newPage(),
    errors = [],
    requests = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.url().startsWith('http')) requests.push(r.url().slice(0, 120))
  })
  p.setDefaultNavigationTimeout(30000)
  p.setDefaultTimeout(8500)
  await p.setContent(html)
  await p.locator('#home-choose').click()
  await p.locator('#start-rail').click()
  await waitForScene(p)
  await p.locator('[data-do="deploy"]').click()
  await p.locator('#mark-cabin').click()
  await p.keyboard.press('s')
  assert.match(await p.locator('#announcement').innerText(), /当前页面/)
  await p.locator('#settings').click()
  await p.locator('[data-do="home"]').click()
  assert.match(await p.locator('.baseFoot').innerText(), /临时存档/)
  await p.locator('#home-resume').click()
  await waitForScene(p)
  assert.equal(await p.locator('#brief strong').innerText(), '午夜特快')
  await p.locator('#execute').click()
  await p.waitForFunction(() => document.getElementById('timer').innerText === '05:19')
  await p.keyboard.press('d')
  assert.ok(await p.locator('#railSeek').isVisible())
  await p.keyboard.press('d')
  await p.locator('#settings').click()
  await p.locator('[data-do="home"]').click()
  await p.locator('#home-dial').click()
  await p.locator('#moor4').click()
  await p.waitForFunction(() => document.querySelector('#stats b').textContent === '1')
  await p.locator('[data-dial="leave"]').click()
  await p.locator('#home-dial').click()
  assert.equal(await p.locator('#stats span:first-child b').innerText(), '1')
  await p.locator('#dialLibrary').click()
  assert.match(await p.locator('#charts').innerText(), /仅保留在本页/)
  await p.locator('#charts .close').click()
  await p.locator('[data-dial="leave"]').click()
  await p.locator('#home-choose').click()
  await p.locator('#start-tide').click()
  await waitForScene(p)
  await p.locator('[data-do=deploy]').click()
  await p.locator('#mark-towerLog').click()
  await p.locator('#mark-exhibit').click()
  await p.keyboard.press('t')
  await p.locator('[data-do=autoTime]').click()
  assert.match(await p.locator('#syncGrade').innerText(), /达成目标/)
  await p.locator('[data-do=applyTime]').click()
  await p.keyboard.press('d')
  assert.ok(await p.locator('#tideSeek').isVisible())
  await p.keyboard.press('d')
  await p.locator('#settings').click()
  await p.locator('[data-do="home"]').click()
  await p.locator('#home-choose').click()
  await p.locator('#start-summit').click()
  await waitForScene(p)
  await p.locator('[data-do="guided"]').click()
  await p.locator('[data-do="post"]').waitFor({ timeout: 30000 })
  assert.match(await p.locator('#panel h2').innerText(), /玻璃廊桥/)
  await p.locator('[data-do="takeover"]').click()
  await p.keyboard.press('s')
  assert.match(await p.locator('#announcement').innerText(), /当前页面/)
  await p.keyboard.press('l')
  await p.locator('#kitOpen').click()
  await p.locator('.judgeHistory summary').click()
  assert.match(await p.locator('.judgeHistory').innerText(), /8\.1s/)
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [])
  console.log(
    'PASS: isolated HTML with offline networking, temporary saves, resume, train clock, chess, bridge and observed summit decision.',
  )
} finally {
  await browser.close()
}
