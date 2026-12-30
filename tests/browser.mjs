// Run the exact single-file build against a loopback HTTP origin so Chromium
// can exercise it even on managed machines that disallow file:// navigation.
import { waitForScene } from './scene.mjs'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const html = await readFile('dist/index.html')
const server = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
}).listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/'
const recording = process.env.RECORD === '1'
const dir = 'playtest/frames'
await mkdir(dir, { recursive: true })
let frame = 0
const errors = [],
  requests = []
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (req) => requests.push(req.url().slice(0, 100)))
  p.setDefaultNavigationTimeout(30000)
  p.setDefaultTimeout(4000)
  const start = new Date('2026-01-01T00:00:00Z')
  await p.clock.install({ time: start })
  await p.clock.pauseAt(new Date(+start + 1000))
  await p.goto(url)
  const shot = async (label) => {
    console.log(frame, label, await p.locator('#timer').innerText())
    await p.screenshot({ path: 'playtest/' + label + '.png' })
  }
  const click = async (id) => {
    await p.locator('#' + id).click()
    await p.mouse.move(752, 487)
  }
  const key = (k) => p.keyboard.press(k)
  const visible = (id) => p.locator('#' + id).isVisible()
  async function tick(ms) {
    while (ms > 0) {
      const n = Math.min(ms, recording ? 40 : 120)
      await p.clock.fastForward(n)
      if (recording)
        await writeFile(
          dir + '/' + String(frame++).padStart(5, '0') + '.jpg',
          await p.screenshot({ type: 'jpeg', quality: 94 }),
        )
      ms -= n
    }
  }
  async function checkTargets() {
    if (recording) return
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1280, 720],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      await tick(240)
      await p.screenshot({ path: 'playtest/rotate' + width + '.png' })
      const hidden = await p.evaluate(() =>
        [...document.querySelectorAll('.marker, #hints button, #pause')]
          .filter((e) => {
            const r = e.getBoundingClientRect()
            return (
              e !== document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button')
            )
          })
          .map((e) => {
            const r = e.getBoundingClientRect()
            return [
              e.id,
              r.x,
              r.y,
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button')?.id,
            ]
          }),
      )
      assert.deepEqual(hidden, [], width + 'px HUD blocks ' + hidden.join(','))
    }
  }
  await p.locator('#boot').waitFor({ state: 'hidden' })
  await click('home-choose')
  await click('start-classic')
  await waitForScene(p)
  await tick(800)
  await shot('opening')
  assert.ok(await visible('execute'), 'the classic edition starts paused')
  await click('mark-contact')
  await tick(480)
  await click('skill1')
  await click('mark-clue')
  await tick(640)
  await click('execute')
  await tick(7800)
  await shot('contact')
  assert.ok(await visible('mark-hotel'))
  assert.ok(await visible('execute'), 'new street objectives pause for orders')
  assert.ok(await visible('mark-clue'), 'White Fox was still on the way when the objective changed')
  await click('execute')
  await tick(5600)
  assert.ok(!(await visible('mark-clue')), 'continuing should finish her queued detour')
  assert.ok(await visible('execute'), 'last order finished')
  await click('skill0')
  await click('agent1')
  await click('mark-hotel')
  await tick(720)
  await click('intel')
  await tick(1040)
  await click('intel')
  await click('execute')
  await tick(9760)
  await shot('lobby')
  await checkTargets()
  assert.ok(await visible('mark-piano'))
  assert.ok(await visible('execute'))
  await tick(1720)
  await click('mark-piano')
  await click('agent1')
  await click('mark-tape')
  await click('group')
  for (let i = 0; i < 5; i++) await click('delay')
  await click('group')
  await tick(600)
  await shot('tactics')
  await click('predict')
  await tick(4160)
  await shot('forecast')
  await click('stopForecast')
  await click('execute')
  await tick(14960)
  await shot('evacuation')
  await checkTargets()
  assert.ok(await visible('mark-boat'))
  await click('skill0')
  await click('group')
  await click('mark-boat')
  await tick(640)
  await click('execute')
  await tick(7800)
  await shot('complete')
  assert.ok((await p.locator('#panel').innerText()).includes('行动完成'))
  assert.equal(await p.locator('.big').innerText(), 'S')
  assert.deepEqual(requests, [url])
  if (!recording) {
    await p.locator('[data-do="again"]').click()
    await tick(400)
    await click('mark-contact')
    await click('execute')
    await tick(3800)
    await key('s')
    await key('r')
    await p.locator('[data-back="5"]').click()
    await tick(150)
    assert.ok(await visible('mark-contact'))
    await key('l')
    await tick(150)
    assert.ok(await visible('mark-hotel'))
    await key('h')
    assert.ok(await visible('panel'))
    await key('Escape')
    await tick(150)
    await click('settings')
    await click('cones')
    await click('rain')
    await p.locator('.close').click()
    await click('in')
    await click('center')
    await key('m')
    await key('m')
    await tick(320)
    assert.ok(await visible('mark-hotel'))
  }
  assert.deepEqual(errors, [])
  console.log('PASS: offline bundle, HUD, forecast and extraction', frame)
} finally {
  await browser.close()
  server.close()
}
