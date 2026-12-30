import { clip, point, axis, between, mix } from './field.js'
import {
  posts,
  plot,
  berth,
  pole,
  hull,
  names,
  banner,
  negative,
  windows,
  crew,
  read,
  stream,
  viewNote,
} from './beacon.js'
import { pressFrame } from './arcade.js'
import {
  W,
  H,
  mint,
  snow,
  amber,
  box,
  oval,
  chip,
  words,
  shade,
  crop,
  backdrop,
  stroke,
  ring,
  route,
  glow,
  drawPlate,
  operativeFrame,
} from './cinematography.js'
const calm = '#88eefa',
  danger = '#ff9f93'
const side = [mint, amber]
const waves = (t, x, y, span, h, f) =>
  Array.from({ length: 23 }, (_, i) => {
    const n = i / 22
    return point(
      x + (n - 0.5) * span,
      y + h * Math.sin((n + f) * 5.65 + t * 0.061) + 0.55 * Math.cos(n * 6.5 + t * 0.042),
    )
  })
function surf(c, t, live) {
  const n = live ? 81 : 46
  c.save()
  for (let i = 0; i < n; i++) {
    const y = 76 + ((i * 21.655 + Math.sin(i * 49.2) * 15 + t * 0.237) % 673)
    const x = 340 + ((i * 7633.71) % 915) + 9 * Math.sin(i * 0.23 + t * 0.031)
    const wind = (t * 0.017 + i * 3.005) % 5
    const width = 15 + Math.sin(i * 1.1 + wind) * 13
    c.globalAlpha = 0.04 + Math.abs(Math.sin(i + t * 0.021)) ** 4 * 0.23
    stroke(c, waves(t, x, y, 3.65 * width, 2.7, i), '#b2f3ff', 1 + (i % 3) * 0.42)
    if (i % 5 === 1) glow(c, x + 0.5 * width, y - 1, 5, '#e6fbff')
  }
  c.restore()
  const a = 0.82 + Math.sin(t * 0.026) * 0.27
  glow(c, 173, 64, 61, '#ff8561', 0.68 * a)
  glow(c, 173, 64, 43, '#ffbf62', 0.74 * a)
  glow(c, 173, 64, 27, '#fff5c0', 0.75 * a)
}
function spray(c, b, t) {
  for (const [i, p] of b.trail.entries()) {
    const progress = (i + 1) / (b.trail.length + 1),
      k = 1 - progress
    const w = 24 + k * 31
    for (const d of [-1, 1]) {
      const x = p.x + d * w + Math.cos(t * 0.245 + i * 0.64) * 4
      const y = p.y + Math.sin(i + t * 0.22) * 3
      oval(c, x, y, 3 + 12 * progress, 4.6, progress < 0.42 ? '#95e5f237' : '#aeebf29f')
      for (let j = 0; j < 4; j++) {
        const u = t * 0.208 + i * 33 + j * 2.41
        oval(c, x + Math.sin(u) * (12 + 13 * k), y + Math.cos(u) * 9, 2.5, 1.6, '#eaffffb1')
      }
    }
  }
}
function boat(c, image, b, t, z = 1) {
  const q = Math.floor((b.face * 8) / Math.PI + 0.5)
  const f = (((q % 16) + 16) % 16) + 16 * b.id
  c.save()
  c.translate(b.x, b.y)
  c.scale(z, z)
  const wave = Math.sin(t * 0.126 + b.id * 1.7)
  oval(c, 0, 5, 55, 20, '#011d3196')
  oval(c, 4, 12, 63, 24, '#45a4b327', '#99e8e63b', 1.8)
  c.translate(0, -8 + 2.2 * wave)
  c.rotate(0.021 * wave)
  c.drawImage(image, (f % 8) * 288, Math.floor(f / 8) * 288, 288, 288, -81, -81, 162, 162)
  c.restore()
}
function buoy(c, image, p, t, id, lit, z = 1) {
  c.save()
  c.translate(p.x, p.y)
  c.scale(z, z)
  oval(c, 0, 5, 38, 16, '#072135aa')
  for (let j = 0; j < 3; j++) {
    const f = (t / 51 + id * 0.77 + j / 3) % 1
    c.save()
    c.globalAlpha = 0.3 * (1 - f)
    oval(c, 0, 2, 38 + f * 42, 12 + f * 25, null, lit ? mint : snow, 2)
    c.restore()
  }
  const a = Math.sin(id + t * 0.119)
  c.translate(0, a * 2 - 16)
  c.rotate(a * 0.059)
  c.drawImage(image, 0, 4 * 288, 288, 288, -73, -73, 146, 146)
  glow(c, 0, -36, lit ? 54 : 32, lit ? mint : '#ffe79b', lit ? 0.74 : 0.43 + 0.24 * a)
  glow(c, 0, -36, 17, lit ? '#eafff4' : '#fff3aa', 0.82)
  c.restore()
}
function station(c, o, v, i, u) {
  const x = i ? 1362 : 223,
    z = side[i],
    line = i ? 1 : -1
  const center = o.station[i]
  stroke(c, [berth(i, 0), berth(i, 4)], '#07182893', 10)
  stroke(c, [berth(i, 0), berth(i, 4)], z + '9e', 3, [8, 6])
  chip(c, x, 59, hull[i], z, 23, true, u)
  for (let j = 0; j < 5; j++) {
    const active = j === v.target[i]
    const p = berth(i, j),
      d = (j - center) * stream(o)
    const valid = Math.abs(d) <= 1 && !(d === -1 && o.cooling)
    const color = active ? (v.reason ? danger : z) : valid ? snow : '#89a5b0'
    stroke(c, [p, point(x - 34 * line, p.y)], color + '92', 1.91, [4, 5])
    oval(c, p.x, p.y, 31, 15, color + '36', color, active ? 4 : 2)
    const x0 = x - 24 * u,
      y0 = p.y - 21 * u
    box(c, x0, y0, 48 * u, 42 * u, active ? color : '#071f2af7', 7, color, active ? 4 : 2)
    words(c, x, p.y - 1, '' + (j + 1), active ? '#061928' : color, 23 * u)
    if (valid && d && d === -1) chip(c, x + 67 * line, p.y, '逆', amber, 17, false, u)
  }
  if (center !== v.target[i]) route(c, [berth(i, center), berth(i, v.target[i])], z, 6)
}
function coastTeam(c, images, s, opts) {
  const o = s.ops
  for (const a of [...s.team, o.ward].sort((a, b) => a.y - b.y)) {
    const color = crew[a.id]?.color || danger
    const x = a.id === 0 ? operativeFrame({ ...a, id: 2 }, s.tick) : pressFrame(a, s.tick)
    shade(c, a, 1.12)
    if (!opts.clean) ring(c, a, color, a.id === opts.selected)
    drawPlate(c, images, x, a.x, a.y, 141)
    if (!opts.clean && !o.live) {
      const n = crew[a.id]?.name || '沃德'
      chip(c, a.x, a.y + 47, n, color, 19, false, Math.min(opts.label, o.phase === 4 ? 1.05 : 1.32))
    }
  }
}
function leg(c, images, s, opts) {
  const o = s.ops
  const u = clip(opts.label, 1.02, 1.45)
  const v = o.trip || plot(o)
  const plan = !o.live,
    show = !opts.clean
  const a = berth(0, v.target[0]),
    b = berth(1, v.target[1]),
    line = v.reason ? danger : snow
  const shot = o.live && v.shot != null,
    light = shot ? 1 - clip((s.tick - v.shot) / 20) : 0
  if (show) {
    if (plan) for (const i of [0, 1]) station(c, o, v, i, u)
    const p = o.boats
    if (!v.reason && opts.intel) {
      if (!plan || v.dir.some(Boolean)) {
        stroke(c, p, '#08111e98', 7)
        stroke(c, p, '#4dc7d781', 2.8, [10, 10])
      }
      for (const i of posts) {
        const pt = pole(o, i)
        const aim = between(a, b, [1 / 3, 0.5, 2 / 3][i])
        if (Math.abs(aim.y - pt.y) > 2) {
          stroke(c, [point(pt.x, pt.y), aim], '#ffe8c384', 2, [5, 6])
          oval(c, aim.x, aim.y, 5, 5, snow)
        }
      }
    }
    stroke(c, [a, b], '#08151cd7', 9)
    stroke(c, [a, b], line, shot ? 6 : 4, plan ? [] : [16, 8])
  }
  for (const i of posts) {
    const p = pole(o, i)
    const recorded = read(o, i),
      ready = v.fresh.includes(i)
    const mark = recorded ? mint : ready && !s.hard ? amber : snow
    buoy(c, images[52], p, s.tick, i, recorded)
    if (show) {
      if (s.hard || !ready || v.reason) oval(c, p.x, p.y, 27, 13, '#081b2866', mark, 3)
      else oval(c, p.x, p.y, 32, 16, mark + '31', mark, 4)
      stroke(c, [point(p.x - 10, p.y), point(p.x + 10, p.y)], snow, 2.8)
      stroke(c, [point(p.x, p.y - 9), point(p.x, p.y + 9)], snow, 2.8)
      const offset = i === 1 ? -104 : 64
      chip(c, p.x, p.y + offset, names[i] + (recorded ? ' ✓' : ''), mark, 21, recorded, u)
    }
    if (shot && ready) {
      glow(c, p.x, p.y - 37, 147, amber, light * 0.83)
      glow(c, p.x, p.y - 37, 81, '#fffdf7', light)
    }
  }
  for (const boatState of o.boats) {
    if (opts.rain) spray(c, boatState, s.tick)
    boat(c, images[52], boatState, s.tick)
    if (shot && light) glow(c, boatState.x, boatState.y - 28, 95, snow, 0.78 * light)
  }
  if (show) {
    const now = stream(o)
    const msg = v.reason
      ? '拖船冲突'
      : o.cooling
        ? '拖船收缆'
        : v.tow !== -1
          ? '拖带 ' + hull[v.tow]
          : '拖船待命'
    chip(
      c,
      797,
      59,
      '第 ' + (o.moves + 1) + ' 潮　' + (now > 0 ? '↓ 南' : '↑ 北') + '　·　' + msg,
      v.reason ? danger : snow,
      21,
      false,
      u,
    )
  }
}
// Inspect only the top strip as the newsroom received it. The prints
// retained by Ward are opened at full aperture after the comparison.
function film(c, images, o, i, x, y, z, labels = true) {
  const { back } = negative(o, i)
  const chosen = i === o.plan.film
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  if (labels) {
    if (chosen) glow(c, 0, 0, 312, amber, 0.37)
    box(c, -218, -147, 436, 367, '#efe5c9', 5, chosen ? amber : '#453c30', chosen ? 8 : 3)
  }
  c.save()
  if (back) c.scale(-1, 1)
  const image = images[i === o.forged ? 54 : 53],
    k = labels ? 0.49 : 0.375
  c.drawImage(image, 0, 0, image.width, image.height * k, -200, labels ? -125 : -200, 400, k * 400)
  c.restore()
  if (labels) {
    for (let j = 0; j < 12; j++) box(c, -191 + j * 33, 89, 19, 9, '#776442', 2)
    words(c, -194, 150, '底片 ' + windows[i], '#493a28', 29, 'left')
    words(c, 190, 150, chosen ? '点此翻面' : '取景 ' + (i + 1), '#594e3a', 25, 'right')
    if (chosen) box(c, -195, 189, 390, 7, '#a45921', 1)
  }
  c.restore()
}
function reading(c, images, s, opts) {
  const o = s.ops
  if (opts.clean) return
  box(c, 0, 0, W, 782, '#031724a6', 0)
  chip(c, 793, 79, '堤岸连拍　/　灯塔在西　·　长线朝东', snow, 25, false, clip(opts.label, 1, 1.45))
  for (const i of posts) {
    const p = banner(i),
      chosen = o.plan.film === i
    film(c, images, o, i, p.x, p.y - 27, chosen ? 1.036 : 0.963)
  }
  if (o.live && o.trip?.ready != null && s.tick - o.trip.ready >= 36) {
    chip(
      c,
      793,
      727,
      s.found.glue ? '照片社送检　·　伞柄有接缝' : '这一帧的前后景一致',
      s.found.glue ? mint : amber,
      24,
      true,
      1.17,
    )
  }
}
function release(c, images, s, opts) {
  if (opts.clean) return
  const o = s.ops
  box(c, 0, 0, W, 773, '#0918257d', 0)
  chip(c, 793, 83, '完整画幅　·　被换掉的值班证', amber, 25, false, clip(opts.label, 1, 1.45))
  for (const [i, id] of [53, 54].entries()) {
    c.save()
    c.translate(514 + 563 * i, 426)
    c.rotate(i ? 0.022 : -0.034)
    box(c, -251, -250, 502, 564, '#ecdbb5', 4, '#ac8453', 3)
    c.drawImage(images[id], -232, -232, 464, 464)
    const x = 42,
      y = 96
    oval(c, x, y, 71, 85, null, i ? '#ffe1a1' : '#fff3c5', 4.5)
    words(
      c,
      0,
      272,
      i ? '先声简报　/　' + windows[o.forged] + ' 片' : '沃德留存　/　原片',
      i ? '#94382a' : '#22554b',
      30,
    )
    c.restore()
  }
}
export function bay(c, images, s, opts) {
  const o = s.ops
  backdrop(c, images[51])
  surf(c, s.tick, opts.rain)
  if (o.phase < 3) leg(c, images, s, opts)
  else {
    for (const b of o.boats) boat(c, images[52], b, s.tick)
    for (const i of posts) buoy(c, images[52], pole(o, i), s.tick, i, true)
    if (o.phase === 3) reading(c, images, s, opts)
    else release(c, images, s, opts)
  }
  coastTeam(c, images, s, opts)
}
export function fieldGlass(c, images, s, w, h) {
  const o = s.ops
  c.save()
  c.scale(w / 600, h / 282)
  if (o.phase === 3) {
    box(c, 0, 0, 600, 282, '#061a27', 0)
    const n = o.plan.film
    film(c, images, o, n, 300, 294, 1.49, false)
    box(c, 0, 218, 600, 64, '#071720e1', 0)
    words(c, 300, 250, '底片 ' + windows[n] + '　·　' + viewNote(o, n), snow, 25)
  } else {
    crop(c, images[51], 712, 432, 710, 340, 0, 0, 600, 282)
    const v = o.phase < 3 ? o.trip || plot(o) : plot(o)
    const id = o.phase < 3 ? (v.tow !== -1 ? v.tow : v.dir[1] && !v.dir[0] ? 1 : 0) : 1
    boat(c, images[52], { ...o.boats[id], x: 141, y: 161 }, s.tick, 1.93)
    box(c, 278, 14, 310, 254, '#051825ea', 4, side[id] + '89', 2)
    if (o.phase === 4) {
      words(c, 433, 64, '公开信号已关', amber, 26)
      words(c, 433, 140, '三台仪器均在运行', mint, 24)
      words(c, 433, 211, '21:40　望潮湾', snow, 23)
    } else {
      for (let i = 0; i < 3; i++) {
        const seen = read(o, i)
        const delta = v.offsets[i]
        const text = seen
          ? '已取样'
          : s.hard || v.reason
            ? '待取样'
            : delta === 0
              ? '正对圆心'
              : delta > 0
                ? '线在南侧'
                : '线在北侧'
        words(c, 305, 62 + 78 * i, names[i], snow, 25, 'left')
        words(c, 560, 62 + 78 * i, text, seen ? mint : !s.hard && !delta ? amber : snow, 24, 'right')
      }
    }
  }
  c.restore()
}
