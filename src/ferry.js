import {
  act,
  axis,
  between,
  clip,
  dist,
  face,
  find,
  log,
  menuRow,
  mix,
  move,
  point,
  score,
  stop,
  teamMember,
  walkTo,
} from './field.js'
import { operatives } from './cast.js'
import { pressCast, civilians } from './contacts.js'
import { drawChannel, observation } from './channel.js'

// One sailing is one decision. The press can read a carbon ticket but
// not the passenger's identity. Only the *next* berth changes as a
// result. In particular Ward never reacts to an uncommitted order.
export const party = [operatives[0], civilians[0], pressCast[2]]
export const who = ['青龙', '许晴', '乔安', '空船']
export const tickets = ['青龙', '许晴', '乔安', '无票']
export const wharfs = ['西灯房', '剧院', '东钟楼']
export const quay = [198, 793, 1385]
const ids = [0, 1, 2]
const phaseNames = ['离岸', '调度', '错开视线', '最后一班', '第三联']
const mission = ['带担保书去', '送原声带去', '带撤回单去']
export const south = (i) => point(quay[i], 841)
export const north = (i) => point(quay[i] + (i === 2 ? -99 : 99), 177)
export const post = (i) => point(quay[i] + (i === 2 ? 80 : -80), 180)
export const cross = (i) => point(quay[i], 592)
export const dock = (i) => point(quay[i], 380)
const next = (o, w) => (w + o.wind + 3) % 3
function create(s) {
  const o = s.ops
  const row = o.context?.aperture?.sequence?.[0] ?? 0
  const lane = (s.edition + row) % 3
  const wind = (Math.floor(s.edition / 3) + (o.context?.aperture?.author === false ? 1 : 0)) % 2 ? -1 : 1
  const shifts = [1, 2, 1, 2][Math.floor(s.edition / 3)]
  const targets = ids.map((i) => (i + shifts) % 3)
  const first = ids.find((i) => targets[i] !== lane)
  Object.assign(o, {
    targets,
    wind,
    watch: lane,
    plan: { rider: first, ticket: targets.indexOf(lane), promise: null },
    ward: teamMember([post(lane).x, post(lane).y, Math.PI / 2], 3),
    aboard: [],
    sent: [],
    logbook: [],
    roll: 0,
    drift: 0,
    misdirect: null,
    rejection: 0,
    blank: 0,
    forecast: null,
  })
  o.ward.role = 'ward'
  s.team = ids.map((i) => teamMember([south(i).x, south(i).y, -Math.PI / 2], i))
  s.team[1].role = 'xu'
  s.team[2].role = 'lin'
}
export const want = (o, i) => wharfs[o.targets[i]]
export function projectDeparture(s, p = s.ops.plan) {
  const o = s.ops,
    { rider: a, ticket: b } = p
  const empty = a === 3,
    blank = b === 3
  const start = empty ? (blank ? o.watch : b) : a,
    end = empty ? (blank ? o.watch : o.targets[b]) : o.targets[a]
  const seen = end === o.watch
  const proof = empty && !blank && seen
  const follow =
    blank || proof
      ? next(o, o.watch)
      : s.hard
        ? o.watch + Math.sign(o.targets[b] - o.watch)
        : o.targets[b]
  const risk = !empty && seen
  const spare = blank && empty
  const block =
    a === b && !empty
      ? '本人不能代递自己的证词。换一联，或用值班证。'
      : !empty && !blank && o.sent.length === 2 && !o.misdirect
        ? '还差空船的照片。留最后一联单独托运。'
        : ''
  return { a, b, start, end, empty, blank, seen, proof, risk, spare, follow, block }
}
export const location = (o, i) => {
  if (o.aboard.includes(i)) return north(o.targets[i])
  return south(i)
}
function begin(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 4) {
    for (const a of s.team) {
      walkTo(a, point(793 + (a.id - 1) * 97, 172))
      act(s, a, 'walk')
    }
    walkTo(o.ward, point(1269, 148))
    o.arrive = null
    return
  }
  const v = (o.run = { ...projectDeparture(s), watch: o.watch, t0: s.tick, stage: 'boarding' })
  v.delay = Math.round(64 + dist(cross(v.start), dock(v.end)) * 0.036)
  v.boat = cross(v.start)
  v.boat.face = -Math.PI / 2
  v.trail = []
  const a = s.team[v.a]
  if (a) {
    walkTo(a, point(quay[v.start], 689))
    act(s, a, 'walk')
  }
  act(s, o.ward, 'up', true)
  log(
    s,
    '南岸调度',
    v.spare ? '例行空驶' : who[v.a] + ' → ' + wharfs[v.end],
    v.blank ? '值班航次，不公开姓名。' : tickets[v.b] + '的票已在码头公示。',
    2,
  )
}
const openingLine = [
  ['青龙', '有人在等许晴指认白狐。你能让他们等到天亮。'],
  ['许晴', '用不着。我不想再从早报上知道自己说了什么。'],
  ['林乔安', '我跟你一样。美方的简报上说我自愿离席，我连椅子都没见过。'],
  ['许晴', '那把椅子一直空着。椅背上别着一只麦克风。'],
]
function finish(s, v) {
  const o = s.ops
  const changed = v.follow !== o.watch
  if (v.proof && !o.misdirect) {
    o.misdirect = { t: v.land + 10, name: v.b, number: o.logbook.length + 1, pier: v.end }
    find(
      s,
      'empty',
      '空船上的人',
      '沃德拍下空舱。可他手里的通稿已写着「' +
        tickets[v.b] +
        '在' +
        wharfs[v.end] +
        '登岸，签收全部附件」。',
    )
    log(s, '沃德', '这稿子昨天就排好了', '他放下相机，把自己的那联压在检票钳下。', 1)
  }
  if (!v.empty) o.aboard.push(v.a)
  if (!v.blank) o.sent.push(v.b)
  if (v.blank) o.blank++
  if (v.spare) o.drift++
  o.logbook.push({
    t: s.tick,
    a: v.a,
    b: v.b,
    from: v.start,
    to: v.end,
    watch: o.watch,
    follow: v.follow,
    proof: v.proof,
  })
  o.watch = v.follow
  const part = openingLine[Math.min(o.roll++, 3)]
  if (!v.proof && o.roll <= 4) log(s, part[0], part[1], '', 1)
  const last = v.proof ? '沃德拍到空座。' : v.empty ? '客舱无人，空船靠岸。' : who[v.a] + '已上岸。'
  log(
    s,
    '北岸相机',
    changed ? '转向' + wharfs[o.watch] : '仍在' + wharfs[o.watch],
    v.proof
      ? '他把票根送回，去下一个码头。'
      : v.blank
        ? '没见票名，沿巡查线换岗。'
        : '他看见的是' + tickets[v.b] + '的票。',
    3,
  )
  o.run = null
  if (o.aboard.length === 3 && o.sent.length === 3 && o.misdirect) {
    find(
      s,
      'silence',
      '席位 03',
      '乔安把那张空白票签上了自己的名字。背面还有一句小字。「证人到场前，原声不得代为宣读。」',
    )
    stop(s, 4, '三人都到了。许晴摊开检票钳下的票联，那上面有她的笔迹。')
    return
  }
  const left = ids.filter((i) => !o.aboard.includes(i))
  const unsent = ids.filter((i) => !o.sent.includes(i))
  // Select the next waiting person, never spend an unchosen ticket.
  o.plan.rider = left[0] ?? 3
  o.plan.ticket = unsent.find((i) => i !== o.plan.rider) ?? 3
  stop(
    s,
    Math.min(3, o.logbook.length),
    last + '相机' + (changed ? '转向' : '仍在') + wharfs[o.watch] + '。',
  )
}
function finale(s) {
  const o = s.ops
  if (o.arrive == null) {
    let ready = true
    for (const a of [...s.team, o.ward]) {
      if (!move(s, a, 201)) {
        ready = false
        continue
      }
      a.moving = false
      act(s, a, 'idle')
      face(a, axis(a, a.id === 1 ? s.team[2] : s.team[1]))
    }
    if (ready) o.arrive = s.tick
    return
  }
  const age = s.tick - o.arrive
  if (age === 4) {
    act(s, s.team[2], 'motion', true)
    act(s, s.team[1], 'up', true)
    log(s, '许晴', '我的名字是自己填的。', '白狐申请撤下住址。我补了自己，留了一个能被问责的人。', 1)
  }
  if (age === 22) {
    act(s, s.team[0], 'file', true)
    log(s, '林乔安', '你要亲口告诉她吗？', '许晴把伞柄上那根旧蓝线绕回了原位。', 1)
  }
  if (age === 59) {
    s.exit = o.plan.promise
    find(
      s,
      'seat',
      '第三张票的用途',
      s.exit === 'live' ? '本人发言，席位不再保密。' : '原件当庭核验，不公开个人的声音。',
    )
    s.end = 'won'
  }
}
function boardwalk(s, v, t, a, w) {
  const o = s.ops
  if (a) {
    const ready = move(s, a, 158)
    if (ready) {
      a.moving = false
      face(a, -Math.PI / 2)
      act(s, a, a.id === 0 ? 'badge' : a.id === 1 ? 'up' : 'listen')
    }
  }
  if (t === 19) act(s, w, 'hold', true)
  if (t < 50 || a?.path.length) return
  if (v.risk || (v.empty && !v.blank && !v.proof)) {
    const memo = v.risk
      ? '相机正对下船口。船长请乘客留在南岸。'
      : '空座必须让沃德亲眼看见。票联留在南岸。'
    if (a) {
      walkTo(a, south(a.id))
      act(s, a, 'walk')
    }
    act(s, w, 'down', true)
    v.stage = 'return'
    v.memo = memo
    log(s, '船长', '不开船', memo, 3)
    return
  }
  if (a) {
    a.moving = false
    a.seated = true
  }
  v.stage = 'sail'
  v.at = s.tick
  if (v.proof) log(s, '沃德', '别换位置', '票是' + tickets[v.b] + '的。我就在这儿等。', 3)
}
function passage(s, v, a, w) {
  const t = s.tick - v.at
  const u = clip(t / v.delay)
  // Two cubic control points keep the vessel normal to both docks.
  const p = cross(v.start),
    q = dock(v.end)
  const x = mix(p.x, q.x, u * u * (3 - 2 * u)),
    y = mix(p.y, q.y, u)
  const b = v.boat
  b.face = Math.atan2((q.y - p.y) / 0.6, 6 * (q.x - p.x) * u * (1 - u))
  Object.assign(b, { x, y })
  v.trail.unshift(point(x, y))
  if (v.trail.length > 23) v.trail.pop()
  if (a) Object.assign(a, { x, y: y + 9, face: b.face })
  face(w, axis(w, dock(v.watch)))
  if (t !== v.delay) return
  v.stage = 'ashore'
  v.land = s.tick
  if (a) {
    a.seated = false
    Object.assign(a, { x: quay[v.end], y: 292 })
    walkTo(a, point(a.x, 177), north(v.end))
    act(s, a, 'walk')
  }
  if (v.proof) act(s, w, 'motion', true)
  log(s, '船长', wharfs[v.end] + ' · 靠岸', a ? who[v.a] + '从船舱走了出来。' : '舱里没有人。', 1)
}
function ashore(s, v, a, w) {
  const t = s.tick - v.land
  let ready = !a || move(s, a, 161)
  if (ready && a) {
    a.moving = false
    face(a, Math.PI / 2)
    act(s, a, a.id === 0 ? 'radio' : a.id === 1 ? 'up' : 'listen')
  }
  if (t === (v.proof ? 21 : 3)) {
    act(s, w, 'down', true)
    const nextStop = post(v.follow)
    if (v.watch !== v.follow) walkTo(w, point(w.x, 137), point(nextStop.x, 137), nextStop)
  }
  if (t < (v.proof ? 38 : 19)) return
  if (!move(s, w, Math.min(320, Math.max(192, dist(post(v.watch), post(v.follow)) / 2.6)))) ready = false
  else {
    w.moving = false
    act(s, w, 'idle')
    face(w, Math.PI / 2)
  }
  if (ready && t >= 42) finish(s, v)
}
function tick(s) {
  const o = s.ops
  if (o.phase === 4) return finale(s)
  const v = o.run,
    w = o.ward,
    t = s.tick - o.from,
    a = s.team[v.a]
  if (v.stage === 'boarding') return boardwalk(s, v, t, a, w)
  if (v.stage === 'return') {
    if (a && !move(s, a, 156)) return
    if (t < 74) return
    if (a) {
      a.moving = false
      act(s, a, 'idle')
      a.face = -Math.PI / 2
    }
    act(s, w, 'idle')
    s.errors++
    o.rejection++
    o.run = null
    stop(s, o.phase, v.memo)
    return
  }
  if (v.stage === 'sail') return passage(s, v, a, w)
  ashore(s, v, a, w)
}

function board(s) {
  const o = s.ops
  if (o.phase === 4)
    return {
      title: phaseNames[4],
      lead: o.hint,
      task: '给许晴留一把椅子',
      showEvidence: false,
      rows: [
        menuRow(
          'promise',
          '许晴亲自选择',
          [
            ['live', '本人出席', '让公众听见她的声音，她将失去驻场采访资格。'],
            ['reel', '只送原声', '私下核对原件，她可以继续调查。'],
          ],
          { agent: 1 },
        ),
      ],
      cue: '两种选择都尊重志愿者的要求。发言的代价由许晴自己决定。',
      action: '去剧院',
    }
  const v = projectDeparture(s)
  const nav = s.hard ? '隔岸只能移一站。' : ''
  const label = v.proof
    ? '空舱正对相机，可以取证。'
    : v.risk
      ? '乘客会被拍到。'
      : v.empty && !v.blank
        ? '空船要送到相机面前。'
        : v.spare
          ? '换岗一次，计入航次。'
          : who[v.a] + '可安全上岸。'
  const task =
    '人 ' +
    o.aboard.length +
    '/3　票 ' +
    o.sent.length +
    '/3　' +
    (o.misdirect ? '空舱 ✓' : '还缺空舱照')
  return {
    title: '第' + (o.logbook.length + 1) + '班 · ' + wharfs[v.end],
    lead: o.hint || '船去乘客的站，空船去票上的站。相机在' + wharfs[o.watch] + '。',
    task,
    rows: [
      menuRow(
        'rider',
        '上船人',
        who.map((x, i) => [
          i,
          x,
          i === 3 ? '去票主的站，让沃德拍空舱。' : mission[i] + want(o, i),
          o.aboard.includes(i),
        ]),
        { agent: v.a },
      ),
      menuRow(
        'ticket',
        '托运票联',
        tickets.map((x, i) => [
          i,
          i < 3 ? x + '票' : '值班证',
          i < 3 ? '票名指向' + want(o, i) + '，本人请回避。' : '不报姓名。相机照常换岗。',
          o.sent.includes(i),
        ]),
      ),
    ],
    block: v.block,
    cue: s.hard
      ? nav + '相机先看本班，下一班再跟票名。无票或拍空，转到' + wharfs[next(o, o.watch)] + '。'
      : label + '下班相机 → ' + wharfs[v.follow] + '。',
    action: v.spare ? '发一趟空班' : v.empty ? '托运空船' : '安排渡船',
  }
}
export const ferry = {
  key: 'ferry',
  number: 8,
  name: '第三张船票',
  time: '20:10',
  area: '南湾夜渡',
  art: 'ferry',
  stages: phaseNames,
  desc: '送三个人和三张票过河。让镜头拍到一位从未登船的乘客。',
  intro:
    '三份证词要分别送到北岸。图片社的沃德在码头等着，把谁下了船当作谁签了字。请他拍一趟只有票、没有人的船。',
  leadIn(s) {
    const p = s.ops.context?.aperture
    const lead = p
      ? (p.mirror ? '相机上系着空白票套。' : '林乔安认出了桥上的摄影师。') +
        (p.author ? '顾南桥请你把采访证带回报社。' : '顾南桥把采访证塞给了你。')
      : ''
    return lead + this.intro
  },
  voice: [
    '许晴',
    '那一栏是我自己改的。你们好心，想把我藏起来。上次也是这样，结果有人替我说了一整页的话。',
  ],
  brief:
    '人避开相机，空船迎向相机。每人替别人送一联，或凭值班证过河。四班内送齐三人三票并拍到空舱，可得满分。',
  traits: (s) => [
    ['本班看人', '船去乘客的站，空船去票主的站。三座码头各有一位要上岸的人。'],
    [
      '下班跟票',
      s.hard
        ? '相机向票主的站走一站。无票、拍到空舱则照巡查线换岗。'
        : '相机转到票主的站。无票、拍到空舱则照巡查线换岗。',
    ],
  ],
  help: [
    [
      '人和票分开',
      '三位各有专门的下船口。船上只能坐一个人，托运一张票。担保人不得递交自己的票。值班证不占用联票，可反复使用。',
    ],
    [
      '本班守株',
      '相机这一次拍的是红色码头。不要让人下船时被拍到。选空船，带票送去红色码头，让他拍到票上有名、舱里无人的一幕。',
    ],
    [
      '下班跟票',
      '相机在船靠岸后，才会转向票主的码头。专家模式下一次最多走相邻一站。若拍到空舱或只用值班证，则沿巡查顺序换一站，走到尽头回到开头。',
    ],
    [
      '如果走错了',
      '点南岸人物选乘客，点票选托运件。船长会叫停可能暴露的船。留一张票拍空舱。必要时可以用值班证发空班，观察下一次换岗。',
    ],
    [
      '一张空照',
      '四班内把人票全部送到、相机拍到空座、没有被叫停。先排一趟空船、两趟代递和一趟用值班证的船，顺序由你来定。',
    ],
  ],
  challenge: '一张空照',
  create,
  begin,
  tick,
  board,
  people: () => party,
  dock: true,
  draw: drawChannel,
  close: observation,
  showClose: (s) => s.ops.phase < 4,
  tap(s, pt, { choose, say }) {
    const o = s.ops
    if (o.phase === 4 || o.live) return false
    for (const i of ids)
      if (Math.abs(pt.x - quay[i]) < 142) {
        if (pt.y > 856) {
          if (o.sent.includes(i)) say('票联已经送达')
          else choose('ticket', i)
        } else if (pt.y > 662) {
          if (o.aboard.includes(i)) say('已经上岸')
          else choose('rider', i)
        } else if (pt.y < 320) {
          const j = o.targets.indexOf(i)
          say(wharfs[i] + ' · ' + who[j] + '的下船口' + (i === o.watch ? '　相机当前值守' : ''))
        } else return false
        return true
      }
    return false
  },
  panel(s) {
    const o = s.ops
    if (o.phase === 4)
      return `<article class="foFact"><b>许晴　/　第三联</b><p>这里是我的字。白狐撤下了所有的住址。我在空格里补了一个可以公开问责的名字。</p><button class="foTicket" data-seek="${o.misdirect.t}">回看第 ${o.misdirect.number} 班空舱　↗</button></article>`
    return ''
  },
  report(s, r) {
    const o = s.ops
    const count = o.logbook.length
    const all = o.aboard.length === 3 && o.sent.length === 3
    return score(s, r, [
      ['分头抵达', all, '三人和三张联票全部送达', 145],
      ['无人在场', !!o.misdirect, '沃德拍到空船', 120],
      ['顺水而行', count === 4 && all, '只用四班船', 95],
      ['一张空照', !s.errors && count === 4 && all && !!o.misdirect, '四班取证，无人被叫停', 140],
    ])
  },
  path: (s) => [String(s.ops.misdirect.name), s.exit],
  routes: {
    rows: { 0: '青龙票', 1: '许晴票', 2: '乔安票' },
    cols: { live: '本人出席', reel: '只送原声' },
    hint: '让哪一张票独自过河？许晴又选择怎样发言？',
  },
  imprint(s) {
    const o = s.ops
    return {
      name: o.misdirect.name,
      berth: o.misdirect.pier,
      first: o.aboard[0],
      live: s.exit === 'live',
      short: o.logbook.length === 4,
    }
  },
  story(s) {
    return (
      '照片里没有人，通稿却连' +
      tickets[s.ops.misdirect.name] +
      '上岸时说的话都写好了。沃德把底片和昨天的通稿钉在一起。「这张，算我给你作证。」\n' +
      (s.exit === 'live'
        ? '许晴把记者证交给了船长。「明早有人来取。跟他们说，我今天只代表我自己。」'
        : '许晴让录音带替她进了场。她坐上末班船，跟在一个认错了人的送稿员身后。')
    )
  },
  epilogue: '剧院门前，青龙听见了自己的声音。「我授权他们，代替许晴发言。」',
}
