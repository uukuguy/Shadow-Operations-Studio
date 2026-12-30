// The examples are optional. Test closing, applying, undoing and executing
// from the same offline page, including a phone that rotates while reading.
import { bundle } from './bundle.mjs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'playtest/v4/handbook'
await mkdir(dir, { recursive: true })
const { p, open, press, errors, requests, url, close } = await bundle({ width: 1440, height: 900 }, true)
const act = (key) => press('[data-do="' + key + '"]')
const tick = async (ms) => {
  while (ms > 0) {
    const dt = Math.min(145, ms)
    await p.clock.fastForward(dt)
    ms -= dt
  }
}
const text = (sel) => p.locator(sel).innerText()
const snap = async (name) => {
  if (process.env.FAST !== '1') await p.screenshot({ path: dir + '/' + name + '.png' })
}
try {
  const time = new Date('2026-08-30T00:00:00Z')
  await p.clock.install({ time })
  await p.clock.pauseAt(new Date(+time + 1000))
  await open()
  p.setDefaultTimeout(12000)
  for (const [mode, stage, next] of [
    ['city', '接应线人', '广场校时'],
    ['rail', '各自登车', '餐车暗号'],
    ['tide', '潮声里的照片', '海峡灯语'],
  ]) {
    await press('#home-choose')
    await press('#start-' + mode)
    assert.ok((await text('#panel h2')).includes(stage))
    await act('help')
    for (const [width, height] of mode === 'city'
      ? [
          [1440, 900],
          [320, 568],
          [568, 320],
          [390, 844],
        ]
      : mode === 'rail'
        ? [[844, 390]]
        : [[1280, 720]]) {
      await p.setViewportSize({ width, height })
      await tick(360)
      for (let i = 4; i >= 1; i--) {
        await press('#handbook nav button:nth-child(' + i + ')')
        assert.equal(await p.locator('#handbook nav [aria-pressed=true]').count(), 1)
        assert.equal(await p.locator('#guidePage > div:visible').count(), 1)
        const lost = await p.evaluate(() => {
          const d = document.querySelector('dialog')
          const box = document.querySelector('#guidePage')
          return [
            d.scrollWidth - d.clientWidth,
            box.scrollWidth - box.clientWidth,
            d.scrollHeight - d.clientHeight,
          ].some((x) => x > 1)
        })
        assert.equal(lost, false, 'overflow at ' + width + ' page ' + i)
      }
      await snap(mode + '-' + width)
    }
    await act('example')
    assert.match(await text('#panel'), /开局示范/)
    assert.match(await text('#syncGrade'), /达成目标/)
    await snap(mode + '-draft')
    await press('#panel .close')
    assert.ok(await p.locator('#undo').isDisabled())
    await press('#help')
    await act('example')
    if (mode === 'city') {
      assert.equal(await p.locator('#signal0').inputValue(), 'clue')
      await p.locator('#signal0').selectOption('')
      assert.equal(await p.locator('#signal0').inputValue(), '')
      await p.locator('#signal0').selectOption('clue')
    }
    if (mode === 'tide') {
      await act('noDelay')
      assert.match(await text('#advice'), /警报/)
      await act('autoTime')
      assert.match(await text('#syncGrade'), /达成目标/)
    }
    await act('applyTime')
    const timer = await text('#timer')
    await tick(670)
    assert.equal(await text('#timer'), timer)
    assert.ok(await p.locator('#execute').isVisible())
    assert.ok(await p.locator('#undo').isEnabled())
    await press('#undo')
    assert.ok(await p.locator('#undo').isDisabled())
    await press('#redo')
    await press('#execute')
    await tick(18000)
    assert.equal(await text('#panel h2'), next)
    await act('help')
    assert.equal(await p.locator('[data-do="example"]').count(), 0)
    await act('brief')
    assert.match(await text('#panel h2'), /行动简报/)
    await press('#panel .close')
    await press('#settings')
    await act('home')
    console.log('PASS', mode, next, 'via editable opening')
  }
  await press('#home-choose')
  await press('#start-classic')
  await press('#help')
  assert.equal(await p.locator('#handbook nav button').count(), 3)
  assert.doesNotMatch(await text('#handbook'), /开局示范|协同时间轴/)
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url])
  console.log(
    'PASS: offline field manual, rotations, classic guide, dismissal, undo and all three openings',
  )
} catch (error) {
  await p.screenshot({ path: dir + '/diagnostic.png' })
  console.error(errors, await text('#panel').catch(() => ''))
  throw error
} finally {
  await close()
}
