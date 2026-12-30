import { facingIndex } from './cast.js'
import { pressFrame } from './arcade.js'
import { point, mix, clip, dist } from './field.js'
import { party, quay, who, tickets, wharfs, projectDeparture, want, cross, dock } from './ferry.js'
import {
  W,
  H,
  tau,
  box,
  chip,
  crop,
  oval,
  words,
  shade,
  ring,
  mint,
  amber,
  snow,
  glow,
  stroke,
  route,
  backdrop,
  drawPlate,
  operativeFrame,
} from './cinematography.js'
const red = '#ff947f',
  sea = '#9acdfa'
const ids = [0, 1, 2]
const actorColor = (i) => (i === 3 ? red : party[i].color)
function froth(c, x, y, u, k) {
  const d = 1 - u
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 6; i++) {
    const a = 11 * i + 4
    oval(c, Math.sin(a + k * 0.1) * 24, Math.cos(a + k * 0.067) * 9, 2 + u * 6, 1.45, '#b6efef6a')
  }
  c.restore()
}
function passing(c, b, v, t, r, shadow) {
  const { x, y, face } = b
  if (shadow) {
    const j = 1 + 0.23 * Math.sin(t * 0.141)
    oval(c, x, y + 14, 43 + 9 * j, 23 + 7 * j, '#0011278e')
    glow(c, x, y + 38, 63, '#ffbb64', 0.23)
    if (v.trail?.length > 1) {
      const wave = v.trail
      c.save()
      c.globalAlpha = clip(v.land == null ? 1 : 1 - (t - v.land) / 29)
      stroke(c, wave, '#78cec146', 32)
      for (const side of [-1, 1]) {
        let last = wave[0]
        const row = wave.map((p, i) => {
          const dir = i === 0 ? face : Math.atan2(last.y - p.y, last.x - p.x)
          last = p
          const d = (18 + i * 2.4 + 5 * Math.sin(t * 0.66 - i)) * side
          return point(p.x - d * Math.sin(dir), p.y + d * Math.cos(dir) * 0.7)
        })
        stroke(c, row, '#b8e6d961', 5)
        for (const [n, p] of row.entries()) if (n % 2) froth(c, p.x, p.y, n / row.length, t + n)
      }
      c.restore()
    }
    return
  }
  const n = facingIndex(face),
    size = 220
  c.save()
  c.translate(x, y - 9 + Math.sin(t * 0.14) * 1.3)
  c.rotate(Math.cos(t * 0.129) * 0.014)
  c.drawImage(
    r,
    400 * (n % 4),
    344 * Math.floor(n / 4),
    400,
    344,
    -size * 0.5,
    -size * 0.43,
    size,
    size * 0.86,
  )
  c.restore()
}
function water(c, t, opts) {
  const n = opts.rain ? 225 : 83
  c.save()
  for (let i = 0; i < n; i++) {
    const col = i % 6,
      x = (i * 213.12 + Math.sin(t * 0.017 + i) * 8) % 1596
    const y = 222 + ((112.218 * i) % 547)
    if ((y < 322 || y > 648) && quay.some((q) => Math.abs(x - q) < 58)) continue
    const dx = x + 7 * Math.sin(t * 0.061 + i)
    const len = 5 + 9 * (1 + Math.cos(t * 0.076 + i * 14))
    c.globalAlpha = 0.26 + 0.22 * Math.sin(t * 0.051 + i)
    box(
      c,
      dx,
      y + Math.sin(t * 0.069 + i * 11) * 2,
      len,
      1 + (i % 3),
      Math.abs(x - 793) < 92 || col === 1 ? '#efbe6c' : '#9fdada',
      2,
    )
  }
  c.restore()
}
function stub(c, x, y, i, assigned, checked, u) {
  c.save()
  c.translate(x, y)
  c.scale(u, u)
  c.rotate(-0.014)
  const color = checked ? '#254456' : assigned ? '#fff1c3' : '#e4d5b5'
  if (assigned) box(c, -112, -39, 224, 78, null, 7, mint, 3)
  box(c, -107, -33, 214, 66, color, 4, '#292e31', 2)
  if (!checked) {
    box(c, -106, -32, 37, 64, '#9b3929', 3)
    words(c, -87, 0, '0' + (i + 1), '#fff9d7', 21)
    stroke(c, [point(57, -32), point(57, 32)], '#ac7852', 2, [4, 5])
    for (let n = 0; n < 7; n++) box(c, 66 + 5 * n, -18, 2 + (n % 2), 36, '#45302b', 0)
    words(c, -5, 0, tickets[i] + '票', '#332427', 24)
  } else words(c, 0, -1, who[i] + '票已送达', snow, 21)
  c.restore()
}
function itinerary(c, s, opts, v) {
  const o = s.ops,
    plan = o.plan
  const u = clip(opts.label, 1, 1.54)
  const start = cross(v.start),
    end = dock(v.end)
  const color = v.risk || (v.empty && !v.proof && !v.blank) ? red : v.proof ? amber : mint
  if (opts.intel) {
    const x = quay[o.watch]
    c.beginPath()
    c.moveTo(x, 178)
    c.lineTo(x - 118, 405)
    c.lineTo(x + 118, 405)
    c.closePath()
    c.fillStyle = '#ff5c4241'
    c.fill()
    stroke(c, [point(x - 118, 405), point(x, 178), point(x + 118, 405)], '#ff8b7088', 3)
    if (!o.live) {
      const pts = Array.from({ length: 21 }, (_, i) => {
        const f = i / 20
        return point(mix(start.x, end.x, f * f * (3 - 2 * f)), mix(start.y, end.y, f))
      })
      stroke(c, pts, '#000f1cb4', 9)
      stroke(c, pts, color, 4, [14, 7])
      const a = pts[10],
        b = pts[11]
      c.save()
      c.translate(a.x, a.y)
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
      stroke(c, [point(-14, -10), point(0, 0), point(-14, 10)], color, 6)
      c.restore()
      if (!s.hard && v.follow !== o.watch) {
        const y = 267
        const left = quay[o.watch],
          right = quay[v.follow]
        const shift = Math.sign(right - left) * 76
        route(c, [point(left + shift, y), point(right - shift, y)], '#ffa384', 3.5)
        if (Math.abs(v.follow - o.watch) < 2)
          chip(
            c,
            (left + right) * 0.5,
            y - 29,
            v.blank || v.proof ? '巡查换岗' : '下班跟票',
            red,
            17,
            false,
            u,
          )
      }
    }
  }
  for (const i of ids) {
    const x = quay[i],
      j = o.targets.indexOf(i),
      a = party[j]
    const occupied = o.aboard.includes(j)
    const hot = i === o.watch
    chip(
      c,
      x,
      64,
      wharfs[i] + ' · ' + who[j] + (occupied ? ' ✓' : ''),
      occupied ? mint : snow,
      23,
      false,
      u,
    )
    if (hot) chip(c, x, 317, '本班相机', red, 22, true, u)
    else if (!o.live && v.end === i) chip(c, x, 317, '此处靠岸', mint, 20, true, u)
    else if (!o.live && !s.hard && v.follow === i && opts.intel)
      chip(c, x, 317, '下班相机', red, 20, false, u)
    if (!o.aboard.includes(i) && !o.live)
      chip(c, x, 692, who[i] + ' → ' + want(o, i), party[i].color, 21, plan.rider === i, u)
    if (!o.live) stub(c, x, 918, i, plan.ticket === i, o.sent.includes(i), Math.min(u, 1.26))
  }
}
export function figure(c, images, s, a, opts, h = 131) {
  if (a.seated) return
  shade(c, a, 0.97, 1)
  if (!opts.clean) ring(c, a, actorColor(a.id), a.id === opts.selected, 24)
  const frame = a.role ? pressFrame(a, s.tick) : operativeFrame(a, s.tick)
  drawPlate(c, images, frame, a.x, a.y, h)
}
function boardingPass(c, images, s, opts) {
  const o = s.ops
  const x = W / 2,
    y = H / 2
  c.save()
  c.translate(x, y)
  c.rotate(-0.046)
  box(c, -391, -121, 782, 253, '#061728bb', 8)
  box(c, -391, -128, 782, 248, '#ecdaba', 9, '#bc8859', 4)
  box(c, -371, -111, 740, 211, null, 5, '#977352', 2)
  box(c, -370, -109, 134, 207, '#862f30', 2)
  words(c, -303, -32, '03', '#fff4c7', 61)
  words(c, -303, 33, '夜渡', '#fff4c7', 26)
  stroke(c, [point(194, -124), point(194, 118)], '#896d52', 3, [8, 7])
  words(c, -24, -64, '南　湾　剧　院　　/　　席　位', '#65462a', 22)
  words(c, -24, 0, '证人到场前　原声不得代读', '#392820', 28)
  words(c, -24, 61, '代申请人　 白狐　　　　许晴 √', '#602b29', 24)
  c.rotate(0.09)
  box(c, 224, -90, 114, 89, null, 6, '#a14830', 4)
  words(c, 281, -48, '沃德', '#a14830', 32)
  words(c, 281, 20, '空 舱 证 明', '#714a38', 17)
  words(c, 281, 52, '№ 00' + o.misdirect.number, '#342d26', 18)
  c.restore()
}
export function drawChannel(c, images, s, opts) {
  const o = s.ops,
    t = s.tick
  backdrop(c, images[46])
  water(c, t, opts)
  const v = o.run || projectDeparture(s)
  const boat = v.boat || { ...cross(v.start), face: -Math.PI / 2 }
  if (o.phase < 4) passing(c, boat, v, t, images[47], true)
  if (!opts.clean && o.phase !== 4) itinerary(c, s, opts, v)
  const people = [...s.team, o.ward]
  if (o.phase !== 4) passing(c, boat, v, t, images[47], false)
  for (const a of people.sort((a, b) => a.y - b.y)) figure(c, images, s, a, opts)
  if (opts.clean) return
  const u = clip(opts.label, 1, 1.42)
  if (o.phase === 4) {
    if (!o.live) boardingPass(c, images, s, opts)
    return
  }
  if (o.live && v.stage !== 'return' && v.stage !== 'ashore') {
    chip(
      c,
      boat.x,
      boat.y + 76,
      who[v.a] + '  /  ' + (v.blank ? '值班证' : tickets[v.b] + '票'),
      v.proof ? amber : snow,
      20,
      false,
      u,
    )
  }
  if (o.live && v.proof && v.land != null && s.tick - v.land >= 8 && s.tick - v.land <= 12) {
    glow(c, o.ward.x, o.ward.y - 68, 224, '#ffffff', 0.84)
  }
}
export function observation(c, images, s, w, h) {
  const o = s.ops,
    v = o.run || projectDeparture(s),
    a = o.ward
  c.save()
  c.scale(w / 600, h / 282)
  crop(c, images[46], 247, 200, 413, 203, 0, 0, 600, 282)
  box(c, 0, 0, 600, 282, '#0016268d', 0)
  const warden = { ...a, face: 1.027 }
  drawPlate(c, images, pressFrame(warden, s.tick, !o.live ? 'hold' : null), 117, 374, 430)
  box(c, 222, 18, 359, 244, '#061827ed', 6, '#496575', 2)
  words(c, 244, 59, '沃德 · 本班守' + wharfs[o.watch], red, 26, 'left')
  const selected = v.blank ? '值班证 · 无票名' : tickets[v.b] + '票 → ' + want(o, v.b)
  words(c, 244, 113, selected, amber, 28, 'left')
  const message = v.block
    ? '等候配票'
    : v.proof
      ? '会拍到空舱'
      : v.risk
        ? '会拍到乘客'
        : v.spare || v.blank
          ? '沿巡查线换岗'
          : v.empty
            ? '看不见空舱'
            : '等票主，错过乘客'
  words(c, 244, 171, !o.live && s.hard ? '按上一班记录判断' : message, snow, 24, 'left')
  const alt =
    o.phase === 4
      ? '空舱底片已移交'
      : s.hard
        ? '巡查 ' + (o.wind > 0 ? '西 → 中 → 东' : '东 → 中 → 西')
        : '下班守 ' + wharfs[v.follow]
  words(c, 244, 222, alt, mint, 26, 'left')
  c.restore()
}
