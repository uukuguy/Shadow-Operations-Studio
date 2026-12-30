import { galleryFloor, hallPeople, hallCharacter, hallOverlays, subject } from './gallery.js'
import { signals } from './signals.js'
import { paceOf, noiseRadius, besideWalker, canopy, draftPace } from './stride.js'
import { afterHours, chime, playback } from './connections.js'
import { delivery } from './coast.js'
import { marina, coastSky, bridgeRadar, chartFrame } from './marina.js'
import { routeLine, rideLabel, onBoard, bridgeClock } from './tide.js'
import {
  trainScene,
  animateCity,
  inhabitants,
  foreground,
  clipForeground,
  underRoof,
} from './scenery.js'
import { CAR, carOf, LENGTH, railClock, receivingDesk } from './rail.js'
import {
  atHotel,
  atPlaza,
  roofKeys,
  silhouettes,
  W,
  H,
  points,
  operatives,
  objectives,
} from './level.js'
import { coneAngle, DT } from './simulation.js'
import { nav, passage, clamp, distance } from './navigation.js'
import { character, actor, glow, oval, line, crowd } from './actors.js'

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
  c.translate(a.x, a.y)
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
// Ease team-mates into parallel lanes at a shared footprint. These are
// drawing offsets only; waypoint, vision, cover and route timing stay exact.
export function spaceTeam(s, u) {
  const team = s.team.filter((a) => !a.gone && !a.inLift)
  if (s.mode === 'classic') return team
  const angle = s.tide ? bridgeClock(s).rotation : 0
  return team.map((a) => {
    let offset = 0
    for (const b of team)
      if (a !== b) {
        const f = Math.max(0, 1 - distance(a, b) / (39 * u))
        offset += Math.sign(a.id - b.id) * f * f * (3 - 2 * f) * 13 * u
      }
    // Step in far enough to put the offered envelope over the other
    // member's clipboard, then part before the next leg. The signing table
    // anchors both people so the identity of the first arrival is irrelevant.
    const job = a.orders[0]
    const table = points[job?.key]
    if (job?.work > 0 && (table?.relay || table?.paired)) {
      const f = job.work / table.time
      const w = clamp(Math.min(f / 0.34, (1 - f) / 0.18), 0, 1)
      const k = w * w * (3 - 2 * w)
      const side = a.id === (table.paired ? 1 : 0) ? -1 : 1
      const x = table.x + side * (s.tide ? 16 : 20.5) * u
      const y = table.y + side * (s.tide ? 9 : 1.5) * u
      const angle = s.tide ? Math.PI / 4 : 0
      return {
        ...a,
        x: a.x + (x - a.x) * k,
        y: a.y + (y - a.y) * k,
        face: k > 0.43 ? angle + (side > 0 ? Math.PI : 0) : a.face,
      }
    }
    // The collision-free approach point is at the edge of the piano
    // rug. Slide into the painted stool over the final step, then back
    // out as the operative stands up. Preserve V1–V3 approach coordinates.
    if (s.stage === 2) {
      const approach = a.orders[0]?.key === 'piano'
      const atKeys = s.window && s.operator === a.id && !playback(s)
      const riseAt = a.lastJob?.key === 'piano' && !approach ? a.lastJob.riseAt : null
      const rise = riseAt == null ? null : clamp((s.tick - riseAt) / 12, 0, 1)
      const t =
        rise != null
          ? 1 - rise
          : approach || atKeys
            ? clamp(1 - distance(a, points.piano) / 70, 0, 1)
            : 0
      const blend = t * t * (3 - 2 * t)
      if (blend)
        return {
          ...a,
          x: a.x - 14 * blend,
          y: a.y - 40 * blend,
          bench: blend,
          rise,
          face: rise != null && rise < 0.36 ? (5 * Math.PI) / 4 : a.face,
        }
    }
    if (!offset) return a
    const deck = onBoard(a)
    const x = deck ? Math.cos(angle) : 1
    const y = deck?.phase ? 0.64 * Math.sin(angle) : 0.26
    return { ...a, x: a.x + x * offset, y: a.y + y * offset }
  })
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
    this.k =
      (this.quay && this.width / this.height >= 1.1
        ? Math.min(this.width / W, this.height / H)
        : Math.max(this.width / W, this.height / (this.train ? 1350 : H))) * this.z
    const rx = this.width / (2 * this.k),
      ry = this.height / (2 * this.k)
    this.x = rx > W / 2 && !this.train ? W / 2 : clamp(this.x, rx, (this.train ? LENGTH : W) - rx)
    this.y = ry > H / 2 ? H / 2 : clamp(this.y, ry, H - ry)
    this.left = this.x - rx
    this.top = this.y - ry
  }
  home(stage) {
    this.train = stage >= 10 && stage < 16
    this.quay = stage >= 16
    this.z = 1
    this.target = null
    this.x = this.train
      ? CAR * 3.5
      : this.width / this.height < 0.9
        ? ([514, 1117, 789, 1270, 793, 793, 793, 513, 793, 793][stage] ?? W / 2)
        : W / 2
    this.y = atHotel(stage) ? Math.max(546, 924 - this.height / (this.k * 2)) : H / 2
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
    this.target = { x: p.x, y: this.train ? 496 : p.y - 30, z: zoom ? Math.max(this.z, 1.45) : this.z }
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
      } else if (distance(this, p) < 0.5 && Math.abs(this.z - p.z) < 0.001) this.target = null
    }
    const { c, k, ratio } = this,
      t = s.tick * DT,
      hotel = atHotel(s.stage),
      plaza = atPlaza(s.stage),
      roof = s.stage === 6,
      train = s.mode === 'rail',
      map = s.hall ? passage(s.hall) : nav(s.stage)
    const u = s.hall
      ? 1.32
      : train
        ? clamp(1.8 / k, 1.65, 2.38)
        : clamp(1 / k, 0.86, 1.7) * (hotel || plaza || roof ? 1.16 : 1)
    this.u = u
    c.setTransform(k * ratio, 0, 0, k * ratio, -k * ratio * this.left, -k * ratio * this.top)
    if (train) trainScene(this, s, t)
    else if (s.hall) galleryFloor(this, s, t, ui)
    else if (s.tide) {
      chartFrame(this, s)
      marina(this, s, t, ui)
    } else {
      c.drawImage(this.images[roof ? 16 : plaza ? 2 : +hotel], 0, 0, W, H)
      c.fillStyle = hotel ? '#07102321' : '#01102230'
      c.fillRect(0, 0, W, H)
      c.save()
      c.globalCompositeOperation = 'lighter'
      const lights = roof
        ? [
            [794, 445, 278, '#00ccd1'],
            [211, 348, 227, '#ffb357'],
            [1461, 417, 172, '#fe9435'],
          ]
        : plaza
          ? [
              [202, 447, 152, '#fa3321'],
              [1476, 564, 140, '#2b92fc'],
              [782, 559, 96, '#efbc59'],
            ]
          : hotel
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
      if (s.mode === 'city') animateCity(c, s, t, this.images[22])
    }
    if (ui.intel) {
      c.fillStyle = '#011e31ad'
      c.fillRect(0, 0, train ? LENGTH : W, H)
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
    const front = ui.intel || s.hall ? [] : foreground(s)
    clipForeground(c, front)
    if (!ui.intel && s.mode === 'classic') {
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
      if (g.x < this.left - g.range || g.x > this.left + this.width / k + g.range) continue
      if (ui.intel || s.team[0].boosts[2] || g === ui.hoverGuard) {
        c.setLineDash([5, 7])
        stroke(c, g.route, '#ff967aee', 2 / k)
        c.setLineDash([])
        for (let p of g.route) oval(c, p.x, p.y, 4 / k, 4 / k, red)
      }
      if (g.range && (ui.cones || ui.intel || g === ui.hoverGuard || g.concern)) cone(c, g, map, k)
    }
    c.restore()
    if (ui.aim && ui.pointer) {
      const { x, y } = ui.pointer
      oval(c, x, y, 260, 260, '#ffd28823', '#ffbb67', 1 / k)
      for (let g of s.guards) if (distance(g, ui.pointer) <= 260) ring(c, g, gold, true, t, u)
    }
    if (!s.hall && ui.plans?.[2]) {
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
    if (s.shield) oval(c, s.shield.x, s.shield.y, 135, 135, '#57fff41c', '#6ff3df', 2 / k)
    if (s.team[1].boosts[1]) oval(c, s.team[1].x, s.team[1].y, 260, 260, '#fba9ce14', '#fba9ce', 1 / k)
    const people = s.hall
      ? hallPeople(s)
      : s.mode === 'classic'
        ? hotel
          ? []
          : crowd(t)
        : inhabitants(s, t)
    if (plaza && (ui.intel || ui.selected.some((i) => draftPace(s.team[i]) === 1))) {
      c.save()
      c.setLineDash([4 / k, 6 / k])
      for (const p of people)
        if (p.umbrella && p.fade >= 0.65)
          oval(c, p.x, p.y, canopy, canopy, '#86eada10', '#9ffae197', 1 / k)
      c.restore()
    }
    if (chime(s)?.active || (s.window && playback(s))) {
      const p = s.window && playback(s) ? points.piano : points.elevator
      const r = 17 + 32 * ((t * 1.85) % 1)
      glow(c, p.x, p.y - 14, 54, '#ffc35474')
      oval(c, p.x, p.y - 14, r, r * 0.53, null, '#ffdfa3b5', 1.7 / k)
    }
    if (!s.stage) people.push({ x: 684, y: 524, cast: 5, umbrella: '#ffd055', face: 1.95, stride: 0 })
    for (let key of objectives(s)) {
      let p = points[key],
        color = p.side ? '#a1cfff' : gold
      if (p.remote) continue
      if (
        !s.team.some(
          (a) =>
            a.orders[0]?.key === key &&
            (a.orders[0].work || (key === 'piano' && !a.orders[0].path.length)),
        )
      )
        ring(c, p, color, false, t, u)
      if (
        (key === 'clue' || key === 'tape') &&
        !s.team.some((a) => a.orders[0]?.key === key && a.orders[0].work)
      ) {
        c.save()
        c.translate(p.x, p.y)
        oval(c, 0, 1, 15, 4, '#020710b8')
        c.transform(1, -0.13, 0, 1, 0, 0)
        c.beginPath()
        c.roundRect(-5, -17, 10, 6, 2)
        c.lineWidth = 2
        c.strokeStyle = '#8798a4'
        c.stroke()
        c.beginPath()
        c.roundRect(-12, -14, 24, 14, 2)
        c.fillStyle = '#192939'
        c.fill()
        c.strokeStyle = color
        c.lineWidth = 1.1
        c.stroke()
        c.fillStyle = '#3f566b'
        c.fillRect(-11, -13, 22, 4)
        c.fillStyle = '#cda878'
        for (const x of [-8, 6]) c.fillRect(x, -10, 2, 3)
        c.fillStyle = color
        c.fillRect(-2, -6, 4, 2)
        c.restore()
      }
    }
    const visibleTeam = spaceTeam(s, u)
    for (let a of visibleTeam) {
      let col = operatives[a.id].color
      if (besideWalker(s, a)) oval(c, a.x, a.y, u * 27, u * 14, '#87ffcf31', '#a4ffe1', 2 / k)
      if (
        paceOf(a) === 2 &&
        !onBoard(a) &&
        (s.hall || !s.team[0].active) &&
        !(a.id === 1 && a.active) &&
        (ui.paused || a.moving)
      ) {
        const r = noiseRadius(s)
        const f = (s.tick - a.stepAt) / 9
        if (ui.paused && ui.selected.includes(a.id)) {
          c.save()
          c.setLineDash([3 / k, 7 / k])
          oval(c, a.x, a.y, r, r, '#ffa8650b', '#ffb2648c', 1 / k)
          c.restore()
        } else if (f >= 0 && f < 1) {
          c.save()
          c.globalAlpha = 0.62 * (1 - f)
          oval(c, a.x, a.y, r * f, r * f, null, '#ffbc75', 1.6 / k)
          c.restore()
        }
      }
      if (a.orders.length) {
        const route = s.tide ? routeLine(a) : [a, ...a.orders.flatMap((o) => o.path)]
        stroke(c, route, '#07101590', 4 / k)
        c.setLineDash([6 / k, 5 / k])
        c.lineDashOffset = (-t * 20) / k
        stroke(c, route, col, 2 / k)
        c.setLineDash([])
        for (const [i, o] of a.orders.entries()) {
          if (o.key === 'piano' && !o.path.length) continue
          oval(c, o.dest.x, o.dest.y, 7 * u, 4 * u, col + '44', col, 1.6 / k)
          if (ui.paused && a.orders.length > 1) {
            oval(c, o.dest.x, o.dest.y, 9 / k, 9 / k, '#061824', col, 1.5 / k)
            text(c, o.dest.x, o.dest.y, '' + (i + 1), 12 / k, col)
          }
        }
      }
      if (underRoof(front, a)) {
        // Through a roof only the tactical outline is visible. A solid
        // shadow or reflection would place the person on the rooftop.
        c.save()
        c.setLineDash([3 / k, 5 / k])
        oval(c, a.x, a.y, 18 * u, 9 * u, null, col + 'b4', 1.4 / k)
        c.restore()
      } else {
        ring(c, a, col, ui.selected.includes(a.id), t, u)
        if (a.active) oval(c, a.x, a.y, 33 * u, 17 * u, null, col + 'a8', 1.5)
      }
    }
    if (s.tide && ui.rain) coastSky(c, t)
    if (roof)
      for (const key of roofKeys) {
        const p = points[key]
        if (s.found[key]) {
          oval(c, p.x, p.y, 37 * u, 19 * u, '#6bffe21c', '#77ffe3', 2 / k)
          text(
            c,
            p.x,
            p.y + 34 * u,
            s.sync ? '同步中 ' + Math.ceil(3 - s.sync) : '已就位',
            14 * u,
            '#abffec',
            'sans-serif',
          )
        }
      }
    const group = [...people, ...s.guards, ...visibleTeam].sort((a, b) => a.y - b.y)
    for (let a of group) {
      if (a.x < this.left - 125 || a.x > this.left + this.width / k + 125) continue
      if (s.hall && hallCharacter(c, a, s, u, this.images)) continue
      if (s.mode !== 'classic') {
        const size = a.guard
          ? u * 0.94
          : a.civilian || a.umbrella
            ? u * 0.91
            : a.bench
              ? u + (1.54 - u) * a.bench
              : u
        if (front.length) {
          c.save()
          if (!a.civilian && !a.umbrella) {
            c.globalAlpha = 0.28
            character(c, a, t, size, s, this.images, true)
            c.globalAlpha = 1
          }
          clipForeground(c, front, a)
        }
        character(c, a, t, size, s, this.images)
        if (front.length) c.restore()
      } else if (!a.guard && !a.umbrella && !a.civilian) {
        c.save()
        c.shadowColor = operatives[a.id].color + '5a'
        c.shadowBlur = 2
        actor(c, a, t, u, !!s.team[0].active)
        c.restore()
      } else
        actor(
          c,
          a,
          t,
          a.guard ? u * 0.94 : a.civilian ? u * 0.88 : a.umbrella === '#ffd055' ? u : 0.78,
          false,
        )
    }
    const labelSize = s.mode === 'classic' ? u : clamp(u * k, 0.89, 1.32) / k
    for (let g of s.guards) {
      const x = g.x,
        y = g.y - 61 * u
      if (g.chat || g.handover || g.chime) {
        oval(c, x, y, 13 * labelSize, 9 * labelSize, '#09262c', '#87dded', 1.5 * labelSize)
        text(c, x, y - 2 * labelSize, g.chime ? '◷' : '···', 12 * labelSize, '#b5feff')
      } else if (g.heard > 1.8 && g.investigate) {
        oval(c, x, y - 7 * labelSize, 12 * labelSize, 10 * labelSize, '#1c1612', gold, 1.5 * labelSize)
        text(c, x, y - 7 * labelSize, '))', 12 * labelSize, gold)
      } else if (g.concern || g.investigate || g.search) {
        oval(
          c,
          x,
          y - 7 * labelSize,
          10 * labelSize,
          10 * labelSize,
          '#180f11',
          g.concern ? red : gold,
          2 * labelSize,
        )
        text(c, x, y - 7 * labelSize, g.concern ? '!' : '?', 15 * labelSize, g.concern ? red : gold)
      } else down(c, x, y, 7 * labelSize, red)
    }
    const placed = []
    for (let a of visibleTeam) {
      const badge = { ...a, y: a.y - 64 * u - (a.bench || 0) * 32 }
      const color = operatives[a.id].color
      // A closer lens reveals more of the body. Keep its ID near the
      // head, at a legible screen size, outside neighbouring nameplates.
      const origin = badge.x
      const nudge = origin > this.x ? -1 : 1
      for (
        let j = 1;
        placed.some(
          (p) => Math.abs(p.x - badge.x) < 27 * labelSize && Math.abs(p.y - badge.y) < 34 * labelSize,
        );
        j++
      )
        badge.x = origin + nudge * (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 28 * labelSize
      if (badge.x !== a.x)
        line(c, [badge.x, badge.y + 6 * labelSize], [a.x, badge.y + 16 * labelSize], labelSize, color)
      placed.push(badge)
      teamLabel(c, badge, labelSize, ui.selected.includes(a.id), color)
      const o = a.orders[0]
      if (s.tide) {
        const duty =
          s.stage === 17
            ? ['reflector', 'eastBeam', 'westBeam']
            : s.stage === 18
              ? ['cameraDeck', 'gaugeNorth', 'gaugeSouth']
              : s.stage === 20 && s.found.copyHub
                ? delivery
                : []
        const hold = duty[a.id] && s.found[duty[a.id]] && duty[a.id] !== 'reflector'
        const st =
          rideLabel(a) ||
          (hold
            ? s.sync
              ? (s.stage === 20 ? '传片 ' : '同步 ') +
                Math.max(0, (s.stage === 20 ? 2.5 : 2) - s.sync).toFixed(1)
              : s.stage === 17
                ? '就位'
                : s.stage === 20
                  ? '候桥'
                  : '候潮'
            : o?.key && points[o.key].relay && !o.path.length && !o.work
              ? '等同伴'
              : '')
        if (st) {
          c.fillStyle = '#051524df'
          c.beginPath()
          c.roundRect(a.x - 37 * u, a.y + 16 * u, 74 * u, 21 * u, 4 * u)
          c.fill()
          text(c, a.x, a.y + 27 * u, st, 13 * u, '#befff7', 'sans-serif')
        }
        if (s.stage === 20 && ((a.id === 1 && s.found.copyWest) || (a.id === 2 && s.found.copyEast))) {
          c.fillStyle = '#ffc255'
          c.fillRect(a.x + 14 * u, a.y - 84 * u, 15 * u, 11 * u)
          line(c, [a.x + 14 * u, a.y - 84 * u], [a.x + 22 * u, a.y - 78 * u], u, '#714422')
          line(c, [a.x + 22 * u, a.y - 78 * u], [a.x + 29 * u, a.y - 84 * u], u, '#714422')
        }
      }
      if (o?.signal) {
        const caption = '等' + signals[o.signal]
        const w = caption.length * 7 + 7
        c.save()
        c.translate(a.x, a.y + 25 * u)
        const scale = clamp(u * k, 0.86, 1.3) / k
        c.scale(scale, scale)
        c.fillStyle = '#051822ec'
        c.beginPath()
        c.roundRect(-w, -10, w * 2, 20, 3)
        c.fill()
        text(c, 0, 0, caption, 12, '#b3f5ff', 'sans-serif')
        c.restore()
      } else if (o?.key && !o.path.length) {
        const f = o.work / points[o.key].time
        if (s.mode === 'classic') {
          c.beginPath()
          c.arc(a.x, a.y - 25 * u, 24 * u, -1.57, tau * f - 1.57)
          c.strokeStyle = gold
          c.lineWidth = 3 * u
          c.stroke()
        } else if (f > 0) {
          const joint = points[o.key].relay || points[o.key].paired
          const lead = points[o.key].relay ? 0 : 1
          if (!joint || a.id === lead) {
            const at = joint ? points[o.key] : a
            const x = at.x,
              y = at.y + (joint && s.tide ? 50 : 23) * u
            const w = joint ? 48 : 33
            c.save()
            c.translate(x, y)
            const scale = clamp(u * k, 0.85, 1.44) / k
            c.scale(scale, scale)
            c.fillStyle = '#06141bf2'
            c.beginPath()
            c.roundRect(-w, -4, w * 2, 8, 3)
            c.fill()
            c.fillStyle = '#8b98863b'
            c.fillRect(-w + 2, -1.75, w * 2 - 4, 3.5)
            c.fillStyle = gold
            c.fillRect(-w + 2, -1.75, (w * 2 - 4) * f, 3.5)
            c.restore()
          }
        }
        if (points[o.key].paired && !o.work)
          text(
            c,
            a.x,
            a.y + 26 * u,
            !s.flex && receivingDesk(s).coach !== points[o.key].desk ? '等候列车长' : '等候同伴',
            13 * u,
            gold,
            'sans-serif',
          )
        if (
          train &&
          points[o.key].relay &&
          !o.work &&
          !(o.key === 'relayCafe' && !afterHours(s) && !railClock(s).dining)
        )
          text(c, a.x, a.y + 26 * u, '等候同伴', 13 * u, gold, 'sans-serif')
        if ((o.key === 'bar' || (o.key === 'relayCafe' && !afterHours(s))) && !railClock(s).dining)
          text(c, a.x, a.y + 26 * u, '等候营业', 13 * u, gold, 'sans-serif')
        if (['stationLog', 'pressPass', 'cabSlip'].includes(o.key) && !o.work)
          text(
            c,
            a.x,
            a.y + 26 * u,
            {
              stationLog: '等候进站',
              pressPass: '等候登记',
              cabSlip: s.found.till ? '等候红灯' : '等候小票',
            }[o.key],
            14 * u,
            gold,
            'sans-serif',
          )
        if (o.key === 'bell' && (s.stageTick / 30) % 16 < 7)
          text(c, a.x, a.y + 26 * u, '等候报站', 13 * u, gold, 'sans-serif')
        if (o.key === 'tape' && !s.window)
          text(c, a.x, a.y + 26 * u, '等待机关', 13 * u, gold, 'sans-serif')
      }
    }
    if (s.hall) hallOverlays(this, s, ui)
    if (ui.paused && ui.warning && !ui.previewing && !ui.aim) {
      const w = ui.warning
      const x = w.x,
        y = w.y
      const fill = w.sound ? '#ffb675' : '#ff8375'
      c.save()
      c.translate(x, y)
      c.scale(1 / k, 1 / k)
      oval(c, 0, 0, 11, 11, '#190f11', fill, 1.5)
      text(c, 0, 0, w.sound ? '))' : '!', 14, fill)
      const label = operatives[w.id].name + ' · ' + w.at.toFixed(1) + 's'
      c.fillStyle = '#1b1114dd'
      c.beginPath()
      c.roundRect(-42, 14, 84, 20, 4)
      c.fill()
      text(c, 0, 24, label, 12, fill, 'sans-serif')
      c.restore()
    }
    if (!hotel && !train && !s.tide && !s.hall && ui.rain) this.rain(t, s)
    if (ui.box) {
      const { x, y, w, h } = ui.box
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.fillStyle = '#54f4dc22'
      c.fillRect(x, y, w, h)
      c.strokeStyle = '#54f4dc'
      c.lineWidth = 1
      c.strokeRect(x, y, w, h)
    }
    this.radar(s)
  }
  rain(t, s) {
    const c = this.c
    c.save()
    c.beginPath()
    for (let i = 1; i < (s.mode === 'city' ? 455 + 260 * Math.cos(t * 0.25) : 620); i++) {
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
      if (nav(s.stage).free({ x, y })) {
        c.globalAlpha = (1 - f) * 0.4
        oval(c, x, y, f * 8, f * 3, null, '#b4dcff', 1)
      }
    }
    c.restore()
  }
  radar(s) {
    const c = this.mini
    if (s.mode === 'rail') {
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.fillStyle = '#0c1b21'
      c.fillRect(0, 0, 396, 248)
      for (let i = 0; i < 8; i++) {
        const x = i * 49 + 4
        c.fillStyle = carOf(this.x) === i ? '#247775' : '#283e48'
        c.fillRect(x, 65, 45, 107)
        text(c, x + 22, 118, '' + (i + 1), 22, '#cae1de')
      }
      for (let a of s.team) oval(c, 6 + (a.x / LENGTH) * 382, 150, 8, 8, operatives[a.id].color)
      for (let k of objectives(s))
        oval(c, 6 + (points[k].x / LENGTH) * 382, 82, 7, 7, points[k].side ? '#a1cfff' : gold)
      const clock = railClock(s)
      text(c, 198, 31, clock.label + '  ·  ' + clock.next + 's', 21, '#ecfaff', 'sans-serif')
      text(
        c,
        198,
        211,
        clock.dining ? '餐车营业中' : '餐车将于 ' + clock.mealChange + 's 后营业',
        21,
        '#acc5d2',
        'sans-serif',
      )
      return
    }
    c.setTransform(396 / W, 0, 0, 248 / H, 0, 0)
    c.fillStyle = '#304655'
    c.fillRect(0, 0, W, H)
    for (let poly of (s.hall ? passage(s.hall) : nav(s.stage)).polys) {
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
    if (s.tide) bridgeRadar(c, s)
    if (s.hall && s.hall.phase !== 'gone') {
      const a = subject(s.hall)
      oval(c, a.x, a.y, 34, 34, '#ff9e67', '#582516', 8)
      oval(c, a.x, a.y, 16, 16, '#ad371a')
    }
    for (let g of s.guards) oval(c, g.x, g.y, 18, 18, red, '#471c22', 6)
    for (let a of s.team) if (!a.gone) oval(c, a.x, a.y, 24, 24, operatives[a.id].color, '#10313c', 6)
    for (let k of objectives(s)) {
      let p = points[k]
      if (p.remote) continue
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
