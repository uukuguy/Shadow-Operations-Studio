// Exercise the standalone payload with networking already disabled and no
// persistent origin. Local file navigation is restricted on managed hosts.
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
  p.setDefaultTimeout(8500)
  await p.setContent(html)
  await p.locator('#home-choose').click()
  await p.locator('#start-rail').click()
  await p.locator('[data-do="deploy"]').click()
  await p.locator('#mark-cabin').click()
  await p.keyboard.press('s')
  assert.match(await p.locator('#announcement').innerText(), /当前页面/)
  await p.locator('#settings').click()
  await p.locator('[data-do="home"]').click()
  assert.match(await p.locator('.baseFoot').innerText(), /临时存档/)
  await p.locator('#home-resume').click()
  assert.equal(await p.locator('#brief strong').innerText(), '午夜特快')
  await p.locator('#execute').click()
  await p.waitForFunction(() => document.getElementById('timer').innerText === '05:19')
  await p.keyboard.press('d')
  assert.ok(await p.locator('#railSeek').isVisible())
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [])
  console.log('PASS: isolated HTML with offline networking, temporary saves, resume and train clock.')
} finally {
  await browser.close()
}
