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
import { operatives } from './cast.js'
import { pressCast } from './contacts.js'
import { drawTheatre, monitor } from './stage.js'

export const ensemble = [operatives[0], operatives[2], pressCast[2]]
export const positions = [point(434, 516), point(793, 348), point(1152, 516), point(793, 681)]
export const pads = ['左', '后', '右', '前']
export const layers = ['人声', '场音', '同传']
export const layersOfInk = ['青龙', '墨子', '乔安']
export const units = ['一', '二', '三', '四', '五']
export const trio = [0, 1, 2]
export const row = (i) => 'beat' + i
const steps = ['独奏', '两条旧声', '三人同台', '证词去留']
const names = ['青龙', '墨子', '林乔安']
const behavior = ['talk', 'tablet', 'up']
const entrances = [point(251, 340), point(1334, 343), point(300, 666)]
const rot = (a, n) => (a + n + 8) % 4
export const gapName = (g) => pads[g] + '空'
const targets = [
  [0, 2, 3, 1, 0],
  [0, 1, 2, 3, 1],
  [0, 1, 3, 2, 0],
]
const effect = (s) => s.ops.context?.ferry?.live === false
function create(s) {
  const o = s.ops
  const d = (s.edition + (o.context?.ferry?.name ?? 0)) % 12
  const rotation = d % 4
  const order = targets[Math.floor(d / 4)]
  const direction = effect(s) ? -1 : 1
  const echoes = [1, 2, 3].filter((j) => Math.abs(order[j] - order[j - 1]) !== 2)
  const gap = order.slice(0, s.hard ? 5 : 4).map((a) => rot(rotation, a * direction))
  const marks = [1, 0, 2].map((i) => rot(rotation, i * direction))
  Object.assign(o, {
    marks,
    gap,
    parts: [],
    play: [],
    current: null,
    retakes: 0,
    notes: [],
    silence: echoes[d % echoes.length],
    plan: { edit: 0, offer: null, focus: 0 },
  })
  s.team = entrances.map((a, i) => teamMember([a.x, a.y, 1.56], i))
  s.team[2].role = 'lin'
  loadPart(o, 0)
}
export const ongoing = (o) => o.plan.edit
export const draft = (o) => o.gap.map((_, i) => o.plan[row(i)])
function loadPart(o, id) {
  const v = o.parts[id]
  for (const [i, k] of o.gap.entries()) o.plan[row(i)] = v?.[i] ?? -1
  o.plan.edit = id
  o.plan.focus = Math.max(
    0,
    draft(o).findIndex((x) => x === -1),
  )
}
function writeDraft(o, id) {
  for (const [i] of o.gap.entries()) o.plan['ch' + id + 'at' + i] = o.plan[row(i)]
}
export function voices(o) {
  return trio
    .slice(0, Math.min(3, o.phase + 1))
    .map((id) =>
      id === ongoing(o)
        ? draft(o)
        : o.gap.map((_, i) => o.plan['ch' + id + 'at' + i] ?? o.parts[id]?.[i] ?? -1),
    )
}
export function positionsFor(o, id) {
  return o.gap.map((_, i) => o.plan['ch' + id + 'at' + i] ?? o.parts[id]?.[i] ?? -1)
}
function adjust(s, key, value) {
  const o = s.ops
  if (key === 'edit') {
    o.gap.forEach(
      (_, i) => (o.plan[row(i)] = o.plan['ch' + value + 'at' + i] ?? o.parts[value]?.[i] ?? -1),
    )
    o.plan.focus = Math.max(
      0,
      draft(o).findIndex((x) => x === -1),
    )
  } else if (key.startsWith('beat')) {
    writeDraft(o, ongoing(o))
    const i = Number(key.slice(4))
    const d = draft(o)
    const next = d.findIndex((k, j) => j > i && k < 0)
    o.plan.focus = Math.max(0, next < 0 ? d.indexOf(-1) : next)
    if (d.every((x) => x >= 0)) o.plan.focus = i
  }
}
const settled = (a, b) => a === b || Math.abs(a - b) !== 2
export function inspect(o, parts = voices(o)) {
  let hits = [],
    faults = [],
    empty = [],
    quiet = true
  for (let j = 0; j < o.gap.length; j++) {
    const moving = []
    const used = {}
    const add = (id, reason, other = null) => faults.push({ j, id, reason, other })
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i][j],
        prev = parts[i][j - 1]
      if (p == null || p < 0) {
        empty.push([i, j])
        continue
      }
      if (p === o.gap[j]) add(i, '这个位置必须空着')
      if (used[p] != null) add(i, '两人站在' + pads[p] + '位', used[p])
      used[p] = i
      if (prev != null && prev >= 0 && prev !== p) {
        moving.push(i)
        if (!settled(p, prev)) add(i, '只能走到相邻的位置')
        for (let x = 0; x < i; x++)
          if (parts[x][j] === prev && parts[x][j - 1] === p) add(i, '两人迎面交换位置', x)
      }
      if (p === o.marks[i] && !hits.includes(i)) hits.push(i)
    }
    if (j === o.silence && moving.length === 3) quiet = false
  }
  const absent = parts.findIndex((p, i) => !p.includes(o.marks[i]))
  const legal = !empty.length && !faults.length && absent === -1
  return { faults, empty, hits, quiet, legal, absent }
}
function describe(o, a, s) {
  const bad = a.faults[0]
  if (bad) return '第' + units[bad.j] + '拍 · ' + bad.reason + '。'
  if (a.empty.length) {
    const [id, i] = a.empty[0]
    return layersOfInk[id] + '第' + units[i] + '拍还没选位置。'
  }
  if (a.absent >= 0)
    return (
      layersOfInk[a.absent] +
      '至少要去一次' +
      pads[o.marks[a.absent]] +
      '位，接上' +
      layers[a.absent] +
      '。'
    )
  if (!a.quiet) return '第' + units[o.silence] + '拍三人都走动，脚步声会盖住一句耳语。'
  return '走位合拍。' + (o.phase === 2 ? '现在三条轨都听得见了。' : '想改旧轨，可以点上方人名。')
}
function begin(s) {
  const o = s.ops
  if (o.phase === 3) {
    for (const a of s.team) {
      walkTo(a, point(645 + 150 * a.id, 560 + (a.id % 2) * 62))
      act(s, a, 'walk')
    }
    o.arrived = null
    return
  }
  const parts = voices(o)
  const analysis = inspect(o, parts)
  const v = (o.current = {
    parts,
    analysis,
    turn: 0,
    start: s.tick,
    ready: null,
    enter: s.tick,
    moves: [],
    marks: [],
    hits: [],
    log: [],
  })
  for (let i = 0; i < 3; i++) {
    const a = s.team[i],
      p = entrances[i]
    Object.assign(a, {
      ...p,
      face: axis(p, point(793, 516)),
      moving: false,
      path: [],
      speed: 0,
      stride: 0,
    })
    act(s, a, 'idle', true)
  }
  log(
    s,
    '场记',
    '第' + units[o.phase] + '次排练',
    parts.length > 1 ? '先前的走位会同时重演。' : '只开人声轨，试试指挥官的位置。',
    2,
  )
  send(s, v)
}
function send(s, v) {
  v.ready = null
  v.enter = s.tick
  v.moves = v.parts.map((p, i) => {
    const a = s.team[i]
    const q = positions[p[v.turn]]
    const d = dist(a, q)
    const travel = v.turn === 0 ? 105 : 64
    const max = (d / (travel / 30)) * 1.12
    if (d > 0.2) {
      a.face = axis(a, q)
      walkTo(a, q)
      act(s, a, 'walk', true)
    }
    return { d, max, pose: q, hold: d < 0.2 }
  })
}
const sentence = [
  ['我授权他们，', '代替许晴发言。', '只念撤回申请。', '名单，不能念。', '〔停顿〕'],
  ['〔落锁声〕', '〔轻响〕', '〔舱门关闭〕', '〔麦克风仍开着〕', '〔椅脚声〕'],
  ['你问过她吗？', '没有。', '你怕她不肯？', '我怕她肯。', '〔吸气〕'],
]
const phrases = [
  ['人声 · 原句', '「我授权他们，代替许晴发言。只念撤回申请。名单，不能念。」先前的通稿剪掉了后两句。'],
  ['场音 · 锁舌', '有人关上了同传间的门。台上的话筒虽灭，三号席仍连着同传间。'],
  ['同传 · 追问', '美方联络员追问青龙。「你问过她吗？」答：「没有。」'],
]
export function subtitle(o, v = o.current) {
  if (!v) return ''
  return sentence[v.parts.length - 1][v.turn]
}
function endLoop(s, v) {
  const o = s.ops
  const k = o.phase
  o.notes.push({ parts: v.parts, t: v.start, from: v.marks[0], to: s.tick, ok: v.analysis.legal })
  if (o.notes.length > 9) o.notes.shift()
  if (!v.analysis.legal) {
    s.errors++
    o.retakes++
    const fault = v.analysis.faults[0]
    if (fault) o.plan.focus = fault.j
    o.current = null
    stop(s, k, describe(o, v.analysis, s) + '可改走位再试。')
    return
  }
  o.parts = v.parts.map((a) => a.slice())
  for (const [i, part] of v.parts.entries()) part.forEach((x, j) => (o.plan['ch' + i + 'at' + j] = x))
  find(s, ['voice', 'lock', 'translation'][k], ...phrases[k])
  o.play.push({ t: v.start, at: v.marks, quiet: v.analysis.quiet })
  o.current = null
  if (k === 2) {
    if (v.analysis.quiet)
      find(
        s,
        'whisper',
        '耳语',
        '「你怕她不肯？」「我怕她肯。」青龙认识许晴的父亲。他答应过，不会让她丢掉工作。',
      )
    const item = v.analysis.quiet
      ? '「你怕她不肯？」青龙低下头。「我怕她肯。」'
      : '「你问过她吗？」「没有。」鞋跟的回声盖住了后两句。'
    log(s, '青龙', '是我同意过代读。', '但我从来没有拿到她的同意。', 3)
    stop(s, 3, item)
    return
  }
  loadPart(o, k + 1)
  stop(
    s,
    k + 1,
    k === 0
      ? '「只念撤回申请。名单，不能念。」还有一次很轻的落锁声。'
      : '三号席通向同传间。林乔安扶住耳机。「这段，先听我问了什么。」',
  )
}
function play(s, v) {
  const o = s.ops
  if (v.ready == null) {
    let all = true
    for (const [i, m] of v.moves.entries()) {
      const a = s.team[i]
      if (!m.hold && !move(s, a, m.max)) {
        all = false
        continue
      }
      a.moving = false
      face(a, 1.57)
      act(s, a, 'idle')
    }
    if (all && s.tick - v.enter >= (v.turn === 0 ? 106 : 66)) {
      v.ready = s.tick
      v.marks.push(s.tick)
    }
    return
  }
  const t = s.tick - v.ready,
    j = v.turn
  for (const [i, m] of v.moves.entries()) {
    const a = s.team[i]
    face(a, 1.57)
    if (t === 2) act(s, a, behavior[i], true)
    if (t === 13 && o.marks[i] === v.parts[i][j] && !v.hits.includes(i)) {
      v.hits.push(i)
      log(s, names[i], layers[i] + ' · 接通', pads[o.marks[i]] + '位的表针动了。', 1)
    }
  }
  if (t === 11) {
    const fault = v.analysis.faults.find((f) => f.j === j)
    const masked = o.phase === 2 && !v.analysis.quiet && j > 1
    const line = fault ? fault.reason : masked ? '〔只听到脚步声〕' : subtitle(o)
    v.log.push(line)
    log(s, '第' + units[j] + '拍', line, '', fault ? 3 : 1)
  }
  if (t === 38) {
    if (v.analysis.faults.some((f) => f.j === j) || j === o.gap.length - 1) return endLoop(s, v)
    v.turn++
    send(s, v)
  }
}
function tick(s) {
  const o = s.ops
  if (o.phase < 3) return play(s, o.current)
  if (o.arrived == null) {
    let all = true
    for (const a of s.team) {
      if (!move(s, a, 181)) {
        all = false
        continue
      }
      a.moving = false
      face(a, axis(a, a === s.team[2] ? s.team[0] : s.team[2]))
      act(s, a, 'idle')
    }
    if (all) o.arrived = s.tick
    return
  }
  const age = s.tick - o.arrived
  if (age === 5) act(s, s.team[0], 'file', true)
  if (age === 13) act(s, s.team[1], 'tablet', true)
  if (age === 25) {
    act(s, s.team[2], 'up', true)
    log(s, '林乔安', '代读的事得由你亲自解释。', '你不能要求她为你留着这么一个好意。', 1)
  }
  if (age === 64) {
    s.exit = o.plan.offer
    find(
      s,
      'tape',
      '三条声轨',
      s.exit === 'full'
        ? '许晴同意公开包括追问在内的全部原声。'
        : '撤回决定公开。许晴要求先在双方核验人面前质询，再公开自己的声音。',
    )
    s.end = 'won'
  }
}
function board(s) {
  const o = s.ops
  if (o.phase === 3)
    return {
      title: '轮到你回答',
      lead: o.hint,
      task: '青龙的原声和追问都要送交核验',
      showEvidence: false,
      rows: [
        menuRow(
          'offer',
          '谁先听见这段原声',
          [
            ['full', '向全场公开', '按许晴的约定，原声全部公开，青龙暂停带队。'],
            ['private', '先给许晴', '两方留底。由许晴先听，再由她决定公开时间。'],
          ],
          { agent: 0 },
        ),
      ],
      cue: '两份档案都会留下青龙那句「没有」。',
      action: '交出录音',
    }
  const k = ongoing(o),
    check = inspect(o),
    all = voices(o)
  const rows = [
    menuRow(
      'edit',
      '切换声轨　',
      names.map((name, i) => [
        i,
        name,
        i <= o.phase ? layers[i] + '须到' + pads[o.marks[i]] + '位' : '稍后上台',
        i > o.phase,
      ]),
      { agent: k },
    ),
  ]
  for (const [j, gap] of o.gap.entries()) {
    const items = pads.map((x, i) => {
      const used = all.findIndex((p, n) => n !== k && p[j] === i)
      return [i, used >= 0 ? x + ' ' + ['龙', '墨', '乔'][used] : x, '', i === gap]
    })
    rows.push(
      menuRow(row(j), units[j] + ' ' + gapName(gap) + (o.silence === j ? ' ♪' : ''), items, {
        agent: k,
      }),
    )
  }
  const lead = '守住一个空位。沿菱形走一步或原地等，不能迎面互换。'
  return {
    rows,
    mapRows: [
      menuRow(
        'focus',
        '选拍',
        o.gap.map((_, j) => [j, units[j]]),
      ),
    ],
    title: steps[o.phase],
    lead: o.hint || lead,
    task:
      layersOfInk[k] +
      '至少到一次「' +
      pads[o.marks[k]] +
      '」　♪ 第' +
      units[o.silence] +
      '拍留一人不动',
    block: check.empty.length ? '先填完' + layersOfInk[check.empty[0][0]] + '的走位。' : null,
    cue: s.hard ? '按拍核对，不要在过道或落点相遇。' : describe(o, check, s),
    action: o.phase === 2 ? '三轨合演' : '收录走位',
  }
}

export const rehearsal = {
  key: 'rehearsal',
  number: 9,
  name: '无名席位',
  time: '20:45',
  area: '南湾剧院',
  art: 'theatre',
  stages: steps,
  desc: '一段授权，三条声轨。让你上一次的走位，成为下一次的搭档。',
  intro:
    '剧院把三号席的录音放给代表听。那是青龙的声音。四只收音器串了轨，墨子请大家各走一遍旧场，把声音分开。',
  leadIn(s) {
    const m = s.ops.context?.ferry
    return (
      (m
        ? m.live
          ? '许晴坐在第一排。她把记者证留在了船上。'
          : '许晴请船长送来原声，自己跟着送稿员走了。'
        : '') + this.intro
    )
  },
  brief: '每拍留出规定的空位。各走一遍，合演时三人互不相撞。每人至少经过一次自己那只收音器。',
  voice: ['青龙', '那句话是我说的。把后面也放出来吧。听完，她可能更不想见我。'],
  traits: (s) => [
    ['四个位置连成菱形', '从第二拍起，留在原地或沿一条边走到邻位。不许穿过舞台中心。'],
    [
      '和刚才的自己合作',
      '点人名随时改写旧轨。第' + units[s.ops.silence] + '拍至少一人留在原地，才能听见耳语。',
    ],
  ],
  help: [
    [
      '第一遍',
      '四个键表示左、后、右、前四只收音器。每行是一拍，灰色是要空出来的那个位置。也可以直接点地图的标记，逐拍指定。',
    ],
    [
      '走位',
      '第一拍从台边入场，可以去任一亮点。之后可以原地不动，也可以沿菱形走一步。左与右、前与后不能直通。',
    ],
    [
      '多轨排练',
      '点墨子或乔安，排下一条轨。旧轨变成半透明搭档。每拍三人不能站在一起，也不能迎面互换。可以走进别人刚刚离开的位置。',
    ],
    [
      '换轨',
      '在录入下一层时，可任选已登场的人修改他任意一拍的位置，再点回正在排练的人。每人至少要到过一次自己的收音器。',
    ],
    [
      '话筒没关',
      '♪ 那一拍留一个人站定，三次排练一次通过，听清那句耳语。部署未执行前，反复修改或预演均不扣分。静音时文字轨完整保留。',
    ],
  ],
  challenge: '话筒没关',
  create,
  begin,
  tick,
  board,
  adjust,
  people: () => ensemble,
  dock: true,
  draw: drawTheatre,
  close: monitor,
  showClose: (s) => s.ops.phase === 3,
  tap(s, pt, { choose, say }) {
    const o = s.ops
    if (o.live || o.phase === 3) return false
    for (let j = 0; j < o.gap.length; j++) {
      const n = interval(o, j)
      if (Math.abs(pt.x - n.x) < n.w / 2 && Math.abs(pt.y - n.y) < 81) {
        const i = Math.floor((pt.y - n.y + 48) / 38)
        if (i >= 0 && i <= o.phase && ongoing(o) !== i) choose('edit', i)
        choose('focus', j)
        return true
      }
    }
    for (let i = 0; i < 4; i++)
      if (dist(pt, positions[i]) < 111) {
        const j = o.plan.focus
        if (o.gap[j] === i) say('这一拍要给' + pads[i] + '位留空。')
        else choose(row(j), i)
        return true
      }
    return false
  },
  panel(s) {
    const o = s.ops
    if (o.phase !== 3) return ''
    return `<div class="contactReel">${o.play.map((p, i) => `<button data-seek="${p.at[0] + 15}"><b>${layers[i]}</b>${layersOfInk[i]}　↗</button>`).join('')}</div><article class="foFact"><b>林乔安　/　台下</b><p>${effect(s) ? '录音带播完了。第一排，许晴的座位仍然空着。' : '许晴在第一排向青龙举起了手。跟她第一次参加记者会时一样。'}</p></article>`
  },
  report(s, r) {
    const o = s.ops
    return score(s, r, [
      ['各归其位', o.parts.length === 3, '同时重演三条走位', 150],
      ['脚步之后', !!s.found.whisper, '听清追问和回答', 105],
      ['无人重录', o.retakes === 0 && o.play.length === 3, '每条声轨一次通过', 100],
      ['话筒没关', !!s.found.whisper && !o.retakes, '一次合演，耳语清晰', 145],
    ])
  },
  path: (s) => [String(s.ops.parts[0].indexOf(s.ops.marks[0]) === 0 ? 'first' : 'later'), s.exit],
  routes: {
    label: '人声',
    rows: { first: '首拍就位', later: '中途接通' },
    cols: { full: '向全场公开', private: '先给许晴' },
    hint: '青龙什么时候到自己的收音器？原声先交给谁？',
  },
  imprint: (s) => ({
    full: s.exit === 'full',
    quiet: !!s.found.whisper,
    empty: s.ops.gap[0],
    spot: s.ops.parts[2].at(-1),
  }),
  story(s) {
    return (
      (s.exit === 'full'
        ? '青龙请两方播出整段原声，随后把指挥耳机交给墨子。「我同意过代读。我没问过她。」'
        : '他把签过名的原声封给许晴，两方各留一份。收件回执上，签名旁多了三个字。「我不同意。」') +
      (s.found.whisper
        ? '\n许晴给他留了一句话。「我爸答应过我，让我自己决定。我还以为你也记得。」'
        : '\n听不清的地方，许晴在抄本上画了两条空线。「别替我补。」')
    )
  },
  epilogue:
    '墨子翻到分轨登记的最后一页。晚报、美方代表团、第三方听证席，各有一个联络人。三张照片是同一个人。',
}
export function interval(o, j) {
  const w = 1184 / o.gap.length
  return { w: w - 11, x: W2 + (j + 0.5 - o.gap.length * 0.5) * w, y: 891 }
}
const W2 = 793
