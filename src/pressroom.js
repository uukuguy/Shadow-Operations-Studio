import { placement, paperWork, assignments, halves, corners } from './foundry.js'
import { clip, mix, point, names } from './field.js'
import {
  W,
  H,
  tau,
  snow,
  amber,
  mint,
  rose,
  backdrop,
  box,
  chip,
  words,
  ring,
  crew,
  extra,
  glow,
  dust,
  route,
  oval,
  stroke,
} from './cinematography.js'
import { operatives } from './cast.js'
const cream = '#f4e2bd',
  brown = '#694231',
  red = '#ad3321',
  blue = '#1b568a',
  black = '#463631'
const hue = [red, blue]
function square(c, id, inset = 0, sz = 130) {
  c.beginPath()
  c.rect((id % 3) * sz + inset, Math.floor(id / 3) * sz + inset, sz - inset * 2, sz - inset * 2)
}
function cell(c, id) {
  c.translate(((id % 3) + 0.5) * 130, (Math.floor(id / 3) + 0.5) * 130)
}
function paper(c, s, x, y, size, mode = 0) {
  const o = s.ops,
    phase = o.phase,
    p = o.plan,
    b = o.blueprint
  c.save()
  c.translate(x, y)
  c.scale(size / 390, size / 390)
  const age = s.tick - o.from
  const examining = phase === 1 || phase === 2
  const a = examining ? placement(s) : null
  // Fine ruled translucency, die marks, and corner pinholes.
  c.shadowColor = '#05101dd1'
  c.shadowOffsetX = 4
  c.shadowOffsetY = 7
  c.shadowBlur = 14
  box(c, -13, -13, 416, 416, cream, 6, brown, 2)
  c.shadowColor = 'transparent'
  const grad = c.createLinearGradient(0, 0, 390, 390)
  grad.addColorStop(0, '#fff4d4')
  grad.addColorStop(0.38, '#eddda9')
  grad.addColorStop(1, '#ffedc7')
  box(c, -4, -4, 398, 398, grad, 1, '#74532b99', 1.7)
  for (let i = 0; i < 66; i++) box(c, -6, 1 + i * 5.9, 402, 0.9, '#855e311b', 0)
  for (let i = 0; i < 9; i++) {
    square(c, i, 2)
    c.strokeStyle = '#8a715354'
    c.lineWidth = 1.7
    c.stroke()
  }
  for (let i = 0; i < 2; i++) {
    const full = o.stamped.includes(i)
    for (const id of b.target[i]) {
      c.save()
      cell(c, id)
      if (full || !examining || a.type === i) {
        box(c, -49, -49, 98, 98, full ? hue[i] + '17' : null, 4, hue[i] + (full ? '91' : 'd9'), 4)
        if (full) {
          const text = (
            i ? ['撤', '回', '附件'] : phase === 4 && !o.intact ? ['担', '保', '印'] : ['白', '狐', '印']
          )[b.target[i].indexOf(id)]
          words(c, 0, 0, text, hue[i] + 'df', text.length > 1 ? 35 : 52)
          if (phase >= 3) {
            if (i) box(c, -35, 32, 70, 7, blue, 1)
            else oval(c, 0, 34, 7, 7, red)
          }
        } else if (examining) {
          oval(c, 0, 0, 31, 31, null, hue[i], 3)
          oval(c, 0, 0, 7, 7, hue[i] + '85')
          for (let j = 0; j < 4; j++) {
            box(c, -2, -44, 4, 15, hue[i], 1)
            c.rotate(Math.PI / 2)
          }
        }
      }
      c.restore()
    }
  }
  for (const [id, title] of [
    [b.source, '姓名'],
    [b.seal, '签章'],
  ]) {
    c.save()
    cell(c, id)
    if (phase >= 3) {
      box(
        c,
        -49,
        -43,
        98,
        86,
        id === b.source ? '#bfa9776e' : '#c8462926',
        3,
        id === b.source ? '#654d30' : red,
        3,
      )
      words(c, 0, 0, title, id === b.source ? black : '#87530e', 36)
    } else {
      for (let i = 0; i < 5; i++) box(c, -35, -19 + i * 10, 66 - (i % 2) * 14, 3, '#85623144', 1)
    }
    c.restore()
  }
  c.save()
  cell(c, 4)
  if (phase === 3 || phase === 4) {
    words(c, 0, -16, '原联', brown, 31)
    words(c, 0, 20, '17:39', brown, 23)
  } else {
    c.rotate(((a?.rotation || 0) * Math.PI) / 2)
    stroke(c, [point(-20, -19), point(0, -38), point(20, -19)], brown, 5)
    stroke(c, [point(0, -38), point(0, -4)], brown, 5)
    words(c, 0, 23, '纸头', brown, 24)
  }
  c.restore()
  if (examining) {
    for (const id of a.marks) {
      c.save()
      cell(c, id)
      const ok = a.hits.includes(id)
      const printed = o.live && age >= 47
      const color = hue[a.type]
      oval(c, 0, 0, 24, 24, printed ? color : color + 'cb', cream, 3)
      if (ok) {
        if (!s.hard || printed) stroke(c, [point(-12, 0), point(-4, 10), point(13, -9)], cream, 5)
        else oval(c, 0, 0, 6, 6, cream)
      } else if (!s.hard || printed) {
        stroke(c, [point(-9, -9), point(9, 9)], cream, 4)
        stroke(c, [point(-9, 9), point(9, -9)], cream, 4)
      }
      c.restore()
    }
  }
  if (phase >= 3) {
    const { hidden } = paperWork(s)
    for (const id of hidden) {
      c.save()
      cell(c, id)
      const opaque = phase === 4 || o.live
      box(c, -58, -58, 116, 116, opaque ? '#192e3b' : '#0d314890', 6, '#f8da8e', 4)
      for (let i = 0; i < 6; i++) box(c, -42, -32 + i * 12, 84, 3, '#faf2d84d', 1)
      if (!opaque) {
        const label = id === b.seal ? '签章' : id === b.source ? '姓名' : ''
        if (label) words(c, 0, 0, label, '#fffbe8', 34)
      } else words(c, 0, 0, '封', cream, 36)
      c.restore()
    }
    if (p.fold < 2 && phase === 3) {
      stroke(
        c,
        p.fold === 0 ? [point(195, -9), point(195, 399)] : [point(-9, 195), point(399, 195)],
        '#65352cbb',
        3,
        [9, 7],
      )
    }
  }
  c.restore()
}
function pressWheel(c, x, y, r, speed, direction = 1) {
  c.save()
  c.translate(x, y)
  c.scale(0.65, 1)
  oval(c, 0, 0, r, r, '#231c1ac7', '#946235', 8)
  oval(c, 0, 0, r - 6, r - 6, null, '#c28745', 2.3)
  c.rotate(speed * direction)
  for (let i = 0; i < 9; i++) {
    c.rotate(tau / 9)
    box(c, -5, -r + 8, 10, r - 9, '#79502a', 3, '#daab65', 1.8)
  }
  oval(c, 0, 0, 16, 16, '#825533', '#f9d292', 4)
  oval(c, 13, -r + 17, 8, 8, '#ffe299')
  c.restore()
}
function cart(c, s) {
  const o = s.ops
  if (!o.order) return
  const age = s.tick - o.from
  const processing = o.live && (o.phase === 1 || o.phase === 2)
  const ease = (t) => (1 - Math.cos(Math.PI * clip(t))) / 2
  const progress = processing ? ease((age - 2) / 33) * (1 - ease((age - 63) / 32)) : 0
  const x = 793 + progress * o.transfer * 354,
    y = 478
  c.save()
  c.translate(x, y)
  oval(c, -7, 20, 72, 14, '#100f1a76')
  for (const x of [-47, 47]) oval(c, x, 12, 9, 10, '#38211c', '#a48855', 2)
  box(c, -67, -21, 134, 37, '#153544', 6, '#bc8647', 3)
  box(c, -68, -46, 136, 43, '#8c6b4b', 4, '#d7b674', 3)
  box(c, -46, -40, 92, 35, cream, 2)
  for (let i = 0; i < 5; i++) box(c, -35, -35 + i * 5, 54 + i * 4, 2, '#6c584385', 0)
  if (o.stamped.length || progress > 0.92) box(c, 14, -19, 19, 9, '#a23124', 1)
  c.restore()
}
export function inspectSheet(c, img, s, w, h) {
  c.fillStyle = '#172f3a'
  c.fillRect(0, 0, w, h)
  const sz = Math.min(w * 0.45, h * 0.88)
  paper(c, s, w * 0.5 - sz * 0.5, (h - sz) / 2, sz)
  if (s.ops.phase >= 1 && s.ops.phase < 3) {
    const a = placement(s)
    const color = a.type ? '#9dd6ff' : '#ff9777'
    words(c, w * 0.12, h * 0.33, a.type ? '蓝版' : '红版', color, h * 0.104)
    words(c, w * 0.12, h * 0.53, a.type ? '背拓' : '正印', cream, h * 0.086)
    words(c, w * 0.88, h * 0.33, corners[a.rotation], cream, h * 0.096)
    words(
      c,
      w * 0.88,
      h * 0.53,
      a.flip === 'book' ? '书脊翻' : a.flip === 'pad' ? '台历翻' : '正面',
      color,
      h * 0.078,
    )
  } else {
    words(c, w * 0.12, h * 0.45, '底联', cream, h * 0.09)
    words(c, w * 0.88, h * 0.45, '留档', mint, h * 0.09)
  }
}
export function drawFoundry(c, images, s, opts) {
  const o = s.ops,
    p = o.plan,
    phase = o.phase,
    t = s.tick,
    age = t - o.from
  backdrop(c, images[40])
  const active = phase === 0 ? p.first : phase < 3 ? o.order?.[phase - 1] : -1
  for (const [i, x, y, color] of [
    [0, 186, 322, '#ff6750'],
    [1, 1410, 322, '#68f7f0'],
  ]) {
    const w = active === i ? 0.72 + 0.21 * Math.cos(t * 0.19) : 0.07
    glow(c, x, y, 64, color, w)
    glow(c, x, y, 19, '#fff0cb', w)
  }
  if (opts.rain) dust(c, t, 210, 100, 1380, 734, 92)
  const cycle = o.strikes.filter((a) => a.type === 0).length
  const sweep = phase === 1 || phase === 2 ? clip((age - 18) / 62) : 0
  const angle = (cycle + (active === 0 && o.live ? sweep - (age >= 47 ? 1 : 0) : 0)) * tau * 1.38
  pressWheel(c, 141, 466, 95, angle)
  if (phase > 0 && phase < 3 && o.live && active === 1) {
    c.save()
    c.beginPath()
    c.rect(1274, 460, 112, 55)
    c.clip()
    for (let i = 0; i < 9; i++)
      box(c, 1282, 447 + i * 11 + ((age * 1.7) % 11), 78 + (i % 3) * 6, 1.5, '#7755385d', 0)
    c.restore()
  }
  if (o.live && o.strikes.length) {
    const press = o.strikes.at(-1),
      w = clip(1 - (t - press.tick) / 16)
    glow(c, press.type ? 1317 : 288, 464, 145, press.type ? '#63dcff' : '#ffae64', w)
  }
  if (!opts.clean && opts.intel && !phase && !o.live) {
    for (const [agent, path] of assignments(s).entries())
      route(c, [s.team[agent], ...path], operatives[agent].color)
  }
  const extras = [
    { x: 165, y: 264, face: 0.59, stride: t / 18, style: 3 },
    { x: 1410, y: 259, face: 2.7, stride: 2 + t / 17, style: 0 },
    { x: 1241, y: 829, face: 0.7, stride: t / 16, style: 1 },
  ]
  for (const a of extras) extra(c, images, a, a.style)
  cart(c, s)
  for (const a of [...s.team].sort((a, b) => a.y - b.y)) crew(c, images, s, a, opts)
  if (!opts.clean) {
    for (const [a, label] of [
      [0, '红版 · 凸印'],
      [1, '蓝版 · 背拓'],
    ]) {
      chip(c, a ? 1320 : 277, 668, label, a ? '#aee5ff' : '#ffad8e', 20, active === a, opts.label)
    }
    if (phase < 3 || (phase === 3 && o.live))
      for (const a of s.team)
        chip(
          c,
          a.x,
          a.y + 39,
          names[a.id],
          operatives[a.id].color,
          17,
          opts.selected === a.id,
          opts.label,
        )
    if (!phase && !o.live) chip(c, 793, 444, '中转台', amber, 18, false, opts.label)
    if ((phase === 1 || phase === 2) && !o.live) {
      chip(c, 793, 239, '空框固定   /   实心随纸转', amber, 18, false, opts.label)
      paper(c, s, 646, 277, 294)
    }
    if (phase === 3 && !o.live) {
      box(c, 563, 182, 460, 538, '#071b25e0', 14, '#ddb17a', 2)
      words(c, 793, 226, '公开样   /   点纸格移动遮片', amber, 22)
      paper(c, s, 598, 274, 390)
      words(c, 793, 692, '折线两侧一起遮盖', snow, 18)
    }
    if (phase === 4 && p.release === 'both') {
      box(c, 464, 117, 658, 670, '#071e2aef', 14, '#bd9a70', 2)
      words(c, 793, 162, '核验联     /     顺时针各取四格', amber, 25)
      paper(c, s, 548, 215, 489)
      const { lists } = halves(s)
      if (p.divide != null) {
        const e = o.live ? clip(age / 28) : 0
        for (const [i, ids] of lists.entries()) {
          const tag = i ? '乙' : '甲',
            dark = i ? '#6a4059' : '#03564f',
            col = i ? rose : mint
          for (const [k, id] of ids.entries()) {
            const x = 548 + 163 * ((id % 3) + 0.5),
              y = 215 + 163 * (Math.floor(id / 3) + 0.5)
            box(c, x - 76, y - 76, 152, 152, null, 9, dark, 6)
            box(c, x - 76, y - 76, 152, 152, null, 9, col, 2.2)
            box(c, x - 72, y - 72, 51, 34, dark, 3)
            words(c, x - 47, y - 55, tag + (k + 1), col, 19)
            if (o.live && e > k * 0.18) {
              const k0 = clip((e - k * 0.18) / 0.45)
              const tx = mix(x, i ? 1237 : 348, k0),
                ty = mix(y, 316 + k * 91, k0)
              box(c, tx - 60, ty - 38, 120, 76, cream, 5, dark, 4)
              const ink = o.hidden.includes(id)
                ? '封'
                : o.blueprint.seal === id
                  ? '章'
                  : o.blueprint.target[0].includes(id)
                    ? '红'
                    : '蓝'
              words(
                c,
                tx,
                ty,
                tag + (k + 1) + '  ' + ink,
                ink === '红' ? red : ink === '蓝' ? blue : brown,
                23,
              )
            }
          }
        }
      }
      words(c, 793, 750, '红版 · 圆点      蓝版 · 横线      金章不计', snow, 19)
    } else if (phase === 4) {
      box(c, 457, 243, 672, 333, '#0b1924ed', 12, '#aa8461', 2)
      paper(c, s, 493, 283, 246)
      words(c, 924, 331, '个人签保  /  17:39', amber, 24)
      words(c, 924, 404, '撤  回  附  件', cream, 39)
      words(c, 924, 466, '保管人　/　青龙', rose, 24)
      words(c, 924, 523, o.intact ? '签章可核' : '担保人已隐去', mint, 20)
    }
  }
}
