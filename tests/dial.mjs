import assert from 'node:assert/strict'
import { bundle } from './bundle.mjs'
import { drills, fromSpec, solve, codedBoard } from '../src/rotation.js'

const touch = process.argv.includes('--touch')
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const { open, p, press, errors, requests, url, close } = await bundle(viewport, touch)
const id = (k) => press('#' + k),
  action = (k) => press('[data-dial="' + k + '"]')
const text = (sel) => p.locator(sel).innerText()
const count = async () => Number(await text('#stats span:first-child b'))
const shot = async (n) => {
  if (process.env.FAST !== '1')
    await p.screenshot({ path: 'playtest/chess-' + viewport.width + '-' + n + '.png' })
}
const win = async (n) => {
  await p.locator('#drillComplete').waitFor()
  assert.equal(await count(), n)
  assert.match(await text('#drillComplete'), /完美配合/)
}
const play = async (board, skip = 0) => {
  for (const m of solve(board).slice(skip)) {
    await id('drillProfile' + Math.floor(m / 3))
    await id('dir' + (m % 3))
  }
  await win(board.par)
}
try {
  const start = new Date('2026-08-15T12:00:00')
  await p.clock.install({ time: start })
  await p.clock.pauseAt(new Date(+start + 650))
  await open()
  // Enter a mission, queue an interaction and go straight to the board.
  await id('home-choose')
  await id('start-tide')
  await press('[data-do="deploy"]')
  await id('mark-shipLog')
  await id('settings')
  await press('[data-do="home"]')
  await id('home-dial')
  await action('help')
  assert.match(await text('#charts'), /过桥/)
  await press('#charts .primary')
  await shot('opening')
  await id('moor4')
  await p.clock.fastForward(600)
  assert.equal(await count(), 1)
  await id('dialUndo')
  await p.clock.fastForward(600)
  assert.equal(await count(), 0)
  // Keep the full animation for board movement, cancellation and replay.
  if (touch) await id('dir2')
  else await p.keyboard.press('Space')
  await p.clock.fastForward(600)
  await id('dialSuggestion')
  assert.match(await text('#radioLine'), /白狐/)
  if (touch) await id('dir0')
  else await p.keyboard.press('ArrowLeft')
  await p.clock.fastForward(600)
  if (touch) await id('moor7')
  else await p.keyboard.press('ArrowRight')
  await p.clock.fastForward(650)
  await win(3)
  await action('replay')
  for (const n of [600, 700, 310, 700, 310, 700, 620]) await p.clock.fastForward(n)
  await win(3)
  await action('next')
  assert.equal(await text('#dir2 b'), '换位')
  await shot('exchange')
  await id('dialSwap')
  await p.clock.fastForward(650)
  assert.equal(await count(), 1)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await id('token2')
  await id('dir1')
  assert.equal(await text('.filmCount'), '已取')
  await action('leave')
  // Check real persistence through a reload at the same origin.
  await open()
  await id('home-dial')
  assert.equal(await count(), 2)
  assert.equal(await text('.filmCount'), '已取')
  await play(fromSpec(drills[1]), 2)
  await action('replay')
  await p.clock.fastForward(600)
  await action('stopReplay')
  await win(4)
  await action('next')
  if (!touch) {
    for (let i = 2; i < drills.length; i++) {
      await play(fromSpec(drills[i]))
      if (i < drills.length - 1) await action('next')
    }
    await id('dialLibrary')
    assert.match(await text('#charts'), /36 \/ 36/)
  } else {
    await id('dialLibrary')
    await press('[data-chart="6"]')
    await id('dialSuggestion')
    assert.ok(await p.locator('#dir0.guided').isVisible())
    for (const [width, height] of [
      [844, 390],
      [667, 375],
      [390, 844],
      [320, 568],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height })
      await p.clock.fastForward(120)
      assert.deepEqual(await p.locator('#training').evaluate((n) => [n.scrollWidth, n.scrollHeight]), [
        width,
        height,
      ])
      await shot(width)
    }
    await p.setViewportSize(viewport)
    await id('dialLibrary')
  }
  await shot('library')
  await p.locator('#chartCode').fill('261229')
  await press('#chartForm [type=submit]')
  assert.match(await text('#chartName'), /261229/)
  await play(codedBoard('261229'))
  await id('drillToday')
  assert.match(await text('#serial'), /今日/)
  assert.match(await text('#chartName'), /260815/)
  await id('dialSuggestion')
  await press('button.guided[data-dir]')
  assert.equal(await count(), 1)
  await action('leave')
  await id('home-resume')
  assert.equal(await text('#brief strong'), '潮汐回廊')
  await id('syncOpen')
  assert.match(await text('#sync2 .who'), /科考船日志/)
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url, url])
  console.log(
    'PASS: real board controls, replay, hints, daily and coded boards, campaign and puzzle saves.',
    viewport,
  )
} catch (e) {
  console.log(errors)
  await shot('failure')
  throw e
} finally {
  await close()
}
