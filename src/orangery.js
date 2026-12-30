import { clip, dist, axis, point, between } from './field.js'
import {
  cards,
  groups,
  corner,
  partners,
  ids,
  gone,
  imagine,
  spot,
  outside,
  hedges,
  gap,
  visible,
  dir,
} from './letters.js'
import { duetFrame } from './streetview.js'
import { pressFrame } from './arcade.js'
import {
  amber,
  mint,
  snow,
  words,
  box,
  chip,
  stroke,
  drawPlate,
  ring,
  crop,
  glow,
  shade,
  route,
  backdrop,
  dust,
  oval,
} from './cinematography.js'
const colors = ['#ffca69', '#7ef4e1', '#f3b5da']
const badge = ['#a46321', '#176d6a', '#874269']
const pillar = ['编', '译', '证']
const fog = '#a3b2c3',
  danger = '#ff9183'
function water(c, t) {
  const s = t / 30
  c.save()
  c.globalAlpha = 0.36
  for (let j = 0; j < 6; j++) {
    const f = (j / 6 + t / 95) % 1
    oval(c, 789, 492, 98 + f * 38, 60 + f * 21, null, '#caf5fa64', 2)
  }
  for (let n = 0; n < 46; n++) {
    const a = 2.4 * n
    const f = (s * 0.6 + n * 0.179) % 1
    const x = 790 + Math.cos(a) * (68 + 46 * f),
      y = 472 + Math.sin(a) * (28 + 29 * f) + f * f * 44 - 65 * f * (1 - f)
    oval(c, x, y, 1.5, 2 + f * 1.2, '#ecfafb')
  }
  c.restore()
}
function planter(c, x, y) {
  c.save()
  c.translate(x, y)
  shade(c, { x: 2, y: 2 }, 1.06)
  oval(c, 0, 0, 41, 16, '#61472e', '#dfc18a', 3)
  box(c, -40, -28, 80, 28, '#836543', 5)
  for (let k = 0; k < 8; k++) box(c, -36 + k * 10, -26, 3, 28, '#c3a36e', 2)
  oval(c, 0, -26, 45, 19, '#3c3027', '#dbc794', 5)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        r = 38 + (((i + j) * 49) % 32),
        d = (j + 1) * 23
      const dx = r * Math.cos(a),
        dy = -d + Math.sin(a) * 21
      c.save()
      c.translate(0, -24)
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(0.34 * dx - 8, dy - 39, dx, dy)
      c.quadraticCurveTo(0.44 * dx + 9, dy - 29, 0, 0)
      c.fillStyle = ['#0e382c', '#124635', '#2f6b36', '#73773e', '#30563f'][(i + j) % 5]
      c.fill()
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(0.48 * dx, dy - 33, dx, dy)
      c.strokeStyle = '#d4d86098'
      c.lineWidth = 0.9
      c.stroke()
      c.restore()
    }
  for (let j = 0; j < 5; j++) {
    const a = j * 2.47
    const p = { x: Math.cos(a) * 28, y: -70 + Math.sin(a) * 29 }
    oval(c, p.x, p.y, 7, 7, '#bd6424', '#473d0b', 1)
    oval(c, p.x - 1, p.y - 3, 4, 3, '#ffb53a')
  }
  c.restore()
}
function paper(c, x, y, i, on, used, u) {
  c.save()
  c.translate(x, y)
  c.rotate((i - 1) * 0.066)
  c.scale(u, u)
  const r = on ? 2 : 1
  if (on) glow(c, 0, 0, 148, colors[i], 0.5)
  box(c, -79, -54, 158, 117, used ? '#182932ed' : '#f3dfb4', 3, on ? colors[i] : '#624726', 2 * r)
  if (!used) {
    box(c, -79, -54, 158, 35, badge[i], 2)
    for (let j = 0; j < 4; j++) box(c, -56, -4 + 9 * j, 52 - j * 5, 3, '#886749', 0.5)
    oval(c, 38, 14, 24, 24, badge[i], '#e8b46b', 2)
    words(c, 38, 14, pillar[i], '#fff1c4', 22)
    words(c, 0, -36, groups[i] + '委托', '#fff6d9', 19)
    words(c, -22, 43, partners[i], '#37271a', 18)
  } else {
    words(c, 0, -18, partners[i], colors[i], 21)
    words(c, 0, 20, '已交还 ✓', snow, 19)
  }
  c.restore()
}
export function duanPose(a, t, close = false) {
  const id = a.role === 'gu' ? 4 : 3
  return duetFrame({ tick: t }, { ...a, id, behavior: a.moving ? 'walk' : a.behavior }, close)
}
function drawPerson(c, images, s, a, alpha, opts) {
  const frame = a.id === 0 || a.role === 'duan' ? duanPose(a, s.tick) : pressFrame(a, s.tick)
  c.save()
  c.globalAlpha = alpha
  shade(c, a, 1.01)
  if (!opts.clean) ring(c, a, a.id === 3 ? snow : colors[a.id], a.id === opts.selected)
  drawPlate(c, images, frame, a.x, a.y, a.id === 3 ? 155 : 143)
  c.restore()
}
function map(c, s, v, u) {
  const o = s.ops,
    chosen = o.plan.card
  const current = o.seat
  const stops = Array.from({ length: 65 }, (_, i) => spot(i / 8))
  stroke(c, stops, '#13243396', 8)
  stroke(c, stops, '#f2e4bcdb', 2.6, [9, 8])
  const a = outside(o.at[chosen])
  if (!v.held) {
    const line = [a, ...[0.25, 0.5, 0.75, 1].map((t) => outside(o.at[chosen] + t * o.rate[chosen]))]
    stroke(c, line, '#061427d4', 9)
    route(c, line, colors[chosen], 4.7)
  }
  const target = spot(v.target)
  if (!s.hard && v.meet) glow(c, target.x, target.y, 93, mint, 0.53)
  if (current !== v.target) {
    const p = [0, 0.25, 0.5, 0.75, 1].map((i) => spot(o.seat + v.step * i))
    route(c, p, snow, 5)
  }
  for (let i = 0; i < 8; i++) {
    const chosen = i === v.target,
      ready = gap(i, current) <= 1
    const p = spot(i)
    oval(
      c,
      p.x,
      p.y,
      27,
      14,
      chosen ? '#a8f6fc7e' : '#0f212995',
      chosen ? snow : ready ? mint : '#e6e5df95',
      3,
    )
    if (ready) oval(c, p.x, p.y, 35, 19, null, chosen ? snow : mint, 2)
    const name = corner[i] + (chosen ? ' ●' : '')
    const offset = i === 0 || i === 1 || i === 7 ? 56 : i === 6 || i === 2 ? 58 : 65
    chip(
      c,
      p.x,
      p.y + offset,
      name,
      chosen ? snow : ready ? mint : '#dbe4e5',
      chosen ? 22 : 20,
      chosen,
      u,
    )
  }
}
function caption(c, s, a, alpha, u, labels) {
  const o = s.ops,
    i = a.id
  const color = i === 3 ? snow : colors[i]
  let label = i === 3 ? '段砚' : partners[i]
  const stale = alpha < 0.9
  if (stale) label += ' · 旧影'
  else if (!o.live && i === o.plan.card) {
    label += o.plan.wait ? ' · 留步' : o.rate[i] === 1 ? ' · 顺' : ' · 逆'
  }
  const x = clip(a.x, 132, 1455)
  let y = clip(a.y - 139, 37, 910),
    left = x
  // Prefer vertical separation, then use the free spaces left/right
  // of the three doors. Test the final coordinates, including clamps.
  const gap = 43 * u,
    column = 163 * u
  for (const [ix, iy] of [
    [0, 0],
    [0, -1],
    [0, -2],
    [0, -3],
    [1, 0],
    [-1, 0],
    [1, -1],
    [-1, -1],
    [2, 0],
    [-2, 0],
    [0, 1],
  ]) {
    const trial = { x: x + ix * column, y: y + iy * gap }
    if (trial.y < 32 || trial.y > 942 || trial.x < 112 || trial.x > 1474) continue
    if (labels.some((p) => Math.abs(p.x - trial.x) < column - 1 && Math.abs(p.y - trial.y) < gap - 1))
      continue
    if (Math.abs(trial.x - x) > 200 || iy !== 0)
      stroke(c, [point(a.x, a.y - 110), trial], stale ? fog : color, 2, [4, 5])
    labels.push(trial)
    y = trial.y
    left = trial.x
    break
  }
  chip(c, left, y, label, stale ? fog : color, 20, !stale && i !== 3 && i === o.plan.card, u)
}
function tell(c, s, images, opts) {
  const o = s.ops
  const k = s.ops.plan.card
  const prep = !o.live
  const u = clip(opts.label, 1, 1.42)
  const v = o.session || imagine(o, o.plan, s.hard)
  if (!opts.clean && opts.intel && prep) map(c, s, v, u)
  const items = [{ a: o.duan, alpha: 1 }]
  for (const a of s.team) {
    if (gone(o, a.id)) continue
    const fresh = k === a.id || visible(o.duan, a) || (v.noticed.includes(a.id) && v.ready != null)
    const memory = o.last[a.id]
    if (!fresh && opts.clean) continue
    if (!fresh) {
      const p = outside(memory.at)
      items.push({
        a: {
          ...a,
          ...p,
          face: axis(p, outside(memory.at + memory.dir)),
          moving: false,
          behavior: a.id === 0 ? 'stand' : 'idle',
        },
        alpha: 0.4,
      })
    } else items.push({ a, alpha: 1 })
  }
  // Keep bodies on separate sides of each mark when they meet.
  for (let j = 0; j < items.length; j++) {
    const a = items[j]
    const close = items.filter((x) => dist(x.a, a.a) < 76)
    if (close.length > 1) {
      const n = close.indexOf(a)
      a.base = point(a.a.x + 67 * (n - (close.length - 1) * 0.5), a.a.y)
    }
  }
  for (const q of items) if (q.base) q.a = { ...q.a, ...q.base }
  items.sort((a, b) => a.a.y - b.a.y)
  for (const { a, alpha } of items) drawPerson(c, images, s, a, alpha, opts)
  if (opts.clean) return
  if (v.noticed.length && v.ready && o.session?.stage === 'gesture') {
    for (const i of v.noticed) {
      const a = s.team[i]
      stroke(c, [point(a.x, a.y - 81), point(o.duan.x, o.duan.y - 64)], danger, 4, [7, 5])
    }
  }
  if (prep) {
    for (const i of ids) paper(c, cards[i].x, cards[i].y, i, k === i, gone(o, i), clip(u, 0.93, 1.27))
  } else {
    if (v.stage === 'signal' || v.stage === 'gesture') {
      const t = v.stage === 'signal' ? s.tick - v.from : s.tick - v.ready
      c.save()
      c.translate(793, 496)
      const scale = 0.65 + 0.31 * clip(t / 8)
      c.scale(scale, scale)
      if (v.stage === 'gesture' && v.noticed.length > 0)
        chip(c, 0, 0, '有人看见 · 收信', danger, 24, true, u)
      else paper(c, 0, 0, k, true, !!v.evidence, u)
      c.restore()
    }
  }
  const labels = []
  const order = items.slice().sort((a, b) => b.alpha - a.alpha || b.a.y - a.a.y)
  for (const { a, alpha } of order) {
    if (!o.live || alpha === 1) caption(c, s, a, alpha, Math.min(1.32, u), labels)
  }
  if (v.stage === 'gesture' && v.meet && !v.noticed.length) {
    const t = clip((s.tick - v.ready - 6) / 19)
    const q = items.find((r) => r.a.id === 3),
      recipient = items.find((r) => r.a.id === k)
    if (!recipient) return
    const p = between(q.a, recipient.a, t)
    c.save()
    c.translate(p.x, p.y - 58 - 24 * Math.sin(t * Math.PI))
    c.rotate(-0.15 - 0.25 * t)
    box(c, -17, -11, 34, 22, '#ffe6ac', 2, '#73481d')
    stroke(c, [point(-17, -10), point(0, 2), point(17, -10)], '#a88358', 2)
    oval(c, 0, 1, 4, 4, badge[k])
    c.restore()
  }
}
export function garden(c, images, s, opts) {
  const o = s.ops
  backdrop(c, images[50])
  water(c, s.tick)
  for (const p of hedges) planter(c, ...p)
  if (opts.rain) dust(c, s.tick, 180, 117, 1421, 870, 85, '#f9da99')
  if (o.phase !== 3) return tell(c, s, images, opts)
  const cast = o.live ? [...s.team, o.duan] : [o.duan]
  for (const a of cast.sort((a, b) => a.y - b.y)) drawPerson(c, images, s, a, 1, opts)
  if (!opts.clean && !o.live) {
    c.save()
    c.translate(790, 489)
    c.rotate(-0.037)
    box(c, -267, -151, 534, 295, '#f4e7c1', 5, '#583c20', 4)
    words(c, 0, -91, '致　遗　失　黄　伞　的　人', '#774534', 28)
    stroke(c, [point(-221, -61), point(221, -61)], '#a17452', 2)
    words(c, 0, -14, '你的文章是我撤的。', '#482f25', 28)
    words(c, 0, 37, '署名可以重写，门牌号不能。', '#482f25', 28)
    words(c, 143, 104, '海港晚报　·　旧刊', '#856d4b', 21)
    c.restore()
  }
}
export function windowView(c, images, s, W, H) {
  const o = s.ops,
    v = o.session || imagine(o, o.plan, s.hard)
  const a = o.duan,
    i = o.plan.card
  c.save()
  c.scale(W / 600, H / 282)
  crop(c, images[50], 521, 322, 552, 293, 0, 0, 600, 282)
  box(c, 0, 0, 600, 282, '#07162690', 0)
  drawPlate(c, images, duanPose(a, s.tick, true), 122, 305, 393)
  box(c, 242, 12, 346, 258, '#071825ec', 4, colors[i], 2)
  if (o.phase === 3) {
    words(c, 265, 49, '三封委托　/　已交还', amber, 26, 'left')
    for (const [j, f] of o.seals.entries())
      words(
        c,
        265,
        102 + 57 * j,
        '第 ' + f.round + ' 轮    ' + corner[f.at] + ' · ' + partners[f.k],
        colors[f.k],
        22,
        'left',
      )
    c.restore()
    return
  }
  words(c, 265, 50, '段砚  /  ' + groups[i] + '委托', colors[i], 27, 'left')
  words(c, 265, 109, partners[i] + '在' + corner[o.at[i]], snow, 26, 'left')
  words(c, 265, 166, '去向    ' + corner[v.next[i]] + (v.held ? ' · 等' : ' →'), amber, 26, 'left')
  const msg = o.live
    ? v.noticed.length && v.ready != null
      ? '收信，退后'
      : v.evidence
        ? '委托已收回'
        : '沿廊会面'
    : (v.held ? '下次折返 · ' : '下次继续 · ') + dir(v.flip[i])
  words(c, 265, 226, msg, mint, 25, 'left')
  c.restore()
}
