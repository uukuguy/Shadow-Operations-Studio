import { between, clip, mix, point } from './field.js'
import {
  box,
  chip,
  crop,
  drawPlate,
  glow,
  backdrop,
  mint,
  amber,
  rose,
  snow,
  words,
  ring,
  shade,
  crew,
  oval,
  stroke,
  dust,
  operativeFrame,
} from './cinematography.js'
import { pressFrame } from './arcade.js'
import { seats, files, offices, short, links, count, marks, objections } from './exchange.js'
import {
  orders,
  papers,
  station,
  desks,
  tags,
  byline,
  answer,
  headline,
  statements,
  stampSpot,
  members,
  newlines,
  response,
  predicted,
} from './hearing.js'
const danger = '#ff9180',
  sky = '#a6dbff'
const colors = [mint, sky, amber]
function rule(c, x, y, w, color = '#574732', height = 2) {
  c.fillStyle = color
  c.fillRect(x, y, w, height)
}
function paper(c, images, s, i, large = false) {
  const o = s.ops
  const p = papers[i]
  const current = o.plan.lead === i
  const age = s.tick - o.from
  c.save()
  c.translate(p.x, p.y - (current ? 15 : 0))
  c.rotate(current ? -0.006 : [-0.046, 0.014, 0.049][i])
  if (current) {
    c.shadowColor = '#030b0a'
    c.shadowBlur = 25
    c.shadowOffsetY = 15
    box(c, -228, -307, 456, 614, amber, 5)
    c.shadowBlur = 0
    c.shadowOffsetY = 0
  }
  box(c, -218, -288, 448, 596, '#180e0977', 2)
  c.save()
  c.rotate(-0.032)
  box(c, -210, -289, 425, 590, '#a69571', 3)
  c.restore()
  const g = c.createLinearGradient(-218, -296, 218, 296)
  g.addColorStop(0, '#f3e6c3')
  g.addColorStop(0.35, '#fff5d9')
  g.addColorStop(0.67, '#efdfbc')
  g.addColorStop(1, '#bca885')
  box(c, -218, -296, 436, 592, g, 3)
  const ink = '#30251f'
  words(c, -183, -246, '先 声', ink, 41, 'left', 900)
  words(c, 179, -246, '备选　0' + (i + 1), '#684c36', 27, 'right')
  rule(c, -183, -207, 366, ink, 6)
  rule(c, -183, -196, 366, ink)
  words(c, 0, -146, orders[i][0], ink, 50, 'center', 900)
  c.save()
  c.beginPath()
  c.rect(-181, -94, 362, 173)
  c.clip()
  c.filter = 'grayscale(78%) sepia(36%) contrast(99%)'
  crop(c, images[[51, 41, 49][i]], 813, [395, 446, 369][i], 1530, 732, -181, -94, 362, 173)
  // The desk editor has cropped the same three witnesses to the object
  // in each hand. The hearing restores the space and the missing words.
  const role = ['shen', 'lin', 'xu'][i]
  const sitter = { id: i, role, face: [0.79, 1.57, 2.36][i], behavior: 'hold' }
  drawPlate(c, images, pressFrame(sitter, 24), [-53, 21, 57][i], 162, 306)
  c.restore()
  rule(c, -181, -94, 362, '#3d2a1b91', 3)
  rule(c, -181, 76, 362, '#3d2a1b91', 3)
  words(c, 0, 117, orders[i][1], ink, large ? 37 : 34)
  rule(c, -180, 151, 360)
  for (let j = 0; j < 2; j++)
    for (let k = 0; k < 9; k++)
      rule(c, -180 + 185 * j, 167 + k * 11, 174 - (k === 8 ? (j ? 36 : 71) : k % 5), '#5c4a346e', 4)
  if (!current && o.plan.lead != null) box(c, -218, -296, 436, 592, '#2d251c33', 3)
  if (current) {
    for (let j = 0; j < 2; j++) {
      const u = o.live ? clip((age - 11 - j * 9) / 9) : 0.98
      if (!u) continue
      const y = -108 + j * 6
      stroke(
        c,
        [point(-164 + 8 * j, y), point(mix(-164, 158, u), y - 6 * u)],
        o.live ? '#c62f1c' : '#a6672c81',
        o.live ? (j ? 4 : 6) : 2.7,
      )
    }
    if (o.live && age > 27) {
      c.rotate(-0.12)
      box(c, -109, 184, 210, 73, '#f5e8c7ed', 0, '#a32e24', 6)
      words(c, -4, 222, '先发这一版', '#a32e24', 32)
    }
  }
  c.restore()
}
function editor(c, images, s, opts) {
  const o = s.ops,
    k = o.plan.lead
  backdrop(c, images[56])
  words(c, 793, 134, '先 声   /   值 班 主 编', snow, 36)
  for (const i of seats) paper(c, images, s, i, opts.label > 1.41)
  if (!opts.clean) {
    const age = s.tick - o.from
    const line = o.live
      ? '陈弦　错了可以改，晚了就没人看了。'
      : k == null
        ? '三份预稿，你最容易相信哪一条？'
        : '「' + orders[k][0] + '」　' + orders[k][2]
    chip(c, 793, 854, line, o.live ? danger : amber, 37, false)
    if (o.live && age > 58) box(c, 0, 0, 1586, 992, 'rgba(7,15,23,' + clip((age - 58) / 14) + ')', 0)
  }
}
function badges(c, s, i, v, big) {
  const o = s.ops,
    r = o.ruling,
    p = o.plan,
    dx = desks[i].x,
    dy = desks[i].y
  const live = o.live,
    hit = objections(r, s.hard).includes(i),
    sel = p.seal === i
  const result = live && v.ready != null ? s.tick - v.ready : -1
  const color = hit ? danger : sel ? rose : colors[i]
  const fill = '#061a23f2'
  box(c, dx - 191, dy - 74, 382, 145, fill, 9, color, sel ? 4.5 : 2.2)
  words(c, dx - 165, dy - 33, offices[i], color, big ? 35 : 30, 'left')
  words(c, dx + 163, dy - 33, byline(o)[i], snow, big ? 34 : 29, 'right')
  for (const j of seats) {
    const x = dx + (j - 1) * 117,
      m = 1 << j
    const sent = v.sent[i] & m
    const ok = r.signed[i] & m || (result >= 57 && v.next.signed[i] & m)
    const received = r.waiting[i] & m || (result >= 35 && sent)
    const reject = result >= 75 && v.held[i] & m
    const future = !live && (sent || received)
    const signed = future && v.next.signed[i] & m
    const flag = future && v.held[i] & m
    const stage = ok
      ? mint
      : flag || reject
        ? danger
        : signed
          ? rose
          : received || future
            ? amber
            : '#80969c'
    const icon = ok
      ? j === i
        ? '原'
        : '✓'
      : flag || reject
        ? '退'
        : signed
          ? '盖'
          : received || future
            ? '待'
            : '·'
    box(
      c,
      x - 54,
      dy + 2,
      108,
      50,
      ok ? '#163e42' : flag || reject ? '#5f302c' : signed ? '#4c3047' : '#182c38',
      4,
      stage,
      1.6,
    )
    words(c, x, dy + 26, files[j] + icon, stage, big ? 32 : 28)
  }
  if (sel || hit)
    chip(
      c,
      dx,
      dy + 98,
      (sel ? '白狐盖章' : '') + (sel && hit ? '  /  ' : '') + (hit ? '质疑' : ''),
      hit ? danger : rose,
      big ? 31 : 25,
      true,
    )
}
function instrument(c, p, active) {
  const { x, y } = p
  oval(c, x, y, 43, 14, '#081019bd')
  oval(c, x, y - 4, 28, 9, '#322e26', '#cda976', 2)
  stroke(c, [p, point(x, y - 72), point(x + 26, y - 91)], '#140f10', 8)
  stroke(c, [p, point(x, y - 72), point(x + 26, y - 91)], '#d0bb98', 3)
  oval(c, x + 25, y - 90, 12, 8, '#1e2230', '#e2c896', 2)
  if (active) glow(c, x + 14, y - 92, 28, '#ff7055', 0.85)
  oval(c, x + 14, y - 92, 4, 4, active ? danger : '#8a6753')
}
function ribbon(c, pt, q, t, j) {
  const mid = between(pt, q, t)
  const sense = j === 0 ? 1 : -1
  const y = mid.y - 7 * Math.sin(t * Math.PI) + 10 * sense
  c.save()
  c.translate(mid.x, y)
  c.rotate(0.045 + sense * 0.1)
  glow(c, 0, 0, 42, amber, 0.54)
  box(c, -22, -13, 44, 26, '#f9e8bd', 1, '#533416', 2)
  stroke(c, [point(-22, -13), point(0, 2), point(22, -13)], '#947148', 1.6)
  oval(c, 0, 1, 5, 4, '#a44831')
  c.restore()
}
function lanes(c, s, v, opts) {
  const o = s.ops
  const link = o.plan.link
  const large = opts.label > 1.43
  for (const k of [...seats.filter((x) => x !== link), link]) {
    const [a, b] = links[k].map((i) => station[i])
    const hot = link === k
    const hue = hot ? mint : '#d2e1ed8a'
    const leg = k === 2 ? [a, point(509, 618), point(1077, 618), b] : [a, b]
    stroke(c, leg, '#08141ed4', hot ? 10 : 6)
    stroke(c, leg, hue, hot ? 4 : 3, hot ? [] : [11, 10])
    if (!o.live) {
      chip(
        c,
        tags[k].x,
        tags[k].y,
        short[links[k][0]] + ' ↔ ' + short[links[k][1]],
        hot ? mint : snow,
        large ? 39 : 30,
        hot,
      )
      continue
    }
    if (hot && v.hand != null && s.tick - v.hand >= 0 && s.tick - v.hand < 27) {
      const f = clip((s.tick - v.hand) / 26)
      if (v.sent[links[k][1]]) ribbon(c, a, b, f, 0)
      if (v.sent[links[k][0]]) ribbon(c, b, a, f, 1)
    }
  }
  const pt = stampSpot[o.plan.seal]
  ring(c, pt, rose, true, 38)
  if (!o.live) words(c, pt.x, pt.y - 2, '章', rose, large ? 35 : 28)
}
function assembly(c, images, s, opts) {
  const o = s.ops,
    closing = o.phase === 3
  const people = [...s.team, ...members(o)]
  const scale = opts.label > 1.4 ? 150 : 136
  const props = closing ? [{ x: 777, y: 623, role: 'mic' }] : []
  for (const a of [...people, ...props].sort((a, b) => a.y - b.y)) {
    if (a.role === 'mic') {
      instrument(c, a, !!o.stampAt)
      continue
    }
    const h = scale * (0.89 + 0.15 * clip((a.y - 186) / 540))
    if (a.role === 'team') crew(c, images, s, a, { ...opts, h })
    else {
      shade(c, a, 1.03, 1)
      drawPlate(c, images, pressFrame(a, s.tick), a.x, a.y, h + 6)
    }
  }
}
function final(c, images, s, opts) {
  const o = s.ops,
    h = headline(o),
    k = answer(o)
  const big = opts.label > 1.44
  assembly(c, images, s, opts)
  if (opts.clean) return
  if (!o.live) {
    box(c, 266, 338, 1054, 277, '#081921f0', 13, '#d3b579', 3)
    words(c, 793, 395, '先声　/　' + h[0], danger, big ? 42 : 34)
    words(c, 793, 465, '「' + h[3] + '。」', snow, big ? 51 : 43)
    rule(c, 729, 507, 128, amber, 3)
    words(c, 793, 561, '原句续接　' + h[4], mint, big ? 40 : 35)
    for (const i of seats)
      chip(c, papers[i].x, 863, statements[i][1], i === k ? mint : amber, big ? 41 : 34, i === k)
  } else {
    const t = o.stampAt == null ? -1 : s.tick - o.stampAt
    if (t < 0) chip(c, 793, 879, '22:40　话筒已经接通', mint, 35)
    else {
      const main = t >= 71 ? '谢谢你等我把话说完。' : t >= 32 ? response[k] : newlines[k]
      words(c, 793, 811, t < 32 ? '青 龙' : '许 晴', amber, 30)
      chip(c, 793, 886, main, snow, big ? 41 : 34)
    }
  }
}
export function chamber(c, images, s, opts) {
  const o = s.ops
  if (o.phase === 0) return editor(c, images, s, opts)
  backdrop(c, images[55])
  if (opts.rain) dust(c, s.tick, 270, 60, 1307, 595, 28)
  if (o.phase === 3) return final(c, images, s, opts)
  const r = o.ruling,
    v = o.trip || predicted(s),
    big = opts.label > 1.43
  if (!opts.clean && opts.intel) lanes(c, s, v, opts)
  assembly(c, images, s, opts)
  if (opts.clean) return
  for (const i of seats) badges(c, s, i, v, big)
  if (!opts.intel)
    for (const i of seats) {
      if (o.live) break
      chip(
        c,
        tags[i].x,
        tags[i].y,
        short[links[i][0]] + ' ↔ ' + short[links[i][1]],
        o.plan.link === i ? mint : snow,
        big ? 39 : 30,
        o.plan.link === i,
      )
    }
  if (!o.live) {
    const line = !r.turn ? '一小时后　/　回到小队。陈弦在跟进你选的头条。' : o.hint
    chip(c, 793, 888, line || '三席互证', snow, big ? 36 : 30)
    if (o.xu) chip(c, 1420, 848, '许晴', amber, big ? 30 : 23)
  } else {
    const t = v.ready != null ? s.tick - v.ready : -1
    const line =
      t < 0
        ? '青龙与墨子就位'
        : t < 38
          ? '互传已盖章的文件'
          : t < 57
            ? '白狐核对签名'
            : t < 75
              ? count(v.ink)
                ? '已盖章　' + marks(v.ink)
                : '本席没有待签副本'
              : v.lost
                ? '退回 ' + v.lost + ' 份副本'
                : '没有退件'
    chip(c, 793, 889, line, t >= 75 && v.lost ? danger : mint, 36, true)
  }
}
export function closeHearing(c, images, s, w, h) {
  const o = s.ops
  c.save()
  c.scale(w / 620, h / 290)
  if (!o.phase) {
    crop(c, images[56], 793, 488, 1400, 660, 0, 0, 620, 290)
    words(c, 310, 83, '先 声 / 21:39', amber, 28)
    words(c, 310, 149, o.plan.lead == null ? '待 选  稿' : headline(o)[0], snow, 43)
    words(c, 310, 219, '陈弦　值班主编', snow, 24)
  } else {
    crop(c, images[55], 793, 273, 1220, 571, 0, 0, 620, 290)
    const id = o.plan.seal
    const end = o.phase === 3
    const a = end ? s.team[0] : s.team[1]
    const b = end ? o.xu || o.guests[2] : o.guests[id]
    drawPlate(c, images, operativeFrame({ ...a, face: Math.PI * 0.25 }, s.tick), 162, 277, 297)
    drawPlate(c, images, pressFrame({ ...b, face: Math.PI * 0.75 }, s.tick), 418, 277, 297)
    chip(c, 310, 250, end ? '青龙　 /　许晴' : '白狐　 /　' + byline(o)[id], snow, 23)
  }
  c.restore()
}
