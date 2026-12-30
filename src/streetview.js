import { clip, point, axis, angle, between, mix, names } from './field.js'
import {
  kiosk,
  markNames,
  destinations,
  streetView,
  streetOpen,
  tramAt,
  crossing,
  tramLength,
  screenAt,
} from './oriole.js'
import {
  W,
  H,
  tau,
  amber,
  snow,
  mint,
  rose,
  shade,
  chip,
  crew,
  extra,
  backdrop,
  box,
  oval,
  glow,
  dust,
  cone,
  ring,
  words,
  stroke,
  post,
  route,
  crop,
  drawPlate,
  sheetFrame,
  stepFrame,
} from './cinematography.js'
import { operatives } from './cast.js'

const clips = {
  walk: [0, 12, 0, 0],
  lift: [12, 12, 0, 18],
  answer: [24, 12, 18, 24],
  doubt: [36, 9, 42, 16],
  fold: [45, 9, 58, 14],
  glance: [54, 9, 72, 10],
  give: [63, 6, 82, 8],
  read: [69, 6, 90, 6],
}
export function duetPose(s, a) {
  const t = s.tick,
    elapsed = t - a.since
  let motion = a.behavior,
    progress = 0
  if (motion === 'read') progress = (1 - Math.cos((t + a.id * 4) * 0.094)) * 0.5
  if (motion === 'lift') progress = clip(elapsed / 14)
  if (motion === 'answer') {
    const start = a.id === 4 ? a.signalAt : a.nodAt
    progress = clip(
      a.id === 4
        ? t < start
          ? 0.3 * clip((t - start + 11) / 11)
          : t < start + 32
            ? 0.3 + (0.38 * (t - start)) / 32
            : 0.68 + (0.32 * (t - start - 32)) / 12
        : (t - start + 3) / 29,
    )
  }
  if (motion === 'doubt') progress = clip(elapsed / 29)
  if (motion === 'fold') progress = clip(elapsed / 20)
  if (motion === 'glance') progress = clip(elapsed / 27)
  if (motion === 'give') progress = clip(elapsed / 24)
  if (motion === 'stand') {
    motion = 'lift'
    progress = 1
  }
  if (motion === 'walk' && !a.moving) {
    motion = 'fold'
    progress = 1
  }
  return { motion, progress }
}
export function duetFrame(s, a, close = false) {
  let { motion, progress } = duetPose(s, a)
  if (close && motion === 'walk') {
    motion = 'fold'
    progress = 1
  }
  const [start, frames, hi, large] = clips[motion] || clips.lift
  if (close)
    return sheetFrame(38 + (a.id - 3), hi + Math.round(progress * (large - 1)), 0, 244, 276, 12, true)
  return sheetFrame(
    36 + (a.id - 3),
    start + (motion === 'walk' ? stepFrame(a) : Math.round(progress * (frames - 1))),
    a.face,
    119,
    146,
  )
}
function gestureLabel(s, a) {
  const o = s.ops
  const state = streetView(s)
  if (a.id === 3 && state.reply) return '点头回应'
  if (a.id === 4 && state.sign) return a.again ? '再次示警' : '两指示警'
  if (a.moving)
    return a.intention === 'clock' ? '往西走' : a.intention === 'stay' ? '回到原处' : '往东走'
  if (o.live && o.phase === 2 && a.behavior === 'give') return a.id === 3 ? '递出校样' : '展开存根'
  if (s.hard && o.phase === 2 && !o.live && a.physical)
    return a.id === 3
      ? a.intention === 'press'
        ? '摊开校样'
        : '收好校样'
      : a.intention === 'stay'
        ? '按住折缝'
        : '扶帽欲行'
  if (a.intention && (!o.live || o.phase >= 2)) return '去向 · ' + destinations[a.intention].name
  if (a.behavior === 'doubt' && s.tick - a.since < 29) return a.id === 4 ? '扶帽辨认' : '推镜核对'
  if (a.behavior === 'fold') return '收起纸页'
  if (a.behavior === 'glance') return '回头确认'
  if (a.id === 3) {
    if (a.nodAt) return '已读懂手势'
    if (a.sight.signal?.run) return '辨认手势'
    if (a.looked) return o.open ? '望向对街' : '看不见对街'
    return '低头看校样'
  }
  if (a.memory.some((m) => m.k === 'nod' || m.k === 'late')) return '确认回应'
  if (o.counter || a.memory.some((m) => m.k === 'error')) return '以为已回应'
  if (a.signalAt) return s.tick < a.signalAt ? '准备示警' : o.open ? '等待点头' : '视线被挡'
  return a.sight.badge?.run ? '辨认证件' : '低头看报'
}
export function closeStreet(c, images, s, width, height) {
  const o = s.ops
  for (let side = 0; side < 2; side++) {
    const a = side ? o.w : o.g
    const w = width * 0.5,
      y = height,
      x = w * side
    c.save()
    c.translate(x, 0)
    c.beginPath()
    c.rect(0, 0, w, y)
    c.clip()
    const cropSize = 260
    crop(c, images[34], a.x, a.y - 76, (cropSize * w) / y, cropSize, 0, 0, w, y)
    const grad = c.createLinearGradient(0, 0, 0, y)
    grad.addColorStop(0, '#071422b2')
    grad.addColorStop(0.33, '#15151e18')
    grad.addColorStop(1, '#031223a3')
    c.fillStyle = grad
    c.fillRect(0, 0, w, y)
    glow(c, w * 0.5, y * 0.46, w * 0.45, side ? '#ffcf83' : '#bbecff', 0.32)
    const h = Math.min(w * 2.38, y * 1.69)
    drawPlate(c, images, duetFrame(s, a, true), w * 0.5, h * 0.792 + y * 0.114, h)
    const color = side ? amber : snow
    const dark = c.createLinearGradient(0, y * 0.68, 0, y)
    dark.addColorStop(0, '#08142000')
    dark.addColorStop(0.72, '#081420ea')
    dark.addColorStop(1, '#081420ff')
    c.fillStyle = dark
    c.fillRect(0, y * 0.68, w, y * 0.32)
    words(c, w * 0.5, y * 0.881, gestureLabel(s, a), color, Math.min(28, w / 6.8, y * 0.135))
    box(c, 0, 0, w, 2, color, 0)
    if (side) box(c, -2, 0, 4, y, '#03101b', 0)
    c.restore()
  }
}
function billboard(c, s) {
  const a = screenAt(s)
  if (!a) return
  const { x, y } = a
  oval(c, x, y + 6, 160, 13, '#16172b55')
  c.save()
  c.translate(x, y)
  const tot = clip((s.tick - s.ops.panelAt + 11) / 11)
  c.scale(0.06 + 0.94 * tot, 1)
  for (const dx of [-133, 133]) {
    box(c, dx - 3, -96, 6, 96, '#68563e', 2)
    box(c, dx - 17, -7, 34, 9, '#182833', 2, '#dcba78')
  }
  const glass = c.createLinearGradient(-140, 0, 140, 0)
  glass.addColorStop(0, '#164357')
  glass.addColorStop(0.6, '#0c3140')
  glass.addColorStop(1, '#355758')
  box(c, -149, -110, 298, 98, glass, 4, '#d59d52', 4)
  for (let i = 0; i < 10; i++) {
    c.beginPath()
    c.moveTo(-145, -38 + i * 2)
    c.bezierCurveTo(-12, -61 + i * 2, 23, -19 + i, 145, -62 + i * 4)
    c.strokeStyle = '#eaca8caa'
    c.lineWidth = 1.02
    c.stroke()
  }
  words(c, -57, -74, '海港晚报', '#ffe6ae', 27)
  words(c, 74, -75, '影 像 巡 展', '#f9ca81', 18)
  box(c, -141, -103, 282, 84, null, 2, '#ceab6b', 1.5)
  c.restore()
}
function tram(c, images, s) {
  const front = tramAt(s)
  if (front < 0 || front > W + tramLength + 10) return
  const x = front - tramLength
  c.save()
  c.translate(x, 506)
  oval(c, tramLength / 2, -5, tramLength * 0.53, 30, '#20192455')
  for (let k = 0; k < 4; k++)
    box(c, 9 - k * 6, -42 + k * 2, tramLength - 20 + 6 * k, 49, '#130e1a33', 13)
  // A low, translucent reflection confined to wet cobbles.
  c.save()
  c.translate(0, 47)
  c.scale(1, -0.24)
  c.globalAlpha = 0.19
  c.drawImage(images[35], -6, 0, tramLength + 12, 214)
  c.restore()
  c.drawImage(images[35], -6, -212, tramLength + 12, 214)
  for (const x of [87, 181, 449, 542]) {
    c.save()
    c.translate(x, -20)
    c.rotate(s.tick * 0.31)
    for (let i = 0; i < 7; i++) {
      c.rotate(tau / 7)
      box(c, -0.71, 5, 1.42, 10, '#ebd5a163', 1)
    }
    c.restore()
  }
  glow(c, tramLength - 3, -61, 62, '#ffb434', 0.68)
  glow(c, tramLength - 2, -61, 16, '#fffcbb')
  c.restore()
}
function people(s) {
  const arr = []
  for (const [i, x, y, sign, speed, style] of [
    [0, 75, 369, 1, 12, 1],
    [1, 1514, 330, -1, 15, 0],
    [2, 516, 784, 1, 14, 4],
    [3, 1437, 622, -1, 15, 5],
    [4, 169, 676, -1, 13, 3],
    [5, 554, 279, 1, 11, 2],
    [6, 1256, 785, -1, 10, 3],
    [7, 387, 426, 0, 0, 4],
    [8, 273, 864, 0, 0, 1],
    [9, 1305, 250, 0, 0, 0],
    [10, 337, 622, -1, 12, 2],
    [11, 1132, 389, 1, 11, 5],
  ]) {
    const offset = (s.tick * speed) / 30
    let xx = x + offset * sign
    if (i === 0 || i === 1) xx = x + sign * Math.min(120, offset)
    if (i === 5) xx = x + Math.min(58, offset)
    const stopped = sign === 0 || xx !== x + offset * sign
    arr.push({
      x: xx,
      y,
      face: sign < 0 ? Math.PI : sign ? 0 : -1.29,
      stride: stopped ? i + s.tick / 21 : offset / 8 + i,
      moving: !stopped,
      style,
    })
  }
  return arr
}
function markers(c, s, opts) {
  const o = s.ops,
    p = o.plan,
    { g, w } = o,
    view = streetView(s)
  const u = opts.label
  const open = streetOpen(s)
  if (o.phase <= 1 && opts.intel) {
    const a = point(g.x, g.y - 18),
      b = point(w.x, w.y - 42)
    if (!open) {
      const k = screenAt(s) ? (589 - a.y) / (b.y - a.y) : 0.51
      const v = between(a, b, k)
      for (const p of [a, b]) stroke(c, [p, between(p, v, 0.87)], '#fdd49aee', 3.5, [10, 9])
      chip(
        c,
        v.x,
        v.y,
        screenAt(s) && o.phase === 1 && s.tick >= o.clear ? '展板遮挡' : '电车遮挡',
        amber,
        17,
        false,
        u,
      )
    } else {
      const col = view.reply ? snow : view.sign ? amber : '#fef2cf'
      stroke(c, [a, b], '#251f2d45', 6)
      stroke(c, [a, b], col, 3, [7, 8])
      if (view.sign || view.reply) {
        const k = (s.tick % 17) / 17
        const q = between(a, b, view.reply ? k : 1 - k)
        glow(c, q.x, q.y, 19, col)
        oval(c, q.x, q.y, 5, 5, col)
        chip(c, (a.x + b.x) / 2 + 83, 478, view.reply ? '点头回应' : '两指示警', col, 18, false, u)
      }
    }
    if (o.badgeAt && s.tick - o.badgeAt < 60) {
      stroke(
        c,
        [
          { x: s.team[0].x, y: s.team[0].y - 41 },
          { x: w.x, y: w.y - 42 },
        ],
        mint,
        3,
        [6, 8],
      )
    }
  }
  if (o.phase === 0 && p.badge && p.badge !== 'none' && !o.badgeAt) {
    const x = kiosk[p.badge]
    const col = mint
    stroke(c, [point(x, 401), point(x, 540)], col, 3, [6, 7])
    chip(c, x, 554, markNames[p.badge] + ' · 亮证', col, 17, true, u)
    for (const i of Object.values(kiosk))
      oval(c, i, 421, i === x ? 8 : 5, i === x ? 8 : 5, i === x ? col : snow, '#1b3842', 2)
  }
  for (const id of ['clock', 'press', 'bridge']) {
    const d = destinations[id],
      on = o.phase >= 2 && (p.paper === id || p.tail === id)
    const v = id === 'bridge'
    if (v && o.phase >= 2 && o.live && w.x >= 1110) continue
    chip(c, d.x + (v ? 56 : 0), v ? 714 : 165, d.name, on ? mint : amber, 20, on, u)
  }
  for (const a of [g, w]) {
    const label = a.id === 3 ? '灰衣人' : '黄雀',
      col = a.id === 3 ? snow : amber
    const far = a.y > 500
    const m = o.phase <= 1 && !o.live && a.intention ? ' · ' + destinations[a.intention].name : ''
    chip(c, a.x, a.y + (far ? 35 : -114), label + m, col, 18, false, u)
  }
  for (const [i, a] of s.team.entries()) {
    const partner = i === 1 ? g : w
    const flip = distBelow(a, partner) && a.y > partner.y
    const tag = i === 0 && a.behavior === 'badge' ? ' · 亮证' : ''
    let x = a.x,
      y = a.y + (flip ? 34 : -106)
    if (i === 2 && screenAt(s)) {
      x += 183
      y += 57
    }
    if (i === 1 && distBelow(a, g) && a.y < g.y) {
      x += 91
      y += 56
    }
    if (i === 1 && Math.abs(a.x - g.x) < 95 && a.y > g.y && g.y < 310) {
      x += 94
      y -= 32
    }
    if (i === 2 && Math.abs(a.x - w.x) < 135 && Math.abs(a.y - w.y) < 74) x -= 55
    chip(c, x, y, i + 1 + ' ' + names[i] + tag, operatives[i].color, 17, opts.selected === i, u)
  }
}
const distBelow = (a, b) => Math.abs(a.x - b.x) < 185 && Math.abs(a.y - b.y) < 155
export function drawStreet(c, images, s, opts) {
  const { w, g, phase, plan: p } = s.ops
  backdrop(c, images[34])
  if (opts.rain) dust(c, s.tick, 0, 31, W, H - 20, 60)
  if (!opts.clean && opts.intel) {
    if (phase < 2) {
      if (s.tick >= s.ops.cover - 43 && s.tick < s.ops.leave) cone(c, g, g.look, 491, 0.38, snow)
      if (s.tick > 26 && s.tick < s.ops.leave) cone(c, w, w.look, 480, 0.41, amber)
    }
    if (phase === 2 && !s.ops.live) {
      if (p.paper)
        route(
          c,
          [
            s.team[1],
            ...(p.paper === 'clock' ? [point(520, 252), point(199, 251)] : []),
            destinations[p.paper],
          ],
          rose,
        )
      if (p.tail) route(c, [s.team[2], destinations[p.tail]], amber)
    }
    if (phase === 1 && !s.ops.live && p.return === 'screen')
      route(c, [s.team[2], point(810, 589)], amber)
    if (phase === 0 && !s.ops.live) route(c, [s.team[0], w], mint, 2)
  }
  const all = [...s.team, g, w, ...people(s)]
  const special = [
    { y: 506, render: () => tram(c, images, s) },
    { y: 594, render: () => billboard(c, s) },
  ]
  for (const a of [...all, ...special].sort((a, b) => a.y - b.y)) {
    if (a.render) a.render()
    else if (a.id == null) extra(c, images, a, a.style, 101)
    else if (a.id <= 2) crew(c, images, s, a, opts)
    else {
      shade(c, a)
      if (!opts.clean) ring(c, a, a.id === 3 ? snow : amber, true)
      drawPlate(c, images, duetFrame(s, a), a.x, a.y, 130)
    }
  }
  if (!opts.clean) markers(c, s, opts)
}
