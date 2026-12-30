import { act, axis, clip, here, dist, mix, point } from './field.js'
import { pressCast } from './contacts.js'
import {
  lane,
  position,
  stations,
  scan,
  track,
  project,
  measure,
  lights,
  faces,
  cueTick,
} from './aperture.js'
import {
  W,
  H,
  box,
  words,
  chip,
  snow,
  mint,
  rose,
  amber,
  route,
  backdrop,
  oval,
  shade,
  dust,
  crop,
  glow,
  extra,
  stroke,
  ring,
  drawPlate,
  sheetFrame,
  stepFrame,
} from './cinematography.js'
const bad = '#ff7d70',
  sky = '#9fddff'
const uniforms = { gu: 44, duan: 45, lin: 43, ward: 42, xu: 48, shen: 57 }
const key = (x) => (x.role === 'duan' ? 36 : 37)
const beat = (n, a, max) => Math.round(clip(a / max) * (n - 1))
export function pressFrame(a, t, goal = null) {
  const age = t - (a.since || 0)
  const folded = a.role === 'gu' || a.role === 'duan'
  const motion = goal || a.behavior
  const walk = a.moving && !goal
  if (folded && walk) return sheetFrame(key(a), stepFrame(a), a.face, 119, 146)
  const idle = Math.floor(t / 9 + a.id * 1.234) % 6
  let id = 0
  if (folded) {
    if (motion === 'idle' && !goal)
      return sheetFrame(key(a), a.role === 'gu' ? 53 : 23, a.face, 119, 146)
    id =
      motion === 'up'
        ? beat(10, age, 18)
        : motion === 'down'
          ? 15 + beat(9, age, 17)
          : motion === 'hold'
            ? 10 + Math.min(4, idle)
            : 0
  } else {
    id = walk
      ? stepFrame(a)
      : motion === 'up'
        ? 18 + beat(10, age, 18)
        : motion === 'down'
          ? 28 + beat(8, age, 17)
          : motion === 'hold'
            ? 27
            : motion === 'motion'
              ? 36 + beat(9, age, 29)
              : motion === 'listen'
                ? 45 + beat(6, age, 22)
                : 12 + idle
  }
  return sheetFrame(uniforms[a.role], id, a.face, 116, 152)
}
export function pressActor(c, images, s, a, opts, h = 140) {
  const color = pressCast[a.id]?.color || bad
  shade(c, a, 1.15, 1)
  if (!opts.clean) ring(c, a, color, a.id === opts.selected, 26)
  drawPlate(c, images, pressFrame(a, s.tick), a.x, a.y, h)
}
const zone = ['#edc693', '#cce8f7', '#97e8db']
function grid(c, s, opts, draft) {
  const o = s.ops,
    p = o.plan
  const t = cueTick(s)
  const plans = stations(s)
  const [g, d, l] = draft ? plans : s.team
  const ward = draft ? [0, 0.5, 1].map((i) => track(s, i)) : [o.ward]
  if (!draft && (!o.ready || t < 10 || t > 71)) return
  const u = opts.label
  const yScreen = g.y
  const line = (a, color, dash, width) => {
    stroke(c, [a, l], '#00132587', width + 3)
    stroke(c, [a, l], color, width, dash)
  }
  if (draft) {
    const first = track(s, 0),
      last = track(s, 0.5),
      end = track(s, 1)
    const a = last.y === lane(o.lock) ? end : last
    c.beginPath()
    c.moveTo(first.x, first.y)
    c.lineTo(l.x, l.y)
    c.lineTo(a.x, a.y)
    c.closePath()
    c.fillStyle = '#cc33203e'
    c.fill()
    stroke(c, [first, a], bad, 7)
    for (const p of [first, a]) oval(c, p.x, p.y, 8, 8, bad, '#532021', 2)
  }
  line(d, sky, [], 5)
  for (const q of ward) line(q, bad, [13, 9], 3.4)
  if (draft) {
    for (const [i, a] of s.team.entries())
      if (dist(a, plans[i]) > 47) {
        route(c, [a, plans[i]], pressCast[i].color, 2.5)
      }
  }
  const x = g.x
  const bar = [point(x, yScreen - 57), point(x, yScreen + 57)]
  stroke(c, bar, '#1a2730', 13)
  stroke(c, bar, amber, 8)
  for (const p of [d, ...ward]) {
    const q = project(p, l, g)
    oval(c, q.x, q.y, 6.6, 6.6, p === d ? sky : bad, '#2a2330', 2.5)
  }
  if (!draft) return
  for (const [i, a] of s.team.entries()) {
    for (let j = 0; j < (i === 0 ? 5 : 3); j++) {
      const target = position(i, j),
        color = pressCast[i].color
      const chosen = dist(plans[i], target) < 2
      const used = i === 2 && o.frames.some((q) => q.light === j)
      if (i !== 0) {
        if (chosen) glow(c, target.x, target.y, 58, color, 0.62)
        oval(c, target.x, target.y, 28, 15, chosen ? color : '#0c1b29cb', color, 3)
      }
      const label =
        i === 2
          ? (used ? '✓ ' : '') + lights[j]
          : i === 1
            ? ['窗', '中', '栏'][j]
            : ['窗下', '北侧', '桥心', '南侧', '栏旁'][j]
      const left = i === 2 ? -117 : i === 1 ? 88 : -104
      chip(c, target.x + left, target.y, label, used ? '#bdc9c9' : color, 17, chosen, Math.min(u, 1.49))
    }
  }
}
function lightShaft(c, s) {
  const o = s.ops
  for (let i = 0; i < 3; i++) {
    const x = 246,
      y = lane(i * 2)
    const from = x + 80 + i * 90,
      alpha = i === o.plan.light ? 0.27 : 0.065
    c.save()
    c.globalAlpha = alpha
    const grad = c.createLinearGradient(from, 240, x, y + 18)
    grad.addColorStop(0, zone[i] + '2c')
    grad.addColorStop(1, zone[i])
    c.beginPath()
    c.moveTo(from - 36, 220)
    c.lineTo(from + 37, 220)
    c.lineTo(x + 85, y + 13)
    c.lineTo(x - 83, y + 12)
    c.closePath()
    c.fillStyle = grad
    c.fill()
    oval(c, x, y + 5, 85, 26, zone[i])
    c.restore()
  }
}
function finale(c, images, s, opts) {
  const o = s.ops
  for (const [i, f] of o.frames.entries()) {
    const x = 330 + i * 302
    c.save()
    c.translate(x, 165)
    c.rotate((i - 1) * 0.057)
    box(c, 0, -8, 253, 198, '#ede1c2', 4, '#6a4c35', 2)
    const contents = ['17 : 38', '03   —   □', '白 狐  ·  代'][f.id]
    box(c, 11, 4, 231, 148, '#1c2836', 1)
    for (let k = 0; k < 9; k++) {
      box(c, 19 + k * 24, 11, 13, 6, '#987e59', 1)
      box(c, 19 + k * 24, 139, 13, 6, '#987e59', 1)
    }
    words(c, 126, 73, contents, zone[f.light], 31)
    words(c, 126, 117, faces[f.id], snow, 18)
    words(c, 126, 169, lights[f.light] + '　/　0' + (i + 1), '#453729', 18)
    c.restore()
  }
}
export function drawBridge(c, images, s, opts) {
  const o = s.ops,
    planning = o.phase < 3 && !o.live
  backdrop(c, images[41])
  if (opts.rain) dust(c, s.tick, 71, 65, 1520, 651, 90, '#fff1c7')
  if (o.phase < 3) lightShaft(c, s)
  for (let i = 0; i < 4; i++) {
    const a = (s.tick * 0.93 + 100 + 419 * i) % 1770
    const moving = {
      x: i % 2 ? 1644 - a : a - 40,
      y: i % 2 ? 760 : 346,
      face: i % 2 ? Math.PI : 0,
      stride: a / 9.2,
      moving: true,
    }
    extra(c, images, moving, [2, 4, 1, 3][i], 94)
  }
  const list = [...s.team, o.ward].sort((a, b) => a.y - b.y)
  for (const a of list) {
    c.save()
    if (planning && opts.intel && !opts.clean) c.globalAlpha = 0.7
    pressActor(c, images, s, a, opts)
    c.restore()
  }
  if (!opts.clean) {
    const u = opts.label
    if (opts.intel && o.phase < 3) grid(c, s, opts, planning)
    if (o.phase === 3 && !o.live) finale(c, images, s, opts)
    if (planning && opts.intel) {
      for (const [id, x] of [
        [2, 245],
        [0, 696],
        [1, 1093],
        [3, 1375],
      ]) {
        const name = id === 3 ? '外侧镜头' : pressCast[id].name
        chip(c, x, 279, name, pressCast[id]?.color || bad, 20, false, Math.min(1.44, u))
      }
    } else
      for (const a of list) {
        if (o.phase === 3 && (a.id === 2 || a.id === 3) && o.live) continue
        chip(
          c,
          a.x,
          a.y + 44,
          a.id === 3 ? '外侧镜头' : pressCast[a.id].name,
          pressCast[a.id]?.color || bad,
          17,
          false,
          Math.min(u, 1.4),
        )
      }
  }
  const t = cueTick(s)
  if (o.live && o.phase < 3 && o.current?.check?.safe && o.current?.check?.clear && t >= 48 && t <= 55) {
    const a = s.team[1]
    glow(c, a.x - 22, a.y - 83, 129, '#fff6d7', clip(1 - (t - 48) / 7))
  }
}
function corners(c, w, h, color) {
  for (let dx of [-1, 1])
    for (let dy of [-1, 1]) {
      const x = dx < 0 ? 10 : w - 10,
        y = dy < 0 ? 11 : h - 11
      stroke(c, [point(x - dx * 22, y), point(x, y), point(x, y - dy * 22)], color, 2.3)
    }
}
function document(c, w, h, color, f) {
  c.save()
  c.translate(w * 0.5, h * 0.43)
  c.rotate(-0.074)
  const rw = w * 0.68,
    rh = h * 0.56
  c.translate(-rw / 2, -rh / 2)
  box(c, 0, 0, rw, rh, '#f7e9c0', 2, '#272435', 4)
  box(c, 12, rh * 0.1, rw - 24, rh * 0.17, color, 0)
  for (let i = 0; i < 5; i++) box(c, 14, rh * (0.37 + 0.1 * i), rw * 0.48 - i * 2, 4, '#7363519b', 0)
  box(c, rw * 0.65, rh * 0.41, rw * 0.25, rh * 0.35, null, 1, '#a94434', 4)
  words(c, rw * 0.775, rh * 0.58, faces[f], '#a84533', 13)
  c.restore()
}
export function lensPair(c, images, s, width, height) {
  const o = s.ops,
    w = width * 0.5,
    h = height,
    t = cueTick(s),
    plan = !o.live || t == null || t < 16
  if (o.phase === 3) {
    c.save()
    crop(c, images[41], 729, 476, 310, 166, 0, 0, width, h)
    box(c, 0, 0, width, h, '#13212d55', 0)
    if (o.verdict === 'plain' || o.plan.verdict === 'plain') {
      document(c, width, h, amber, 2)
    } else {
      drawPlate(
        c,
        images,
        pressFrame({ ...s.team[0], face: 1.57, behavior: 'idle', moving: false }, s.tick),
        w,
        h * 1.55,
        h * 2.05,
      )
    }
    box(c, 0, h * 0.76, width, h * 0.24, '#071522e8', 0)
    words(
      c,
      w,
      h * 0.88,
      '第四张 · ' +
        (o.plan.verdict === 'plain' ? '版面上的排字章' : o.verdict ? '顾南桥抬头' : '是我申请撤下的'),
      amber,
      h * 0.107,
    )
    corners(c, width, h, amber)
    c.restore()
    return
  }
  const at = plan
    ? s.hard
      ? measure(...stations(s), track(s, 0.5))
      : scan(s)
    : measure(...s.team, o.ward)
  for (let i = 0; i < 2; i++) {
    const color = i ? bad : sky,
      ok = i ? at.safe : at.clear
    const shot = i ? at.interception : at.copy
    const g = plan ? stations(s)[0] : s.team[0]
    const y = shot.y - g.y
    const retract = !plan && o.current?.check && !o.current.check.safe
    c.save()
    c.translate(w * i, 0)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    crop(c, images[41], i ? 1141 : 434, 192, 378, 328, 0, 0, w, h)
    box(c, 0, 0, w, h, '#07142683', 0)
    if (i) {
      const a = { ...s.team[2], face: Math.PI / 2 }
      drawPlate(c, images, pressFrame(a, s.tick, retract ? 'idle' : 'hold'), w * 0.5, h * 1.55, h * 2.12)
    } else if (!retract) document(c, w, h, zone[o.plan.light], o.colors[o.plan.light])
    const obstruction = i ? ok : !ok
    const extent = obstruction ? 0.016 * y : y >= 0 ? 1.29 : -1.29
    const x = w * (0.5 - extent * 0.72)
    const a = { ...s.team[0], face: Math.PI / 2 }
    if (Math.abs(y) < 153) drawPlate(c, images, pressFrame(a, s.tick, 'hold'), x, h * 1.6, h * 2.04)
    if (obstruction) {
      // A printed leaf extends across the plane of the lens. Its image
      // grows at close range, while the camera only sees the paper grain.
      c.save()
      c.translate(w * 0.5 + 0.18 * y, h * 0.446)
      c.rotate(0.06)
      box(c, -w * 0.34, -h * 0.304, w * 0.68, h * 0.602, '#d7c8a4', 3, '#78674a', 2)
      box(c, -w * 0.31, -h * 0.275, w * 0.62, h * 0.124, '#8f3128', 0)
      words(c, 0, -h * 0.22, '海　港　晚　报', '#fff0c9', h * 0.079)
      for (let y = 0; y < 8; y++)
        for (let k = 0; k < 2; k++)
          box(c, w * (-0.3 + 0.31 * k), h * (-0.116 + 0.047 * y), w * 0.275, 3, '#716654', 0)
      c.restore()
    }
    box(c, 0, h * 0.76, w, h * 0.24, '#071522e8', 0)
    const label = retract
      ? '暂停取景'
      : i
        ? ok
          ? '外侧 · 已遮'
          : '外侧 · 有缺口'
        : ok
          ? '段砚 · 见纸'
          : '段砚 · 被挡'
    words(
      c,
      w * 0.5,
      h * 0.875,
      label,
      retract ? snow : ok ? mint : '#ffb29a',
      Math.min(h * 0.09, w / 8.5),
    )
    corners(c, w, h, color)
    c.restore()
  }
}
