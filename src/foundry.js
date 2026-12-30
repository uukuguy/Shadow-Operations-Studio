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
  names,
  point,
  score,
  stop,
  teamMember,
  walkTo,
} from './field.js'
import { drawFoundry, inspectSheet } from './pressroom.js'

// Indices are locations on the glass, read from the top left. Ink and
// embossing are recorded against the fibre of the paper, not the camera.
// A side turn reverses columns. A head turn reverses rows. A plate
// remains fixed in the press while the sheet itself changes basis.
export function turnCell(id, turn) {
  const x = id % 3,
    y = Math.floor(id / 3)
  return [id, x * 3 + 2 - y, 8 - id, (2 - x) * 3 + y][((turn % 4) + 4) % 4]
}
export function flipCell(id, axis) {
  return axis === 'book'
    ? Math.floor(id / 3) * 3 + 2 - (id % 3)
    : axis === 'pad'
      ? (2 - Math.floor(id / 3)) * 3 + (id % 3)
      : id
}
const positions = ['左上', '上边', '右上', '左边', '正中', '右边', '左下', '下边', '右下']
export const corners = ['正放', '顺转', '倒放', '逆转']
const colours = ['红版', '蓝版']
// Each source lies opposite a guarantor across exactly one fold.
// The third colour in the corner is the registration seal.
const styles = [
  [8, 2, [1, 5, 7], [0, 6, 3]],
  [0, 2, [8, 7, 6], [1, 5, 3]],
  [6, 0, [1, 2, 8], [5, 7, 3]],
  [2, 0, [1, 5, 7], [8, 6, 3]],
  [0, 6, [2, 8, 7], [1, 5, 3]],
  [2, 8, [0, 7, 6], [1, 5, 3]],
  [6, 8, [0, 2, 5], [1, 7, 3]],
  [8, 6, [1, 5, 7], [0, 2, 3]],
  [0, 2, [5, 8, 6], [1, 7, 3]],
  [6, 0, [2, 5, 8], [1, 7, 3]],
  [8, 6, [0, 1, 2], [5, 7, 3]],
  [2, 0, [8, 7, 6], [1, 5, 3]],
]
export const border = [0, 1, 2, 5, 8, 7, 6, 3]
const orders = [1, 3, 2, 0, 3, 2, 1, 2, 3, 0, 1, 2]
export function blueprint(edition, hard) {
  const [source, seal, red, blue] = styles[edition % styles.length]
  const target = hard ? [blue, red] : [red, blue]
  const plates = target.map((group, k) =>
    group
      .map((i) => turnCell(i, -(orders[(edition + 3 * k) % 12] + k + (hard ? 2 : 0))))
      .map((i) => (k ? flipCell(i, edition % 2 ? 'pad' : 'book') : i)),
  )
  return { target, plates, seal, source }
}
export function maskOf(plate, rotation, flip) {
  return plate.map((i) => turnCell(flipCell(i, flip), rotation))
}
export function placement(s) {
  const { blueprint: b, phase, plan: p, order } = s.ops
  const type = order?.[phase === 2 ? 1 : 0] ?? p.first
  const flip = type === 1 ? (phase === 2 ? p.flip : p.mount) : 'none'
  const rotation = phase === 2 ? p.rotB : p.rotA
  const marks = maskOf(b.plates[type], rotation, flip)
  const hits = marks.filter((id) => b.target[type].includes(id))
  return { type, flip, rotation, marks, hits, good: hits.length === 3 }
}
export function paperWork(s) {
  const { blueprint: b, plan: p } = s.ops
  const dir = p.fold === 0 ? 'book' : p.fold === 1 ? 'pad' : 'none'
  const duplicate = flipCell(p.mask, dir)
  const hidden = p.fold === 2 ? [p.mask] : [p.mask, duplicate]
  const privateCopy = hidden.includes(b.source)
  const intact = !hidden.includes(b.seal)
  return { hidden, privateCopy, intact }
}
// The two custodians must be able to independently verify one red
// and one blue impression. A blacked-out tile supplies neither.
export function halves(s) {
  const o = s.ops,
    { target } = o.blueprint
  const start = o.plan.divide ?? 0
  const a = border.slice(start, start + 4)
  const lists = [a, border.filter((x) => !a.includes(x))]
  const counts = lists.map((side) =>
    target.map((ink) => ink.filter((x) => side.includes(x) && !o.hidden.includes(x)).length),
  )
  return { lists, counts, valid: counts.every((c) => c.every(Boolean)) }
}
export function assignments(s) {
  const { firstCrew, first } = s.ops.plan
  const role = firstCrew === 'fox' ? 1 : 2
  const slot = [null, role === 1 ? first : 1 - first, role === 2 ? first : 1 - first]
  const swap = slot[1] === 1
  // The north and south paths use opposite sides of the transfer cart.
  return [
    [point(795, 547)],
    swap ? [point(668, 601), point(972, 601), stations[1]] : [stations[0]],
    swap ? [point(910, 684), point(635, 684), stations[0]] : [stations[1]],
  ]
}
export const stations = [point(456, 519), point(1120, 519)]
const phases = ['两台旧机器', '第一道压印', '第二道压印', '留下哪一行', '签字的人']
function create(s) {
  const o = s.ops
  Object.assign(o, {
    blueprint: blueprint(s.edition, s.hard),
    order: null,
    stamped: [],
    reject: 0,
    plan: {
      first: 0,
      firstCrew: 'fox',
      mount: 'book',
      rotA: 0,
      rotB: 0,
      flip: 'book',
      wash: 'dry',
      mask: 0,
      fold: 0,
      release: 'both',
      divide: null,
    },
    strikes: [],
  })
  s.team = [
    [789, 774, -1.57],
    [612, 711, -1.38],
    [967, 710, -2.26],
  ].map(teamMember)
}
function begin(s) {
  const o = s.ops,
    p = o.plan,
    [q, f, m] = s.team
  const stage = o.phase
  o.ready = null
  if (stage === 0) {
    o.order = [p.first, 1 - p.first]
    o.cross = (p.firstCrew === 'fox') === (p.first === 1)
    for (const [id, points] of assignments(s).entries()) walkTo(s.team[id], ...points)
    log(s, '青龙', '申请复印旧样', '只用空白试纸，原件全程留在灯台。', 1)
  } else if (stage === 1 || stage === 2) {
    const a = placement(s),
      assigned = (p.firstCrew === 'fox') === (stage === 1) ? f : m
    const contact = stations[a.type]
    o.trial = a
    o.worker = assigned.id
    o.transfer = a.type ? 1 : -1
    const who = names[assigned.id]
    const where = colours[a.type]
    log(
      s,
      who,
      where + ' · ' + corners[a.rotation],
      a.type
        ? '从' + (a.flip === 'book' ? '侧边翻转纸张。' : '上边翻转纸张。')
        : '让凸版在纸纤维上留下压痕。',
      a.type ? 2 : 3,
    )
    if (dist(assigned, contact) > 2) walkTo(assigned, contact)
    act(s, q, 'file', true)
    act(s, assigned, a.type ? 'scan' : 'sign', true)
    o.ready = s.tick
  } else if (stage === 3) {
    const sheet = paperWork(s)
    if (!sheet.privateCopy) {
      o.choices.pop()
      stop(s, 3, '预检拦下了公开样。请先遮住信源。')
      s.errors++
      return
    }
    o.hidden = sheet.hidden
    o.intact = sheet.intact
    walkTo(q, point(790, 732))
    const left = f.x < m.x ? f : m,
      right = left === f ? m : f
    walkTo(left, point(673, 754))
    walkTo(right, point(922, 754))
    log(s, '白狐', '请把他的名字留在这里', '他答应作证，没答应把家人的名字登上晚报。', 1)
  } else {
    o.custody = p.release
    if (o.custody === 'both') {
      const cut = halves(s)
      if (!cut.valid) {
        o.choices.pop()
        s.errors++
        stop(s, 4, '有一边缺了一个颜色。遮去的格子不能当作有墨，再换一道切口。')
        return
      }
      log(s, '青龙', '见证副本交给两方', '只交印纹校验边。两边都有独立的红、蓝印迹。', 1)
    } else log(s, '青龙', '登记留存原联', '原联留在公证室。她交回工作证，我替她在记录上签名。', 2)
    if (p.release === 'both') {
      act(s, m, 'tablet', true)
      act(s, q, 'sign', true)
      act(s, f, 'file', true)
    } else {
      act(s, m, 'camera', true)
      act(s, q, 'radio', true)
      act(s, f, 'ear', true)
    }
  }
}
function tick(s) {
  const o = s.ops,
    p = o.plan,
    t = s.tick,
    age = t - o.from,
    stage = o.phase
  const [q, f, m] = s.team
  if (stage === 0) {
    let ready = true
    for (const a of s.team) {
      if (a.id === 0 && o.cross && age < 60) {
        ready = false
        continue
      }
      if (!move(s, a, 141)) {
        ready = false
        continue
      }
      face(a, a.id === 0 ? -1.57 : a.x < 793 ? Math.PI : 0)
      act(s, a, ['case', 'camera', 'scan'][a.id])
    }
    if (ready) o.ready ??= t
    if (o.ready && t - o.ready >= 24) {
      const who = p.firstCrew === 'fox' ? '白狐' : '墨子'
      log(s, who, '找到了压印', '两道工序的墨色对不上，签名却在同一根纸纤维里。', 1)
      find(
        s,
        'stamp',
        '旧样登记',
        '红版压出笔迹，蓝版从背面补上动作。印刷厂 17:35 停机，手压台仍然能用。',
      )
      stop(s, 1, '旋转试纸，让三个印点都落进同色的空框。')
    }
  } else if (stage === 1 || stage === 2) {
    const a = o.trial
    if (age === 18) act(s, q, 'sign', true)
    if (age === 47) {
      o.strikes.push({ tick: t, type: a.type, hit: a.hits.length })
      log(
        s,
        colours[a.type],
        a.good ? '三个齿孔吻合' : '对齐 ' + a.hits.length + ' / 3',
        a.good ? '压痕已固定。' : '只有试纸沾墨。观察空框后再转。',
        a.type ? 2 : 3,
      )
      act(s, s.team[o.worker], 'file', true)
    }
    if (age === 74) {
      act(s, q, 'inspect', true)
      act(s, s.team[o.worker], o.worker === 1 ? 'ear' : 'tablet', true)
    }
    if (age < 103) return
    if (!a.good) {
      o.reject++
      // A bad pull is an observed event with ink on the sample, preserved
      // on the replay. The original and the other plate remain intact.
      stop(s, stage, '错位 ' + (3 - a.hits.length) + ' 处。试纸可换，调好再压一次。')
      return
    }
    o.stamped.push(a.type)
    const red = a.type === 0
    find(
      s,
      red ? 'hand' : 'verb',
      red ? '红版 · 担保人' : '蓝版 · 申请栏',
      red
        ? '白狐的手写担保，时间为 17:39。担保对象是被撤下的志愿者名册。'
        : '透光可读「撤 回 附 件」，中间的「回」被裁掉后，就只剩签收栏。',
    )
    if (stage === 1) {
      stop(s, 2, '对准剩下三个齿孔。手别按在刚出的湿墨上。')
      return
    }
    o.dry = p.wash === 'dry'
    if (!o.dry && p.firstCrew === 'engineer') o.dry = true
    if (!o.dry) {
      log(s, '墨子', '油墨蹭到担保章', '可以调纸底复核，可惜原始纹路看不清了。', 3)
      find(s, 'faint', '蹭印', '需另取银行式复写纸，复核失去的纹路。')
    }
    find(
      s,
      'seal',
      '压痕与名字',
      '要保护的名字在' +
        positions[o.blueprint.source] +
        '，白狐的担保章在' +
        positions[o.blueprint.seal] +
        '。',
    )
    stop(s, 3, '证人只允许公布撤回申请。把名字遮住，尽量保留白狐的担保章。')
  } else if (stage === 3) {
    let ready = true
    for (const a of s.team) {
      if (!move(s, a, 151)) {
        ready = false
        continue
      }
      face(a, axis(a, point(788, 834)))
      act(s, a, ['sign', 'file', 'tablet'][a.id])
    }
    if (ready) o.ready ??= t
    if (o.ready && t - o.ready === 7)
      log(
        s,
        '青龙',
        o.intact ? '留住了她的章' : '担保章也被遮住了',
        o.intact ? '核验人可以辨认白狐的笔迹。' : '我能为她作证。我要把名字签在她旁边。',
        1,
      )
    if (o.ready && t - o.ready >= 37) {
      find(s, 'carbon', '正反两面', '17:39 白狐担保「撤回附件」。晚报所谓「签收校样」只保留了她的签名。')
      stop(s, 4, '青龙把那张纸翻过来。「你打算一个人担到什么时候？」')
    }
  } else {
    if (age === 19) log(s, '白狐', '那个人是我的老师', '顾南桥。他教我，拍照前，先问别人愿不愿意。', 1)
    if (age === 47) {
      find(
        s,
        'message',
        '给白狐的留言',
        '轮转机背后有一张底片袋，顾南桥写着「明天要是有人说我在撒谎，让他们先站到我的位置上。」',
      )
      s.exit = o.custody
      s.end = 'won'
    }
  }
}
const rotation = (k) =>
  menuRow(
    k,
    '进纸方向',
    corners.map((x, i) => [
      i,
      x,
      ['原样进纸。', '顺时针转九十度。', '转半圈进纸。', '逆时针转九十度。'][i],
    ]),
  )
const flip = (k) =>
  menuRow(k, '翻纸方式', [
    ['book', '书脊翻', '像翻书一样左右翻。'],
    ['pad', '台历翻', '从上沿往下翻。'],
  ])
function board(s) {
  const o = s.ops,
    p = o.plan,
    t = phases[o.phase]
  if (!o.phase)
    return {
      title: t,
      lead: '先选一道工序。另一台会等候接纸。',
      task: '共用一辆送纸车',
      rows: [
        menuRow('first', '先上哪台', [
          [0, '红版', '压出担保人笔迹。'],
          [1, '蓝版', '先从纸背找回被删掉的动词。'],
        ]),
        menuRow(
          'firstCrew',
          '谁拿第一张试纸',
          [
            ['fox', '白狐', '能认出旧章，留意墨还没有干。'],
            ['engineer', '墨子', '会放吸墨纸，第二次可以直接套印。'],
          ],
          { agent: p.firstCrew === 'fox' ? 1 : 2 },
        ),
      ],
      cue: '两道印迹都合上，才知道那枚签名担保了什么。',
      action: '接通压印机',
    }
  if (o.phase === 1 || o.phase === 2) {
    const a = placement(s),
      first = o.phase === 1
    return {
      title: t,
      lead: o.hint || '在试纸上比对齿孔。',
      task: colours[a.type] + ' · ' + (a.type ? '背面' : '正面'),
      rows: [
        ...(a.type ? [flip(first ? 'mount' : 'flip')] : []),
        rotation(first ? 'rotA' : 'rotB'),
        ...(first
          ? []
          : [
              menuRow('wash', '两层之间', [
                ['dry', '隔纸晾墨', '保住手写章。'],
                [
                  'wet',
                  '直接套印',
                  p.firstCrew === 'engineer' ? '吸墨纸已就位。' : '新墨可能蹭掉旧章。',
                ],
              ]),
            ]),
      ],
      cue:
        '实心印点跟着纸转，空框固定。' +
        (s.hard ? '专家不显示重合数，注意纸角。' : '三处都合上再落版。'),
      action: s.hard ? '压印核验' : a.good ? '压下样张' : '压一张试纸',
    }
  }
  if (o.phase === 3) {
    const c = paperWork(s)
    return {
      title: t,
      lead: o.hint,
      task: '纸窗会同时盖住折叠两侧',
      rows: [
        menuRow('fold', '折痕', [
          [0, '竖折', '同时挡住左右对称的位置。'],
          [1, '横折', '同时挡住上下对称的位置。'],
          [2, '单面', '只盖一格，需把母版交给公证人保管。'],
        ]),
        menuRow(
          'mask',
          '纸窗中心',
          positions.map((a, i) => [i, a]),
          { compact: true },
        ),
      ],
      cue: c.privateCopy
        ? c.intact
          ? '名字已遮，担保章仍在。'
          : '名字已遮，但签章也被盖住了。'
        : '请盖住写有「姓名」的那格。',
      action: '留存公开样',
      block: !c.privateCopy ? '请先把姓名遮好。' : '',
    }
  }
  const both = p.release === 'both'
  return {
    title: t,
    lead: o.hint,
    task: '白狐担保的是撤回名册。现在谁来作证？',
    showEvidence: false,
    rows: [
      menuRow('release', '保管方案', [
        ['both', '两方分持', '两名公证人各留四格印纹。'],
        ['solo', '青龙签保', '青龙署名，白狐交回工作证，离队接受复核。'],
      ]),
      ...(both
        ? [
            menuRow('divide', '甲联首格 · 顺时针取四格', [
              [0, '左上'],
              [1, '上边'],
              [2, '右上'],
              [3, '右边'],
            ]),
          ]
        : []),
    ],
    action: both ? '两方验印' : '指挥官签保',
    cue: both
      ? '甲、乙两联都要有红、蓝两色。黑格封存，金色签章不算印纹。'
      : '青龙将承担保管责任。公开版上不会出现证人姓名。',
  }
}
export const foundry = {
  key: 'foundry',
  number: 6,
  name: '背面来信',
  time: '19:20',
  area: '海港旧印厂',
  art: 'foundry',
  desc: '签名是真的。分两次压印，在签名背后找回那个被拿走的动词。',
  intro:
    '墨子检查了存根。纸上有两种深浅不同的压痕。白狐提前一分钟签了字，时间没有错。厂里还有两台能用的旧机器。',
  leadIn(s) {
    const prev = s.ops.context?.oriole
    return !prev
      ? this.intro
      : (prev.counter
          ? '天桥上，黄雀承认，把一次读稿的低头误认成了回应。'
          : prev.split
            ? '钟楼的校样和天桥的存根刚好合上。'
            : '刚才在电车街找到的两片纸合上了。') +
          '白狐的确提前一分钟签了字。存根上有两层压痕，厂里还有两台能用的旧机器。'
  },
  imprint(s) {
    const o = s.ops
    return {
      first: o.order[0],
      keeper: o.custody,
      intact: o.intact,
      clear: o.dry,
      single: o.plan.fold === 2,
    }
  },
  brief: '用试纸把正反两面的六处齿孔对齐。在灯台遮住证人姓名，留下能公开核验的部分。',
  voice: ['白狐', '要是非得擦掉一个人的名字，就擦我的。不是所有人都像我们，回家前能换一个名字。'],
  traits: (s) => [
    ['红版', '凸版留下担保人的手迹。'],
    ['蓝版', '背拓保留申请的原文。'],
  ],
  challenge: '两全其美',
  stages: phases,
  create,
  begin,
  tick,
  board,
  help: [
    ['选工序', '任一台都能先压。墨子拿第一张会提前铺好吸墨纸。白狐先拿，第二次要隔纸晾墨。'],
    [
      '试纸可以反复比',
      '空框是原件的齿孔，实心点会跟随试纸转动。蓝版还需要翻到纸背。三处重合才会落在同样的纸纤维上。放大右侧纸张可看细节。',
    ],
    [
      '折纸盖住姓名',
      '点击地图里的纸格或选择位置。竖折会盖住左右两格，横折会盖住上下两格。如果挡住了担保章就换一条折痕。单面可以保住一格，母版将封存。',
    ],
    [
      '双方分持',
      '沿外圈顺时针分两半。点选甲联第一格，其他四格归乙联。每一联都要看得见红、蓝两色。姓名、签章和封条均不算色印。也可以保留完整底联，交给青龙个人签保。',
    ],
    ['特别挑战', '两道工序都一次合准，保住原始墨迹。用折页同时遮住姓名、保留签章，交给双方分持。'],
  ],
  draw: drawFoundry,
  close: inspectSheet,
  showClose: (s) => s.ops.phase >= 1 && s.ops.phase <= 3,
  tap(s, pt, { choose }) {
    if (s.ops.live) return false
    if (!s.ops.phase && pt.y > 236 && pt.y < 653 && (pt.x < 435 || pt.x > 1160)) {
      choose('first', pt.x > 800 ? 1 : 0)
      return true
    }
    if (
      s.ops.phase === 4 &&
      s.ops.plan.release === 'both' &&
      pt.x >= 548 &&
      pt.x < 1037 &&
      pt.y >= 215 &&
      pt.y < 704
    ) {
      const id = Math.floor((pt.x - 548) / 163) + 3 * Math.floor((pt.y - 215) / 163)
      if (id !== 4) choose('divide', border.indexOf(id) % 4)
      return true
    }
    if (s.ops.phase === 3 && pt.x >= 598 && pt.x < 988 && pt.y >= 274 && pt.y < 664) {
      choose('mask', Math.floor((pt.x - 598) / 130) + 3 * Math.floor((pt.y - 274) / 130))
      return true
    }
    return false
  },
  panel(s) {
    const o = s.ops
    if (o.phase === 1 || o.phase === 2) {
      const a = placement(s)
      return `<div class="pressCount"><span>${a.type ? '蓝版背拓' : '红版正印'}</span><b>${s.hard ? '检查纸角' : a.hits.length + ' / 3 已对齐'}</b></div>`
    }
    if (o.phase === 4) {
      if (o.plan.release === 'solo')
        return '<article class="foFact"><b>白狐</b><p>我明天可能回不来。钥匙给你，窗台上的花，两天浇一次。</p></article>'
      if (o.plan.divide == null)
        return '<article class="foFact"><b>撤回附件　/　17:39</b><p>点下方位置，或点外圈第一格。两联的颜色会跟着改变。</p></article>'
      const { counts } = halves(s)
      return `<div class="foDocs">${counts.map(([r, b], i) => `<article class="foFact"><b>${i ? '乙' : '甲'}联</b><p>${s.hard ? '检查双色印迹' : '红 ' + r + ' · 蓝 ' + b}</p></article>`).join('')}</div>`
    }
    return ''
  },
  report(s, r) {
    const o = s.ops,
      earned = o.intact && o.custody === 'both' && o.plan.fold !== 2 && !o.reject && o.dry
    return score(s, r, [
      ['一纸双印', !o.reject, '两次落版都合准', 100],
      ['墨迹未散', o.dry, '保留原始墨迹', 80],
      ['署名仍在', o.intact, '保住担保章', 90],
      ['两全其美', earned, '折页留章，双方分持', 160],
      ['一气呵成', !r && !s.errors, '无误判，无回溯', 70],
    ])
  },
  routes: {
    label: '首印',
    rows: { red: '红版', blue: '蓝版' },
    cols: { both: '双方分持', solo: '青龙签保' },
    hint: '选择先找笔迹还是先找动词。最后谁愿意署名承担保管责任？',
  },
  path: (s) => [s.ops.order[0] ? 'blue' : 'red', s.ops.custody],
  story(s) {
    const o = s.ops
    return (
      (o.intact ? '纸上留下了白狐的担保章。' : '公开版上看不见白狐的担保章。') +
      (o.custody === 'both'
        ? '两方分别收起半圈印纹。查回那份封存的名册，需要两位核验人共同签字。'
        : '青龙签下自己的名字。「这事是我接的。谁来问，都让他找我。」') +
      '\n白狐担保撤回的是名册。有人割走了那行字，把她的名字贴到了另一页。'
    )
  },
  epilogue: '印刷机背后压着一张底片袋。「换个位置。站到我这边来。」落款是顾南桥。',
}
