// The camera and the simulation use the same trace through the glass hall.
// Paint at floor coordinates. The base of a rotating partition is sorted
// between the feet of the people in front of it and those behind it.
import { W, H, operatives } from './level.js'
import { halls, panels, personas, hallPhases, hallSkills, ongoing } from './atrium.js'
import { age, stepProgress, counter, observer } from './summit.js'
import { visitors } from './pressflow.js'
import {
  span,
  smooth,
  firstHit,
  blockers,
  lookAngle,
  visionLength,
  visionAngle,
  panelSegments,
  strength,
} from './mind.js'
import { oval, line, glow } from './actors.js'
import { facingIndex } from './poses.js'
import { clamp } from './navigation.js'

const tau = Math.PI * 2
const honey = '#ffd58b',
  flame = '#ff9d78',
  ice = '#99ffed'
const cut = (v, n) => Math.round(clamp(v, 0, 1) * (n - 1))
const wave = (t) => 0.5 - 0.5 * Math.cos(t * tau)
function box(c, x, y, w, h, fill, r = 3, stroke = null, sw = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = sw
    c.strokeStyle = stroke
    c.stroke()
  }
}
function chip(c, x, y, text, color, scale, f, accent) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.font = 'bold 12px system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = Math.ceil(c.measureText(text).width / 2) + 9 + (accent ? 5 : 0)
  box(c, -w, -11, w * 2, 22, '#071623ee', 5, color + 'bf', 1)
  if (accent) box(c, -w + 6, -5, 5, 10, accent, 1)
  c.fillStyle = color
  c.fillText(text, accent ? 4 : 0, 0.8)
  if (f != null) {
    box(c, -w, 7, w * 2, 3, '#11191c', 1)
    if (f > 0) box(c, -w, 7, w * 2 * Math.min(1, f), 3, color, 1)
  }
  c.restore()
  return w * scale
}
export function subject(h) {
  return h.drop != null ? h.guests[h.who] : h.courier
}
function gaze(c, s, k, inspect) {
  const h = s.hall,
    a = h.courier,
    m = h.mind
  const obstacles = blockers(h)
  const angle = lookAngle(a),
    half = visionAngle(m),
    len = visionLength(m)
  const draw = (r, arc) => {
    c.beginPath()
    c.moveTo(a.x, a.y)
    const samples = 112
    for (let i = 0; i <= samples; i++) {
      const theta = angle + half * ((i * 2) / samples - 1)
      const dx = Math.cos(theta),
        dy = Math.sin(theta)
      const d = firstHit(obstacles, a.x, a.y, dx, dy, r)
      c.lineTo(a.x + d * dx, a.y + d * dy)
    }
    if (!arc) c.closePath()
  }
  const badge = !!s.team[0].active
  const r = badge || inspect ? len : m.hard ? 390 : 310
  c.save()
  const g = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, r)
  g.addColorStop(0, inspect ? '#ffbb37ae' : '#fb732090')
  g.addColorStop(0.32, inspect ? '#ffa3406c' : '#fa731e45')
  g.addColorStop(1, badge ? '#ffbf3e24' : '#ffa73707')
  draw(r)
  c.fillStyle = g
  c.fill()
  c.lineWidth = 1.1 / k
  c.strokeStyle = inspect || badge ? '#ffdd88ca' : '#aa521e8c'
  c.stroke()
  if (inspect || badge) {
    draw(m.hard ? 149 : 118)
    c.fillStyle = '#fd733c31'
    c.fill()
    c.setLineDash([4 / k, 5 / k])
    c.strokeStyle = '#ffdeb4c9'
    c.stroke()
    c.setLineDash([])
  }
  const dx = Math.cos(angle),
    dy = Math.sin(angle)
  const d = firstHit(obstacles, a.x, a.y, dx, dy, 92)
  line(c, [a.x, a.y], [a.x + dx * d, a.y + dy * d], 1.55 / k, '#ffe5a1')
  c.restore()
}
function dais(c, s, t) {
  const h = s.hall
  for (const p of panels) {
    oval(c, p.x, p.y + 5, 103, 60, '#30251f4d')
    oval(c, p.x, p.y + 1.4, 101, 59, '#87663a', '#543b24', 1.8)
    oval(c, p.x, p.y, 101, 58, '#c0a578', '#ffe7b3', 1)
    oval(c, p.x, p.y, 96, 55, '#ae9769', '#765330', 1)
    oval(c, p.x, p.y, 93, 53, '#a79a893d', '#f6d793', 1.5)
    const sheen = c.createLinearGradient(p.x - 65, p.y - 41, p.x + 40, p.y + 60)
    sheen.addColorStop(0, '#895e38')
    sheen.addColorStop(0.13, '#dec7a5')
    sheen.addColorStop(0.49, '#baa687')
    sheen.addColorStop(0.51, '#eadcc3')
    sheen.addColorStop(1, '#d6b282')
    oval(c, p.x, p.y, 92, 52, sheen)
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      const x = Math.cos(a),
        y = Math.sin(a) * 0.58
      line(
        c,
        [p.x + x * 94, p.y + y * 94],
        [p.x + x * (i % 4 ? 90 : 84), p.y + y * (i % 4 ? 90 : 84)],
        1.4,
        '#845d39',
      )
    }
    oval(c, p.x, p.y, 82, 47, null, '#937149b0', 0.8)
    oval(c, p.x, p.y, 22, 13, '#917142', '#fff1cc', 1)
  }
  if (h.closed) {
    box(c, 767, 383, 52, 12, '#625143', 2, '#e9bc77')
    line(c, [774, 390], [812, 390], 3, '#937146')
  } else {
    for (let i = 0; i < 3; i++) {
      const y = 382 + i * 11 - ((t * 11) % 11)
      line(c, [786, y + 4], [793, y], 2.5, '#16666ee8')
      line(c, [800, y + 4], [793, y], 2.5, '#16666ee8')
    }
  }
}
// A pair of gilded lacquer exhibition panels. The offset side and
// penumbra remain visible when the display rotates edge on.
function screen(c, a, s) {
  const [l, r] = a.ends
  const dx = r.x - l.x,
    dy = r.y - l.y
  const v = dy >= 0 ? 1 : -1
  c.save()
  c.globalAlpha *= a.fade
  c.beginPath()
  c.moveTo(l.x, l.y)
  c.lineTo(r.x, r.y)
  c.lineTo(r.x - 51, r.y + 42)
  c.lineTo(l.x - 51, l.y + 42)
  c.fillStyle = '#42290b39'
  c.fill()
  const w = 12
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.94,
      y = (6 - Math.abs(i)) * 0.67
    line(c, [l.x + x, l.y + y], [r.x + x, r.y + y], 3.2, i % 3 ? '#513c26' : '#906531')
    line(c, [l.x + x, l.y + y - 91], [r.x + x, r.y + y - 91], 3.6, i < 0 ? '#8e693b' : '#e4bd77')
  }
  const close = dy >= 0 ? r : l
  box(c, close.x - w / 2, close.y - 92, w, 94, '#795537', 2, '#e0bd89')
  line(c, [close.x - 2, close.y - 89], [close.x - 2, close.y - 1], 1.3, '#f2d59e')
  if (dx > 1) {
    c.save()
    c.transform(dx / 214, dy / 214, 0, 1, l.x - v * 4, l.y - 90)
    const g = c.createLinearGradient(0, 6, 214, 52)
    g.addColorStop(0, '#07425f')
    g.addColorStop(0.31, '#0d3150')
    g.addColorStop(0.74, '#091f3a')
    g.addColorStop(1, '#103d55')
    box(c, 0, 0, 214, 90, g, 1, '#d2a961', 3)
    box(c, 4, 4, 206, 82, null, 1, '#c3a779', 0.8)
    const sun = a.index === 0 ? 73 : 143
    const gold = c.createLinearGradient(0, 19, 0, 66)
    gold.addColorStop(0, '#ffebba')
    gold.addColorStop(0.65, '#cf9b58')
    gold.addColorStop(1, '#705135')
    oval(c, sun, 44, 21, 21, gold)
    for (let j = 0; j < 15; j++) {
      c.beginPath()
      for (let i = 4; i <= 210; i += 2) {
        const t = (i + a.index * 214) * 0.04
        const y = 45 + j * 1.97 + Math.sin(t + j * 0.2) * 6 + Math.cos(t * 1.58 + j * 0.08) * 4
        if (i === 4) c.moveTo(i, y)
        else c.lineTo(i, y)
      }
      c.lineTo(210, 85)
      c.lineTo(4, 85)
      c.closePath()
      c.fillStyle = '#102f47'
      c.fill()
      c.lineWidth = j % 4 === 0 ? 1.25 : 0.63
      c.strokeStyle = j % 3 ? '#af915e' : '#f7d18c'
      c.stroke()
    }
    for (const x of [8, 13, 18, 196, 201, 206]) line(c, [x, 6], [x, 84], 0.8, '#bc985e')
    const shimmer = c.createLinearGradient(50, 72, 165, 0)
    shimmer.addColorStop(0, '#e2f4ff01')
    shimmer.addColorStop(0.5, '#b7e2eb1c')
    shimmer.addColorStop(0.51, '#d4ffff06')
    shimmer.addColorStop(1, '#d4ffff0f')
    box(c, 0, 0, 214, 90, shimmer, 1, '#eac788', 1)
    c.restore()
  }
  c.restore()
}
// The press cart, rostrum, counters and steerable lens share a single
// orthographic plate. Anchor the shadow and reflection to their feet.
function fixture(c, p, images) {
  const i = p.fixture
  c.save()
  c.translate(p.x, p.y)
  c.scale(p.face ? -1 : 1, 1)
  c.globalAlpha *= p.fade
  const draw = () =>
    c.drawImage(images[31], (i % 4) * 560, Math.floor(i / 4) * 448, 560, 448, -87.5, -106.4, 175, 140)
  c.save()
  c.globalAlpha *= i === 0 ? 0.055 : 0.115
  c.scale(1, -0.45)
  draw()
  c.restore()
  const radius = i >= 4 ? 23 : i === 3 ? 41 : 50
  oval(c, -4, 2, radius * 1.16, 11, '#28170e25')
  oval(c, 0, -1, radius, 7, '#291b1636')
  draw()
  c.restore()
}
function rails(c, t, s) {
  for (let i = 0; i < 2; i++)
    for (let q = 0; q < 15; q++) {
      const f = (q + (((i ? 1 : -1) * t * 2.6 + 1e4) % 1)) / 15
      const x = 1243 + 70 * i + 96 * f,
        y = 18 + 185 * f
      line(c, [x, y], [x + 31, y], 1.35, '#fff8d130')
    }
  const h = s.hall
  if (h.liftStart != null || s.team[0].orders[0]?.key === 'liftDoor') {
    const t = h.liftStart == null ? s.team[0].orders[0].work : (s.tick - h.liftStart) / 30 + 0.57
    const f = smooth(Math.min(t / 0.52, (1.27 - t) / 0.55))
    if (f > 0) {
      box(c, 238 - f * 37, 61, f * 74, 131, '#172229bc', 3)
      box(c, 238 - f * 37, 61, 2, 131, '#ffdea3', 1)
      box(c, 238 + f * 37, 61, 2, 131, '#ffdea3', 1)
    }
    if (t < 3.2) {
      const y = 153 - smooth((t - 1) / 1.8) * 116
      glow(c, 221, y, 34, '#ffca78ae')
      oval(c, 221, y, 2, 2, '#fff2c4')
    }
  }
  for (let i = 0; i < 6; i++) {
    const f = wave((t + i * 2.38) / 7)
    const x = 1231 + i * 48
    if (f > 0.77) glow(c, x, 551 - i * 63, 35, '#e4ffff30')
  }
}
function printMarks(c, s, k, ui) {
  const h = s.hall
  const scale = clamp(k, 0.84, 1.34) / k
  for (const [i, p] of halls.entries()) {
    const target = h.goal === i && ongoing(h)
    const chosen = s.team[1].orders.some((o) => o.key === 'listen' + i)
    const cam = s.found.pressCam && i === h.cam
    const col = target ? honey : cam || chosen ? ice : '#e4f9ff'
    if (target || ui.mind || cam || chosen) {
      c.save()
      if (!target) c.setLineDash([4 / k, 6 / k])
      oval(c, p.x, p.y, 66, 25, '#05193216', '#0724369a', 3.5 / k)
      oval(c, p.x, p.y, 66, 25, null, col, 1.4 / k)
      c.restore()
    }
    if (ui.mind || chosen) {
      const q = p.listen
      c.save()
      c.setLineDash([4 / k, 4 / k])
      line(c, [p.x, p.y], [q.x, q.y], 1.2 / k, '#12635d9c')
      c.restore()
      oval(c, q.x, q.y, 16 * scale, 9 * scale, '#0c302bb3', ice, 1.5 / k)
      oval(c, q.x, q.y, 5 * scale, 3 * scale, ice)
    }
    if (cam) {
      c.save()
      c.translate(p.x, p.y - 36)
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          line(c, [x * 77, y * 49], [x * 61, y * 49], 2.5 / k, col)
          line(c, [x * 77, y * 49], [x * 77, y * 36], 2.5 / k, col)
        }
      c.restore()
    }
    if ((ui.mind || target || cam || chosen) && span(subject(h), p) > 100) {
      const caption = (cam ? '◉ ' : '') + p.short + (target && h.phase === 'go' ? ' · 目的地' : '')
      chip(c, p.x, p.y + 38 * scale, caption, col, scale)
    }
  }
}
export function galleryFloor(view, s, t, ui) {
  const { c, k } = view
  const h = s.hall
  c.fillStyle = '#081623'
  c.fillRect(view.left - 2, view.top - 2, view.width / k + 4, view.height / k + 4)
  c.drawImage(view.images[23], 0, 0, W, H)
  const shade = c.createLinearGradient(0, 0, 0, H)
  shade.addColorStop(0, '#03132235')
  shade.addColorStop(0.36, '#0615291d')
  shade.addColorStop(0.74, '#0515301d')
  shade.addColorStop(1, '#071b3261')
  c.fillStyle = shade
  c.fillRect(0, 0, W, H)
  rails(c, t, s)
  dais(c, s, t)
  if (ui.mind) {
    c.fillStyle = '#071d4250'
    c.fillRect(0, 0, W, H)
  }
  printMarks(c, s, k, ui)
  if ((ui.mind || ui.cones || ui.intel) && ongoing(h) && h.phase !== 'release') {
    c.save()
    c.beginPath()
    c.rect(0, 0, W, H)
    c.clip()
    gaze(c, s, k, ui.mind || ui.intel)
    c.restore()
  }
  if (h.closed) {
    line(c, [780, 383], [807, 383], 4, '#523426')
    line(c, [780, 382], [807, 382], 1.5, '#f0bf80')
  }
}
export function hallPeople(s) {
  const h = s.hall
  const principals = [...s.team.filter((a) => !a.inLift), ...h.guests, h.courier]
  const list = visitors(s.tick, s.edition)
  // Neighbours tuck one shoulder behind the main action. Keep their
  // footprints, since the recognition model samples those same locations.
  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    let nearest = 1
    for (const a of principals)
      nearest = Math.min(nearest, Math.hypot((b.x - a.x) / 56, (b.y - a.y) / 70))
    for (let j = 0; j < i; j++)
      if (list[j].fade > 0.56)
        nearest = Math.min(nearest, Math.hypot((b.x - list[j].x) / 32, (b.y - list[j].y) / 31))
    b.fade *= 0.16 + 0.84 * smooth(nearest)
  }
  if (h.cart) {
    const p = h.cart,
      sign = p.face ? -1 : 1
    const barrier = principals.some((b) => Math.abs(b.x - p.x) < 73 && Math.abs(b.y - p.y - 12) < 57)
    const fade = barrier ? 0.38 * p.fade : p.fade
    list.push({ ...p, fade, fixture: 0 })
    list.push({
      x: p.x - 69 * sign,
      y: p.y + 1,
      face: p.face,
      staff: 6,
      civilian: true,
      moving: true,
      fade,
      stride: (s.tick * 68) / 30 / 7.6,
    })
  }
  for (const [fixture, x, y] of [
    [1, 1235, 752],
    [2, 796, 200],
    [3, 480, 194],
    [3, 1114, 189],
    [s.found.pressCam ? 5 + h.cam : 4, 1352, 737],
  ]) {
    const near = principals.some(
      (a) => a.y < y && a.y > y - 63 && Math.abs(a.x - x) < (fixture >= 4 ? 25 : 52),
    )
    list.push({ fixture, x, y, fade: near ? 0.47 : 1 })
  }
  for (const [index, ends] of panelSegments(h).entries()) {
    const p = panels[index]
    let fade = 1
    for (const a of principals)
      if (a.y < p.y && a.y > p.y - 104 && Math.abs(a.x - p.x) < 120)
        fade = Math.min(fade, 0.28 + 0.72 * smooth((p.y - a.y - 69) / 35))
    list.push({ ...p, index, ends, fade })
  }
  list.push(...h.guests)
  if (h.phase !== 'gone' && !(h.drop != null && !h.courier.path.length)) list.push(h.courier)
  return list
}

// Frame selection is driven by simulation ticks, including the partial
// *reverse* of an offer. Scrubbing through a scene cannot desync the hands.
export function pressPose(s, a) {
  const h = s.hall,
    t = s.tick / 30,
    dt = age(s)
  const walk = Math.floor(((a.stride || 0) * 12) / tau) % 12
  const stage = h.phase
  if (a.staff != null) return a.staff * 18 + (a.moving ? walk : 12 + Math.floor((t * 2.6 + a.idx) % 6))
  if (a.plate === 0) {
    if (a.moving) return Math.abs(a.look) < 0.22 ? walk : (a.look < 0 ? 66 : 78) + walk
    if (stage === 'offer' || (stage === 'recoil' && dt <= 1.07)) return 21 + cut(stepProgress(s), 10)
    if (stage === 'recoil') return 53 + cut((dt - 1.07) / 0.61, 6)
    if (stage === 'release') return 31 + cut(dt / 1.49, 8)
    if (stage === 'map') return dt <= 1.35 ? 39 + cut(dt / 1.35, 8) : 47 + cut((dt - 1.35) / 1.68, 6)
    if (stage === 'check') return 99 + cut(dt / 2.85, 9)
    if (stage === 'survey' && h.mind.views && s.tick - h.mind.visual < 28)
      return 90 + cut((s.tick - h.mind.visual) / 27, 9)
    if (stage === 'hold' && dt > 0.33 && dt < 1.74) return 59 + cut((dt - 0.33) / 1.41, 7)
    return 12 + cut(0.5 + (0.5 * a.look) / 0.89, 9)
  }
  if (a.plate != null) {
    if (a.plate === h.who + 1) {
      if (stage === 'offer' || stage === 'recoil') {
        const reach = smooth((stepProgress(s) - 0.32) / 0.63)
        if (stage !== 'recoil' || dt < 1.07) return 16 + cut(reach, 8)
      }
      if (stage === 'release') return 24 + cut(dt / 1.49, 8)
      if (h.drop != null && !h.traced) return a.moving ? 32 + walk : 44 + cut(wave(t * 0.46), 4)
    }
    return a.moving ? walk : 12 + cut(wave(t * 0.32 + a.plate), 4)
  }
  const duration = hallSkills[a.id].duration
  const f = Math.min((duration - a.active) / 0.4, a.active / 0.26)
  return a.id * 18 + (a.moving ? 6 + walk : cut(smooth(f), 6))
}
// During the exchange both people face the same fixed axis. Dedicated
// side views have more temporal samples and a shared handoff transform.
// Both the live scene and the evidence viewer use this frame selector.
export function detailPose(s, a) {
  if (a.moving || a.plate == null) return null
  const dt = age(s),
    h = s.hall,
    stage = h.phase
  const serving = stage === 'offer' || (stage === 'recoil' && dt <= 1.07)
  if (a.plate === 0 && facingIndex(a.face) === 0) {
    if (serving) return cut(stepProgress(s), 36)
    if (stage === 'release') return 36 + cut(dt / 1.49, 16)
    if (stage === 'map') return dt <= 1.35 ? 52 + cut(dt / 1.35, 14) : 66 + cut((dt - 1.35) / 1.68, 14)
    if (stage === 'recoil') return 80 + cut((dt - 1.07) / 0.61, 8)
    if (stage === 'hold' && dt > 0.33 && dt < 1.74) return 88 + cut((dt - 0.33) / 1.41, 8)
  }
  if (a.plate === h.who + 1 && facingIndex(a.face) === 4) {
    const offset = h.who * 32
    if (serving) return offset + 4 + cut(smooth((stepProgress(s) - 0.32) / 0.63), 16)
    if (stage === 'release') return offset + 20 + cut(dt / 1.49, 12)
    if (['hold', 'map', 'check', 'recoil'].includes(stage))
      return offset + cut(wave((s.tick / 30) * 0.32 + a.plate), 4)
  }
  return null
}
export function hallCharacter(c, a, s, u, images) {
  if (a.ends) {
    screen(c, a, s)
    return true
  }
  if (a.fixture != null) {
    fixture(c, a, images)
    return true
  }
  if (a.staff == null && a.plate == null && (a.civilian || !a.active || a.orders?.[0]?.work > 0))
    return false
  const i = a.staff != null ? 5 : (a.plate ?? 4)
  const h = s.hall
  const detail = detailPose(s, a),
    close = detail != null
  const pose = close ? null : pressPose(s, a)
  const extra = !close && i === 0 && pose >= 66
  const frame = close ? detail : (extra ? pose - 66 : pose) * 8 + facingIndex(a.face)
  const cols = close ? 12 : 24
  const sw = close ? 252 : i === 5 ? 84 : i === 0 && !extra ? 136 : 114,
    sh = close ? 269 : i === 5 ? 108 : 146
  if (i === 5) u *= a.staff === 6 ? 0.98 : 0.88 + 0.025 * (a.idx % 5)
  // Preserve body scale when switching to a wider cell for the outstretched hands.
  const ht = 62 * u * (i === 5 ? 108 / 84 : 146 / 114),
    w = (ht * sw) / sh
  const img = images[close ? (i === 0 ? 32 : 33) : extra ? 30 : 24 + i]
  let x = a.x,
    y = a.y
  if (i === 0 || i === h.who + 1) {
    const d = stepProgress(s)
    const meet = h.phase === 'release' ? 1 - smooth(age(s) / 1.6) : smooth((d - 0.21) / 0.68)
    x += (i === 0 ? -1 : 1) * (u * 21 - 25) * meet
  }
  c.save()
  c.translate(x, y)
  if (i === 5) c.globalAlpha *= a.fade
  if (i === 0 && h.drop != null) c.globalAlpha *= smooth((876 - y) / 67)
  if (i === 0 && h.phase === 'abandon') c.globalAlpha *= smooth((898 - y) / 67)
  const paint = () =>
    c.drawImage(
      img,
      (frame % cols) * sw,
      Math.floor(frame / cols) * sh,
      sw,
      sh,
      -w * 0.5,
      -ht * 0.83,
      w,
      ht,
    )
  c.save()
  c.globalAlpha *= 0.18
  c.transform(1, 0, -0.55, -0.42, 0, 0)
  paint()
  c.restore()
  oval(c, 5 * u, u, 16 * u, 5 * u, '#130c144f')
  oval(c, 0, 0, 11 * u, 4 * u, '#190e196b')
  if (i === 0 || (h.drop != null && i === h.who + 1)) {
    oval(c, 0, 0, 19 * u, 9 * u, '#fbb13838', '#4f1e12d8', 3)
    oval(c, 0, 0, 19 * u, 9 * u, null, '#ffcf72', 1.6)
  }
  paint()
  if (i === 4 && a.id === 0 && a.active > 0) {
    const beam = wave(s.tick / 36)
    glow(c, Math.cos(a.face) * 19 * u, (Math.sin(a.face) * 8 - 41) * u, (7 + beam * 8) * u, '#fff1a1c8')
  }
  c.restore()
  return true
}
export function hallOverlays(view, s, ui) {
  view.exchangeBounds = null
  const { c, k, u } = view,
    h = s.hall,
    m = h.mind
  const r = clamp(k, 0.86, 1.3) / k
  const a = subject(h)
  if (ui.mind && ongoing(h)) {
    for (const [i, v] of m.seen.entries()) {
      const f = strength(m, v, s.tick)
      if (f <= 0) continue
      const col = operatives[i].color
      c.save()
      c.globalAlpha = 0.58 + 0.42 * f
      const x = v.x,
        y = v.y
      if (!v.inView) {
        c.setLineDash([4 / k, 3 / k])
        oval(c, x, y, 28 * u, 14 * u, '#45271934', '#ffe1a6', 1.6 / k)
        c.setLineDash([])
        line(c, [x - 7 * r, y], [x + 7 * r, y], 1.9 / k, '#ffdfb5')
        line(c, [x, y - 5 * r], [x, y + 5 * r], 1.9 / k, '#ffdfb5')
      } else {
        c.setLineDash([3 / k, 6 / k])
        line(c, [a.x, a.y], [x, y], 1.65 / k, flame)
        c.setLineDash([])
      }
      chip(
        c,
        x,
        y + 29 * r,
        operatives[i].name +
          ' · ' +
          (v.lift ? '已上楼？' : v.inView ? '看见' : ((s.tick - v.at) / 30).toFixed(1) + ' 秒前'),
        col,
        r,
        f,
      )
      c.restore()
    }
    if (m.footstep) {
      const f = 1 - (m.inspectUntil - s.tick) / 34
      oval(c, m.footstep.x, m.footstep.y, 12 + f * 47, 6 + f * 24, null, honey, 2 / k)
    }
  }
  for (const [i, f] of m.light.entries())
    if (f > 0 && f < 1 && ongoing(h)) {
      const b = s.team[i]
      c.beginPath()
      c.arc(b.x, b.y - 32 * u, 20 * u, -1.57, tau * f - 1.57)
      c.lineWidth = 3.5 / k
      c.strokeStyle = '#6f3116'
      c.stroke()
      c.lineWidth = 2 / k
      c.strokeStyle = '#ffc17d'
      c.stroke()
    }
  if (ui.mind) {
    for (const [i, b] of h.guests.entries()) {
      if (span(a, b) < 125) continue
      chip(c, b.x, b.y - 70 * u, personas[i].name, personas[i].color, r)
    }
  }
  if (
    h.photo &&
    s.tick - h.photo.tick >= 0 &&
    s.tick - h.photo.tick < 14 &&
    h.proof?.method !== 'trace'
  ) {
    c.save()
    c.globalAlpha = 0.73 * (1 - (s.tick - h.photo.tick) / 14)
    glow(c, h.photo.x + 27, h.photo.y - 44, 97, '#fffdeb')
    c.restore()
  }
  if (h.phase === 'gone') return
  const station = h.goal == null ? null : halls[h.goal]
  const at = counter(s)
  const film = observer(s)
  const action = ['offer', 'recoil', 'map', 'release'].includes(h.phase)
  const x = action ? station.x : a.x
  const y = a.y - 69 * u - 11 * r
  const color =
    h.phase === 'recoil' || h.phase === 'delivery'
      ? flame
      : h.phase === 'release' || h.phase === 'box'
        ? ice
        : honey
  let label = hallPhases[h.phase]
  if (h.phase === 'go') label = '去' + station.short
  if (at > 0) label += ' ' + at.toFixed(1)
  const title = h.drop != null ? (h.identified ? personas[h.who].name : '接稿人') : '送稿人'
  const half = chip(c, x, y, title + '  ' + label, color, r, null, '#fa5447')
  // Keep floating task buttons clear of both the line of text and the
  // exchange beneath it. This is the actual measured caption after zoom.
  if (action && ui.paused) {
    const { x: cx, y: cy } = view.screen({ x, y })
    view.exchangeBounds = {
      left: cx - half * k,
      right: cx + half * k,
      top: cy - 11 * r * k,
      bottom: view.screen(a).y + 4,
    }
  }
  if (h.phase === 'offer' || h.phase === 'hold' || h.phase === 'check') {
    const text = film ? film + ' · 能看清' : '缺少目击者'
    chip(
      c,
      station.x,
      station.y + 62 * r,
      text,
      film ? ice : honey,
      r,
      film && h.phase === 'offer' ? h.probe / (s.hard ? 28 : 19) : null,
    )
  }
  if (ui.mind && h.phase === 'go' && station) {
    c.save()
    c.setLineDash([3 / k, 6 / k])
    let prev = a
    for (const p of a.path) {
      line(c, [prev.x, prev.y], [p.x, p.y], 2 / k, '#ffe9a0')
      prev = p
    }
    c.restore()
  }
}
