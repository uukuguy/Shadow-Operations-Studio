import {
  act,
  axis,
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
import {
  seats,
  short,
  offices,
  files,
  links,
  lines,
  count,
  marks,
  completed,
  objections,
  exchange,
  openRound,
} from './exchange.js'
import { chamber, closeHearing } from './council.js'

export const orders = [
  [
    '中方停止观测',
    '沈澜亲手停了直播',
    '停播单上有她的签名。',
    '我同意暂停',
    '在公开画面上显示民船的位置。',
    '沈澜',
  ],
  [
    '美方退出项目',
    '美方联络人撤签',
    '她带来了三份水印。',
    '我方撤回',
    '那份附有家庭住址的名册。',
    '林乔安',
  ],
  [
    '两方共同退出',
    '许晴确认消息',
    '记者会已有代读批件。',
    '我代表双方宣读',
    '撤回名册的申请。只读这一份。',
    '许晴',
  ],
]
export const papers = seats.map((i) => point(307 + i * 486, 486))
export const stand = [point(214, 582), point(931, 339), point(1372, 582)]
export const station = [point(318, 579), point(794, 374), point(1266, 579)]
export const stampSpot = [point(289, 687), point(655, 336), point(1297, 687)]
export const desks = [point(212, 311), point(793, 93), point(1374, 311)]
export const tags = [point(510, 480), point(1076, 480), point(793, 618)]
export const middle = point(793, 527)
export const positions = [point(565, 743), point(796, 789), point(1033, 743)]
export const statements = [
  ['voice', '把话筒给许晴', '只开内线。她自己选择哪些话能登报。'],
  ['name', '青龙公开签批', '公开代读批件，青龙本人接受问询。'],
  ['blank', '把头版留空', '先公布三份稿的时间，晚报撤掉自己的头版。'],
]
export const newlines = ['我把笔给你。你自己划。', '同意代读的人，签在这儿。', '明天头版，留给你。']
export const response = [
  '那就第一人称吧。还有，名字别放太大。',
  '别把你的名字也涂掉。那样我怎么写你？',
  '那儿能放一张照片吗？昨晚的海，还没亮灯。',
]
export const endings = [
  '许晴把「特派记者」四个字划掉，留了自己的名字。她的更正刊登在头版。那以后，她再也没领过驻场证。',
  '青龙把代读批件交到记录席。问询一直开到清晨。许晴在门外等他，采访本摊在膝上，整整一夜，一个字没写。',
  '天亮后，晚报头版只有三份预稿的印刷时刻和一幅没有船的海。报社停了晚刊。有人把那一页贴在了海事馆门口。',
]
const from = ['追到停播日志', '撤回单的宾语', '被盖住的后半句话']
const official = [
  '公开画面停了。三只浮标仍在记录水温。',
  '撤回的是一页附件。联合观测的双签完好。',
  '记者只能代读撤回申请。她没权替任何一方宣布退出。',
]
const pivot = [
  '本来我只要负责天气。天气不会来要求更正。',
  '她那天把撤回单翻过来。我只用了一面。',
  '一个字都不用改。让她提前半秒说完就行了。',
]
const pad = (p, i, role) => Object.assign(teamMember([p.x, p.y, axis(p, middle)], i), { role })
export function byline(o) {
  const c = o.context
  return [
    c.beacon?.speaker === 'photo' ? '沃德' : '沈澜',
    '林乔安',
    c.letters?.joint ? '许晴' : '顾南桥',
  ]
}
export const version = (s) =>
  (s.edition + (s.ops.context.letters?.first ?? 0) * 2 + (s.ops.context.beacon?.plate ?? 0) * 3) % 12
function create(s) {
  const o = s.ops
  const who = byline(o)
  const guests = stand.map((pt, i) =>
    pad(pt, i, [who[0] === '沃德' ? 'ward' : 'shen', 'lin', who[2] === '许晴' ? 'xu' : 'gu'][i]),
  )
  const xu = guests[2].role === 'xu' ? null : pad(point(1421, 799), 3, 'xu')
  s.team = positions.map((p, i) => pad(p, i, 'team'))
  Object.assign(o, {
    guests,
    xu,
    plan: { lead: null, link: 0, seal: 0, verdict: null },
    copy: [],
    stampAt: null,
    ruling: null,
    cut: null,
    edition: version(s),
  })
}
export const speaker = (o) => o.xu || o.guests[2]
export const members = (o) => (o.xu ? [...o.guests, o.xu] : o.guests)
export const headline = (o) => orders[o.ruling?.lead ?? o.plan.lead ?? 0]
export const answer = (o) => statements.findIndex((t) => t[0] === o.plan.verdict)
export const predicted = (s) => {
  const o = s.ops
  return exchange(o.ruling, s.hard, o.plan.link, o.plan.seal)
}
export const movingTo = (link, seal) => [
  station[links[link][0]],
  stampSpot[seal],
  station[links[link][1]],
]
const settle = (s, a, goal, pose, speed = 188) => {
  if (!move(s, a, speed)) return false
  face(a, axis(a, goal))
  act(s, a, pose)
  return true
}
function begin(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 0) {
    log(s, '先声 · 值班主编', '选定「' + orders[p.lead][0] + '」', '第一份预稿送进听证厅。', 3)
    return
  }
  if (o.phase === 3) {
    const n = answer(o)
    const dest = [
      [point(637, 609), point(660, 762), point(1121, 653)],
      [point(712, 609), point(558, 690), point(1094, 688)],
      [point(513, 643), point(680, 747), point(1042, 723)],
    ][n]

    for (const a of s.team) {
      walkTo(a, dest[a.id])
      act(s, a, 'walk', true)
    }
    walkTo(speaker(o), point(1004, 541), point(n === 1 ? 883 : 814, 590))
    act(s, speaker(o), 'walk', true)
    log(s, '记录席', statements[n][1], statements[n][2], 1)
    return
  }
  const r = o.ruling
  const place = movingTo(p.link, p.seal)
  o.trip = { ...predicted(s), ready: null, hand: null }
  for (const a of s.team) {
    const t = place[a.id]
    if (dist(a, t) > 1) {
      // The notary keeps to the outside lane and passes behind the desks.
      const bend = a.id === 1 && Math.abs(a.x - t.x) > 770 ? point(793, 806) : null
      walkTo(a, bend, t)
      act(s, a, 'walk', true)
    }
  }
  for (const a of o.guests) act(s, a, links[p.link].includes(a.id) ? 'up' : 'listen', true)
  log(
    s,
    '第 ' + (r.turn + 1) + ' 轮',
    lines[p.link],
    '白狐去' +
      offices[p.seal] +
      '。先声质疑' +
      objections(r, s.hard)
        .map((j) => offices[j])
        .join('、') +
      '。',
  )
}
function press(s) {
  const o = s.ops,
    t = s.tick - o.from,
    k = o.plan.lead
  if (t === 28) {
    find(
      s,
      'pencil',
      '红铅笔',
      '21:39，主编在「' + orders[k][0] + '」下画了两道线。那时听证会还没开始。',
    )
    log(s, '陈弦 · 先声', '就用这条。', '如果我问的那几个人都信，明天所有人都会信。', 3)
  }
  if (t < 71) return
  o.ruling = openRound(k, o.edition)
  // A helpful first proposal that does not decide the rest of the board.
  o.plan.link = k
  o.plan.seal = k
  const roster = byline(o)
  log(s, '墨子', '刚才那一笔，是主编陈弦画的。', '她想把三份头条里的第一份送进听证记录。', 2)
  log(
    s,
    '听证记录',
    roster.join('、') + '到席',
    o.context.letters?.joint ? '师徒共同署名。顾南桥在门外等候复核。' : '顾南桥以证人身份出席。',
    1,
  )
  if (o.context.foundry?.keeper === 'solo')
    log(s, '白狐', '复核还没结束。', '这一次我作为担保人到场，不领回工作证。', 2)
  if (o.context.rehearsal?.full) log(s, '墨子', '这一次我带队。', '青龙是申请出席的当事人。', 1)
  stop(s, 1, '刚才你替先声选的头条，决定了陈弦先盯哪一桌。')
}
function delivery(s) {
  const o = s.ops,
    p = o.plan,
    r = o.ruling,
    v = o.trip
  const [left, right] = links[p.link]
  const view = [left, p.seal, right]
  let settled = true
  for (const a of s.team) {
    if (
      !settle(
        s,
        a,
        stand[view[a.id]],
        a.id === 1
          ? v.ready != null && s.tick - v.ready > 42
            ? 'sign'
            : 'inspect'
          : a.id === 0
            ? 'file'
            : 'tablet',
        a.id === 1 ? 208 : 186,
      )
    )
      settled = false
  }
  for (const a of o.guests) {
    face(a, axis(a, station[a.id]))
    if (a.behavior === 'up' && s.tick - a.since > 20) act(s, a, 'hold')
  }
  if (!settled) return
  if (v.ready == null) v.ready = s.tick
  const d = s.tick - v.ready
  if (d === 12) {
    v.hand = s.tick
    log(
      s,
      '墨子',
      '校对双方的副本',
      seats
        .filter((i) => v.sent[i])
        .map((i) => offices[i] + '收到' + marks(v.sent[i]))
        .join('。') || '两边的内容已经一样。',
    )
  }
  if (d === 40) for (const i of [left, right]) act(s, o.guests[i], 'down', true)
  if (d === 57) {
    log(
      s,
      '白狐',
      v.ink ? offices[p.seal] + '盖章' : '这一席还没收到新副本',
      v.ink ? marks(v.ink) + '已核对。下轮可以转交。' : '这一轮保留了既有的印章。',
      v.ink ? 1 : 2,
    )
    if (v.ink) o.copy.push({ t: s.tick, i: p.seal, ink: v.ink, turn: r.turn + 1 })
  }
  if (d === 75) {
    if (v.lost)
      log(
        s,
        '陈弦',
        '退回 ' + v.lost + ' 份副本',
        seats
          .filter((i) => v.held[i])
          .map((i) => offices[i] + '的' + marks(v.held[i]))
          .join('、') + '未获见证，可以重送。',
        3,
      )
    else log(s, '陈弦', '没能退回副本', offices[r.chair] + '没有留下未经见证的文件。', 2)
  }
  if (d < 92) return
  o.ruling = v.next
  o.trip = null
  for (const a of [...s.team, ...o.guests]) act(s, a, 'idle', true)
  if (o.ruling.signed[p.seal] === 7 && v.ink)
    find(s, 'desk' + p.seal, offices[p.seal] + ' · ' + from[p.seal], official[p.seal])
  const n = completed(v.next.signed)
  if (n === 6) {
    const h = headline(o)
    log(s, '陈弦', '还是第一版。「' + h[3] + '。」', pivot[r.lead], 3)
    find(s, 'comma', '没有句号的原件', '「' + h[3] + h[4] + '」两遍录音用的竟是同一条声轨。')
    o.cut = s.tick
    return stop(s, 3, '全部核验完毕。陈弦又用回了你挑中的第一版。')
  }
  const hint = v.lost
    ? '有副本被退回，已盖章的都还在。'
    : !v.ink
      ? '白狐刚才没盖到章。试试有待签副本的席位。'
      : '章已经干了，下一轮可以转交。'
  stop(s, n >= 3 ? 2 : 1, hint)
}

function decision(s) {
  const o = s.ops,
    n = answer(o),
    x = speaker(o)
  let done = settle(s, x, s.team[0], 'listen', 141)
  for (const a of s.team) {
    const role = a.id === 1 ? 'inspect' : a.id === 2 ? 'tablet' : n === 1 ? 'sign' : 'file'
    if (!settle(s, a, x, role, 161)) done = false
  }
  if (!done) return
  if (o.stampAt == null) o.stampAt = s.tick
  const t = s.tick - o.stampAt
  if (!t) log(s, '青龙', newlines[n], '他把红铅笔推了回去。', 1)
  if (t === 32) {
    log(s, '许晴', response[n], '她把伞靠在桌边，拧开了笔帽。', 1)
    act(s, x, 'up', true)
  }
  if (t === 71) {
    log(s, '许晴', '谢谢你等我把话说完。', '她把一本复印件留给青龙。第一页写着「昨晚，便利店」。', 1)
    act(s, x, 'down', true)
  }
  if (t >= 117) {
    find(s, 'last', '第一季 · 回声之前', '中美双方恢复公开观测数据。志愿者的住址和民船的位置永不公开。')
    s.exit = o.plan.verdict
    s.end = 'won'
  }
}
function tick(s) {
  const o = s.ops
  if (o.phase === 0) return press(s)
  if (o.phase < 3) return delivery(s)
  return decision(s)
}
const headlineCards = [
  ['中方停测', '沈澜在停播单上签过字。'],
  ['美方退出', '乔安亲自交了撤回申请。'],
  ['双方退出', '许晴有代读申请的录音。'],
]
export const inHearing = (s) => s.ops.phase === 1 || s.ops.phase === 2
export const gloss = (s, v) => {
  const gained = count(v.ink),
    waiting = v.next.waiting.reduce((n, m) => n + count(m), 0)
  if (v.lost)
    return (
      '将退回 ' +
      v.lost +
      ' 份。' +
      seats
        .filter((i) => v.held[i])
        .map((i) => offices[i] + '的' + marks(v.held[i]))
        .join('、') +
      '还没盖章。'
    )
  if (!gained) return '这一席没有新副本可盖章。绿色方格已完成，点亮「待」的桌子试试。'
  return '可盖 ' + gained + ' 份，无退件。' + (waiting ? '另有 ' + waiting + ' 份可留到下轮。' : '')
}
function board(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 0)
    return {
      title: '你来定头版',
      lead: '21:39　/　先声编辑部。三篇稿子都还没发。哪一条你最容易相信？',
      task: '点一份校样，拿红笔画线。',
      rows: [
        menuRow(
          'lead',
          '值班主编',
          headlineCards.map(([text, why], i) => [i, text, why]),
        ),
      ],
      cue:
        p.lead == null
          ? '三份都是预稿，选择不会扣分。'
          : '你选了「' + orders[p.lead][0] + '」。这一笔会被记住。',
      action: '画线 · 送稿',
    }
  const r = o.ruling
  if (o.phase === 3) {
    const h = headline(o)
    return {
      title: '句号是谁加的？',
      lead: '陈弦把「' + h[3] + '。」放上头版。你在开场替她画了那两道线。',
      task: '许晴自己写下三条可接受的更正。选一条，代价各不相同。',
      rows: [menuRow('verdict', '最后一次签发', statements)],
      cue:
        [
          '许晴将以自己的名字见报，放弃驻场资格。',
          '青龙的错误写进公开记录，接受正式问询。',
          '头版给原片和印刷时刻，晚报面临停刊。',
        ][answer(o)] || '三种决定同分。原件永远对双方开放。',
      action: '留下这一版',
      showEvidence: false,
    }
  }
  const blocked = objections(r, s.hard)
  const v = o.trip || predicted(s)
  return {
    title: '三席互证　' + completed(r.signed) + ' / 6',
    lead:
      '第 ' +
      (r.turn + 1) +
      ' 轮。陈弦盯住' +
      blocked.map((i) => offices[i]).join('、') +
      '。这里未盖章的副本会被退回。',
    task: '先传递，后盖章。每桌集齐另外两份文件。',
    rows: [
      menuRow(
        'link',
        '青龙、墨子 · 两桌互传',
        lines.map((text, i) => [i, text.replace('事', '').replace('同传', '译').replace('记者', '报')]),
        { agent: 0 },
      ),
      menuRow(
        'seal',
        '白狐 · 盖下这桌所有待签章',
        offices.map((text, i) => [i, text]),
        { agent: 1 },
      ),
    ],
    cue: gloss(s, v),
    action: '传递并盖章',
  }
}
function panel(s) {
  const o = s.ops
  if (!o.phase)
    return '<div class="pressNote"><b>内参　/　东港版</b><p>同一条消息，三份订户。每家都希望自己的消息，早半分钟。</p></div>'
  if (o.phase === 3) {
    const h = headline(o)
    return `<div class="inkQuote"><b>${h[5]}　/　原件</b><p>${h[3]}<em>${h[4]}</em></p></div><div class="contactReel">${seats.map((i) => `<button data-seek="${o.copy.findLast((a) => a.i === i).t}"><b>${offices[i]}</b>原件　↗</button>`).join('')}</div>`
  }
  const r = o.ruling,
    v = o.trip || predicted(s),
    w = byline(o)
  const rows = seats
    .map((i) => {
      const cells = seats
        .map((j) => {
          const bit = 1 << j,
            ok = r.signed[i] & bit
          const [type, txt] = ok
            ? ['ok', i === j ? '原' : '✓']
            : v.held[i] & bit
              ? ['issue', '退']
              : v.next.signed[i] & bit
                ? ['seal', '盖']
                : v.next.waiting[i] & bit
                  ? ['stay', '待']
                  : ['', '·']
          return `<span class="${type}">${txt}</span>`
        })
        .join('')
      return `<div><b>${short[i]}　${w[i]}</b>${cells}</div>`
    })
    .join('')
  return `<div class="pressLedger" aria-label="互证预判"><div><b>本轮预判</b>${files.map((f) => `<span>${f}</span>`).join('')}</div>${rows}</div><div class="pressWhy">陈弦　${r.why}</div>`
}
export const hearing = {
  key: 'hearing',
  number: 12,
  name: '回声之前',
  time: '22:40',
  area: '联合听证厅',
  art: 'chamber',
  stages: ['值班主编', '交换副本', '三席互证', '谁的句号'],
  desc: '三份头条，三种结局。二十四小时过去了，便利店门前那把伞还没收。',
  intro:
    '开场请你先到先声的值班台，挑一条最像真的新闻。一小时后，你将回到小队一边，亲手查证自己选过的头条。',
  leadIn(s) {
    const o = s.ops,
      c = o.context
    const lines = []
    if (c.letters)
      lines.push(
        c.letters.joint
          ? '师徒签在一起。顾南桥接受复核，许晴代他出席。'
          : '段砚独自担责，顾南桥保留了证人席。',
      )
    if (c.beacon) lines.push(c.beacon.speaker === 'photo' ? '沃德带来了原片。' : '沈澜带来了值班日志。')
    return lines.join('') + this.intro
  },
  quote(s) {
    if (s.ops.context.rehearsal?.full) return ['墨子', '耳机戴上了。青龙，你这次听我的。']
    if (s.ops.context.foundry?.keeper === 'solo')
      return ['白狐', '我的工作证还在复核处。今天，我是担保人。']
    return ['许晴', '二十四小时了。今天晚上，能等我把话说完吗？']
  },
  brief: '青龙和墨子连通两席，交换已核实的材料。白狐每轮只能去一席盖章。让三席各自核实另外两份文件。',
  traits: (s) => [
    ['先传再签', '待签副本可以留到下一轮，盖章后才能转交。'],
    [
      '先声的质疑',
      s.hard ? '本轮和上轮被盯的桌子，都会退回未签副本。' : '每轮先声选中一桌，退回这桌未盖章的副本。',
    ],
  ],
  help: [
    ['代班一分钟', '开场点选预稿，哪一条都能满分。稍后切换回小队，留意主编陈弦最先质疑谁。'],
    [
      '每人一本原件',
      '海事席有海图，同传席有译稿，记者席有原声。表中「原」是原件，「✓」是盖过章的副本。两种都可以继续向外传。',
    ],
    [
      '一条线，一枚章',
      '点连接两桌的线，青龙与墨子同时把两边的资料交给对方。再点一桌，白狐在场盖章。这桌可以处在线外。三种文件只各收一次。',
    ],
    [
      '看本轮预判',
      '「盖」是本轮将见证的副本，「待」表示可暂时留下，「退」意味着质疑生效，下轮得重送。未盖章不能再传。拿不准时，点预演。',
    ],
    [
      '陈弦的眼睛',
      '上一轮走过的路线、留下的待签副本、最初画线的头条，都会影响下次质疑。她看不到你正在改的计划。专家模式下上一轮的质疑仍然有效。',
    ],
    [
      '落笔成双',
      '四轮内盖满六格，一次同时核实两份，从未退件。若错过，已盖的章始终保留，任何时候都能完成听证。结尾由你决定公布哪一份更正。',
    ],
  ],
  challenge: '落笔成双',
  create,
  begin,
  tick,
  board,
  panel,
  draw: chamber,
  close: closeHearing,
  dock: true,
  showClose: () => false,
  previewLimit: (s) => (!s.ops.phase ? s.tick + 24 : Infinity),
  follow(s, i) {
    return s.ops.phase ? s.team[i] : papers[i]
  },
  tap(s, pt, { choose }) {
    const o = s.ops
    if (o.live) return false
    if (!o.phase) {
      const i = papers.findIndex((p) => Math.abs(pt.x - p.x) < 232 && Math.abs(pt.y - p.y) < 309)
      if (i >= 0) {
        choose('lead', i)
        return true
      }
    }
    if (inHearing(s)) {
      const i = tags.findIndex((p) => Math.abs(p.x - pt.x) < 113 && Math.abs(p.y - pt.y) < 59)
      if (i >= 0) {
        choose('link', i)
        return true
      }
      for (const j of seats)
        if (
          dist(stand[j], pt) < 152 ||
          (Math.abs(desks[j].x - pt.x) < 192 && Math.abs(desks[j].y - pt.y) < 100)
        ) {
          choose('seal', j)
          return true
        }
    }
    if (o.phase === 3) {
      const i = papers.findIndex((p) => Math.abs(pt.x - p.x) < 225 && Math.abs(pt.y - 836) < 78)
      if (i >= 0) {
        choose('verdict', statements[i][0])
        return true
      }
    }
    return false
  },
  markers(s) {
    const o = s.ops
    if (!o.phase) return [[o.from + 28, '预稿画线']].filter(([t]) => t > s.tick)
    if (o.phase === 3) return []
    if (o.trip?.ready == null) return []
    return [
      [12, '交换副本'],
      [57, '白狐落章'],
      [75, '质疑到席'],
    ]
      .map(([d, label]) => [o.trip.ready + d, label])
      .filter(([t]) => t > s.tick)
  },
  report(s, r) {
    const q = s.ops.ruling
    const all = q && completed(q.signed) === 6
    const safe = all && !q.denied
    const short = all && q.turn <= 4
    return score(s, r, [
      ['独立核验', !!all, '三席都集齐三份文件', 150],
      ['无一退件', !!safe, '质疑从未退回副本', 105],
      ['速记员', !!short, '四轮内完成互证', 100],
      ['落笔成双', !!(safe && short && q.twin), '同轮见证两份并完成前三项', 145],
    ])
  },
  routes: {
    label: '画线',
    rows: { west: '中方', east: '美方', both: '两方' },
    cols: { voice: '许晴执笔', name: '青龙签字', blank: '头版留白' },
    hint: '开场哪一份稿子打动了你？再看那一版时，你有什么想留下的？',
  },
  path: (s) => [['west', 'east', 'both'][s.ops.ruling.lead], s.exit],
  imprint: (s) => ({
    choice: s.ops.ruling.lead,
    turn: s.ops.ruling.turn,
    held: s.ops.ruling.denied,
    reporter: byline(s.ops)[2],
    speaker: byline(s.ops)[0],
  }),
  story(s) {
    const o = s.ops
    return (
      endings[answer(o)] + '\n联合观测继续。许晴把那条被剪短的录音交回林教授。「谢谢你等我把话说完。」'
    )
  },
  epilogue: '便利店的店员找到了伞。那晚，伞柄上系着两根蓝线。',
}
