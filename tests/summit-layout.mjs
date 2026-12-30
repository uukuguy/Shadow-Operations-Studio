import { bundle } from './bundle.mjs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const { open, p, press, errors, close } = await bundle({ width: 1440, height: 900 }, true)
const dir = 'playtest/devices/'
const failures = []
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
  [430, 932],
  [390, 844],
  [360, 720],
  [320, 568],
  [768, 1024],
  [1920, 800],
]
try {
  await mkdir(dir, { recursive: true })
  const start = new Date('2026-08-14T00:00Z')
  await p.clock.install({ time: start })
  await p.clock.pauseAt(new Date(+start + 700))
  await open()
  const next = () => p.clock.fastForward(90)
  const scan = async (name) => {
    await next()
    await next()
    const blocked = await p.evaluate(() => {
      const failed = {}
      for (const b of document.querySelectorAll('#game button')) {
        const r = b.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (
          b.disabled ||
          !r.width ||
          !r.height ||
          b.closest('[hidden],[inert]') ||
          getComputedStyle(b).visibility === 'hidden'
        )
          continue
        const top = document.elementFromPoint(x, y)?.closest('button')
        if (
          top !== b ||
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.top < -1 ||
          r.bottom > innerHeight + 1
        )
          failed[b.id || b.innerText] = top?.id || 'outside'
      }
      return failed
    })
    if (Object.keys(blocked).length) failures.push([name, blocked])
    if (process.env.SHOTS === '1' || Object.keys(blocked).length)
      await p.screenshot({ path: dir + name + '.jpg', type: 'jpeg', quality: 91 })
  }
  await press('#home-choose')
  await press('#start-summit')
  await press('[data-do=deploy]')
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await next()
    await next()
    await scan('summit-' + width + '-paused')
    await press('#mindSwitch')
    await scan('summit-' + width + '-mind')
    await press('#mindSwitch')
    await press('#pause')
    await scan('summit-' + width + '-active')
    await press('#pause')
  }
  console.log('Viewport failures', JSON.stringify(failures))
  assert.deepEqual(failures, [])
  assert.deepEqual(errors, [])
  console.log('PASS: summit,', sizes.length, 'touch viewports, paused, reading and live')
} finally {
  await close()
}
