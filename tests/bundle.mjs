// Serve only the exact exported document. Once loaded it must have no
// network dependencies, and still have an origin for local save testing.
import { chromium } from 'playwright'
import { waitForScene } from './scene.mjs'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { once } from 'node:events'

export async function bundle(viewport, touch = false) {
  const html = await readFile('dist/index.html')
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const server = createServer((req, res) => {
    if (req.url !== '/') return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  const p = await browser.newPage({ viewport, hasTouch: touch })
  const errors = [],
    requests = []
  await mkdir('playtest', { recursive: true })
  p.setDefaultNavigationTimeout(30000)
  p.setDefaultTimeout(8400)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => requests.push(r.url().slice(0, 80)))
  const press = async (selector) => {
    await p.locator(selector)[touch ? 'tap' : 'click']()
    if (/^#(?:start-|home-(?:resume|campaign))/.test(selector) || selector.includes('"next"'))
      await waitForScene(p)
    if (!touch) await p.mouse.move(2, 2)
  }
  const open = async () => {
    await p.context().setOffline(false)
    await p.goto(url)
    await p.locator('#home-choose').waitFor()
    await p.context().setOffline(true)
  }
  const close = async () => {
    await browser.close()
    server.close()
  }
  return { open, p, press, errors, requests, url, close }
}
