import { silhouettes, W, H, points, operatives, objectives } from './level.js'
import { coneAngle, DT } from './simulation.js'
import { nav, clamp, distance } from './navigation.js'
import { actor, glow, oval, line, crowd } from './actors.js'

const gold = '#ffce65',
  red = '#ff564b'
const tau = Math.PI * 2
function path(c, list) {
  c.beginPath()
  for (let p of list) c.lineTo(p.x, p.y)
}
function stroke(c, list, col, width = 1) {
  path(c, list)
  c.lineWidth = width
  c.strokeStyle = col
  c.stroke()
}
function text(c, x, y, str, size, col, font = 'monospace') {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold ' + size + 'px ' + font
  c.fillStyle = col
  c.fillText(str, x, y)
}
function down(c, x, y, w, color) {
  c.beginPath()
  c.moveTo(x - w, y - 4)
  c.lineTo(x, y)
  c.lineTo(x + w, y - 4)
  c.lineTo(x + w, y)
  c.lineTo(x, y + 4)
  c.lineTo(x - w, y)
  c.closePath()
  c.strokeStyle = '#200604ce'
  c.lineWidth = 2.5
  c.stroke()
  c.fillStyle = color
  c.fill()
}
function cone(c, g, map, s) {
  const alert = g.concern > 0,
    color = alert ? '#ff392d' : g.investigate > 0 ? '#ffac45' : '#ff5641'
  const r = g.range
  c.save()
  c.beginPath()
  c.moveTo(g.x, g.y)
  for (let i = 0; i <= 64; i++) {
    const a = g.face + coneAngle * (i / 32 - 1)
    let d = map.ray(g.x, g.y, a, r)
    c.lineTo(g.x + d * Math.cos(a), g.y + d * Math.sin(a))
  }
  c.closePath()
  const fade = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, r)
  fade.addColorStop(0, color + (alert ? 'a5' : '74'))
  fade.addColorStop(0.75, color + (alert ? '67' : '38'))
  fade.addColorStop(1, color + (alert ? '55' : '24'))
  c.fillStyle = fade
  c.fill()
  c.lineWidth = 1.2 / s
  c.strokeStyle = color + 'be'
  c.stroke()
  c.clip()
  c.globalAlpha = 0.2
  oval(c, g.x, g.y, r * 0.96, r * 0.96, null, color, 1 / s)
  c.restore()
}
function ring(c, p, col, active, t, scale) {
  c.save()
  c.translate(p.x, p.y)
  c.scale(scale, scale * 0.55)
  if (active) {
    glow(c, 0, 0, 36, col + '66')
    c.shadowBlur = 7
    c.shadowColor = col
    oval(c, 0, 0, 23, 23, col + '20', col, 2.4)
    c.shadowBlur = 0
    c.rotate(t * 0.7)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(0, 0, 29, (i * tau) / 3, (i * tau) / 3 + 0.9)
      c.strokeStyle = col
      c.lineWidth = 2
      c.stroke()
    }
  } else oval(c, 0, 0, 17, 17, col + '33', col, 1.8)
  c.restore()
}
function teamLabel(c, a, u, selected, col) {
  c.save()
  c.translate(a.x, a.y - 57 * u)
  c.scale(u, u)
  if (a.risk > 0) {
    const width = 38
    c.fillStyle = '#000'
    c.fillRect(-width / 2 - 1, -32, width + 2, 6)
    c.fillStyle = a.alert ? red : gold
    c.fillRect(-width / 2, -31, width * Math.min(a.risk, 1), 4)
    if (a.risk > 1) {
      c.fillStyle = '#ffdfa3'
      c.fillRect(-width / 2, -31, width * Math.min((a.risk - 1) / 0.55, 1), 4)
    }
  }
  c.beginPath()
  c.roundRect(-10, -22, 20, 19, 3)
  c.fillStyle = selected ? col : '#05151aed'
  c.fill()
  c.lineWidth = 1.4
  c.strokeStyle = col
  c.stroke()
  text(c, 0, -12, '' + (a.id + 1), 14, selected ? '#001d20' : col)
  down(c, 0, 4, 6, col)
  c.restore()
}
export class View {
  constructor(canvas, mini, images) {
    this.canvas = canvas
    this.images = images
    this.c = canvas.getContext('2d', { alpha: false })
    this.mini = mini.getContext('2d', { alpha: false })
    this.z = 1
    this.x = W / 2
    this.y = H / 2
    this.target = null
    this.resize()
  }
  resize() {
    this.width = this.canvas.clientWidth
    this.height = this.canvas.clientHeight
    this.ratio = Math.min(2, devicePixelRatio || 1, Math.sqrt(4200000 / this.width / this.height))
    this.canvas.width = this.width * this.ratio
    this.canvas.height = this.height * this.ratio
    this.update()
  }
  update() {
    this.k = Math.max(this.width / W, this.height / H) * this.z
    const rx = this.width / (2 * this.k),
      ry = this.height / (2 * this.k)
    this.x = clamp(this.x, rx, W - rx)
    this.y = clamp(this.y, ry, H - ry)
    this.left = this.x - rx
    this.top = this.y - ry
  }
  home(stage) {
    this.z = 1
    this.target = null
    this.x = this.width / this.height < 0.9 ? [514, 1117, 789, 1270][stage] : W / 2
    this.y = stage === 2 ? Math.max(546, 924 - this.height / (this.k * 2)) : H / 2
    this.update()
  }
  toWorld(x, y) {
    return { x: x / this.k + this.left, y: y / this.k + this.top }
  }
  screen(p) {
    return { x: (p.x - this.left) * this.k, y: (p.y - this.top) * this.k }
  }
  zoom(n, x = this.width / 2, y = this.height / 2) {
    this.target = null
    const p = this.toWorld(x, y)
    this.z = clamp(this.z * n, 1, 3.3)
    this.update()
    const q = this.toWorld(x, y)
    this.x += p.x - q.x
    this.y += p.y - q.y
    this.update()
  }
  focus(p, zoom = false) {
    this.target = { x: p.x, y: p.y - 30, z: zoom ? Math.max(this.z, 1.45) : this.z }
  }
  paint(s, ui, dt) {
    if (this.target) {
      let f = 1 - Math.exp(-10 * dt),
        p = this.target
      this.z += (p.z - this.z) * f
      this.x += (p.x - this.x) * f
      this.y += (p.y - this.y) * f
      const x = this.x,
        y = this.y
      this.update()
      if (Math.abs(x - this.x) + Math.abs(y - this.y) > 0 && Math.abs(this.z - p.z) < 0.001) {
        this.x = p.x
        this.y = p.y
        this.update()
        this.target = null
      } else if (distance(this, p) < 0.5) this.target = null
    }
    const { c, k, ratio } = this,
      t = s.tick * DT,
      hotel = s.stage === 2,
      map = nav(s.stage)
    const u = clamp(1 / k, 0.86, 1.7) * (hotel ? 1.16 : 1)
    this.u = u
    c.setTransform(k * ratio, 0, 0, k * ratio, -k * ratio * this.left, -k * ratio * this.top)
    c.drawImage(this.images[+hotel], 0, 0, W, H)
    c.fillStyle = hotel ? '#07102321' : '#01102230'
    c.fillRect(0, 0, W, H)
    c.save()
    c.globalCompositeOperation = 'lighter'
    const lights = hotel
      ? [
          [594, 285, 125, '#ffb52d'],
          [996, 249, 235, '#ff922a'],
          [812, 410, 112, '#ffb22a'],
        ]
      : [
          [598, 423, 145, '#ff240d'],
          [1334, 262, 177, '#ff9124'],
          [79, 345, 125, '#0ad1ee'],
          [769, 589, 112, '#ff0523'],
          [173, 188, 132, '#ff2915'],
          [948, 748, 150, '#26a4ed'],
          [256, 797, 135, '#ff1212'],
          [1416, 735, 95, '#fd3211'],
        ]
    for (let [x, y, r, col] of lights) {
      c.globalAlpha = 0.16 + 0.045 * Math.sin(t * 4 + x) + 0.035 * Math.cos(t * 1.7 + y)
      glow(c, x, y, r, col)
    }
    c.restore()
    if (ui.intel) {
      c.fillStyle = '#011e31ad'
      c.fillRect(0, 0, W, H)
      for (let poly of map.polys) {
        path(c, poly)
        c.closePath()
        c.fillStyle = '#03354377'
        c.fill()
        c.strokeStyle = '#4ce3e87d'
        c.lineWidth = 1.5 / k
        c.stroke()
      }
    }
    c.save()
    if (!ui.intel) {
      c.beginPath()
      c.rect(0, 0, W, H)
      for (const poly of silhouettes[+hotel]) {
        c.moveTo(poly[0], poly[1])
        for (let i = 2; i < poly.length; i += 2) c.lineTo(poly[i], poly[i + 1])
        c.closePath()
      }
      c.clip('evenodd')
    }
    for (let g of s.guards) {
      if (ui.intel || g === ui.hoverGuard) {
        c.setLineDash([5, 7])
        stroke(c, g.route, '#ff967aee', 2 / k)
        c.setLineDash([])
        for (let p of g.route) oval(c, p.x, p.y, 4 / k, 4 / k, red)
      }
      if (ui.cones || ui.intel || g === ui.hoverGuard || g.concern) cone(c, g, map, k)
    }
    c.restore()
    if (ui.aim && ui.pointer) {
      const { x, y } = ui.pointer
      oval(c, x, y, 260, 260, '#ffd28823', '#ffbb67', 1 / k)
      for (let g of s.guards) if (distance(g, ui.pointer) <= 260) ring(c, g, gold, true, t, u)
    }
    if (ui.plans?.[2]) {
      const { x, y } = ui.plans[2]
      oval(c, x, y, 260, 260, '#ffd28818', '#ffbb67', 1 / k)
      oval(c, x, y, 14, 14, '#ffb65699', '#ffcf74', 2 / k)
    }
    if (s.lure) {
      for (let i = 0; i < 3; i++) {
        const r = 1 + ((t * 75 + 50 * i) % 150)
        oval(c, s.lure.x, s.lure.y, r, r * 0.56, null, gold + 'bb', 2 / k)
      }
    }
    const people = hotel ? [] : crowd(t)
    if (!s.stage) people.push({ x: 678, y: 524, umbrella: '#ffd055', face: 1.95, stride: 0 })
    for (let key of objectives(s)) {
      let p = points[key],
        color = p.side ? '#a1cfff' : gold
      ring(c, p, color, false, t, u)
      if (p.side || key === 'tape') {
        c.fillStyle = '#202732'
        c.fillRect(p.x - 12, p.y - 15, 24, 14)
        c.strokeStyle = color
        c.lineWidth = 2
        c.strokeRect(p.x - 12, p.y - 15, 24, 14)
        line(c, [p.x - 4, p.y - 18], [p.x + 4, p.y - 18], 2, color)
      }
    }
    for (let a of s.team) {
      if (a.gone) continue
      let col = operatives[a.id].color
      if (a.orders.length) {
        const route = [a, ...a.orders.flatMap((o) => o.path)]
        stroke(c, route, '#07101590', 4 / k)
        c.setLineDash([6 / k, 5 / k])
        c.lineDashOffset = (-t * 20) / k
        stroke(c, route, col, 2 / k)
        c.setLineDash([])
        for (let o of a.orders) oval(c, o.dest.x, o.dest.y, 7 * u, 4 * u, col + '44', col, 1.6 / k)
      }
      ring(c, a, col, ui.id === a.id || ui.all, t, u)
      if (a.active) oval(c, a.x, a.y, 33 * u, 17 * u, null, col + 'a8', 1.5)
    }
    const group = [...people, ...s.guards, ...s.team.filter((a) => !a.gone)].sort((a, b) => a.y - b.y)
    for (let a of group) {
      if (!a.guard && !a.umbrella) {
        c.save()
        c.shadowColor = operatives[a.id].color + '5a'
        c.shadowBlur = 2
        actor(c, a, t, u, !!s.team[0].active)
        c.restore()
      } else actor(c, a, t, a.guard ? u * 0.94 : a.umbrella === '#ffd055' ? u : 0.78, false)
    }
    for (let g of s.guards) {
      const x = g.x,
        y = g.y - 54 * u
      if (g.concern || g.investigate) {
        oval(c, x, y - 7 * u, 10 * u, 10 * u, '#180f11', g.concern ? red : gold, 2 * u)
        text(c, x, y - 7 * u, g.concern ? '!' : '?', 15 * u, g.concern ? red : gold)
      } else down(c, x, y, 7 * u, red)
    }
    const placed = []
    for (let a of s.team) {
      if (a.gone) continue
      const badge = { ...a }
      while (placed.some((p) => Math.abs(p.x - badge.x) < 29 * u && Math.abs(p.y - badge.y) < 34 * u))
        badge.x += 30 * u
      if (badge.x !== a.x)
        line(c, [badge.x, a.y - 55 * u], [a.x, a.y - 44 * u], u, operatives[a.id].color)
      placed.push(badge)
      teamLabel(c, badge, u, ui.id === a.id || ui.all, operatives[a.id].color)
      const o = a.orders[0]
      if (o?.key && !o.path.length) {
        const f = o.work / points[o.key].time
        c.beginPath()
        c.arc(a.x, a.y - 25 * u, 24 * u, -1.57, tau * f - 1.57)
        c.strokeStyle = gold
        c.lineWidth = 3 * u
        c.stroke()
        if (o.key === 'tape' && !s.window)
          text(c, a.x, a.y + 26 * u, '等待机关', 13 * u, gold, 'sans-serif')
      }
    }
    if (!hotel && ui.rain) this.rain(t)
    this.radar(s)
  }
  rain(t) {
    const c = this.c
    c.save()
    c.beginPath()
    for (let i = 1; i < 620; i++) {
      let v = 450 + ((i * 19) % 330),
        y = ((i * 631.347 + t * v) % (H + 40)) - 25,
        x = (W * 8 + i * 351.242 - ((t * v * 0.24) % W)) % W
      c.moveTo(x, y)
      c.lineTo(x - 2.2, y + 9)
    }
    c.strokeStyle = '#b1ddf643'
    c.lineWidth = 0.78
    c.stroke()
    for (let i = 1; i < 90; i++) {
      const f = (t * 1.6 + i * 0.34) % 1,
        x = (i * 129.357 + Math.floor(t * 1.6 + i * 0.34) * 99) % W,
        y = 279 + ((i * 261.33) % 677)
      if (nav(0).free({ x, y })) {
        c.globalAlpha = (1 - f) * 0.4
        oval(c, x, y, f * 8, f * 3, null, '#b4dcff', 1)
      }
    }
    c.restore()
  }
  radar(s) {
    const c = this.mini
    c.setTransform(396 / W, 0, 0, 248 / H, 0, 0)
    c.fillStyle = '#304655'
    c.fillRect(0, 0, W, H)
    for (let poly of nav(s.stage).polys) {
      path(c, poly)
      c.closePath()
      c.fillStyle = '#0e1c26'
      c.fill()
      c.strokeStyle = '#637987'
      c.lineWidth = 5
      c.stroke()
    }
    c.beginPath()
    for (let x = 0; x < W; x += 160) {
      c.moveTo(x, 0)
      c.lineTo(x, H)
    }
    for (let y = 0; y < H; y += 160) {
      c.moveTo(0, y)
      c.lineTo(W, y)
    }
    c.strokeStyle = '#b5f6ff23'
    c.lineWidth = 3
    c.stroke()
    for (let g of s.guards) oval(c, g.x, g.y, 18, 18, red, '#471c22', 6)
    for (let a of s.team) if (!a.gone) oval(c, a.x, a.y, 24, 24, operatives[a.id].color, '#10313c', 6)
    for (let k of objectives(s)) {
      let p = points[k]
      c.save()
      c.translate(p.x, p.y)
      c.rotate(0.785)
      c.fillStyle = p.side ? '#cceaff' : gold
      c.fillRect(-25, -25, 50, 50)
      c.restore()
    }
    c.lineWidth = 8
    c.strokeStyle = '#c4f8ff9e'
    c.strokeRect(this.left + 2, this.top + 2, this.width / this.k - 4, this.height / this.k - 4)
  }
}
