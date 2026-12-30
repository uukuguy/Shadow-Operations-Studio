// A single disconnected game from a new profile to the eighth page.
// Decisions are made through onscreen controls. Do not pre-seed the
// archive, inject state, or change any of the simulation's clocks.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { bundle } from './bundle.mjs'
import { waitForScene } from './scene.mjs'

const view = { width: 1440, height: 900 }
const { p, open, close, press, errors, requests, url } = await bundle(view)
const here = 'playtest/season/'
const id = (k) => press('#' + k)
const act = (k) => press('#panel [data-do="' + k + '"]')
const op = (k) => press('#fieldOps [data-op="' + k + '"]')
const dlg = (k) => press('#fieldDialog [data-op="' + k + '"]')
const read = (k) => p.locator(k).innerText()
const visible = (k) => p.locator(k).isVisible()
const shot = async (k) => {
  if (!process.env.FAST || k === 'fault') await p.screenshot({ path: here + k + '.jpg', quality: 94 })
}
const wait = async (ms) => {
  while (ms > 0) {
    const n = Math.min(147, ms)
    await p.clock.fastForward(n)
    ms -= n
  }
}
const play = async () => {
  assert.ok(await visible('#execute'))
  const frozen = await read('#timer')
  await p.clock.fastForward(180000)
  assert.equal(await read('#timer'), frozen)
  await id('execute')
  for (let i = 0; i < 400; i++) {
    await p.clock.fastForward(150)
    if ((await visible('#panel[open]')) || (await visible('#execute'))) return
  }
  throw Error('No decision after a minute')
}
const go = async (title) => {
  console.log('to', title, await read('#timer'))
  await play()
  assert.match(await read('#panel h2'), new RegExp(title))
}
const advance = async (reason) => {
  await play()
  assert.equal(await p.locator('#game').getAttribute('data-stop'), reason)
}
const deploy = async () => {
  await act('deploy')
  await wait(240)
}
const marks = async (...list) => {
  for (const k of list) await id('mark-' + k)
}
const skill = async (agent, index) => {
  await id('agent' + agent)
  await id('kitOpen')
  await act('use' + index)
}
const sync = async () => {
  await id('syncOpen')
  await act('autoTime')
  await act('applyTime')
}
const travel = async (n) => {
  await press('[data-car="' + (n - 1) + '"]')
  await wait(1100)
}
const times = async (n, task) => {
  for (let i = 0; i < n; i++) await task()
}
const won = async (k) => {
  const panel = k < 5 ? '#panel' : '#fieldDialog'
  assert.match(await read(panel), /1000 \/ 1000/)
  console.log(k, await read(panel + ' h2'))
  await shot('win' + k)
}
async function daylight() {
  await id('home-campaign')
  await deploy()
  await id('skill1')
  await marks('clue')
  await id('agent0')
  await marks('contact')
  await id('syncOpen')
  await p.locator('#signal0').selectOption('clue')
  await act('applyTime')
  await shot('rain')
  await go('广场校时')
  await deploy()
  await skill(0, 0)
  await id('skill1')
  await marks('flower', 'ticket')
  await go('还原报站')
  await act('answer1')
  await deploy()
  await id('skill0')
  await skill(1, 1)
  await marks('service')
  await go('取回录音')
  await deploy()
  await id('skill1')
  await marks('piano', 'tape')
  await go('辨明原声')
  await deploy()
  await marks('projector')
  await go('找回消失')
  await act('answer0')
  await deploy()
  await id('skill0')
  await marks('podium', 'editor', 'console')
  await go('拼回缺失')
  await times(4, () => act('right'))
  await act('verify')
  await deploy()
  await id('skill0')
  await skill(0, 0)
  await skill(1, 1)
  for (const i of [0, 1, 2]) {
    await id('agent' + i)
    await marks(i === 2 ? 'van' : 'boat')
  }
  await go('行动完成')
  await won(1)
  await act('next')
  await deploy()
  await marks('cabin')
  await travel(6)
  await marks('casefile')
  await go('餐车暗号')
  await deploy()
  await marks('witness')
  await travel(3)
  await marks('bar')
  await id('agent2')
  await travel(5)
  await marks('passenger')
  await go('核验自愿')
  await act('answer2')
  await deploy()
  await marks('fixture')
  await travel(4)
  await marks('window')
  await go('确定交接')
  await act('answer1')
  await deploy()
  await marks('seal')
  await travel(7)
  await marks('dispatch')
  await sync()
  await go('流动签收台')
  await deploy()
  await travel(3)
  await marks('relayCafe')
  await travel(6)
  await marks('relayCase')
  await shot('relay')
  await go('抵站之前')
  await deploy()
  await marks('terrace')
  await go('行动完成')
  await won(2)
  await act('next')
  await deploy()
  await marks('towerLog', 'shipLog')
  await id('skill0')
  await id('skill1')
  await sync()
  await go('海峡灯语')
  await deploy()
  await marks('westBeam', 'eastBeam')
  await id('agent0')
  await marks('wideShot')
  await go('一线平潮')
  await deploy()
  await marks('cameraDeck', 'gaugeNorth', 'gaugeSouth')
  await id('skill0')
  await id('skill1')
  await sync()
  await go('还原原始画幅')
  await times(3, () => act('left'))
  await times(2, () => act('down'))
  await act('buoy')
  await act('confirm')
  await deploy()
  await marks('copyHub')
  await go('同一刻的潮声')
  await deploy()
  await skill(0, 0)
  await skill(1, 1)
  await marks('transmit', 'collectNorth', 'collectSouth')
  await go('行动完成')
  await won(3)
  await act('home')
  assert.match(await read('#home-summit'), /接着玩\s*04/)
  await id('home-summit')
  await waitForScene(p)
  await deploy()
  await id('speed')
  await id('skill1')
  await marks('proofCn', 'proofEn')
  await id('listen0')
  await advance('choice')
  await id('skill2')
  await advance('offer')
  await id('skill0')
  await advance('choice')
  await id('kitOpen')
  await act('cam2')
  await act('pressCam')
  await advance('offer')
  await advance('depart')
  await id('traceDesk')
  await advance('receipt')
  await id('identify')
  await act('guest0')
  await act('edge')
  await times(3, () => id('nudgeR'))
  await act('file')
  await act('approve')
  await wait(14200)
  await won(4)
  await act('next')
}

const episodes = [
  ['oriole', [{}, {}, { paper: 0, tail: 1 }, { answer: 1, proof: 2 }]],
  ['foundry', [{}, { rotA: 1 }, { rotB: 1 }, { mask: 8 }, { divide: 0 }]],
  [
    'aperture',
    [
      { light: 0, screen: 0, shutter: 1 },
      { light: 1, screen: 3, shutter: 0 },
      { light: 2, screen: 2, shutter: 2 },
      { verdict: 0 },
    ],
  ],
  [
    'ferry',
    [
      { rider: 0, ticket: 2 },
      { rider: 1, ticket: 3 },
      { rider: 3, ticket: 0 },
      { rider: 2, ticket: 1 },
      { promise: 0 },
    ],
  ],
  [
    'rehearsal',
    [
      { beat0: 1, beat1: 0, beat2: 0, beat3: 3 },
      { beat0: 2, beat1: 1, beat2: 1, beat3: 0 },
      { beat0: 3, beat1: 3, beat2: 2, beat3: 2 },
      { offer: 0 },
    ],
  ],
  [
    'letters',
    [
      { card: 0, step: 2, wait: 1 },
      { card: 2, step: 0, wait: 1 },
      { card: 1, step: 2, wait: 0 },
      { sign: 1 },
    ],
  ],
  [
    'beacon',
    [
      { west: 0, east: 1 },
      { west: 0, east: 1 },
      { west: 0, east: 2 },
      { west: 1, east: 2 },
      { face0: 1, film: 0 },
      { sign: 1 },
    ],
  ],
  [
    'hearing',
    [
      { lead: 0 },
      { link: 0, seal: 0 },
      { link: 1, seal: 1 },
      { link: 2, seal: 0 },
      { link: 2, seal: 2 },
      { verdict: 1 },
    ],
  ],
]
async function night() {
  for (const [n, [key, scenes]] of episodes.entries()) {
    await p.locator('#fieldDialog[open][data-mode="' + key + '"]').waitFor()
    if (n === 0) assert.match(await read('#fieldDialog'), /上午拼过/)
    if (n === 7) assert.match(await read('#fieldDialog'), /墨子/)
    await dlg('deploy')
    await op('speed')
    for (const [i, choices] of scenes.entries()) {
      for (const [k, index] of Object.entries(choices))
        await p
          .locator('[data-row="' + k + '"] .foOpts button')
          .nth(index)
          .click()
      await p.mouse.move(2, 2)
      const tick = () => p.locator('#foTime').getAttribute('data-tick')
      const held = await tick()
      await p.clock.fastForward(180000)
      assert.equal(await tick(), held)
      await shot(key + '-' + i)
      await op('go')
      for (let j = 0; j < 350; j++) {
        await p.clock.fastForward(154)
        if ((await p.locator('#fieldOps').getAttribute('data-running')) === '0') break
      }
      assert.notEqual(await tick(), held, key + '/' + i)
    }
    await won(n + 5)
    if (n === 4) {
      await dlg('home')
      await shot('next')
      await id('home-letters')
    } else await dlg('next')
  }
}
async function album() {
  assert.match(await read('#fieldDialog'), /等他出来/)
  for (const i of [1, 2, 3, 4, 5, 6, 7]) {
    await dlg('leaf-' + i)
    if (i === 3) {
      await dlg('clap')
      await p.clock.fastForward(180000)
      assert.equal(await p.locator('.leafArt.dim').count(), 1)
      await dlg('clap')
      assert.equal(await p.locator('.leafArt.dim').count(), 0)
    }
    await shot('leaf' + i)
  }
  assert.match(await read('#fieldDialog'), /暂缓公布，等待核验/)
  assert.match(await read('#fieldDialog'), /检修通道/)
  assert.match(await read('#fieldDialog'), /红夹子/)
  await dlg('home')
  await id('home-choose')
  assert.match(await read('.seasonStrip'), /十二关已完成/)
  assert.match(await read('.seasonStrip'), /结局 1 \/ 3/)
  assert.match(await read('.seasonStrip'), /尾声第八页/)
  await shot('shelf')
  await press('.return')
  await id('home-agents')
  assert.equal(await p.locator('.fileNav button').count(), 13)
  await press('.fileNav button:last-child')
  assert.match(await read('.file section'), /陈弦/)
  await shot('credits')
  await press('.return')
  await id('home-archive')
  assert.equal(await p.locator('#archiveList option').count(), 12)
  await p.selectOption('#archiveList', { index: 11 })
  await press('[data-cmd=archiveEnding]')
  assert.match(await read('#fieldDialog'), /等他出来/)
  for (let i = 1; i <= 7; i++) await dlg('leaf-' + i)
  assert.match(await read('#fieldDialog'), /暂缓公布，等待核验/)
  await dlg('archive')
  assert.equal(await p.locator('#archiveList').inputValue(), '11')
  assert.doesNotMatch(await read('#pages'), /undefined|NaN/)
}
try {
  await mkdir(here, { recursive: true })
  p.setDefaultTimeout(20000)
  p.setDefaultNavigationTimeout(55000)
  const t = new Date('2026-12-30T01:00:00Z')
  await p.clock.install({ time: t })
  await p.clock.pauseAt(new Date(+t + 950))
  await open()
  await daylight()
  await night()
  await album()
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url])
  console.log(
    'PASS: one offline profile, twelve maximum scores, thirteen files, hidden final page and archive',
  )
} catch (e) {
  console.log(errors)
  await shot('fault')
  console.log((await p.locator('[open]').allInnerTexts()).join(' ').slice(0, 390))
  throw e
} finally {
  await close()
}
