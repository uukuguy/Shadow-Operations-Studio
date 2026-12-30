import { frontHandoff } from './connections.js'
import { walker } from './stride.js'
import { CAR, railClock, railY, carOf, receivingDesk, trainNav } from './rail.js'
import { glow, oval, line, crowd } from './actors.js'
import { nav } from './navigation.js'
import { points, atHotel, atPlaza, silhouettes } from './level.js'
const rect = (c, x, y, w, h, color) => {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
const tau = Math.PI * 2
function blurLights(c, t, x, y, w) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, 47)
  c.clip()
  for (let j = 0; j < 16; j++) {
    const xx = x + ((j * 483.2 + t * 677) % 1500)
    const col = j % 3 ? '#ffce8388' : '#86cbff88'
    line(c, [xx - 28, y + 10 + (j % 4) * 9], [xx, y + 10 + (j % 4) * 9], 2, col)
  }
  c.restore()
}
// Window masks match the painted coaches. The panoramic cut-outs leave the
// plants and the lamps in the observation car in front of the passing lights.
const windows = [
  Array.from({ length: 7 }, (_, i) => [207 + i * 179, 241, 134, 66]),
  Array.from({ length: 4 }, (_, i) => [182 + i * 342, 244, 168, 57]),
  [],
  [
    [143, 255, 368, 115],
    [577, 255, 408, 102],
    [1063, 255, 377, 115],
  ],
  Array.from({ length: 7 }, (_, i) => [205 + i * 179, 237, 137, 59]),
  [],
  Array.from({ length: 6 }, (_, i) => [190 + i * 168, 239, 126, 58]),
  [
    [159, 230, 214, 58],
    [458, 230, 196, 89],
    [721, 230, 211, 68],
    [1008, 230, 191, 44],
    [1269, 230, 249, 90],
  ],
]
function windowsAtNight(c, i, route, motion) {
  if (!windows[i].length) return
  c.save()
  c.beginPath()
  for (const [x, y, w, h] of windows[i]) c.roundRect(x, y, w, h, 7)
  c.clip()
  if (route.tunnel) {
    rect(c, 0, 225, CAR, 183, '#020611ed')
    for (let j = 0; j < 6; j++) {
      const x = ((motion * 1550 + j * 348) % 2088) - 152
      rect(c, x, 272, 91, 4, '#fca556')
      glow(c, x + 35, 273, 88, '#ff90324f')
    }
  } else if (route.stop) {
    rect(c, 0, 225, CAR, 183, '#162732bb')
    rect(c, 0, 258, CAR, 4, '#ffc978a8')
    for (let j = 0; j < 8; j++) {
      rect(c, 97 + j * 202, 230, 17, 174, '#07101bba')
      rect(c, 117 + j * 202, 246, 128, 8, '#75b8c5')
    }
  } else {
    if (route.mountains) rect(c, 0, 225, CAR, 181, '#0819288e')
    blurLights(c, motion, 70, 243, CAR)
  }
  c.restore()
}
function trainDoors(c, cycle) {
  const open = unit(Math.min(cycle - 62, 74 - cycle) * 2.5)
  if (!open) return
  for (const x of [56, 1530]) {
    const w = 29 * open
    rect(c, x - w, 513, w * 2, 148, '#1b4657')
    rect(c, x - w, 513, w * 2, 4, '#f6d68a')
    rect(c, x - w, 620, w * 2, 41, '#795f49')
    for (let j = 0; j < 3; j++) rect(c, x - w, 631 + j * 12, w * 2, 2, '#f5ca8b')
    glow(c, x, 638, 91, '#ffc98466')
  }
}
function trackDistance(t, cycle) {
  const offset = Math.floor(t / 80) * 66
  if (cycle < 60) return offset + cycle
  if (cycle < 62) return offset + 61 - (62 - cycle) ** 2 / 4
  if (cycle < 74) return offset + 61
  if (cycle < 76) return offset + 61 + (cycle - 74) ** 2 / 4
  return offset + cycle - 14
}

export function trainScene(view, s, t) {
  const { c, images, left, k, width } = view
  const span = width / k
  const route = railClock(s)
  const { stop, tunnel, cycle, bridge, mountains } = route
  const motion = trackDistance(route.t, cycle)
  c.save()
  c.translate(left, 0)
  rect(c, 0, -1500, span, 4000, '#050c15')
  const w = Math.max(span, 1600)
  const offset = motion * 12 + left * 0.06
  for (let i = -1; i < 2; i++) {
    const tile = Math.floor(offset / w) + i
    c.save()
    c.translate(offset - tile * w, 0)
    if (tile % 2 !== 0) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    if (bridge || mountains) {
      c.drawImage(images[17], 0, mountains ? 513 : 0, 1536, 510, 0, -104, w, 437)
      rect(c, 0, 333, w, 545, '#081723')
    } else c.drawImage(images[3], 0, -75, w, 905)
    c.restore()
  }
  rect(c, 0, 0, span, 1000, '#04152238')
  if (stop) {
    rect(c, 0, 0, span, 272, '#12232de8')
    for (let x = -130; x < span; x += 232) {
      rect(c, x, 0, 18, 280, '#07111c')
      rect(c, x + 20, 190, 202, 45, '#142132')
      rect(c, x + 20, 215, 199, 5, '#e0ad72')
      glow(c, x + 114, 195, 91, '#ffce7655')
    }
  }
  if (tunnel) {
    rect(c, 0, -1000, span, 3000, '#030710f2')
    for (let j = 0; j < 6; j++) {
      let x = ((motion * 1550 + j * 348) % 2088) - 152
      rect(c, x, 174, 105, 5, '#ffbf53')
      glow(c, x, 174, 109, '#ffac4a55')
      rect(c, x + 4, 736, 96, 3, '#ff9032')
    }
  }
  for (let i = 0; i < 22; i++) {
    let x = (i * 97 + motion * 1218 - left) % 2134
    if (x < 0) x += 2134
    rect(c, x - 48, 741, 44, 87, '#090f1a')
    rect(c, x - 47, 741, 3, 87, '#344559')
    if (i % 4 === 0) rect(c, x, 747, 57, 4, '#f28459')
  }
  for (const y of [753, 802]) {
    rect(c, 0, y, span, 10, '#131923')
    rect(c, 0, y, span, 2, '#49616c')
  }
  const g = c.createLinearGradient(0, 695, 0, 908)
  g.addColorStop(0, '#040814ce')
  g.addColorStop(0.45, '#0309166f')
  g.addColorStop(1, '#030814')
  rect(c, 0, 695, span, 215, g)
  c.restore()
  const sway = stop ? 0 : Math.sin(t * 6) * 0.85 + Math.sin(t * 12) * 0.22
  for (let i = carOf(left - 25); i <= carOf(left + span + 25); i++) {
    c.save()
    c.translate(i * CAR, sway)
    for (let j = 0; j < 3; j++) {
      let x = 231 + j * 504
      oval(c, x, 713, 68, 42, '#0b0e14', '#354858', 4)
      oval(c, x, 713, 34, 30, '#1d2831', '#0a121d', 8)
      rect(c, x - 15, 684, 34, 47, '#344350')
    }
    const skin = images[4 + Math.floor(i / 2)]
    c.drawImage(skin, 0, i % 2 ? 573 : 96, 1536, 387, 0, 215, CAR, 495)
    windowsAtNight(c, i, route, motion)
    rect(c, 0, 215, CAR, 495, tunnel ? '#020d297a' : '#10152324')
    if (tunnel) for (let j = 0; j < 4; j++) glow(c, 139 + j * 448, 289, 145, '#ffad4738')
    if (i < 7) {
      rect(c, CAR - 9, 228, 21, 470, '#050912')
      for (let j = 0; j < 6; j++) rect(c, CAR - 7 + j * 3, 232, 1, 462, '#35455d')
    }
    for (let x of [55, 1530]) {
      rect(c, x - 14, 527, 28, 5, '#57ecd6')
      glow(c, x, 527, 37, '#3cf6d866')
    }
    if (i === 4 && stop) trainDoors(c, cycle)
    c.restore()
  }
}
// Ambient characters follow keyframes in simulation time. A stop, a rewind
// or an A/B preview therefore gives the same passengers the same positions.
const unit = (x) => Math.max(0, Math.min(1, x))
function walkAlong(t, keys, style, car = 0) {
  const i = keys.findIndex((k) => k[0] > t)
  if (i < 1) return null
  const [a, x, y, fadeA = 1] = keys[i - 1],
    [b, u, v, fadeB = 1] = keys[i]
  const k = unit((t - a) / (b - a)),
    d = Math.hypot(x - u, y - v)
  const fade = fadeA + (fadeB - fadeA) * k
  if (fade === 0) return null
  let stride = k * d
  for (let j = 1; j < i; j++)
    stride += Math.hypot(keys[j][1] - keys[j - 1][1], keys[j][2] - keys[j - 1][2])
  return {
    x: car * CAR + x + (u - x) * k,
    y: y + (v - y) * k,
    face: d ? Math.atan2(v - y, u - x) : -Math.PI / 2,
    style,
    civilian: true,
    moving: d > 0,
    talking: d === 0,
    stride: stride / 6,
    fade,
  }
}
function cityShop(list, t, florist) {
  const cycle = florist ? 21 : 18
  // Arrive under an umbrella, step inside, then come back onto the pavement.
  const keys = florist
    ? [
        [0, 466, 609, 0],
        [1, 426, 605],
        [4.1, 308, 579],
        [6, 236, 579],
        [7, 211, 560],
        [7.5, 205, 546, 0],
      ]
    : [
        [0, 326, 528, 0],
        [1, 371, 551],
        [5, 529, 620],
        [6.2, 574, 607],
        [7.5, 559, 565],
        [9.2, 622, 531],
        [9.8, 623, 513, 0],
      ]
  const end = keys.at(-1)[0]
  const age = t % cycle,
    style = florist ? 1 : 3
  const arrival = walkAlong(age, keys, style)
  const departure = walkAlong(end - (age - cycle + end + 1.4), keys, style === 1 ? 2 : 0)
  for (const a of [arrival, departure]) {
    if (!a) continue
    if (a === departure) {
      a.face += Math.PI
      a.stride = 100 - a.stride
    }
    if (a.y > (florist ? 572 : 558)) a.umbrella = a === arrival ? '#263960' : '#873c38'
    list.push(a)
  }
}
// Pedestrians yield the foreground to guards and operatives in the
// narrow aisle. The blend depends only on the current positions so that
// scrubbing the preview backwards is continuous and exactly reversible.
export function yieldAisle(walker, actors) {
  if (!walker.moving || !trainNav.free(walker)) return
  let weight = 0
  for (const a of actors) {
    const dx = Math.abs(walker.x - a.x),
      dy = Math.abs(walker.y - a.y)
    if (a.gone || dx >= 136 || dy >= 65) continue
    const f = unit((136 - dx) / 110) * unit((65 - dy) / 33)
    weight = Math.max(weight, f * f * (3 - 2 * f))
  }
  if (!weight) return
  const edge = trainNav.nearest({ x: walker.x, y: walker.y - 42 })
  walker.y += weight * (edge.y - walker.y)
  if (weight > 0.55) walker.fade = (walker.fade ?? 1) * (1 - 0.38 * (weight - 0.55))
}
function passengers(people, s) {
  const { cycle, t, lap, dining, service } = railClock(s)
  for (let i of [0, 1, 2, 3, 7]) {
    const a = (t * (29 + i * 2) + i * 185) % 2460
    people.push({
      x: i * CAR + 181 + Math.min(a, 2460 - a),
      y: railY[i] - 8,
      face: a > 1230 ? Math.PI : 0,
      moving: true,
      stride: t * (3.2 + i * 0.3),
      civilian: true,
      style: i % 4,
    })
  }
  // Passengers queue at the forward end of coach 05 and leave one by one.
  // The next group boards at the opposite door and spreads out along the aisle.
  for (let j = 0; j < 3; j++) {
    const age = (cycle + 80 - 66 - j * 1.18) % 80
    const seat = 1215 - j * 344
    const y = 501 + j * 13
    const trip = walkAlong(
      age,
      [
        [0, 1528, 666, 0],
        [0.8, 1526, 605],
        [1.7, 1458, 585],
        [2.5, 1400, 536],
        [6 + 4 * j, seat, y],
        [23, seat, y],
        [33, seat - 302, y],
        [41, seat - 302, y],
        [52, seat + 72, y],
        [70 - j * 3, 170 + j * 96, 519],
        [74 - j, 170 + j * 96, 519],
        [76, 134, 535],
        [76.6, 96, 589],
        [77.2, 57, 611],
        [77.85, 57, 669, 0],
      ],
      (j + lap + (cycle < 66 + j * 1.18 ? 0 : 1)) % 4,
      4,
    )
    if (trip) people.push(trip)
  }
  if (!dining) return
  const begin = service < 35 ? 8 : 53,
    end = service < 35 ? 35 : 75
  for (let j = 0; j < 4; j++) {
    const mirror = j % 2,
      d = 354 + Math.floor(j / 2) * 253
    const age = service - begin - Math.floor(j / 2) * 1.35
    const last = end - begin - 1.6
    const guest = walkAlong(
      age,
      [
        [0, 45, 592, 0],
        [1.2, 138, 568],
        [5 + Math.floor(j / 2) * 2, d, 546],
        [last - 8, d, 546],
        [last - 1, 138, 569],
        [last, 45, 600, 0],
      ],
      (j + 1) % 4,
      2,
    )
    if (!guest) continue
    if (mirror) {
      guest.x = 5 * CAR - guest.x
      guest.face = Math.PI - guest.face
    }
    people.push(guest)
  }
}
function staffExchange(people, s) {
  for (const g of s.guards) {
    if (!g.handover || g.chat) continue
    const shift = (s.stageTick / 30 + g.index * 9) % 48
    const edge = Math.min(shift - (s.found.stationLog ? 39 : 43), 48 - shift)
    const f = unit(edge * 1.35)
    for (const delta of [0, 0.86, -0.86, 1.58, -1.58, Math.PI]) {
      const face = g.face + delta
      const p = { x: g.x + Math.cos(face) * 72, y: g.y + Math.sin(face) * 72 }
      if (!nav(s.stage).clear(g, p)) continue
      const d = 72 - f * 36
      people.push({
        x: g.x + Math.cos(face) * d,
        y: g.y + Math.sin(face) * d,
        face: face + (shift > 47.26 ? 0 : Math.PI),
        civilian: true,
        style: 4,
        talking: f === 1,
        moving: f < 1,
        stride: d / 6,
        fade: f,
      })
      break
    }
  }
}

export function inhabitants(s, t) {
  const people = []
  if (s.tide) {
    for (const [x, y, style, face] of [
      [183, 526, 4, -0.6],
      [1407, 413, 0, 2.48],
      [372, 777, 1, 0.31],
      [760, 152, 5, 1.7],
      [1147, 743, 3, 2.67],
      [1123, 761, 0, -0.35],
    ]) {
      people.push({ x, y, face, civilian: true, talking: true, style })
    }
    const routes = [
      [
        [0, 399, 212, 0],
        [4, 563, 186],
        [10, 792, 162],
        [14, 792, 162],
        [21, 1095, 204],
        [25, 1246, 234, 0],
      ],
      [
        [0, 274, 543, 0],
        [5, 341, 653],
        [13, 637, 783],
        [18, 730, 855],
        [22, 801, 920, 0],
      ],
      [
        [0, 956, 860, 0],
        [7, 1186, 736],
        [10, 1186, 736],
        [17, 1345, 521],
        [19, 1382, 449, 0],
      ],
      [
        [0, 1262, 323, 0],
        [6, 1163, 245],
        [13, 909, 176],
        [16, 765, 161, 0],
      ],
    ]
    for (let i = 0; i < routes.length; i++) {
      const p = walkAlong((t + 4 + i * 4) % 27, routes[i], i + 1)
      if (p) people.push(p)
    }
    return people
  }
  if (s.mode === 'rail') {
    passengers(people, s)
    const actors = [...s.guards, ...s.team]
    for (const p of people) yieldAisle(p, actors)
    people.push({
      x: points.witness.x - 65,
      y: 570,
      face: 0.4,
      civilian: true,
      style: 5,
      talking: s.stage === 11,
    })
    if (s.stage === 15) {
      if (s.flex > 0) {
        const mate = points['meet' + (receivingDesk(s).coach === 4 ? 5 : 4)]
        people.push({ x: mate.x, y: mate.y - 25, face: 1.58, civilian: true, style: 1, talking: true })
      }
      const p = points['meet' + receivingDesk(s).coach]
      people.push({ x: p.x, y: p.y - 26, face: 1.58, civilian: true, style: 4, talking: true })
    } else if (s.stage === 13) {
      if (frontHandoff(s))
        people.push({
          x: points.frontDesk.x - 66,
          y: points.frontDesk.y,
          face: 0,
          civilian: true,
          style: 1,
          talking: true,
        })
      people.push({
        x: points.terrace.x + 69,
        y: points.terrace.y,
        face: 2.95,
        civilian: true,
        style: 4,
        talking: true,
      })
    } else
      people.push({
        x: points.dispatch.x + 84,
        y: 587,
        face: 2,
        civilian: true,
        style: 4,
        talking: s.stage === 12,
      })
  } else if (s.stage === 6) {
    people.push({ x: 254, y: 605, face: 0.08, civilian: true, style: 1, talking: true })
    people.push({ x: 1161, y: 378, face: 1.23, civilian: true, style: 2 })
  } else if (atPlaza(s.stage)) {
    for (let j = 0; j < 8; j++) people.push(walker(t, j))
    people.push({ x: 295, y: 557, face: -0.3, civilian: true, style: 2 })
  } else if (atHotel(s.stage)) {
    for (let j = 0; j < 4; j++) {
      const n = (t * 29 + j * 257) % 1540
      people.push({
        x: 364 + Math.min(n, 1540 - n),
        y: j % 2 ? 391 : 676,
        face: n > 770 ? 3.14 : 0,
        moving: true,
        stride: t * 3.25 + j,
        civilian: true,
        style: j,
      })
    }
    people.push({ x: 1327, y: 581, face: 2.6, civilian: true, style: 4 })
  } else people.push(...crowd(t).filter((a, i) => i !== 1))
  if (s.mode === 'city') {
    if (!atHotel(s.stage) && s.stage !== 6) cityShop(people, t, atPlaza(s.stage))
    staffExchange(people, s)
  }
  return people
}
function metro(c, t) {
  const x = -1994 + ((t + 3) % 16) * 423
  c.save()
  c.translate(x, 68)
  for (let i = 0; i < 6; i++) {
    const xx = i * 324
    rect(c, xx, -60, 317, 100, '#768c96')
    rect(c, xx, -58, 315, 18, '#c0c8bf')
    rect(c, xx, -22, 316, 42, '#142233')
    for (let j = 0; j < 10; j++) {
      rect(c, xx + j * 31 + 5, -17, 24, 27, '#efbe76')
      rect(c, xx + j * 31 + 6, 6, 22, 3, '#a77349')
    }
    rect(c, xx, 23, 317, 5, '#00a9c4')
    rect(c, xx + 119, -34, 55, 73, '#435360')
    rect(c, xx + 124, -19, 18, 31, '#a4cbe0')
    rect(c, xx + 151, -19, 18, 31, '#a4cbe0')
    line(c, [xx + 146, -35], [xx + 146, 39], 2, '#203342')
  }
  glow(c, 1944, 6, 102, '#b0eaff88')
  c.restore()
}
// Approach the stop line, brake smoothly for 1.4s, wait through the
// crossing phase and accelerate for 1.6s. Same clock as the taxi receipt.
export function trafficAt(f) {
  const x =
    f < 4.6
      ? 635 + (f - 4.6) * 110
      : f < 6
        ? 712 - 77 * ((6 - f) / 1.4) ** 2
        : f <= 10
          ? 712
          : f < 11.6
            ? 712 + 88 * ((f - 10) / 1.6) ** 2
            : 800 + (f - 11.6) * 110
  return { x, y: 509 - x * 0.42, brake: f >= 4.6 && f < 10, moving: f < 6 || f > 10 }
}
function streetCar(c, car, f, t) {
  const { x, y, brake, moving } = trafficAt(f)
  if (x < 277 || x > 1250) return
  c.save()
  c.translate(x, y)
  c.globalAlpha = unit((x - 277) / 85) * unit((1250 - x) / 85)
  // A short broken reflection below the near side, with separate glossy
  // streaks under the tail lamps. Coordinates are from the Blender camera.
  const image = () => c.drawImage(car, -68, -62, 136, 93.5)
  c.save()
  c.transform(1, -0.42, 0, 1, 0, 0)
  c.beginPath()
  for (let i = 0; i < 11; i++) {
    const d = Math.sin(i * 2.6 + t * 4)
    c.rect(-49 + d, 18 + i * 2.2, 95 + d, 1.8 - i * 0.105)
  }
  c.clip()
  c.transform(1, 0.42, 0, -0.59, 0, 26)
  c.globalAlpha *= 0.28
  image()
  c.restore()
  c.save()
  c.rotate(-0.397)
  oval(c, 0, 1, 53, 19, '#01050ad1')
  oval(c, 1, 0, 48, 13, '#000311')
  c.restore()
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.translate(54, -22)
  c.rotate(-0.4)
  c.scale(2.7, 0.75)
  glow(c, 13, 0, 22, '#96ccff63')
  c.restore()
  image()
  if (moving) {
    for (const [cx, cy] of [
      [-12.64, 12.24],
      [39.45, -10.38],
    ]) {
      c.save()
      c.translate(cx, cy)
      c.transform(0.78, -0.332, 0, 0.846, 0, 0)
      oval(c, 0, 0, 5.3, 5.3, '#07111bd0')
      c.rotate(-x * 0.15)
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4)
        line(c, [1.3, 0], [5.1, 0.4], 0.77, '#96b1c9cb')
      }
      c.restore()
    }
  }
  c.save()
  c.globalCompositeOperation = 'lighter'
  glow(c, 48, -21, 15, '#bfeaffb0')
  for (const [dx, dy] of [
    [-49, -3],
    [-27, 8],
  ]) {
    glow(c, dx, dy, brake ? 21 : 13, brake ? '#ff1b0ce3' : '#fa220a83')
    c.save()
    c.translate(dx, dy + 24)
    c.scale(0.46, 1.48)
    glow(c, 0, 0, brake ? 16 : 12, brake ? '#ff1d0e7e' : '#ff290840')
    c.restore()
  }
  if (brake) glow(c, -23, -22, 13, '#ff231399')
  c.restore()
  c.restore()
}

export function animateCity(c, s, t, car) {
  if (s.stage === 6) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 6; i++) {
      const n = (t * 0.54 + i / 6) % 1
      c.globalAlpha = 0.22 * (1 - n)
      oval(c, 793, 452, n * 221, n * 147, null, '#8afdf1', 1.8)
    }
    if (s.spray) {
      c.globalAlpha = 0.8
      for (let i = 0; i < 94; i++) {
        const a = i * 2.61,
          d = (i * 11.764 + t * 1.1) % 1
        const r = 66 + 129 * d
        const x = 793 + Math.cos(a) * r,
          y = 452 + Math.sin(a) * r * 0.61 - Math.sin(d * Math.PI) * 148
        line(c, [x, y], [x + Math.cos(a) * 2, y - 6 * Math.cos(d * Math.PI)], 1.8, '#68eeffab')
      }
    }
    c.restore()
    return
  }
  if (atPlaza(s.stage)) {
    if (t % 21 > 6 && t % 21 < 12) glow(c, 206, 530, 60, '#ffc37935')
    metro(c, s.stageTick / 30)
    return
  }
  if (atHotel(s.stage)) return
  if (t % 18 > 8 && t % 18 < 11) glow(c, 622, 501, 82, '#ffc3796e')
  const f = (s.stageTick / 30 + 2) % 20
  streetCar(c, car, f, t)
  const go = f < 6 || f >= 10
  c.save()
  c.translate(780, 303)
  oval(c, 2, 0, 7, 3, '#02050ca1')
  line(c, [0, 0], [0, -58], 4, '#080e15')
  line(c, [-1, 0], [-1, -58], 1, '#456073')
  c.transform(0.94, -0.16, 0, 1, 0, -53)
  for (const [x, y, col] of [
    [-5, -22, '#718098'],
    [-6, -21, '#273746'],
    [-10, -19, '#101521'],
  ]) {
    c.beginPath()
    c.roundRect(x, y, 19, 38, 3)
    c.fillStyle = col
    c.fill()
    c.strokeStyle = '#465369'
    c.lineWidth = 0.6
    c.stroke()
  }
  for (let i = 0; i < 2; i++) {
    const y = -8 + 17 * i
    const col = i === 0 ? '#ff4641' : '#29ffbf'
    oval(c, 0, y - 1, 7, 8, '#020811', '#303d48', 1)
    oval(c, 0, y, 5.4, 5.7, go === !!i ? col : '#223140')
    if (go === !!i) {
      glow(c, 0, y, 18, col + '8c')
      oval(c, -0.9, y - 1, 3.6, 3.8, i ? '#94ffe2' : '#ff8780')
    }
  }
  c.restore()
}

// Foreground contours, in the same projected coordinates as the walk mask.
// Each outline is sorted at the base of the object, not at the top of its art.
const foliage = {
  4: [
    [
      596,
      [
        625, 557, 681, 482, 680, 432, 614, 434, 582, 416, 541, 428, 506, 405, 562, 379, 595, 385, 637,
        355, 670, 358, 679, 337, 744, 308, 801, 301, 813, 345, 879, 320, 942, 335, 960, 352, 924, 364,
        964, 377, 938, 391, 972, 398, 963, 434, 893, 438, 847, 425, 814, 451, 785, 469, 778, 508, 806,
        565, 754, 574, 731, 561, 700, 583,
      ],
    ],
    [800, [335, 757, 331, 704, 385, 694, 453, 671, 476, 714, 464, 721, 482, 788, 419, 802]],
    [
      580,
      [
        1166, 575, 1159, 327, 1182, 320, 1155, 305, 1171, 287, 1432, 271, 1511, 340, 1501, 542, 1472,
        545, 1460, 351, 1213, 354, 1203, 557,
      ],
    ],
  ],
  6: [
    [
      789,
      [
        489, 785, 483, 732, 460, 698, 421, 708, 356, 687, 382, 663, 406, 669, 418, 656, 391, 635, 432,
        630, 461, 619, 510, 616, 523, 641, 573, 648, 614, 648, 590, 671, 552, 704, 528, 696, 507, 739,
        503, 783,
      ],
    ],
    [
      791,
      [
        1083, 781, 1085, 737, 1067, 712, 1039, 711, 976, 681, 1016, 660, 974, 649, 1032, 616, 1078, 628,
        1104, 623, 1145, 632, 1159, 655, 1189, 667, 1221, 685, 1179, 707, 1142, 696, 1113, 711, 1098,
        743, 1095, 781,
      ],
    ],
    [
      408,
      [
        1181, 400, 1197, 320, 1202, 304, 1181, 280, 1175, 254, 1212, 267, 1233, 247, 1258, 256, 1247,
        305, 1243, 318, 1252, 377, 1244, 378, 1229, 331, 1223, 406, 1216, 406, 1215, 322, 1186, 404,
      ],
    ],
    [
      584,
      [
        55, 515, 84, 483, 109, 486, 119, 502, 145, 500, 159, 453, 218, 446, 237, 504, 246, 449, 268, 435,
        277, 495, 304, 474, 340, 461, 358, 510, 353, 581, 57, 581,
      ],
    ],
  ],
}
// A single bottom edge is insufficient for the diagonal footprint of
// a shop or a column. Precompute its near and far contour per screen x.
const buildings = silhouettes.map((group) =>
  group.map((poly) => {
    const xs = poly.filter((_, i) => i % 2 === 0)
    const ys = poly.filter((_, i) => i % 2 === 1)
    const left = Math.min(...xs),
      right = Math.max(...xs)
    const near = new Float32Array(right - left + 1),
      far = new Float32Array(right - left + 1).fill(Infinity)
    for (let i = 0; i < xs.length; i++) {
      const j = (i + 1) % xs.length
      for (let x = Math.min(xs[i], xs[j]); x <= Math.max(xs[i], xs[j]); x++) {
        const y = xs[i] === xs[j] ? ys[i] : ys[i] + ((ys[j] - ys[i]) * (x - xs[i])) / (xs[j] - xs[i])
        near[x - left] = Math.max(near[x - left], y)
        far[x - left] = Math.min(far[x - left], y)
      }
    }
    return [Math.max(...ys), poly, { left, right, near, far }]
  }),
)
export function foreground(s) {
  if (s.mode === 'city' && !atPlaza(s.stage) && s.stage !== 6) return buildings[+atHotel(s.stage)]
  return foliage[atPlaza(s.stage) ? 4 : s.stage] || []
}
function depthAt(mask, x) {
  return Math.min(mask.right - mask.left, Math.max(0, Math.round(x) - mask.left))
}
export function underRoof(shapes, a) {
  return shapes.some(([bottom, , mask]) => {
    if (!mask || a.y > bottom || a.x < mask.left || a.x > mask.right) return false
    const i = depthAt(mask, a.x)
    return a.y >= mask.far[i] && a.y < mask.near[i]
  })
}
export function clipForeground(c, shapes, a) {
  if (!shapes.length) return
  c.beginPath()
  c.rect(-500, -500, 2600, 2200)
  for (const [bottom, poly, mask] of shapes) {
    if (a && a.y > bottom) continue
    if (
      a &&
      mask &&
      (a.x < mask.left - 60 || a.x > mask.right + 60 || a.y >= mask.near[depthAt(mask, a.x)])
    )
      continue
    c.moveTo(poly[0], poly[1])
    for (let j = 2; j < poly.length; j += 2) c.lineTo(poly[j], poly[j + 1])
    c.closePath()
  }
  c.clip('evenodd')
}
