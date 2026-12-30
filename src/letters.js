import {
  act,
  axis,
  clip,
  dist,
  face,
  find,
  log,
  menuRow,
  move,
  point,
  score,
  stop,
  teamMember,
  walkTo,
} from './field.js'
import { pressCast, civilians } from './contacts.js'
import { garden, windowView } from './orangery.js'

export const groups = ['晚报', '美方', '听证']
export const partners = ['顾南桥', '林乔安', '许晴']
export const people = [pressCast[0], pressCast[2], civilians[0]]
export const paths = ['逆走一格', '停在原地', '顺走一格']
export const corner = ['北门', '花窗', '东廊', '柑树', '南栏', '西灯', '西廊', '兰房']
export const ids = [0, 1, 2]
export const ring8 = [0, 1, 2, 3, 4, 5, 6, 7]
export const round = (x) => ((x % 8) + 8) % 8
export const spot = (i) => {
  const a = Math.PI * i * 0.25
  // Foot traffic parts around the two planters. Their opaque cores are
  // between the inner and outer lanes, never on the walking surface.
  const f = round(i - 0.5) % 4
  const n = Math.min(f, 4 - f)
  const bend = n < 0.5 ? 38 * Math.cos(Math.PI * n) ** 2 : 0
  return point(793 + 610 * Math.sin(a), 508 - 282 * Math.cos(a) + Math.sign(Math.cos(a)) * bend)
}
export const stages = ['三封信', '两份委托', '最后一封', '写回原名']
const briefs = ['谁撤下了获奖照片？', '谁改了她的原话？', '许晴的署名去了哪儿？']
const forms = ['校对员', '随团翻译', '听证记录员']
const objects = ['剪下的作者栏', '两份译文', '退回的校样']
const starts = [
  [1, 4, 7, 1, -1, 1],
  [1, 3, 5, 1, -1, 1],
  [2, 4, 6, 1, -1, 1],
]
export const cards = [point(515, 465), point(793, 397), point(1071, 465)]
function create(s) {
  const o = s.ops
  const prev = o.context?.rehearsal
  const idx = (s.edition + (prev?.empty ?? 0)) % 12
  const side = prev?.full === false ? -1 : 1
  const seat = round(4 + Math.floor(idx / 3) * 2)
  const first = starts[idx % 3]
  const actors = ids.map((i) => (i + Math.floor(idx / 3)) % 3)
  const initial = actors.map((n) => round(seat + side * first[n]))
  const rate = actors.map((n) => side * first[n + 3])
  Object.assign(o, {
    seat,
    plan: { card: 0, step: 0, wait: 0, sign: null },
    at: initial,
    rate,
    archive: 0,
    notes: [],
    seals: [],
    doubts: 0,
    steps: 0,
    last: initial.map((at, i) => ({ at, turn: 0, dir: rate[i] })),
    session: null,
    duan: teamMember([spot(seat).x, spot(seat).y, Math.PI / 2], 3),
  })
  o.duan.role = 'duan'
  o.duan.behavior = 'read'
  s.team = initial.map((k, i) => {
    const p = outside(k)
    const a = teamMember([p.x, p.y, axis(p, outside(round(k + rate[i])))], i)
    a.role = ['gu', 'lin', 'xu'][i]
    a.behavior = i === 0 ? 'read' : 'idle'
    return a
  })
}
export const outside = (i) => {
  const a = Math.PI * i * 0.25
  const f = round(i - 0.5) % 4,
    n = Math.min(f, 4 - f)
  const bend = n < 0.5 ? 5 * Math.cos(Math.PI * n) ** 2 : 0
  return point(793 + 663.07 * Math.sin(a), 508 - 321.48 * Math.cos(a) - Math.sign(Math.cos(a)) * bend)
}
export const gone = (o, i) => !!(o.archive & (1 << i))
export const exitDoor = (i) => point(390 + 403 * i, 181)
const entry = (i) => (i - 1) * 0.88
const shortArc = (a, b) => {
  const d = round(b - a)
  return d <= 4 ? d : d - 8
}
export const turnCount = (o) => ids.filter((i) => gone(o, i)).length
// A courtyard has two concentric paths and eight meeting points.
// Occlusion is calculated on the plan, independently from the actor
// sprites. The window behind each planter sees only the local arc.
export const hedges = [
  [1022, 248, 38, 29],
  [565, 766, 39, 28],
]
export const shadeTrees = [
  [603, 363, 125, 79],
  [982, 385, 119, 78],
  [595, 599, 129, 92],
  [996, 604, 126, 90],
  [793, 479, 157, 146],
  ...hedges,
]
export function visible(from, to) {
  const dx = from.x - to.x,
    dy = from.y - to.y
  if (Math.hypot(dx, dy) > 678) return false
  for (const [x, y, rx, ry] of shadeTrees) {
    const vx = dx / rx,
      vy = dy / ry,
      ox = (to.x - x) / rx,
      oy = (to.y - y) / ry
    const t = clip(-(ox * vx + oy * vy) / (vx * vx + vy * vy || 1))
    if ((ox + t * vx) ** 2 + (oy + t * vy) ** 2 < 1) return false
  }
  return true
}
export const gap = (a, b) => Math.min(round(a - b), round(b - a))
export const dir = (k) => (k === 1 ? '顺时针' : '逆时针')
export function imagine(o, spec, hard) {
  const p = spec || o.plan
  const k = p.card
  const target = round(o.seat + p.step)
  const held = Boolean(p.wait)
  const walk = ids.map((i) => (gone(o, i) || (held && i === k) ? 0 : o.rate[i]))
  const next = ids.map((i) => round(o.at[i] + walk[i]))
  const flip = held ? ids.map((i) => (i === k ? -o.rate[i] : o.rate[i])) : [...o.rate]
  const meet = target === next[k]
  const noticed = []
  for (const i of ids) {
    if (i === k || gone(o, i)) continue
    const same = next[i] === target
    const near = gap(next[i], target) === 1 && visible(outside(next[i]), spot(target))
    if (same || (near && (meet || hard))) noticed.push(i)
  }
  return {
    card: k,
    target,
    step: p.step,
    held,
    walk,
    next,
    flip,
    meet,
    noticed,
    success: meet && !noticed.length,
  }
}
export function after(o, v) {
  const archive = v.success ? o.archive | (1 << v.card) : o.archive
  const seat = v.noticed.length ? o.seat : v.target
  return { at: v.next, rate: v.flip, archive, seat }
}
// Clockwise arcs around the palms. The tangent changes continuously,
// rather than cutting through the fountain along a straight chord.
function moveArc(a, outer, start, delta) {
  const at = outer ? outside : spot
  const count = Math.ceil(Math.abs(delta) * 6)
  const route = Array.from({ length: count }, (_, j) => at(start + (delta * (j + 1)) / count))
  walkTo(a, ...route)
  return route.reduce((v, p, i) => v + dist(i ? route[i - 1] : a, p), 0)
}
function begin(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 3) {
    const stops = [point(665, 810), point(794, 864), point(921, 810)]
    // On departure the correspondents continue along the outer rim to the
    // garden's south balustrade; no straight path crosses the pool.
    for (const a of s.team) {
      const id = a.id
      const before = entry(id)
      const delta = id === 1 ? 4 : id === 0 ? -2.87 : 2.87
      moveArc(a, true, before, delta)
      // Stage their arrivals along separate lanes so the far door stays legible.
      a.path.unshift(outside(before))
      if (id === 1)
        for (const p of a.path) {
          p.x = 793 + (p.x - 793) * 1.1
          p.y = 508 + (p.y - 508) * 1.09
        }
      a.path.push(stops[id])
      act(s, a, 'walk', true)
    }
    const n = shortArc(o.seat, 4)
    moveArc(o.duan, false, o.seat, n)
    o.duan.path.push(point(793, 741))
    act(s, o.duan, 'walk', true)
    o.caught = null
    return
  }
  const v = (o.session = {
    ...imagine(o, p, s.hard),
    from: s.tick,
    ready: null,
    stage: 'signal',
    evidence: false,
    old: o.seat,
  })
  const a = s.team[v.card]
  act(s, o.duan, 'lift', true)
  act(s, a, a.id === 0 ? 'glance' : 'listen', true)
  face(o.duan, axis(o.duan, a))
  log(
    s,
    '段砚',
    groups[v.card] + ' · ' + forms[v.card],
    v.held ? '我让' + partners[v.card] + '留步，下一段会折返。' : partners[v.card] + '按约定继续走。',
    2,
  )
}
function takeSteps(s, v) {
  const o = s.ops
  const movers = [...s.team, o.duan]
  v.length = movers.map((a, i) => {
    if (i < 3 && gone(o, i)) return 0
    const d = moveArc(a, i < 3, i === 3 ? o.seat : o.at[i], i === 3 ? v.step : v.walk[i])
    act(s, a, d ? 'walk' : i === 3 ? 'read' : i === 0 ? 'stand' : 'listen', true)
    return d
  })
  v.time = clip(Math.round(Math.max(...v.length) / 2.91), 54, 121)
  v.stage = 'walk'
  v.left = s.tick
}
function onPath(s, v) {
  const o = s.ops,
    targets = [...s.team, o.duan]
  let done = true
  for (const [i, a] of targets.entries()) {
    if (!v.length[i]) continue
    const speed = (v.length[i] * 30) / (v.time * 0.9)
    if (!move(s, a, speed)) {
      done = false
      continue
    }
    a.moving = false
    act(s, a, i === 3 ? 'read' : i === 0 ? 'stand' : 'idle')
  }
  if (done && s.tick - v.left >= v.time) {
    v.stage = 'gesture'
    v.ready = s.tick
  }
}
const readings = [
  '三年前，顾南桥签字撤下许晴的获奖照片。校样上另有一行小字。「窗上倒映着她家的门牌。」落款，段砚。',
  '乔安同意代读的只有撤回声明。另一版却写着「宣读全部附件」。两张译稿，都是段砚签的字。',
  '退稿单上贴着许晴的署名。折角里夹着三年前晚报的一则寻人启事。',
]
function sign(s, v) {
  const o = s.ops,
    a = s.team[v.card]
  const t = s.tick - v.ready
  face(o.duan, axis(o.duan, a))
  face(a, axis(a, o.duan))
  for (const i of v.noticed) face(s.team[i], axis(s.team[i], o.duan))
  if (t === 4) {
    act(s, o.duan, v.success ? 'give' : v.noticed.length ? 'doubt' : 'glance', true)
    if (v.meet) act(s, a, a.id === 0 ? 'lift' : 'up', true)
    for (const i of v.noticed) act(s, s.team[i], i === 0 ? 'glance' : 'listen', true)
  }
  if (t === 18 && v.noticed.length) {
    const witness = v.noticed[0]
    o.doubts++
    log(
      s,
      partners[witness],
      '你刚刚在替谁递信？',
      '段砚没递出信，退回旧站。所有联系人都已走到新站。',
      3,
    )
  }
  if (t === 26 && v.success) {
    v.evidence = true
    o.seals.push({ t: s.tick, at: v.target, k: v.card, round: o.steps + 1, held: v.held })
    find(s, 'auth' + v.card, objects[v.card], readings[v.card])
    log(
      s,
      partners[v.card],
      ['你发现了窗上的门牌？', '你明明听懂了我的话。', '照片是老顾撤的。我的稿子呢？'][v.card],
      ['是，老师。我那会儿眼神还好。', '听懂了。改一个词，够我配一副眼镜。', '是我。连同你的名字。'][
        v.card
      ],
      1,
    )
  }
  if (t === 32 && !v.meet && !v.noticed.length)
    log(s, '段砚', '先换个位置', '没碰上。' + partners[v.card] + '在' + corner[v.next[v.card]] + '。', 2)
  if (t < 46) return
  if (v.success) {
    const id = v.card
    const n = shortArc(v.target, entry(id))
    moveArc(a, true, v.target, n)
    a.path.push(exitDoor(id))
    act(s, a, 'walk', true)
    act(s, o.duan, 'fold', true)
  } else if (v.noticed.length) {
    moveArc(o.duan, false, v.target, -v.step)
    act(s, o.duan, 'walk', true)
  }
  v.stage = 'depart'
  v.release = s.tick
}
function settle(s, v) {
  const o = s.ops,
    k = v.card
  const a = v.success ? s.team[k] : o.duan
  if (v.success || v.noticed.length) {
    if (!move(s, a, v.success ? 311 : 181)) return
    a.moving = false
    act(s, a, v.success && k !== 0 ? 'idle' : 'read')
    face(a, Math.PI / 2)
  }
  const u = after(o, v)
  Object.assign(o, u)
  o.steps++
  o.notes.push({
    t: s.tick,
    from: v.old,
    to: o.seat,
    card: k,
    met: v.success,
    noticed: v.noticed,
    held: v.held,
  })
  if (o.notes.length > 12) o.notes.shift()
  for (const i of ids)
    if (!gone(o, i)) {
      if (i === k || v.noticed.includes(i) || visible(o.duan, s.team[i]))
        o.last[i] = { turn: o.steps, at: o.at[i], dir: o.rate[i] }
      act(s, s.team[i], i === 0 ? 'stand' : 'idle')
      s.team[i].moving = false
    }
  o.session = null
  act(s, o.duan, 'read', true)
  const phase = turnCount(o)
  if (phase === 3) {
    find(
      s,
      'erratum',
      '三年前 · 寻人启事',
      '「致弄丢一把黄伞的朋友。你的文章我撤了。署名可以重写，家门牌号不能重写。」段砚掏钱，连登了三天。',
    )
    stop(s, 3, '许晴把寻人启事递还给他。「我看见了。你第二次改稿，还是为我好？」')
    return
  }
  const msg = v.success
    ? partners[k] + '接过了' + objects[k] + '。'
    : v.noticed.length
      ? partners[v.noticed[0]] + '看见了，段砚退回旧站。'
      : '段砚到了' + corner[o.seat] + '。'
  if (v.success) o.plan.card = ids.find((i) => !gone(o, i))
  o.plan.step = 0
  o.plan.wait = 0
  stop(s, phase, msg + '　还剩' + (3 - phase) + '封。')
}
function tick(s) {
  const o = s.ops,
    v = o.session
  if (o.phase === 3) {
    if (o.caught == null) {
      let all = true
      for (const a of [...s.team, o.duan]) {
        if (!move(s, a, 273)) {
          all = false
          continue
        }
        a.moving = false
        const target = a === o.duan ? s.team[2] : o.duan
        face(a, axis(a, target))
        act(s, a, a.id === 0 || a === o.duan ? 'read' : 'idle')
      }
      if (all) o.caught = s.tick
      return
    }
    const age = s.tick - o.caught
    if (age === 6) act(s, o.duan, 'give', true)
    if (age === 22) act(s, s.team[2], 'up', true)
    if (age === 36)
      log(s, '段砚', '老顾只让我撤照片。', '我连稿子也撤了。那人说，想保住饭碗就听他的。', 3)
    if (age === 58) act(s, s.team[0], 'fold', true)
    if (age === 77) {
      s.exit = o.plan.sign
      s.end = 'won'
    }
    return
  }
  const t = s.tick - v.from
  if (v.stage === 'signal') {
    face(o.duan, axis(o.duan, s.team[v.card]))
    if (t === 18) takeSteps(s, v)
  } else if (v.stage === 'walk') onPath(s, v)
  else if (v.stage === 'gesture') sign(s, v)
  else settle(s, v)
}

function board(s) {
  const o = s.ops,
    p = o.plan,
    k = p.card
  if (o.phase === 3)
    return {
      title: '原稿上的名字',
      lead: o.hint,
      task: '三份委托都交出去了，谁对换版负责？',
      showEvidence: false,
      rows: [
        menuRow('sign', '提交更正', [
          ['single', '只签段砚', '段砚个人担责，顾南桥仍能以证人身份参加听证。'],
          ['joint', '师徒同签', '师徒一起递交更正，晚报将同时失去两名编辑。'],
        ]),
      ],
      cue: '两种签法同分，下一场听证的出席者会不同。',
      action: '写回原名',
    }
  const v = imagine(o, p, s.hard)
  const msg = v.noticed.length
    ? '有旁观者能看见这里。'
    : v.meet
      ? '此处能单独递信。'
      : '这一轮只换位置。'
  return {
    title: groups[k] + ' · ' + forms[k],
    lead: o.hint || '换信查看去向。与收信人同站，避开另外两人的视线。',
    task:
      '已交 ' +
      o.seals.length +
      ' / 3　走了 ' +
      o.steps +
      ' 轮　' +
      (s.hard ? '邻站也认人' : '邻站能见递信'),
    rows: [
      menuRow(
        'card',
        '出示哪一封',
        groups.map((x, i) => [
          i,
          x + (gone(o, i) ? ' ✓' : ''),
          partners[i] + ' · ' + briefs[i],
          gone(o, i),
        ]),
        { agent: k },
      ),
      menuRow(
        'wait',
        partners[k],
        [
          [0, '照常走', corner[o.at[k]] + ' → ' + corner[round(o.at[k] + o.rate[k])]],
          [1, '请留步', '停在' + corner[o.at[k]] + '，下轮' + dir(-o.rate[k]) + '走。'],
        ],
        { agent: k },
      ),
      menuRow(
        'step',
        '段砚 · ' + corner[o.seat],
        paths.map((x, i) => [i - 1, x, '去' + corner[round(o.seat + i - 1)] + '。']),
      ),
    ],
    cue: s.hard
      ? '分别查过三封信，再决定往哪走。请留步只对当前联系人生效。'
      : msg + '六轮内交完三封，没有被旁人撞见可得满分。',
    action: '执行一轮',
  }
}
export const letters = {
  key: 'letters',
  number: 10,
  name: '第三个我',
  area: '橘园会馆',
  art: 'orangery',
  time: '21:10',
  stages,
  desc: '同一个人，三封介绍信。每个人都以为他只替自己做事。',
  intro:
    '三张证件照，同一张脸。今晚，你是段砚。以三种身份单独会见三位委托人，把你替他们改过的东西一一还回去。',
  leadIn(s) {
    const c = s.ops.context?.rehearsal
    if (!c) return this.intro
    return (
      (c.full ? '墨子接过指挥耳机，第一次叫了他的真名。' : '许晴还没有答复。青龙把分轨表推到他面前。') +
      this.intro
    )
  },
  voice: [
    '段砚',
    '他们问我，到底是哪边的人。今晚我给我妈打电话，她说，你到楼下拍两下手，我就知道是你。',
  ],
  brief: '沿花园内圈走，每轮让一个人继续或停步折返。与他到达同一站、避开旁人视线，才能递出那封信。',
  traits: (s) => [
    ['切换身份', '暂停时轮流点三封信，查三个人的站位和去向。你只能叫住最后选中的那个人。'],
    [
      '第三双眼',
      s.hard
        ? '旁人在同站或相邻站看见你，换位也算暴露。两株盆栽能挡住邻站。'
        : '相邻站能看见递信。北门与花窗、南栏与西灯之间有盆栽挡视线。',
    ],
  ],
  help: [
    [
      '先看三封信',
      '段砚在内圈。晚报找顾南桥、美方找林乔安、听证席找许晴。换信只影响当轮想指挥谁，可以在暂停时反复对照，不会泄露身份。',
    ],
    [
      '先看后走',
      '外圈每人每轮走一站，箭头代表方向。只有当前选中的人能被叫住。他会停下，并在下一轮折返。段砚可以顺走、逆走或原地等。',
    ],
    [
      '单独见面',
      '行动结束时和对应的人在同一站，手里的委托书就能交换。旁人同站、相邻且能看到时会撞见你们。北门与花窗之间、南栏与西灯之间各有一株盆栽遮挡邻站。收完信的人会沿外圈离开。',
    ],
    [
      '目击会过时',
      '暗淡的人影只是最后一次看见的位置。依次换信可以核对三方当前的去向。遇到旁人，段砚退回旧站，旁人仍按原计划前进。专家难度下，相邻的旁人即使没看见递信，也可能认出你。',
    ],
    ['三方不知情', '六轮内交完三封，没有撞见。提前通读箭头，留意什么时候能让最近的两位同时往远处走。'],
  ],
  challenge: '三方不知情',
  people: () => people,
  // A rehearsal stops before a hand reaches for the letter. Reviewing
  // an actual exchange can still reveal every observer.
  previewLimit: (s) => (s.hard && s.ops.phase < 3 ? s.tick + 62 : Infinity),
  follow(s, id) {
    const o = s.ops
    if (!o.live && o.phase === 3) return o.duan
    if (o.phase === 3 || id === o.plan.card || visible(o.duan, s.team[id])) return s.team[id]
    return outside(o.last[id].at)
  },
  create,
  begin,
  tick,
  board,
  dock: true,
  draw: garden,
  close: windowView,
  showClose: (s) => s.ops.phase < 3,
  tap(s, pt, { choose, say }) {
    const o = s.ops
    if (o.phase === 3 || o.live) return false
    for (const i of ids)
      if (Math.abs(pt.x - cards[i].x) < 112 && Math.abs(pt.y - cards[i].y) < 82) {
        if (gone(o, i)) say('这封信已送到')
        else choose('card', i)
        return true
      }
    for (const j of [0, -1, 1])
      if (dist(pt, spot(round(o.seat + j))) < 75) {
        choose('step', j)
        return true
      }
    for (const i of ids) {
      if (gone(o, i)) continue
      const p = this.follow(s, i)
      if (dist(pt, point(p.x, p.y - 87)) < 68) {
        choose('card', i)
        return true
      }
    }
    return false
  },
  report(s, r) {
    const o = s.ops,
      all = o.seals.length === 3
    return score(s, r, [
      ['三封委托', all, '交还三封委托书', 155],
      ['独处', !o.doubts && all, '从未被旁观者看见', 110],
      ['旧约', o.steps <= 6 && all, '最多六轮', 90],
      ['三方不知情', o.steps <= 6 && !o.doubts && all, '六轮内，只有当事人看见', 145],
    ])
  },
  path: (s) => [groups[s.ops.seals[0].k], s.exit],
  routes: {
    label: '先交给',
    rows: { 晚报: '晚报', 美方: '美方', 听证: '听证' },
    cols: { single: '只签段砚', joint: '师徒同签' },
    hint: '第一封信先交给谁？最后一份辞呈上，谁来签字？',
  },
  imprint: (s) => ({
    joint: s.exit === 'joint',
    first: s.ops.seals[0].k,
    order: s.ops.seals.map((t) => t.k),
    quiet: !s.ops.doubts,
  }),
  panel(s) {
    const o = s.ops
    if (o.phase !== 3) return ''
    return `<div class="contactReel">${o.seals.map((f) => `<button data-seek="${f.t}"><b>${partners[f.k]}</b>第${f.round}轮↗</button>`).join('')}</div><article class="foFact"><b>段砚　/　三份委托</b><p>第一笔钱，登了那条启事。第二笔，配了这副眼镜。第三笔，稿子都没让我看，就让我签了字。</p></article>`
  },
  story(s) {
    return (
      (s.exit === 'single'
        ? '段砚一个人签了字。顾南桥把眼镜擦了很久。「小段，谁教你把主编的名字也校掉的？」'
        : '段砚在交接簿上签下真名，顾南桥把笔接了过去。「你校字，我签发。我不能也把那一行剪掉。」') +
      '\n第三张收据上，许晴认出了付款方。晚报、美方代表团和听证席订的三份简报，都出自同一家公司。「先声」。'
    )
  },
  epilogue: '先声的下一份简报已经印好了。「今夜，联合观测因设备故障终止。」海上的浮标仍在发信号。',
}
