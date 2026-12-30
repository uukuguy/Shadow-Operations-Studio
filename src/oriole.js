import {
  act,
  angle,
  axis,
  clip,
  dist,
  face,
  find,
  here,
  log,
  menuRow,
  move,
  point,
  score,
  stop,
  teamMember,
  walkTo,
} from './field.js'

// Geometry in street coordinates. The eye line crosses the rail at a
// different point when either person moves. No timetable branch knows
// which letter a player chose, and a gesture must actually be in view.
export const kiosk = { left: 252, window: 354, right: 456 }
export const markNames = { left: '左沿', window: '售报窗', right: '右沿', none: '不亮证' }
export const destinations = {
  clock: { x: 144, y: 275, name: '钟楼' },
  press: { x: 1448, y: 288, name: '报馆' },
  bridge: { x: 1337, y: 774, name: '天桥' },
  stay: { x: 817, y: 687, name: '原地' },
}
export const tramLength = 630
export const grayFiles = [
  ['细读', 19, 6, 1.06, '先看完手势，再点头回应。'],
  ['求快', 15, 4, 0.68, '会凭短促的手势改道，事后容易动摇。'],
  ['审慎', 22, 7, 1.26, '只信看清的手势，改道后很少折返。'],
  ['存疑', 17, 9, 0.84, '点头前要再想一想，愿意相信第二份证据。'],
]
export const yellowFiles = [
  ['等回音', 17, 18, 11, 1, '没看到点头会去天桥再确认。'],
  ['凭印象', 15, 17, 9, 0.68, '见到低头便可能当成回应，容易误判。'],
  ['再查证', 17, 15, 13, 1.2, '会多看一眼，必要时再打一次手势。'],
]
const streetSigns = ['蓝三角', '双竖线', '白圆环', '红方框']
const short = (s) => s.ops
function profile(s) {
  const i = s.edition
  const grey = grayFiles[i % 4],
    yellow = yellowFiles[(Math.floor(i / 4) + i) % 3]
  const step = [6.32, 5.96, 6.62, 6.16][i % 4] + (s.hard ? 0.14 : 0)
  return { grey, yellow, step }
}
export const tramAt = (s, t = s.tick) => -6 + profile(s).step * t
export const crossing = (s, x) => Math.ceil((x + 6) / profile(s).step)
export function visible(s, a, b, t = s.tick) {
  const front = tramAt(s, t)
  if ((a.y - 492) * (b.y - 492) >= 0) return true
  const x = a.x + ((b.x - a.x) * (492 - a.y)) / (b.y - a.y)
  return !(front >= x && front - tramLength <= x)
}
const around = (a, b, half) => Math.abs(angle(a.look ?? a.face, axis(a, b))) <= half
function observer(x, y, face, id) {
  return {
    ...teamMember([x, y, face], id),
    look: face,
    memory: [],
    sight: {},
    intention: null,
    trust: 0,
    observed: 0,
  }
}
function remember(s, a, k, what, because, weight) {
  a.memory.push({ k, t: s.tick, what, because, weight })
  log(s, a.id === 3 ? '灰衣人' : '黄雀', what, because, a.id === 3 ? 2 : 3)
}
const recall = (a, k) => a.memory.find((x) => x.k === k)
// Accumulation is continuous. Long-lived judgements are kept apart
// from fractions of a gesture that never reached recognition.
function see(a, name, condition, need) {
  const sample = (a.sight[name] ??= { run: 0, best: 0 })
  sample.run = condition ? sample.run + 1 : 0
  sample.best = Math.max(sample.run, sample.best)
  return sample.run === need
}
function belief(a, t, decay) {
  return a.memory.reduce((p, m) => p + m.weight * Math.pow(0.5, (t - m.t) / decay), 0)
}
export function streetView(s) {
  const { g, w } = short(s)
  const front = tramAt(s)
  return {
    front,
    open: visible(s, g, w),
    sign: !!w.signalAt && s.tick >= w.signalAt && s.tick < w.signalAt + 32,
    reply: !!g.nodAt && s.tick >= g.nodAt && s.tick < g.nodAt + 23,
  }
}
export function markersFor(s) {
  const { cover, clear, leave } = short(s)
  return [
    ...Object.entries(kiosk).map(([k, x]) => [crossing(s, x), '报亭' + markNames[k], k]),
    [cover, '电车遮住两人'],
    [leave, '第一轮判断'],
    [clear, '车尾离开'],
    [clear + 42, '第二次回望'],
    [clear + 82, '把手放在纸上'],
  ].filter(([t]) => t > s.tick && t <= [leave, clear + 82, Infinity][s.ops.phase] && s.ops.phase < 2)
}
function create(s) {
  const o = short(s)
  s.team = [
    [576, 721, -0.2],
    [1090, 350, 2.98],
    [1030, 762, -2.36],
  ].map(teamMember)
  const shift = [0, 12, -9, 6][s.edition % 4]
  const g = observer(793 + shift, 330, Math.PI / 2, 3),
    w = observer(793 + shift, 671, -Math.PI / 2, 4)
  const cover = crossing(s, g.x),
    clear = crossing(s, g.x + tramLength) + 1
  Object.assign(o, {
    g,
    w,
    cover,
    clear,
    leave: cover + 40,
    plan: {
      badge: 'window',
      fox: 'watch',
      return: 'screen',
      north: 'quiet',
      paper: null,
      tail: null,
      answer: null,
      proof: null,
    },
    sign: s.edition % 4,
    plate: (s.edition * 3 + 2) % 4,
    matched: [],
    gaze: [],
    open: true,
  })
  g.behavior = w.behavior = 'read'
}
export const firstBreak = (s) => s.ops.leave
export function prepareBadge(s, key) {
  const o = short(s)
  if (o.phase || o.badgeAt != null || !Object.hasOwn(markNames, key)) return false
  if (key !== 'none' && crossing(s, kiosk[key]) < s.tick) return false
  o.plan.badge = key
  if (o.live && o.choices?.length) o.choices.at(-1).plan.badge = key
  return true
}
function signal(s, w, delay, repeat = false) {
  w.signalAt = s.tick + delay
  if (!repeat) w.sentAt = w.signalAt
  else w.again = w.signalAt
}
function receive(s, g, second = false) {
  const { grey } = profile(s)
  remember(
    s,
    g,
    second ? 'retry' : 'read',
    second ? '看清补示' : '看清两指',
    '约定的改道信号，去钟楼。',
    1.44,
  )
  g.nodAt = s.tick + grey[2]
  if (!second) g.firstNod = g.nodAt
  else g.secondNod = g.nodAt
}
function sendBack(s, w, second = false) {
  remember(
    s,
    w,
    second ? 'late' : 'nod',
    second ? '收到补答' : '看清点头',
    '他已明白，用不着去天桥。',
    -1.96,
  )
}
function decide(s, a, again) {
  const { grey, yellow } = profile(s)
  const isGray = a.id === 3
  const previous = a.intention
  a.trust = belief(a, s.tick, isGray ? 380 * grey[3] : 350 * yellow[4])
  const change = a.trust >= (isGray ? 0.66 : 0.48)
  a.intention = isGray ? (change ? 'clock' : 'press') : change ? 'bridge' : 'stay'
  const reason = isGray
    ? recall(a, 'retry')
      ? '车尾过去后，他看见了第二次示警。'
      : recall(a, 'proof')
        ? '白狐拿出的校样让他相信报馆可以核验。'
        : recall(a, 'read')
          ? '手势完整。他把校样转去钟楼。'
          : a.sight.signal?.best
            ? '只见了半个手势，仍按原约。'
            : '没有读到示警，按原约去报馆。'
    : recall(a, 'late')
      ? '补答补上了第一次空白。'
      : recall(a, 'route')
        ? '他亲眼看见灰衣人转向西边。'
        : recall(a, 'east')
          ? '灰衣人仍往东走。先前那一下可能只是低头。'
          : recall(a, 'nod')
            ? '点头与暗号相符。'
            : recall(a, 'error')
              ? '他把低头看校样误当成了点头。'
              : recall(a, 'id')
                ? '发出了警示，没等到可信的回音。'
                : '没有认出核验人员，不必再去天桥。'
  a.reason = reason
  if (s.hard && again) {
    // Their internal decision is sealed until the player commits both
    // observers. The replay preserves the same field of information.
    const clue = isGray
      ? change
        ? '把纸夹进了外套内侧。'
        : '把纸摊回红夹。'
      : change
        ? '合上报纸，手摸到帽檐。'
        : '食指仍压着折缝。'
    a.physical = clue
    remember(s, a, 'rethink', isGray ? '整理校样' : '收拢报纸', clue, 0)
    return
  }
  remember(
    s,
    a,
    again ? 'rethink' : 'choose',
    (previous && previous !== a.intention ? '改判 · ' : again ? '维持 · ' : '初判 · ') +
      destinations[a.intention].name,
    reason,
    0,
  )
}
function turnToward(a, b, limit = 0.155) {
  face(a, axis(a, b), limit)
  a.look = a.face
}
// Compact spans keep the original sight line on the recording, including
// the intervals when a physical gesture was sent but could not be read.
function gesture(s, track, sent, inView, misread = false) {
  if (!sent) return
  const spans = (s.ops.gaze ??= [])
  const shade = misread ? 'flicker' : inView ? 'clear' : 'cut'
  const last = spans.findLast((x) => x.track === track)
  if (last && last.end + 1 === s.tick && last.shade === shade) last.end = s.tick
  else spans.push({ track, start: s.tick, end: s.tick, shade })
}
export function sightStrip(s, focus = false) {
  const o = s.ops
  if (!o.gaze?.length && !o.phase) return ''
  const from = Math.max(0, Math.min(o.cover - 67, o.gaze?.[0]?.start ?? o.cover))
  const to = Math.max(from + 1, Math.min(s.tick, o.leave))
  const pct = (t) => Math.max(0, Math.min(100, ((t - from) * 100) / (to - from + 1)))
  const captions = ['示警', '回应']
  const lines = captions
    .map((name, track) => {
      const spans = (o.gaze || []).filter((g) => g.start <= to && g.track === track)
      const pieces = spans
        .map((g) => {
          const text =
            ['被遮挡或错过', '进入视野', '低头核字'][['cut', 'clear', 'flicker'].indexOf(g.shade)] +
            ' · ' +
            ((g.end - g.start + 1) / 30).toFixed(2) +
            ' 秒'
          return `<button type="button" class="${g.shade}" data-seek="${g.start}" style="left:${pct(g.start)}%;width:${pct(g.end + 1) - pct(g.start)}%" title="${text}" aria-label="${name} · ${text}"></button>`
        })
        .join('')
      const seen = spans.filter((x) => x.shade === 'clear').reduce((r, x) => r + x.end - x.start + 1, 0)
      const total = spans.reduce((r, x) => r + x.end - x.start + 1, 0)
      return `<div>${name}<i>${pieces}<u style="left:${pct(o.cover)}%"></u>${focus ? '<em class="sightNow"></em>' : ''}</i><b>${!total ? '—' : Math.round((100 * seen) / total) + '%'}</b></div>`
    })
    .join('')
  return `<section class="sightStrip" data-in="${from}" data-out="${to}">${lines}<small>${o.gaze?.some((x) => x.shade === 'flicker') ? '金色是低头，灰色是错过' : '亮色是看见的部分，竖线是车头'} · 点色段回看</small></section>`
}
function watch(s) {
  const o = short(s),
    { g, w, plan: p, cover, leave } = o,
    t = s.tick
  const { grey, yellow } = profile(s),
    [q, f] = s.team
  const trigger = p.badge === 'none' ? Infinity : crossing(s, kiosk[p.badge])
  const open = visible(s, g, w)
  const distraction = p.fox === 'ink'
  // A held badge is also valid at a named stop where the player has
  // just armed it. The action begins on resumption, never on click.
  if (!o.badgeAt && p.badge !== 'none' && t > trigger) {
    o.badgeAt = t
    act(s, q, 'badge')
    log(s, '青龙', '亮出核验证', '车头抵达报亭' + markNames[p.badge] + '。', 1)
  }
  const badge = !!o.badgeAt && t - o.badgeAt >= 6 && t - o.badgeAt < 70
  if (o.badgeAt && t - o.badgeAt >= 70) act(s, q, 'idle')
  if (t === 13) {
    act(s, f, distraction ? 'file' : 'camera')
    act(s, s.team[2], 'tablet')
  }
  if (t === 16) act(s, w, 'lift')
  if (t === cover - 50) act(s, g, 'lift')
  if (t === cover && g.behavior === 'doubt') act(s, g, 'stand')
  if (!recall(w, 'id')) {
    if (badge || t > 26) turnToward(w, q, 0.17)
    if (
      see(w, 'badge', badge && dist(w, q) < 335 && around(w, q, 0.68) && visible(s, w, q), yellow[1])
    ) {
      remember(s, w, 'id', '认出青龙', '看清了南侧的核验证，准备示警。', 1.56)
      signal(s, w, yellow[2])
    }
  } else turnToward(w, g)
  const looking = t >= cover - 37 && t < leave
  if (distraction && t >= cover - 30 && t < cover - 3) {
    turnToward(g, f)
    if (t === cover - 27) {
      act(s, g, 'doubt')
      remember(s, g, 'ink', '回看校样', '红笔划过了改样栏，他低头找对应的一行。', 0)
    }
  } else if (looking) turnToward(g, w)
  if (looking && !g.looked) {
    g.looked = t
    log(s, '灰衣人', '抬头找人', '他在等街对面的信号。', 2)
  }
  const { sign, reply } = streetView(s)
  if (w.signalAt && t >= w.signalAt - 11 && t < w.signalAt + 44) act(s, w, 'answer')
  if (t === w.signalAt) log(s, '黄雀', '两指示警', '请改走钟楼。', 3)
  if (t === w.signalAt + 44 && w.signalAt) act(s, w, 'stand')
  const inSight = looking && open && around(g, w, 0.39)
  const backSight = open && around(w, g, 0.4)
  gesture(s, 0, sign, inSight)
  gesture(s, 1, reply, backSight)
  if (!reply && g.behavior === 'doubt' && t < cover - 6 && w.sentAt && t >= w.sentAt + 4 && backSight)
    gesture(s, 1, true, false, true)
  if (!g.nodAt && see(g, 'signal', sign && inSight, grey[1])) receive(s, g)
  if (g.nodAt && t >= g.nodAt - 3 && t < g.nodAt + 26) act(s, g, 'answer')
  if (t === g.nodAt + 26 && g.nodAt) act(s, g, 'stand')
  if (t === g.nodAt) log(s, '灰衣人', '点头回示', '他正在回应黄雀。', 2)
  if (see(w, 'response', reply && open && around(w, g, 0.4), yellow[3])) sendBack(s, w)
  if (
    see(
      w,
      'flicker',
      !!w.sentAt &&
        t >= w.sentAt + 4 &&
        open &&
        !!recall(g, 'ink') &&
        g.behavior === 'doubt' &&
        t < cover - 6 &&
        around(w, g, 0.4),
      yellow[4] < 0.9 ? 6 : 13,
    )
  ) {
    // The sender sees only movement, never the other person's reason.
    if (yellow[4] < 0.9 || s.hard) remember(s, w, 'error', '以为收到回应', '隔街只辨出一次低头。', -1.72)
    else remember(s, w, 'uncertain', '没有采信', '低头太早，像在看纸。', 0)
  }
  if (!open && o.open) {
    if (!recall(w, 'nod') && w.sentAt)
      remember(s, w, 'cut', '视线中断', '车窗反光，只看见自己的影子。', 0)
    log(s, '电车', '两侧失去视线', '已认出的信息会保留。', 1)
  }
  o.open = open
  if (t === cover + 13 && !recall(w, 'nod') && w.sentAt) act(s, w, 'doubt')
  if (t === leave) {
    decide(s, g, false)
    decide(s, w, false)
    o.first = [g.intention, w.intention]
    o.reported = !!recall(w, 'nod')
    o.counter = !!recall(w, 'error')
    o.initialRead = !!recall(g, 'read')
    o.firstEvents = o.history.length
    stop(s, 1, '车尾尚未离开。两人还会回头。')
  }
}

// Both walk on a provisional decision. A second sightline can correct a
// mistake. A moving screen blocks photons, not a named AI behaviour.
export function screenAt(s) {
  const o = s.ops,
    m = s.team[2]
  return !!o.panelAt && s.tick >= o.panelAt && s.tick < o.clear + 81
    ? { x: m.x, y: m.y, width: 300 }
    : null
}
export function streetOpen(s) {
  const { g, w } = short(s),
    screen = screenAt(s)
  if (!visible(s, g, w)) return false
  if (!screen || w.y === g.y) return true
  const x = g.x + ((w.x - g.x) * (screen.y - g.y)) / (w.y - g.y)
  if (screen.y >= Math.max(w.y, g.y) || screen.y <= Math.min(w.y, g.y)) return true
  return Math.abs(x - screen.x) > screen.width / 2
}
function departure(s) {
  const o = short(s),
    { w, g, clear, plan: p } = o,
    [q, f, m] = s.team
  const t = s.tick,
    r = t - clear,
    start = t - o.from
  if (start <= 30) {
    act(s, g, 'fold')
    act(s, w, 'fold')
  }
  if (start > 20) {
    for (const a of [w, g]) {
      move(s, a, a === w ? 62 : 69)
      if (a.moving) act(s, a, 'walk')
    }
  }
  if (move(s, m, 226) && p.return === 'screen' && !o.panelAt) {
    act(s, m, 'case')
    o.panelAt = t + 11
  }
  if (t === o.panelAt) log(s, '墨子', '展板打开', '报社的巡展板暂时隔开两侧。', 1)
  if (p.north === 'verify' && move(s, f, 178)) act(s, f, 'file')
  if (p.return === 'assure' && move(s, q, 144)) act(s, q, 'badge')
  if (r === -9) {
    act(s, g, 'glance')
    act(s, w, 'glance')
  }
  if (r >= -9 && r < 82) {
    turnToward(w, g, 0.2)
    turnToward(g, f.behavior === 'file' && p.north === 'verify' ? f : w, 0.22)
  }
  const open = streetOpen(s)
  if (open && !o.open) log(s, '街景', '车尾离开', '再次看得见对面。', 1)
  o.open = open
  if (r === 0 && screenAt(s)) log(s, '街景', '车尾离开', '展板恰好挡在两人之间。', 1)
  if (r >= 0 && r < 78) {
    if (
      !recall(g, 'proof') &&
      see(
        g,
        'copy',
        p.north === 'verify' && f.behavior === 'file' && dist(f, g) < 208 && around(g, f, 0.52),
        s.hard ? 20 : 16,
      )
    ) {
      remember(s, g, 'proof', '读到核验章', '报馆会对照双方的原件。', -1.28)
      act(s, g, 'doubt')
    }
    if (
      w.sentAt &&
      !o.reported &&
      !o.counter &&
      !w.again &&
      ((p.return === 'assure' && q.behavior === 'badge') || profile(s).yellow[4] > 1)
    ) {
      if (see(w, 'verify', open && around(w, g, 0.43), 7)) {
        remember(s, w, 'repeat', '决定补示', '没有等到回音，再打一次手势。', 0.21)
        signal(s, w, 12, true)
        act(s, w, 'answer', true)
      }
    }
    const { sign, reply } = streetView(s)
    if (t === w.again) log(s, '黄雀', '再次示警', '核对是否仍按约定改道。', 3)
    if (
      w.again &&
      !g.secondNod &&
      see(g, 'again', sign && open && around(g, w, 0.45), profile(s).grey[1])
    )
      receive(s, g, true)
    if (g.secondNod && t === g.secondNod - 3) act(s, g, 'answer', true)
    if (see(w, 'twice', reply && open && around(w, g, 0.44), profile(s).yellow[3])) sendBack(s, w, true)
    if (t === w.again + 44) act(s, w, 'stand')
    if (t === g.secondNod + 26) act(s, g, 'stand')
    // Direction comes from the observed displacement, not g.intention.
    if (
      !w.again &&
      w.sentAt &&
      see(w, 'course', open && Math.abs(g.x - o.origin) > 35 && around(w, g, 0.3), s.hard ? 11 : 17)
    ) {
      if (g.x < o.origin)
        remember(s, w, 'route', '看见他往西走', '即使没有看见点头，去向也能佐证。', -1.45)
      else remember(s, w, 'east', '发现他仍往东', '他可能没有明白，应当复查。', 1.62)
    }
  }
  if (r === 82) {
    decide(s, g, true)
    decide(s, w, true)
    o.split =
      o.initialRead && !o.reported && !o.counter && w.intention === 'bridge' && g.intention === 'clock'
    o.changed = o.first[0] !== g.intention || o.first[1] !== w.intention
    o.pair = g.intention + '-' + w.intention
    act(s, g, g.intention === 'clock' ? 'fold' : 'give', true)
    act(s, w, w.intention === 'bridge' ? 'doubt' : 'fold', true)
    o.secondEvents = o.history.length
  }
  if (r === (o.earlyRoll ? 82 : 100)) {
    stop(s, 2, '两人已经选路。查到盖章校样和存根，核对是谁先签了字。')
  }
}
function begin(s) {
  const o = short(s),
    { phase, plan: p, g, w } = o,
    [q, f, m] = s.team
  if (phase === 1) {
    o.origin = g.x
    walkTo(g, point(g.x + (g.intention === 'clock' ? -73 : 73), g.y))
    if (w.intention === 'bridge') walkTo(w, point(w.x + 62, 692))
    if (p.return === 'screen') walkTo(m, point(810, 589))
    if (p.return === 'assure') walkTo(q, point(679, 732))
    if (p.north === 'verify') walkTo(f, point(803, 246))
    else act(s, f, 'camera')
  } else if (phase === 2) {
    // North walkway around the newsstand. Arrival is tested against
    // physical positions. The plate can still be recovered by request.
    const sendNorth = (a, k, y) => {
      if (k === 'clock') walkTo(a, point(512, 251), point(201, 251), point(146, y))
      else walkTo(a, point(1190, 322), point(1448, y))
    }
    sendNorth(g, g.intention, 287)
    sendNorth(f, p.paper, 351)
    walkTo(w, destinations[w.intention])
    walkTo(m, p.tail === 'bridge' ? point(1250, 732) : point(872, 612))
    walkTo(q, point(408, 760))
    if (s.hard)
      for (const a of [g, w])
        log(
          s,
          a === g ? '灰衣人' : '黄雀',
          '走向' + destinations[a.intention].name,
          a.reason,
          a === g ? 2 : 3,
        )
    o.landing = {}
    o.pathStarted = s.tick
    log(
      s,
      '青龙',
      '分头取证',
      '白狐去' + destinations[p.paper].name + '，墨子去' + destinations[p.tail].name + '。',
      1,
    )
  } else if (phase === 3) {
    const reply = answerKey(s)
    if (p.answer !== reply || p.proof !== o.plate) {
      s.errors++
      o.choices.pop()
      o.miss =
        p.answer !== reply
          ? '重新比对抬手和点头，中间有没有被遮住。'
          : '辨认两份纸上同时出现的骑缝记号。'
      stop(s, 3, '退回复核 · ' + o.miss)
    } else {
      act(s, q, 'sign')
      log(s, '青龙', '送交原件', '编辑部暂停错版，双方核验原文。', 1)
    }
  }
}
function follow(s) {
  const o = short(s),
    { g, w, plan: p, landing } = o,
    [q, f, m] = s.team
  const veteran = s.hard ? 1.1 : 1
  for (const [a, speed, job] of [
    [g, 108 * veteran, 'give'],
    [w, 102 * veteran, 'give'],
    [f, 191, 'camera'],
    [m, 147, 'tablet'],
    [q, 141, 'radio'],
  ]) {
    const arrived = move(s, a, speed)
    if (!arrived) {
      act(s, a, 'walk')
      continue
    }
    if (!landing[a.id]) {
      landing[a.id] = s.tick
      act(s, a, job)
    }
    if (a === g || a === w) face(a, a === g ? -Math.PI / 2 : 2.05)
    if (a === f || a === m) face(a, axis(a, a === f ? g : w))
  }
  for (const [subject, witness, k, limit] of [
    [g, f, 'copy', 132],
    [w, m, 'stub', 148],
  ]) {
    if (
      landing[subject.id] &&
      s.tick >= landing[subject.id] + (k === 'stub' && w.intention === 'stay' ? 56 : 22) &&
      !o.matched.includes(k)
    ) {
      o.matched.push(k)
      if (dist(subject, witness) < limit && !witness.path.length) {
        if (k === 'copy') {
          o.gShot = true
          find(
            s,
            k,
            '校样正面',
            '灰衣人的校样盖有「' +
              streetSigns[o.plate] +
              '」和「' +
              streetSigns[(o.plate + 1) % 4] +
              '」，落版 17:40。',
          )
        } else {
          o.wShot = true
          find(
            s,
            k,
            '黄雀的存根',
            '报纸折缝里露出「' +
              streetSigns[(o.plate + 3) % 4] +
              '」和「' +
              streetSigns[o.plate] +
              '」。签收栏早了一分钟。',
          )
        }
      }
    }
  }
  if (o.matched.length === 2 && landing[0] && s.tick >= Math.max(landing[3], landing[4]) + 46) {
    // The voluntary newspaper ledger is a slower alternative with one
    // fewer independent witness, and never erases what was actually seen.
    const delay = Number(!o.gShot) + Number(!o.wShot)
    if (delay && !o.waitForDesk) {
      o.waitForDesk = s.tick + delay * 45
      log(s, '青龙', '向编辑部调卷', '请值班员复读未拍到的存根，现场见证不计。', 1)
    }
    if (o.waitForDesk && s.tick < o.waitForDesk) return
    if (!o.gShot)
      find(
        s,
        'copy',
        '编辑部校样',
        '正面两个印记为「' +
          streetSigns[o.plate] +
          '」「' +
          streetSigns[(o.plate + 1) % 4] +
          '」，落版 17:40。',
      )
    if (!o.wShot)
      find(
        s,
        'stub',
        '编辑部存根',
        '折缝两个印记为「' +
          streetSigns[(o.plate + 3) % 4] +
          '」「' +
          streetSigns[o.plate] +
          '」。签收栏写着 17:39。',
      )
    find(s, 'early', '提前的签名', '电车街的钟是 17:40。存根已经签了「白狐 · 17:39」。')
    stop(s, 3, '只核对第一轮。再用两张纸上共有的印记拼合存根。')
  }
}
function answerKey(s) {
  const o = short(s)
  return o.initialRead
    ? o.reported
      ? 'both'
      : 'one'
    : o.counter
      ? 'false'
      : o.w.sentAt
        ? 'miss'
        : 'none'
}
const answers = {
  both: '示警、回应都看清',
  one: '只看清示警',
  false: '错把低头当点头',
  miss: '示警没有看清',
  none: '没有示警',
}
function tick(s) {
  const o = short(s)
  if (o.phase === 0) watch(s)
  else if (o.phase === 1) departure(s)
  else if (o.phase === 2) follow(s)
  else if (s.tick - o.from >= 38) {
    s.end = 'won'
    s.exit = o.w.intention
    find(s, 'fox', '白狐的答复', '「字是我签的。请把这一页翻过来。」背面留着镜像的半行铅字。')
  }
}

const phases = ['报亭前的暗号', '视线将重新接通', '分头取证', '拼合存根']
function board(s) {
  const o = short(s),
    { g, w, plan: p, phase } = o
  const title = phases[phase]
  const { yellow } = profile(s)
  const hint = o.hint
  if (!phase)
    return {
      title,
      lead: '让灰衣人看懂警示，想办法挡住他的回应。',
      task: '青龙亮证 · 车头抵达',
      rows: [
        menuRow(
          'badge',
          '青龙',
          [
            ['left', '左沿', '及早亮证，留给回应的时间充足。'],
            ['window', '售报窗', '黄雀示警后，电车很快就会遮住视线。'],
            ['right', '右沿', '亮证较晚，手势可能被车身截断。'],
            ['none', '隐蔽', '不亮证，观察两人原先的约定。'],
          ],
          { agent: 0 },
        ),
        menuRow(
          'fox',
          '白狐',
          [
            ['watch', '举镜旁观', '保持距离，让灰衣人专心看对街。'],
            ['ink', '翻红笔稿', '让他低头核字。对街可能误会。'],
          ],
          { agent: 1 },
        ),
      ],
      cue:
        p.fox === 'ink'
          ? '红笔会让灰衣人分心，黄雀能分清他为什么低头吗？'
          : markNames[p.badge] + ' · ' + yellow[5],
      action: '执行预令',
    }
  if (phase === 1)
    return {
      title,
      lead: hint,
      task: '车尾过后',
      rows: [
        menuRow(
          'return',
          '墨子 / 青龙',
          [
            ['screen', '展开巡展板', '墨子遮住复望，尽量维持原判。'],
            ['pass', '让开视线', '黄雀可以从对方离开的方向补全判断。'],
            ['assure', '再次亮证', '看不到点头时，黄雀会尝试补示。'],
          ],
          { agent: 2 },
        ),
        menuRow(
          'north',
          '白狐',
          [
            ['quiet', '留在原处', '让灰衣人自行判断。'],
            ['verify', '出示校验章', '让灰衣人知道报馆能核验，可能折返。'],
          ],
          { agent: 1 },
        ),
      ],
      cue:
        '初判　灰衣人 → ' +
        destinations[g.intention].name +
        '　黄雀 → ' +
        destinations[w.intention].name,
      action: '观察复望',
    }
  if (phase === 2)
    return {
      title,
      lead: hint,
      task: '选观察点 · 每人一处',
      rows: [
        menuRow(
          'paper',
          '白狐',
          [
            ['clock', '钟楼', '拍摄转交钟楼的校样。'],
            ['press', '报馆', '拍摄递到报馆的校样。'],
          ],
          { agent: 1 },
        ),
        menuRow(
          'tail',
          '墨子',
          [
            ['stay', '原地', '记下原地折报时露出的存根。'],
            ['bridge', '天桥', '守候天桥核对处的存根。'],
          ],
          { agent: 2 },
        ),
      ],
      cue: s.hard
        ? '夹起校样的人要离开报馆，摸帽檐的人准备上桥。对照两人的动作。'
        : '看清回望后再选。错过的物证可以请编辑部协助调卷。',
      action: '分头出发',
    }
  return {
    title,
    lead: hint,
    task: '首次对视时，传到了哪一步？',
    rows: [
      menuRow(
        'answer',
        '先后',
        Object.entries(answers)
          .filter(
            ([k]) =>
              s.hard ||
              ['both', 'one', 'miss', o.plan.fox === 'ink' && o.w.sentAt ? 'false' : 'none'].includes(k),
          )
          .map(([v, t]) => [v, t]),
      ),
      menuRow(
        'proof',
        '共有印记',
        streetSigns.map((t, i) => [i, t]),
      ),
    ],
    cue: o.miss || '随时打开「回看」核对动作。复望和补答不算第一轮。',
    action: '拼合签收联',
  }
}
function report(s, rewinds) {
  const o = s.ops
  return score(s, rewinds, [
    ['校样在场', !!o.gShot, '白狐拍到正面', 110],
    ['原始存根', !!o.wShot, '墨子记下折缝', 110],
    ['隔街错认', !!o.split, '见警示、漏回应，分赴钟楼与天桥', 180],
    ['一字不差', !s.errors, '一次核验通过', 60],
    ['一气呵成', !rewinds, '零回溯', 40],
  ])
}
export const oriole = {
  key: 'oriole',
  number: 5,
  name: '黄雀在后',
  time: '17:40',
  area: '海港市电车街',
  art: 'boulevard',
  desc: '电车从他们之间驶过。一个看见了警示，一个没等到点头。',
  intro:
    '联合声明刚刚更正，晚报又收到一份旧稿。北边的灰衣人捧着校样，南边的黄雀在看报。两人约好，见两指就从报馆改去钟楼，点头作答。',
  brief:
    '亮证让黄雀示警。若他没看清回应，就会离开原地，去天桥复核。让两人分赴钟楼和天桥，取到校样与存根。',
  leadIn(s) {
    return s.ops.context?.summit?.margin
      ? '上午拼过的两道纸边，把你带到了七路车站。灰衣人捧着校样，黄雀读报。两人约好，见两指就从报馆改去钟楼，点头作答。'
      : this.intro
  },
  imprint(s) {
    const o = s.ops
    return {
      badge: o.plan.badge,
      fox: o.plan.fox,
      seen: o.initialRead,
      nod: o.reported,
      counter: o.counter,
      again: !!o.w.again,
      first: o.first,
      pair: o.pair,
      stamp: o.plate,
      split: o.split,
    }
  },
  voice: ['白狐', '他看报时从不翻页。以前，他教我用报纸遮住相机。'],
  challenge: '隔街错认',
  panel(s) {
    if (s.ops.phase === 1 && !s.ops.live) return sightStrip(s)
    if (s.hard && s.ops.phase === 2 && !s.ops.live)
      return `<div class="foDocs"><article class="foFact"><b>灰衣人</b><p>${s.ops.g.physical || '正要动身。'}</p></article><article class="foFact"><b>黄雀</b><p>${s.ops.w.physical || '正要动身。'}</p></article></div>`
    return ''
  },
  playback: (s) => sightStrip(s, true),
  restoreTape(state, source) {
    // The first release cut at the instant of deciding, before the
    // hand movement was extended. Honor that cue in a saved roll.
    if (source.ops.choices[2]?.t === source.ops.clear + 82) state.ops.earlyRoll = true
  },
  stages: phases,
  create,
  begin,
  tick,
  board,
  report,
  help: [
    [
      '手势与回音',
      '青龙持证后，黄雀先认人，再向灰衣人竖起两指。灰衣人只有抬头并持续看清才会改道。他点头后，黄雀还得亲眼看见回应。',
    ],
    [
      '用地标下令',
      '车头对准左沿、售报窗或右沿时自动亮证。第一次可试售报窗与举镜旁观。也能在推进菜单指定地标暂停，再换后面的预令。',
    ],
    [
      '复望有代价',
      '回看里点亮色或灰色条，分清对方究竟看清了几成。展板挡住第二次观察。让开时，黄雀能从去向补证。补示要双方对视。白狐出示校验章可能让灰衣人折返。',
    ],
    [
      '两名观察员',
      '白狐去北侧拍校样，墨子去南侧记存根。错过可请编辑部调卷。最后只答第一轮传递和两张纸共同的印记。',
    ],
    [
      '特别挑战',
      '只让灰衣人读懂手势，不让黄雀看到点头。稳住他们的判断，跟到钟楼和天桥。各档案的反应习惯不同。',
    ],
  ],
  traits(s) {
    const { grey, yellow } = profile(s)
    return [
      ['灰衣人 · ' + grey[0], grey[4]],
      ['黄雀 · ' + yellow[0], yellow[5]],
    ]
  },
  routes: {
    rows: { clock: '钟楼', press: '报馆' },
    cols: { stay: '原地', bridge: '天桥' },
    hint: '改变第一次亮证的位置，再决定车尾过去后是否给对方一眼确认的机会。',
  },
  path: (s) => [s.ops.g.intention, s.ops.w.intention],
  story(s) {
    return (
      (s.ops.split
        ? '天桥的存根和钟楼的校样拼在一起。'
        : s.ops.changed
          ? '车尾过后，有人改了主意。'
          : '编辑部比对了两处的记录。') +
      '错版撤下了。校样在 17:40 才露面，存根却写着「白狐　17:39」。青龙把纸推给她。\n「是我的字。」白狐说，「翻过来。」'
    )
  },
  epilogue: '签名背后压着半行反字，指向一家已经停机的印刷厂。',
}
