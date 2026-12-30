// Rendering primitives shared by the field and its contact sheets.
import { facingIndex, spriteFrame } from './poses.js'
import { angle, axis, clip, dist, mix } from './field.js'
import { operatives } from './level.js'

export const W = 1586,
  H = 992,
  tau = Math.PI * 2
export const mint = '#78ffe0',
  amber = '#ffcd72',
  snow = '#dcf3ff',
  rose = '#ffafcf'
export function box(c, x, y, w, h, fill, r = 4, stroke = null, sw = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = sw
    c.stroke()
  }
}
export function oval(c, x, y, rx, ry, fill, stroke, w = 1) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke()
  }
}
export function stroke(c, points, color, width = 2, dash = []) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = color
  c.lineWidth = width
  c.setLineDash(dash)
  c.beginPath()
  points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, p.y))
  c.stroke()
  c.restore()
}
export function glow(c, x, y, r, col, alpha = 1) {
  c.save()
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  c.globalAlpha *= alpha
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
  c.restore()
}
export function words(c, x, y, text, color = snow, size = 19, align = 'center', weight = 700) {
  c.font =
    weight + ' ' + size + 'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif'
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
export function chip(c, x, y, text, color = snow, size = 19, on = false, scale = 1) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.font = '700 ' + size + 'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif'
  const w = c.measureText(text).width + size * 1.3,
    h = size * 1.79
  c.shadowColor = '#0511246b'
  c.shadowBlur = 5
  c.shadowOffsetY = 2
  box(c, -w / 2, -h / 2, w, h, on ? color : '#081923f2', 5, on ? '#0d202bec' : color + 'ba', 1.7)
  c.shadowColor = 'transparent'
  words(c, 0, -0.6, text, on ? '#0d2231' : color, size)
  c.restore()
}
export function ring(c, a, color, active = false, rx = 28) {
  oval(c, a.x, a.y, rx, rx * 0.43, color + '31', color, active ? 3.8 : 2.3)
  if (active) oval(c, a.x, a.y, rx + 5, rx * 0.43 + 4, null, color + '89', 1.2)
}
export function shade(c, a, u = 1, dir = -1) {
  c.save()
  c.translate(a.x, a.y)
  c.scale(u, u)
  c.rotate(dir * -0.21)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, '#0d12206e')
  g.addColorStop(0.74, '#1316273d')
  g.addColorStop(1, '#15142000')
  c.save()
  c.translate(23 * dir, 0)
  c.scale(46, 13)
  oval(c, 0, 0, 1, 1, g)
  c.restore()
  c.scale(27, 8)
  oval(c, 0, 0, 1, 1, g)
  c.restore()
}
export function sheetFrame(index, pose, face, w = 114, h = 146, cols = 24, detail = false) {
  const k = detail ? pose : pose * 8 + facingIndex(face)
  return { index, sx: (k % cols) * w, sy: Math.floor(k / cols) * h, sw: w, sh: h }
}
export function drawPlate(c, images, frame, x, y, h = 120, alpha = 1) {
  const { index, sx, sy, sw, sh } = frame,
    w = (sw * h) / sh
  if (!images[index]) return
  c.save()
  c.globalAlpha *= alpha
  c.drawImage(images[index], sx, sy, sw, sh, x - w * 0.5, y - h * 0.83, w, h)
  c.restore()
}
export function stepFrame(a) {
  return Math.floor((((a.stride || 0) / tau) % 1) * 12)
}
export function operativeFrame(a, t) {
  const walk = stepFrame(a),
    elapsed = t - (a.since || 0)
  if (a.moving) return spriteFrame(a.id, (a.speed > 165 ? 30 : 1) + walk, a.face)
  let slot = { badge: 0, ear: 1, tablet: 2 }[a.behavior]
  if (slot != null) return sheetFrame(28, slot * 18 + Math.floor(clip(elapsed / 9) * 5), a.face)
  const j = { sign: 72, radio: 78, case: 54, camera: 60, file: 48, inspect: 22, scan: 82, talk: 26 }[
    a.behavior
  ]
  const n = [78, 82, 22, 26].includes(j) ? 4 : 6
  const f = Math.floor(clip(elapsed / 17) * (n - 1))
  return spriteFrame(a.id, j ? j + f : 42 + (Math.floor(t / 14 + a.id) % 6), a.face)
}
export function crew(c, images, s, a, opts = {}) {
  const color = operatives[a.id].color
  shade(c, a, 1)
  if (!opts.clean) ring(c, a, color, opts.selected === a.id, 23)
  drawPlate(c, images, operativeFrame(a, s.tick), a.x, a.y, opts.h || 119)
}
export function extra(c, images, a, style = 0, h = 104) {
  shade(c, a, 0.83)
  drawPlate(
    c,
    images,
    sheetFrame(
      29,
      style * 18 + (a.moving ? stepFrame(a) : 12 + (Math.floor(a.stride) % 6)),
      a.face,
      84,
      108,
    ),
    a.x,
    a.y,
    h,
  )
}
export function post(c, p, name, color = amber, active = false, size = 19) {
  c.save()
  const { x, y } = p
  glow(c, x, y, 42, color, 0.33)
  ring(c, p, color, active, 28)
  stroke(
    c,
    [
      { x, y: y - 7 },
      { x, y: y - 39 },
    ],
    color,
    3,
  )
  chip(c, x, y - 48, name, color, size, active)
  c.restore()
}
export function route(c, locations, color, width = 3) {
  if (locations.length < 2) return
  stroke(c, locations, '#0a1d2a70', width + 3)
  stroke(c, locations, color, width, [12, 9])
  for (let i = 1; i < locations.length; i++) {
    const a = locations[i - 1],
      b = locations[i]
    if (dist(a, b) < 65) continue
    c.save()
    c.translate(mix(a.x, b.x, 0.61), mix(a.y, b.y, 0.61))
    c.rotate(axis(a, b))
    stroke(
      c,
      [
        { x: -9, y: -8 },
        { x: 1, y: 0 },
        { x: -9, y: 8 },
      ],
      color,
      4,
    )
    c.restore()
  }
}
export function cone(c, a, dir, r, arc, color) {
  c.save()
  c.translate(a.x, a.y)
  c.scale(1, 0.78)
  c.rotate(dir)
  const g = c.createRadialGradient(0, 0, 6, 0, 0, r)
  g.addColorStop(0, color + '5b')
  g.addColorStop(0.8, color + '2e')
  g.addColorStop(1, color + '09')
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, r, -arc, arc)
  c.closePath()
  c.fillStyle = g
  c.fill()
  c.strokeStyle = color + '99'
  c.lineWidth = 1.85
  c.stroke()
  c.restore()
}
export function backdrop(c, map) {
  c.drawImage(map, 0, 0, W, H)
  const vignette = c.createRadialGradient(W / 2, H * 0.45, 307, W / 2, H * 0.48, 987)
  vignette.addColorStop(0, '#06132300')
  vignette.addColorStop(0.6, '#0913280b')
  vignette.addColorStop(1, '#02152850')
  c.fillStyle = vignette
  c.fillRect(0, 0, W, H)
}
export function crop(c, map, x, y, w, h, dx, dy, dw, dh) {
  const sx = clip(x - w / 2, 0, W - w),
    sy = clip(y - h / 2, 0, H - h)
  c.drawImage(
    map,
    (sx * map.width) / W,
    (sy * map.height) / H,
    (w * map.width) / W,
    (h * map.height) / H,
    dx,
    dy,
    dw,
    dh,
  )
}
export function dust(c, t, left = 0, top = 0, right = W, bottom = H, n = 48, color = '#ffedac') {
  for (let i = 0; i < n; i++) {
    const x = left + ((i * 171.64 + t * 0.34) % (right - left))
    const y = top + ((i * 65.32 + t * 0.23) % (bottom - top))
    const a = clip(Math.sin(t / 26 + i * 2.13)) * 0.52
    if (a > 0.08) glow(c, x, y, 2.44 + (i % 6), color, a)
  }
}
