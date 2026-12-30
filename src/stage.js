import { point, clip, axis, mix } from './field.js'
import {
  inspect,
  voices,
  positions,
  ensemble,
  pads,
  layersOfInk,
  layers,
  units,
  ongoing,
  subtitle,
  interval,
} from './rehearsal.js'
import { pressFrame } from './arcade.js'
import {
  box,
  words,
  chip,
  stroke,
  oval,
  backdrop,
  dust,
  mint,
  amber,
  snow,
  shade,
  glow,
  operativeFrame,
  drawPlate,
  route,
  ring,
  crop,
  sheetFrame,
} from './cinematography.js'

const lamp = '#ffdd8e',
  bad = '#ff907d',
  blue = '#91ddfc'
const ink = ['#72f3ef', '#ffbb72', '#bdb3ff']
function rig(c, i, active, gap, mode) {
  const p = positions[i]
  const x = p.x,
    y = p.y
  const color = gap ? '#e79780' : active ? lamp : snow
  c.save()
  const pointAt = x < 600 ? 152 : x > 948 ? 1434 : i === 1 ? 900 : 663
  if (!gap) {
    const g = c.createLinearGradient(0, 80, 0, y)
    g.addColorStop(0, '#ffddb125')
    g.addColorStop(1, active ? '#ffcf8942' : '#ffeeae12')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(pointAt - 6, 66)
    c.lineTo(pointAt + 6, 66)
    c.lineTo(x + 83, y)
    c.lineTo(x - 83, y)
    c.closePath()
    c.fill()
    glow(c, x, y, 137, '#ffc35e', active ? 0.24 : 0.11)
  }
  oval(c, x, y, 84, 34, gap ? '#0a122cb4' : active ? '#ffd37754' : '#10203b4a', color, 2)
  oval(c, x, y, 90, 38, null, color + '90', 1.4)
  if (gap) {
    stroke(c, [point(x - 26, y - 9), point(x + 26, y + 9)], bad, 3)
    stroke(c, [point(x - 26, y + 9), point(x + 26, y - 9)], bad, 3)
  }
  // Fixed pickup stands; each stand's small LED belongs to one reel.
  const k = x > 793 ? -1 : 1
  c.translate(x + 65 * k, y + 5)
  oval(c, 0, 1, 16, 6, '#1d242d', '#d0a05c', 2)
  oval(c, 0, -1, 11, 4, '#57452d')
  box(c, -2.6, -64, 5.2, 63, '#132233', 1, '#f1ce82', 1)
  box(c, -13, -92, 26, 38, '#5a4336', 10, '#f8dc92', 3)
  for (let n = 0; n < 6; n++) box(c, -10, n * 5 - 87, 20, 2, '#d6b079', 0)
  box(c, -2, -88, 4, 27, '#bd9659', 1)
  const led = gap ? '#b53a38' : mode >= 0 ? ink[mode] : lamp
  oval(c, 0, -59, 4.5, 4.5, led)
  glow(c, 0, -59, 19, led, 0.72)
  c.restore()
}
function film(c, images, s, v, opts) {
  const o = s.ops
  const cur = o.phase === 3 ? o.gap.length - 1 : (v?.turn ?? o.plan.focus)
  const all = o.phase === 3 ? o.parts : v?.parts || voices(o)
  const a = inspect(o, all)
  const focus = ongoing(o)
  for (const [j, g] of o.gap.entries()) {
    const r = interval(o, j)
    const blocked = a.faults.some((x) => x.j === j)
    const edge = !s.hard && blocked ? bad : j === cur ? lamp : '#989b98'
    const u = clip(opts.label, 1, 1.22)
    c.save()
    c.translate(r.x, r.y)
    box(c, -r.w / 2, -88, r.w, 171, '#051725ee', 8, edge, j === cur ? 4 : 1.6)
    box(c, -r.w / 2 + 6, -81, r.w - 12, 36, j === cur ? '#b49659' : '#6b5742a5', 4)
    words(
      c,
      0,
      -64,
      (o.silence === j ? '♪ ' : '') + units[j] + '    ' + pads[g] + '空',
      j === cur ? '#091822' : lamp,
      19 * u,
    )
    for (let i = 0; i < 3; i++) {
      const p = all[i]?.[j]
      const color = ink[i],
        active = i === focus && j === cur && !v && o.phase < 3
      const y = i * 38 - 25
      if (active) box(c, -r.w / 2 + 7, y - 18, r.w - 14, 36, color + '30', 2)
      const mark = o.marks[i]
      words(c, -r.w * 0.33, y, layersOfInk[i], all[i] ? color : '#7d8fa6', 17.5 * u, 'left')
      const key = p == null || p === -1 ? '—' : pads[p] + (mark === p ? ' ●' : '')
      words(c, r.w * 0.26, y, key, p == null || p === -1 ? '#859aab' : mark === p ? color : snow, 20 * u)
      if (!s.hard && a.faults.some((x) => x.j === j && (x.id === i || x.other === i)))
        box(c, -r.w / 2 + 5, y - 17, r.w - 10, 34, null, 2, bad, 2)
    }
    c.restore()
  }
}
function signals(c, s, v, u, preview) {
  const o = s.ops
  let text
  if (preview && v) text = '第' + units[v.turn] + '拍 · ' + pads[o.gap[v.turn]] + '空'
  else if (o.phase === 3) {
    text = s.found.whisper ? '「我怕她肯。」' : '「没有。」'
  } else if (!v) {
    text =
      layersOfInk[ongoing(o)] +
      '  /  第' +
      units[o.plan.focus] +
      '拍　' +
      pads[o.gap[o.plan.focus]] +
      '位留空'
  } else {
    const quiet = !v.analysis.quiet && o.phase === 2 && v.turn > 1
    text =
      v.ready == null
        ? '第' + units[v.turn] + '拍 · 换位'
        : v.analysis.faults.some((f) => f.j === v.turn)
          ? '轨道相撞'
          : quiet
            ? '〔被脚步声掩盖〕'
            : subtitle(o, v)
  }
  const h = 38 * clip(u, 1, 1.32)
  words(c, 793, 191, text, '#332415', h * 0.78)
  const n = 57
  for (let i = 0; i < n; i++) {
    const t = v ? s.tick * 0.084 : 0
    const d =
      (Math.sin(i * 4.71 + 1.4) + Math.cos(i * 0.52 + t) + 1.24 * Math.sin(i * 0.916 - t * 3)) * 0.31
    const w = Math.abs(1 - (2 * i) / n)
    const r = (v?.ready && v ? 12 : 6) * (1 - w * w) * Math.abs(d) + 1.5
    box(c, 570 + i * 8, 230 - r, 5, 2 * r, i < n * 0.5 ? '#763c32' : '#5b2c24', 2)
  }
}
export function performer(c, images, s, a, alpha = 1, h = 152, clean = false) {
  const id = a.id
  const color = ink[id],
    style = a.role ? pressFrame(a, s.tick) : operativeFrame({ ...a, id: id === 1 ? 2 : 0 }, s.tick)
  c.save()
  c.globalAlpha = alpha
  shade(c, a, 1.14)
  if (!clean) ring(c, a, color, alpha === 1, 23)
  drawPlate(c, images, style, a.x, a.y, h)
  c.restore()
}
function staging(o, s, i, parts, j) {
  const a = s.team[i],
    p = parts[i][j]
  const q = positions[p]
  const previous = positions[parts[i][j - 1]]
  const place = q || previous || positions[o.marks[i]]
  const former = i === 0 ? point(261, 422) : i === 1 ? point(1308, 401) : point(275, 645)
  return {
    ...a,
    ...(q ? place : former),
    face: q ? 1.57 : axis(former, place),
    behavior: 'idle',
    moving: false,
  }
}
export function drawTheatre(c, images, s, opts) {
  const o = s.ops,
    v = o.current
  const preview = !o.live && o.phase !== 3
  const u = clip(opts.label, 1, 1.45)
  const j = v?.turn ?? o.plan.focus
  const gap = o.phase === 3 ? -1 : o.gap[j]
  const parts = v?.parts || (o.phase === 3 ? o.parts : voices(o))
  const acting = preview ? ongoing(o) : o.phase
  backdrop(c, images[49])
  box(c, 0, 0, 1586, 992, '#0714262d', 0)
  if (o.phase < 3 && opts.intel && !opts.clean) {
    const corners = [...positions, positions[0]]
    stroke(c, corners, '#170e1991', 8)
    stroke(c, corners, '#fff2bcad', 3, [8, 8])
    if (preview) {
      const a = parts[acting].filter((k) => k >= 0).map((p) => positions[p])
      route(c, a, ink[acting], 4)
    }
  }
  for (const [i] of positions.entries())
    rig(c, i, i !== gap && parts.some((a) => a[j] === i), gap === i, o.marks.indexOf(i))
  if (opts.rain) dust(c, s.tick, 240, 155, 1344, 756, 78, '#ffe4b2')
  const list = preview
    ? parts.map((p, i) => staging(o, s, i, parts, j))
    : s.team.slice(0, o.phase === 3 ? 3 : parts.length)
  const offsets = new Map()
  if (!opts.clean && o.phase !== 3)
    for (const a of list) {
      const key = a.x + '-' + a.y
      const n = offsets.get(key) || 0
      if (n && preview) a.x += n * 62
      offsets.set(key, n + 1)
    }
  for (const a of list.sort((a, b) => a.y - b.y)) {
    const shadow = !opts.clean && o.phase < 3 && (a.id !== acting || (preview && parts[a.id][j] < 0))
    performer(c, images, s, a, shadow ? 0.62 : 1, 154, opts.clean)
  }
  if (opts.clean) return
  if (o.phase !== 3) {
    for (const [i, p] of positions.entries()) {
      const k = o.marks.indexOf(i)
      const closed = i === gap
      const rating = closed ? bad : k >= 0 ? ink[k] : snow
      const text = pads[i] + (k >= 0 ? ' · ' + layersOfInk[k] : '') + (closed ? ' 空' : '')
      chip(c, p.x, p.y + 56, text, rating, 21, !closed && acting === k, u)
    }
    for (const i of [0, 1, 2]) {
      const item = parts[i]
      if (!item) continue
      const x = 290 + i * 503,
        y = 45
      const ok = v ? v.hits.includes(i) : item.includes(o.marks[i])
      chip(
        c,
        x,
        y,
        layers[i] + '   ' + layersOfInk[i] + (ok ? ' ✓' : ' → ' + pads[o.marks[i]]),
        ink[i],
        20,
        i === acting,
        u,
      )
    }
  }
  signals(c, s, v, u, opts.preview)
  const closeup = o.phase === 2 && v?.analysis.legal && !opts.preview && v.marks.length
  if (!closeup && (o.phase < 3 || !o.live)) film(c, images, s, v, opts)
  if (closeup) {
    c.save()
    c.beginPath()
    c.roundRect(485, 751, 616, 237, 10)
    c.clip()
    c.translate(485, 725)
    scenePair(c, images, s, 616, 264)
    c.restore()
    box(c, 485, 751, 616, 237, null, 10, lamp, 2)
  }
}
// The same 48 keyed poses drive the live two-shot and every archived take.
// No new clock is introduced. During a pause even the actors hold still.
export function boothPose(s) {
  const o = s.ops,
    v = o.current
  if (o.phase === 3) return 47
  if (o.phase !== 2 || !v || v.marks.length === 0) return 0
  const opening = v.marks[0]
  // Delay the answer until the fourth beat reaches its recording mark.
  return Math.round(47 * clip((s.tick - opening) / 338))
}
function scenePair(c, images, s, w, h) {
  const o = s.ops,
    v = o.current
  const f = boothPose(s)
  c.save()
  c.scale(w / 600, h / 282)
  crop(c, images[49], 1110, 285, 620, 287, 0, 0, 600, 282)
  box(c, 0, 0, 600, 282, '#081222a9', 0)
  for (const i of [0, 1]) {
    const frame = sheetFrame(58 + i, f, 0, 276, 332, 12, true)
    drawPlate(c, images, frame, i ? 428 : 163, 445, 508)
  }
  let line = ''
  if (o.phase === 3) line = s.found.whisper ? '青龙　我怕她肯。' : '青龙　没有。'
  else if (v && v.turn < 4 && v.ready != null && v.analysis.legal) {
    line =
      v.turn > 1 && !v.analysis.quiet
        ? '〔脚步声掩盖了余音〕'
        : (v.turn % 2 ? '青龙　' : '乔安　') + subtitle(o, v)
  }
  if (line) chip(c, 300, 246, line, snow, 24)
  c.restore()
}
export function monitor(c, images, s, w, h) {
  const o = s.ops
  if (o.phase === 3 || (o.phase === 2 && o.current)) return scenePair(c, images, s, w, h)
  const v = o.current
  const focus = Math.min(o.phase, 2)
  const a = s.team[focus]
  c.save()
  c.scale(w / 600, h / 282)
  crop(c, images[49], 1142, 287, 610, 284, 0, 0, 600, 282)
  box(c, 0, 0, 600, 282, '#09131f9e')
  performer(c, images, s, { ...a, face: 1.4, x: 153, y: 353 }, 1, 405, true)
  const msg = o.phase === 3 ? '许晴同意吗？' : v?.log.at(-1) || '等候收音'
  words(c, 413, 95, layers[focus] + '  /  ' + layersOfInk[focus], ink[focus], 26)
  words(c, 413, 160, msg, snow, Math.min(29, 305 / msg.length))
  c.restore()
}
