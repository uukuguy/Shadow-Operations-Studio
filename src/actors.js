// Small orthographic articulated figures. Project joints from local side,
// forward and height axes; shoulders counter-rotate as the legs swing.
import { operatives, civilians } from './level.js'
import { vertices, distance } from './navigation.js'

const tau = Math.PI * 2
export function oval(c, x, y, rx, ry, color, stroke, w = 1) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (stroke) {
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function line(c, a, b, width, color) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.stroke()
}
function disk(c, p, w, h, col) {
  oval(c, p[0], p[1], w, h, col)
}
export function glow(c, x, y, size, col) {
  let g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - size, y - size, size * 2, size * 2)
}
function umbrella(c, color, x, y, rx) {
  c.save()
  c.translate(x, y)
  c.scale(rx, rx * 0.67)
  oval(c, 0, 0, 1, 1, '#0b131d')
  let g = c.createRadialGradient(-0.2, -0.22, 0.02, 0, 0, 1)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.18, color)
  g.addColorStop(0.6, color)
  g.addColorStop(1, color + '88')
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      b = ((i + 1) * tau) / 10,
      m = (a + b) / 2
    c.beginPath()
    c.moveTo(-0.06, -0.17)
    c.lineTo(Math.cos(a), Math.sin(a))
    c.quadraticCurveTo(Math.cos(m) * 0.87, Math.sin(m) * 0.87, Math.cos(b), Math.sin(b))
    c.closePath()
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#11192999'
    c.lineWidth = 0.018
    c.stroke()
    c.fillStyle = i < 5 ? '#05102255' : i === 7 ? '#ffffff44' : '#ffffff11'
    c.fill()
  }
  oval(c, -0.06, -0.17, 0.045, 0.055, '#142338')
  c.restore()
}
export function actor(c, a, t, scale, stealth = false) {
  const guard = a.guard,
    civilian = a.umbrella || a.civilian,
    agent = !guard && !civilian
  const woman = agent && a.id === 1,
    tech = agent && a.id === 2
  const trim = guard ? '#ff5144' : civilian ? '#e1cda0' : operatives[a.id].color
  const accent = guard ? '#b1c4d6' : tech ? '#b2a387' : woman ? '#c8bace' : '#96b4c5'
  const cloth = a.civilian
    ? ['#82745e', '#476081', '#743f46', '#4e6c4b', '#866347', '#8b8883'][a.style]
    : guard
      ? '#30394a'
      : tech
        ? '#564f41'
        : woman
          ? '#3c3044'
          : '#223d4e'
  const edge = guard ? '#6e8099' : tech ? '#8c8066' : woman ? '#735e78' : '#4d7487'
  const f = a.face,
    si = Math.sin(f),
    co = Math.cos(f)
  const m = a.moving ? 1 : 0,
    phase = a.stride || 0,
    swing = Math.sin(phase) * m
  const bob = 1.2 * Math.cos(phase * 2) * m + Math.sin(t * 3 + a.x) * 0.32
  const squat = stealth ? 8 : 0,
    lean = (stealth ? 7 : 0) + m * 3
  const p = (side, forward, h) => [co * forward - si * side, (si * forward + co * side) * 0.54 - h]
  c.save()
  c.translate(a.x, a.y)
  c.scale(scale, scale)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  oval(c, 6, 2, 18, 5.4, '#02060b56')
  oval(c, 0, 0, 11, 4.8, '#02060b99')
  // Fragmented reflections in the pavement
  for (let k = 0; k < 6; k++)
    line(
      c,
      [-5 + Math.sin(k + t * 4), 6 + k * 2],
      [6 - k * 0.4, 6 + k * 2],
      1.6,
      k === 2 ? trim + '38' : '#040a1380',
    )
  const sides = co >= 0 ? [-1, 1] : [1, -1]
  const leg = (sign) => {
    const lift = Math.max(0, sign * Math.cos(phase) * m)
    const root = p(sign * 3.4, 0, 21 + bob - squat * 0.55)
    const knee = p(
      sign * (3.7 + squat * 0.22),
      sign * swing * 4 + lift * 3 + 1.5 + squat * 0.65,
      11 + lift * 3,
    )
    const foot = p(sign * 4.2, sign * swing * 10, 2 + lift * 3.5)
    const toe = p(sign * 4.6, sign * swing * 10 + 4, 1.5 + lift * 3.5)
    line(c, foot, toe, 5.1, '#060b12')
    line(c, foot, toe, 2.6, '#253143')
    line(c, knee, foot, 5.8, '#080f18')
    line(c, knee, foot, 3.8, '#283141')
    line(c, root, knee, woman ? 6 : 7.6, '#0b121e')
    line(c, root, knee, woman ? 4 : 5.5, cloth)
    line(c, [root[0] - 2, root[1]], [knee[0] - 2, knee[1]], 0.95, edge)
    disk(c, knee, 2.9, 2.4, '#192232')
    line(c, [knee[0] - 2, knee[1] - 1], [knee[0] + 1, knee[1] - 1], 1, accent)
  }
  for (const i of sides) leg(i)
  const upper = (x, y, z) => p(x, y + lean, z + bob - squat)
  const arm = (sign) => {
    const shoulder = upper(sign * (woman ? 6.2 : 7.5), -0.9 * sign * swing, 34)
    const elbow = upper(sign * 9, -2 - sign * swing * 4, 26)
    const hand = upper(sign * 6, guard ? 7 : 3 - sign * swing * 6, guard ? 27 : 21 + m * 2)
    line(c, shoulder, elbow, 7.1, '#0b111c')
    line(c, shoulder, elbow, 5.8, cloth)
    line(c, elbow, hand, 5.7, '#0a131d')
    line(c, elbow, hand, 4.2, cloth)
    line(c, [shoulder[0] - 2, shoulder[1]], [elbow[0] - 2, elbow[1]], 1.1, edge)
    disk(c, shoulder, 3.6, 3.4, edge)
    disk(c, [shoulder[0], shoulder[1] + 1.2], 3.1, 2.6, cloth)
    line(c, [shoulder[0] - 1.7, shoulder[1] + 2.5], [shoulder[0] + 1.6, shoulder[1] + 2.8], 1.9, trim)
    disk(c, hand, 2.7, 2.8, '#101622')
  }
  arm(sides[0])
  const hip = p(0, 0, 21 + bob - squat * 0.55),
    neck = upper(0, 0, 34)
  line(c, hip, neck, woman ? 12 : 15.7, '#07101a')
  line(c, hip, neck, woman ? 10 : 13, cloth)
  line(c, upper(-5, 0, 33), upper(5, 0, 33), 9, edge)
  for (let k of [-1, 1]) {
    line(c, upper(4 * k, 0, 35), p(4 * k, 0, 22 + bob - squat * 0.55), 2.7, '#101824')
    line(c, upper(4 * k, 0, 35), upper(4 * k, 0, 32), 1.1, accent)
  }
  line(c, [hip[0] - 6, hip[1]], [hip[0] + 6, hip[1]], 3.5, '#0a1421')
  disk(c, hip, 2, 1.7, '#6b7473')
  if (si < 0 || tech) {
    const pack = upper(0, -4, 31)
    line(c, pack, [pack[0], pack[1] + 6], tech ? 13 : 10, '#0a0e16')
    line(c, pack, [pack[0], pack[1] + 5], tech ? 11 : 8, cloth)
    for (let i = 0; i < 3; i++)
      line(c, [pack[0] - 3, pack[1] + i * 2], [pack[0] + 3, pack[1] + i * 2], 1, i === 0 ? trim : edge)
  }
  arm(sides[1])
  disk(c, upper(0, 0.3, 37), 6, 3, '#111927')
  const head = upper(0, 1, 42)
  disk(c, head, 5.7, 6, '#080e16')
  disk(c, upper(0, 2, 41.2), 4.8, 5.1, '#905840')
  if (si > -0.65) {
    disk(c, upper(0, 3.2, 41.6), 4.4, 4.3, '#dca880')
    disk(c, upper(0, 6.6, 41), 1.35, 1.25, '#fbc79a')
    line(c, upper(-3, 5.6, 42), upper(3, 5.6, 42), tech ? 2.5 : 1.15, '#231f23')
  }
  if (si < 0) disk(c, upper(0, -0.3, 41.8), 5.2, 4.9, '#121925')
  disk(c, upper(0, 0.1, 44.9), 5.9, 4.4, guard ? '#263345' : '#0c1420')
  disk(c, upper(0, 0.2, 46), 5.2, 3, tech ? '#3e4040' : '#253144')
  line(c, upper(-3, 0, 47), upper(2, 0, 47), 1, accent)
  if (woman || (a.civilian && a.style === 2)) {
    const pony = upper(0, -5, 45)
    line(c, pony, upper(1 + swing, -10, 36 + swing), 4.2, '#100f1b')
    disk(c, pony, 2.6, 2, trim)
  }
  if (guard) {
    line(c, upper(-4, 4, 44), upper(4, 4, 44), 3.2, '#0c121a')
    disk(c, upper(0, 5, 44.6), 1.3, 1.1, '#ebbf84')
  } else if (!civilian) {
    const ear = upper(sides[1] * 5, 0, 42)
    disk(c, ear, 2.1, 2.8, '#0b1220')
    disk(c, ear, 1, 1.5, trim)
  }
  if (a.umbrella) umbrella(c, a.umbrella, 1, -43, 17)
  c.restore()
}
const routes = civilians.map(vertices)
const colors = ['#bf3a33', '#263346', '#375a74', '#be9c7e', '#635066', '#831f31', '#226c73']
export function crowd(t) {
  return routes.map((route, i) => {
    const lengths = route.slice(1).map((p, i) => distance(p, route[i]))
    const len = lengths.reduce((a, b) => a + b)
    let n = (t * (17 + (i % 4)) + i * 171 + 83) % (len * 2)
    const reverse = n > len
    if (reverse) n = len * 2 - n
    let j = 0
    while (n > lengths[j] && j < lengths.length - 1) n -= lengths[j++]
    const a = route[j],
      b = route[j + 1],
      f = n / lengths[j]
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      face: Math.atan2(b.y - a.y, b.x - a.x) + (reverse ? Math.PI : 0),
      moving: true,
      stride: 4 * t + i,
      umbrella: colors[i],
    }
  })
}

// The campaign uses orthographic renders of the articulated cast in
// art/ensemble.py. Each row holds two poses with eight view angles apiece.
const dialogueActions = new Set([
  'contact',
  'bar',
  'flower',
  'interview',
  'witness',
  'seal',
  'passenger',
  'terrace',
  'dispatch',
  'concierge',
  'phone',
  'taxi',
  'wideShot',
  'towerLog',
  'shipLog',
  'copyEast',
  'copyWest',
  'signFox',
  'signMo',
  'sendBoat',
])
export function character(c, a, t, u, state, images) {
  const train = state.mode === 'rail'
  const role = a.guard
    ? 3
    : a.civilian || a.umbrella
      ? (a.cast ?? [6, 5, 6, 5, 7, 4][a.style ?? 0])
      : a.id
  const agent = role < 3
  const talk = !!(a.chat || a.handover || a.talking)
  const crouch = agent && state.team[0].active > 0
  const task = agent && a.orders[0]
  let pose = 0
  if (a.moving) {
    // Advance the gait by ground distance. A full stride is approximately
    // three quarters of the operative's height at this camera angle.
    const phase = ((a.stride || 0) / (train ? 2.2 : 1) / tau) % 1
    pose = crouch ? 13 + Math.floor(phase * 8) : 1 + Math.floor(phase * 12)
  } else if (task?.key && !task.path.length && task.work) {
    pose = (dialogueActions.has(task.key) ? 26 : 22) + (Math.floor(t * 4) % 4)
  } else if (crouch) pose = 21
  else if (talk) pose = (agent ? 26 : 13) + (Math.floor(t * 3) % 4)
  const facing = ((Math.round((a.face * 8) / tau) % 8) + 8) % 8
  const frame = pose * 8 + facing
  const w = 62 * u,
    h = (w * 184) / 144
  c.save()
  c.translate(a.x, a.y)
  if (a.fade != null) c.globalAlpha *= a.fade
  oval(c, 4 * u, 1 * u, 16 * u, 5 * u, '#02060b62')
  oval(c, 0, 0, 11 * u, 4.2 * u, '#02060ba3')
  // Short reflections in wet pavement are clipped at the shoes.
  if (state.tide) {
    c.save()
    c.globalAlpha *= 0.19
    c.transform(1, 0, -0.55, -0.42, 0, 0)
    c.drawImage(
      images[8 + role],
      (frame % 16) * 144,
      Math.floor(frame / 16) * 184,
      144,
      184,
      -w * 0.5,
      -h * 0.83,
      w,
      h,
    )
    c.restore()
  } else if (!train && ![2, 5, 9].includes(state.stage)) {
    c.save()
    c.beginPath()
    for (let j = 0; j < 9; j++)
      c.rect((Math.sin(j * 4 + t * 3) - 10) * u, (j * 2.2 + 2) * u, 20 * u, 1.7 * u)
    c.clip()
    c.globalAlpha *= 0.24
    c.scale(1, -0.6)
    c.drawImage(
      images[8 + role],
      (frame % 16) * 144,
      Math.floor(frame / 16) * 184,
      144,
      184,
      -w * 0.5,
      -h * 0.83,
      w,
      h,
    )
    c.restore()
  }
  // Ground contact stays fixed when zooming and when the active pose changes.
  c.drawImage(
    images[8 + role],
    (frame % 16) * 144,
    Math.floor(frame / 16) * 184,
    144,
    184,
    -w * 0.5,
    -h * 0.83,
    w,
    h,
  )
  if (a.umbrella) umbrella(c, a.umbrella, 1 * u, -52 * u, 18 * u)
  c.restore()
}
