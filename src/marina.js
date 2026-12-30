import { hub, radial, docks, bridgeClock } from './tide.js'
import { coastPoints, beamReady } from './coast.js'
import { line, oval, glow } from './actors.js'
const tau = Math.PI * 2
const brass = '#d49657',
  amber = '#fff2ae',
  green = '#62ffe2',
  ink = '#102530'
const px = (p, y = 0) => [p.x, p.y - y]
function rect(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function shape(c, coords, col) {
  c.beginPath()
  for (const [x, y] of coords) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = col
  c.fill()
}
// The deck is painted in plan view once. All rail posts and signal lamps
// have a separate elevation so that they stay upright during a quarter turn.
let wood
function makeDeck() {
  const tex = document.createElement('canvas')
  tex.width = 480
  tex.height = 2048
  const c = tex.getContext('2d')
  c.translate(240, 1024)
  c.scale(2, 2)
  for (let side = 0; side < 2; side++) {
    rect(c, -52, 0, 104, 501, '#1e3238')
    for (let n = 0; n < 45; n++) {
      const y = n * 11
      const brown = ['#d59a61', '#b47c48', '#c98d57', '#db9d62', '#cd9257', '#cd9054', '#bb7e4a'][
        (n * 13 + side) % 7
      ]
      rect(c, -42, y, 84, 10, brown)
      rect(c, -42, y, 84, 1.4, '#ffeab275')
      rect(c, -42, y + 9, 84, 1, '#532c21ae')
      for (let j = 0; j < 8; j++)
        rect(
          c,
          -40 + ((j * 39 + n * 147) % 50),
          y + ((j * 7 + n * 5) % 8) + 1,
          5 + ((j * 13 + n) % 27),
          0.64,
          j % 2 ? '#552a192c' : '#ffe6ac42',
        )
      for (const x of [-36, 36]) oval(c, x, y + 6, 1.6, 1.6, '#683c28', '#efb776', 0.6)
    }
    for (const x of [-51, 43]) {
      rect(c, x, 0, 8, 502, '#1d4345')
      rect(c, x, 0, 2, 502, '#ffdea0')
      rect(c, x + 6, 0, 1, 502, '#080f1c')
      for (let y = 84; y < 500; y += 28) rect(c, x + 1, y, 5, 9, '#facc7b')
    }
    for (const y of [164, 275, 385, 485]) {
      rect(c, -56, y, 112, 8, '#363431')
      rect(c, -55, y, 110, 2, brass)
      rect(c, -55, y + 6, 110, 2, '#e3b076')
      for (const x of [-50, -24, 0, 24, 50]) oval(c, x, y + 4, 1.5, 1.5, '#ead3ac')
    }
    rect(c, -51, 495, 102, 8, '#45332a')
    for (let j = -46; j <= 46; j += 16)
      shape(
        c,
        [
          [j, 496],
          [j + 7, 496],
          [j, 503],
          [j - 7, 503],
        ],
        '#f3bf58',
      )
    c.rotate(Math.PI)
  }
  for (const [r, fill, stroke, w] of [
    [104, ink, '#e1aa6a', 4],
    [96, '#976135', '#4a2f24', 2],
    [88, '#15444d', '#ffe5a4', 2],
    [68, '#0c2b36', '#b58652', 3],
    [62, '#21535b', '#acd7bc', 1],
    [42, '#0d3b43', '#ffc272', 1.5],
  ])
    oval(c, 0, 0, r, r, fill, stroke, w)
  for (let j = 0; j < 96; j++) {
    c.rotate(tau / 96)
    line(c, [0, -83], [0, j % 4 ? -78 : -71], j % 4 ? 1.25 : 3, j % 4 ? '#ddbf87' : amber)
    if (j % 4 === 0) oval(c, 0, -93, 2.6, 2.6, '#573924', '#fed698', 1.5)
    if (j % 12 === 0) {
      const len = j % 24 ? -43 : -62
      shape(
        c,
        [
          [0, len],
          [-12, -11],
          [0, 0],
        ],
        '#f9d895',
      )
      shape(
        c,
        [
          [0, len],
          [0, 0],
          [12, -11],
        ],
        '#b66b37',
      )
    }
  }
  oval(c, 0, 0, 15, 15, '#2e1917', amber, 3)
  oval(c, 0, 0, 10, 10, '#dfa064', '#775a36', 1)
  return tex
}
function deck(c, s, t, b) {
  const a = b.rotation
  const xy = (x, y, h = 0) => [
    hub.x + x * Math.cos(a) - y * Math.sin(a),
    hub.y + 0.53 * (x * Math.sin(a) + y * Math.cos(a)) - h,
  ]
  const p = xy(0, -494),
    q = xy(0, 494)
  // Offset reflected trusses, support columns and shadows on the water.
  c.save()
  c.beginPath()
  c.ellipse(784, 456, 486, 252, 0, 0, tau)
  c.clip()
  c.translate(16, 25)
  line(c, p, q, 78 - 33 * Math.sin(a) ** 2, '#071d26a0')
  oval(c, 783, 456, 114, 61, '#041d27ab')
  c.translate(-12, -10)
  line(c, p, q, 54, '#13333d75')
  for (let y = -474; y < 502; y += 121) {
    const [x, j] = xy(0, y)
    oval(c, x, j + 12, 21, 10, '#173537', '#799986')
    rect(c, x - 21, j - 16, 42, 29, '#122f35')
    rect(c, x - 18, j - 14, 8, 26, '#406464')
    line(c, [x - 21, j + 10], [x + 21, j + 10], 2, '#9dc4a08e')
  }
  c.restore()
  const sides = []
  for (const flip of [-1, 1]) {
    const sign = Math.sin(a) * flip >= -0.001
    for (const i of [-1, 1]) {
      const limb = { x: flip * 48, y: i * 96, to: i * 482, front: sign }
      sides.push(limb)
    }
  }
  function fence(r) {
    const col = b.turn ? '#ff9f39' : b.locked ? '#fcff86' : green
    for (let h of [9, 24]) {
      line(c, xy(r.x, r.y, h), xy(r.x, r.to, h), h === 24 ? 4 : 2, '#453324')
      line(c, xy(r.x, r.y, h + 1), xy(r.x, r.to, h + 1), h === 24 ? 2 : 1, '#eeb873')
    }
    for (let j = 0; j <= 7; j++) {
      const y = r.y + ((r.to - r.y) * j) / 7,
        lit = j === 7 || j === 0 || j === 4
      const base = xy(r.x, y),
        cap = xy(r.x, y, lit ? 32 : 26)
      line(c, base, cap, lit ? 7 : 4, '#163139')
      line(c, [base[0] - 1.5, base[1]], [cap[0] - 1.5, cap[1]], 1.6, '#c8965d')
      if (lit) {
        const [x, k] = cap
        oval(c, x, k, 5, 3, '#382e2a', '#d69d63', 1.8)
        glow(c, x, k - 2, 17, col + '90')
        oval(c, x, k - 3, 3, 3, col)
      }
    }
  }
  for (const r of sides) if (!r.front) fence(r)
  for (const h of [14, 11, 6, 3]) {
    c.save()
    c.translate(784, 456 + h)
    c.scale(1, 0.53)
    c.rotate(a)
    rect(c, -51, -499, 102, 998, h === 11 ? '#9d6041' : '#12343d')
    oval(c, 0, 0, 104, 104, h === 11 ? brass : ink)
    c.restore()
  }
  c.save()
  c.translate(784, 456)
  c.scale(1, 0.53)
  c.rotate(a)
  wood ??= makeDeck()
  c.drawImage(wood, -120, -512, 240, 1024)
  c.restore()
  for (const r of sides) if (r.front) fence(r)
  // Four fixed sets of quay lights indicate currently connected ends.
  for (let i = 0; i < 4; i++) {
    const active = !b.turn && i % 2 === b.q % 2
    const tint = active ? green : '#ff9742'
    const angle = (i * Math.PI) / 2
    c.save()
    const mark = radial(angle, 0.957)
    c.translate(mark.x, mark.y)
    c.scale(1, 0.53)
    c.rotate(angle)
    for (const x of [-59, 59]) {
      rect(c, x - 7, -18, 14, 35, '#634331')
      rect(c, x - 6, -16, 12, 30, ink)
      for (let j = 0; j < 3; j++) rect(c, x - 4, -14 + j * 10, 8, 5, tint)
      glow(c, x, -4, 24, tint + '4a')
    }
    c.restore()
  }
  c.save()
  c.translate(784, 456)
  c.scale(1, 0.53)
  c.beginPath()
  c.arc(0, 0, 110, -Math.PI / 2, -Math.PI / 2 + tau * Math.min(1, b.remain / (b.turn ? 120 : 240)))
  c.lineWidth = 4
  c.strokeStyle = b.locked ? amber : b.turn ? '#ffae55' : green
  c.stroke()
  c.restore()
}
function surface(c, t, clock, calm) {
  const k = clock.flat ? 0.45 : 1
  const time = calm ? 0 : t
  c.save()
  c.beginPath()
  c.ellipse(784, 456, 475, 245, 0, 0, tau)
  c.clip()
  const s = 2 * Math.PI * clock.wave
  c.fillStyle = 'rgba(42,163,184,' + (0.065 + 0.065 * Math.cos(s)) + ')'
  c.fillRect(296, 180, 992, 537)
  // Small sun flecks and expanding ripples, phase-locked to the action clock.
  for (let i = 0; i < 490; i++) {
    const phase = time * (1.7 + (i % 9) * 0.22) + i * 73.43
    const x = 300 + ((i * 291.79) % 946) + 16 * Math.cos(phase * 0.36)
    const y = 205 + ((i * 187.43) % 497) + 3 * k * Math.sin(phase)
    const u = Math.max(0, Math.sin(phase))
    if (u < 0.29) continue
    c.globalAlpha = u * u * (x < 613 ? 0.66 : 0.32)
    line(
      c,
      [x, y],
      [x + u * ((i % 11) + 4), y - 2 * Math.cos(phase)],
      1.35,
      i % 3 ? '#b7fff4' : '#ffdfa4',
    )
  }
  for (let i = 0; i < 21; i++) {
    const age = (i * 0.343 + time * 0.28) % 1
    const x = 310 + ((i * 133.45) % 951),
      y = 211 + ((i * 187.92) % 480)
    c.globalAlpha = (1 - age) * 0.21 * k
    oval(c, x, y, age * 53, age * 22, null, '#a7fff7', 1.7)
  }
  c.restore()
}
function beacon(c, t) {
  const strength = Math.max(0, Math.sin(t * 0.95)) ** 12
  glow(c, 105, 152, 68 + 40 * strength, '#ffc57d6b')
  if (strength > 0) {
    c.save()
    c.globalAlpha = strength
    glow(c, 105, 150, 79, '#ffda91f2')
    glow(c, 105, 150, 39, '#fffbde')
    const g = c.createLinearGradient(0, 140, 380, 140)
    g.addColorStop(0, '#ffab6100')
    g.addColorStop(0.27, '#fff5c8c2')
    g.addColorStop(1, '#ffab6100')
    rect(c, 0, 149, 380, 2, g)
    c.restore()
  }
}
function lights(c, s, t) {
  if (s.stage === 20 && s.found.copyHub && s.sync > 0) {
    // Two sealed, numbered carriers run on opposite edges of the deck.
    // The position is the real hand-off timer; a turn resets both.
    const f = Math.min(1, s.sync / 2.5)
    for (const side of [-1, 1]) {
      const k = f * f * (3 - 2 * f)
      const x = hub.x + side * 18,
        y = hub.y + side * 263 * k
      line(c, [x, hub.y], [x, hub.y + side * 263], 3, '#24190f')
      line(c, [x, hub.y], [x, y], 2, '#a2ffec')
      rect(c, x - 14, y - 6, 28, 18, '#143843')
      rect(c, x - 11, y - 9, 22, 16, '#fff4ce')
      rect(c, x - 9, y - 7, 18, 10, '#1d7082')
      line(c, [x - 9, y - 1], [x + 9, y + 1], 2, '#b9e7da')
      rect(c, x + 5, y + 1, 4, 4, '#cb4b30')
      glow(c, x, y, 23, '#fefac389')
    }
  }
  if (s.stage === 17) {
    const f = s.found
    const target = f.reflector ? coastPoints.reflector : hub
    const west = coastPoints.westBeam,
      east = coastPoints.eastBeam
    for (const start of [west, east]) {
      const key = start === west ? 'westBeam' : 'eastBeam'
      if (!f[key]) continue
      const aim = beamReady(s) ? target : { x: 0.52 * start.x + 0.48 * hub.x, y: 441 }
      const color = beamReady(s) ? green : amber
      line(c, px(start, 29), px(aim, 29), 9, color + '32')
      line(c, px(start, 29), px(aim, 29), 2, color)
      const u = (t * 1.3) % 1
      glow(c, start.x + (aim.x - start.x) * u, start.y - 29 + (aim.y - start.y) * u, 12, '#ffffdd')
    }
  }
  if (s.stage === 18 && s.found.cameraDeck) {
    for (const k of ['gaugeNorth', 'gaugeSouth'])
      if (s.found[k]) {
        const dest = coastPoints[k]
        c.save()
        c.setLineDash([5, 6])
        c.lineDashOffset = -t * 25
        line(c, px(hub, 20), px(dest, 20), 3, '#92fff1de')
        c.restore()
      }
  }
}
export function marina(view, s, t, ui) {
  const c = view.c,
    b = bridgeClock(s)
  c.drawImage(view.images[18], 0, 0, 1586, 992)
  c.fillStyle = '#0615291b'
  c.fillRect(0, 0, 1586, 992)
  surface(c, t, b, !ui.rain)
  beacon(c, t)
  deck(c, s, t, b)
  lights(c, s, t)
}
export function bridgeRadar(c, s) {
  const clock = bridgeClock(s)
  line(
    c,
    px(radial(clock.rotation)),
    px(radial(clock.rotation + Math.PI)),
    39,
    clock.turn ? '#bb9659' : '#66988f',
  )
  oval(c, hub.x, hub.y, 58, 37, '#1d5355', '#68d4bf', 6)
  for (const p of docks.slice(0, 4)) oval(c, p.x, p.y, 12, 10, '#7faaa8')
}
export function coastSky(c, t) {
  for (let i = 0; i < 4; i++) {
    const f = (t + i * 0.46 + 4.3) % 26
    if (f > 12) continue
    const x = 1650 - f * 156,
      y = 170 + 100 * Math.sin(f * 0.56) + 32 * i
    const v = Math.sin(t * 6 + i) * 0.6
    c.save()
    c.translate(x, y)
    c.rotate(-0.18)
    c.scale(0.7 + i * 0.12, 0.7 + i * 0.12)
    for (const j of [-1, 1]) {
      c.beginPath()
      c.moveTo(-3, 0)
      c.quadraticCurveTo(2, j * (5 + v), -7, j * (16 + v * 8))
      c.quadraticCurveTo(9, j * 7, 5, 0)
      c.fillStyle = '#fff9e9ed'
      c.strokeStyle = '#314449'
      c.lineWidth = 0.7
      c.fill()
      c.stroke()
    }
    oval(c, 0, 0, 7, 1.65, '#fff8de')
    c.restore()
  }
}

// Keep every landing in view on wide devices. Use the space beside the
// chart for live instruments. All dimensions here are CSS pixels.
export function chartFrame(view, s) {
  const { c, k, ratio, width, height, left, top } = view
  const edge = -k * left,
    rail = edge > 0,
    span = rail ? edge : -k * top,
    length = rail ? height : width
  if (span < 0.1) return
  c.save()
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  const clock = bridgeClock(s)
  for (let i = 0; i < 2; i++) {
    c.save()
    if (rail) {
      if (i) {
        c.translate(width, 0)
        c.scale(-1, 1)
      }
    } else {
      c.translate(0, i ? height : 0)
      c.transform(0, i ? -1 : 1, 1, 0, 0, 0)
    }
    const paper = c.createLinearGradient(0, 0, span, 0)
    paper.addColorStop(0, '#081923')
    paper.addColorStop(0.82, '#102b35')
    paper.addColorStop(1, '#081720')
    rect(c, 0, 0, span + 1, length, paper)
    for (let x = span - 12; x > 0; x -= 25) rect(c, x, 0, 1, length, '#5f90a020')
    for (let y = (length / 2) % 25; y < length; y += 25) rect(c, 0, y, span, 1, '#5f90a020')
    rect(c, span - 1, 0, 1, length, '#d2a665b0')
    for (let j = -Math.floor(length / 16); j <= length / 16; j++) {
      const n = j % 5 ? 4 : 8
      rect(c, span - n - 2, length / 2 + j * 8, n, 1, j % 5 ? '#81bbbd50' : '#f4d09192')
    }
    c.restore()
    if (!rail || span < 79 || height < 359) continue
    c.save()
    const r = Math.min(46, span * 0.263, height * 0.081)
    c.translate(i ? width - span / 2 : span / 2, height * 0.46)
    oval(c, 0, 0, r + 5, r + 5, '#061720', '#79a6ae74', 1)
    oval(c, 0, 0, r, r, '#0a2630', '#b3915d', 1.5)
    for (let j = 0; j < 32; j++) {
      c.rotate(tau / 32)
      rect(c, -0.6, r + (j % 4 ? -3 : -6), 1.2, j % 4 ? 2 : 5, j % 4 ? '#8eacaca8' : '#e1ba7c')
    }
    const color = i ? (clock.flat ? green : '#8ac5f0') : clock.turn ? '#ffc578' : green
    if (i) {
      // The green section of the outer ring is the seven-second exposure.
      c.beginPath()
      c.arc(0, 0, r - 1, -tau / 4, tau * 0.1)
      c.lineWidth = 2.7
      c.strokeStyle = green
      c.stroke()
      const a = tau * clock.wave
      oval(c, Math.sin(a) * (r - 1), -Math.cos(a) * (r - 1), 3.2, 3.2, 'white', ink, 1)
      for (let j = -1; j <= 1; j++) {
        c.beginPath()
        for (let x = -0.6; x <= 0.61; x += 0.025)
          c.lineTo(x * r, (j * 0.24 + Math.sin(x * 8 - a) * 0.074) * r)
        c.strokeStyle = color
        c.lineWidth = 1.7
        c.stroke()
      }
    } else {
      for (let j = 0; j < 4; j++) {
        c.rotate(tau / 4)
        rect(c, -4, r - 5, 8, 4, '#c59763')
      }
      c.save()
      c.rotate(clock.rotation)
      rect(c, -3, -r + 6, 6, 2 * r - 12, color)
      rect(c, -1, -r + 6, 2, 2 * r - 12, '#123446')
      c.restore()
      oval(c, 0, 0, 5, 5, '#172b32', amber, 1.6)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#b6ced4'
    c.font = 'bold ' + Math.min(14, Math.round(10 + r * 0.064)) + 'px sans-serif'
    c.fillText(i ? '潮 位' : '转 桥', 0, -r - 19)
    c.fillStyle = color
    c.fillText(
      i
        ? (clock.flat ? '平潮 ' : '起伏 ') + clock.tideNext + 's'
        : (clock.turn ? '转向 ' : clock.label + ' ') + clock.next + 's',
      0,
      r + 20,
    )
    c.restore()
  }
  c.restore()
}
