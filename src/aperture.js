import {
  act,
  axis,
  dist,
  face,
  find,
  here,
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
import { pressCast } from './contacts.js'
import { drawBridge, lensPair } from './arcade.js'

// Running units are feet on the floor, not toolbar slots. The lanes
// are perpendicular to the optical axis. Each camera projects the
// plane of the open newspaper against a different target plane.
const bands = ['窗下', '北侧', '桥心', '南侧', '栏旁']
export const lights = ['窗光', '顶灯', '水光']
export const faces = ['日期', '船票', '署名']
const texts = [
  '17:38，传递方提前填好了接收时间。',
  '三张联票。最后一个座位既没有姓名，也没有目的地。',
  '「白狐　代申请」，旁边有顾南桥的修订记号。',
]
export const lane = (i) => 390 + i * 80
const x = [696, 1093, 246]
export function position(id, value) {
  return point(x[id], lane(id === 0 ? value : 2 * value))
}
const values = (list) => list.map((a, i) => [i, a])
const trio = ['窗', '中', '栏']
const poses = ['screen', 'shutter', 'light']
export const distinct = (o) => new Set(o.frames.map((f) => f.angle)).size

export const phases = ['第一层光', '另一道来光', '盲区会变', '谁留在照片里']
export const opponentX = 1371
function create(s) {
  const o = s.ops
  const prev = o.context?.oriole
  const start = (s.edition + (prev?.counter ? 2 : prev?.nod ? 0 : prev?.seen ? 1 : 3)) % 5
  const from = prev?.counter
    ? '我把他低头看校样，当成了他在答我。'
    : prev?.nod
      ? '我看见老段点头。后来才知道他听懂了多少。'
      : prev?.seen
        ? '我没等到那个点头。'
        : '隔着电车，我不能断定他看见了多少。'
  const why = prev?.pair?.endsWith('stay')
    ? '他们盯着我折报纸，没看见楼上有人在等。'
    : '我往天桥走。楼上等我们的是另一个人。'
  Object.assign(o, {
    plan: { light: 0, screen: 2, shutter: 1, verdict: null },
    notes: [],
    frames: [],
    roll: [],
    foul: 0,
    turn: 0,
    ward: teamMember([opponentX, lane(start), Math.PI], 3),
    lock: start,
    direction: (s.edition + start) % 2 === 0 ? 1 : -1,
    opening: from + why,
    colors: [0, 1, 2].map((i) => (i + s.edition + (prev?.stamp || 0)) % 3),
  })
  o.ward.role = 'ward'
  s.team = [
    [614, 731, -0.6],
    [1086, 401, 2.9],
    [255, 567, 0.1],
  ].map(teamMember)
  for (const [a, role] of s.team.map((a, i) => [a, ['gu', 'duan', 'lin'][i]])) a.role = role
}
export function stations(s) {
  const p = s.ops.plan
  return [0, 1, 2].map((i) => position(i, p[poses[i]]))
}
function travel(s) {
  const o = s.ops
  return (s.hard ? 56 : 38) + (o.phase === 2 ? 5 : 0)
}
export function track(s, t) {
  const o = s.ops
  let u = (t - 0.5) * 2 * o.direction
  if (o.phase === 2) {
    // A photographer who twice saw a newspaper changes direction in
    // mid-search. Only a look at the far end of his path reveals this.
    u = o.direction * (1 - 2 * Math.abs(2 * t - 1))
  }
  return point(opponentX, lane(o.lock) + travel(s) * u)
}
export function project(a, target, barrier) {
  const part = (barrier.x - target.x) / (a.x - target.x)
  return point(barrier.x, mix(target.y, a.y, part))
}
export function measure(actor, camera, witness, ward) {
  const interception = project(ward, witness, actor)
  const copy = project(camera, witness, actor)
  const gap = Math.abs(copy.y - actor.y),
    cover = Math.abs(interception.y - actor.y)
  // The lens needs both page corners while the other view must lose
  // both cheeks. A tangent never counts as a complete safe portrait.
  return { copy, interception, gap, cover, clear: gap >= 62, safe: cover <= 57 }
}
export function scan(s, dest = stations(s)) {
  const [g, d, l] = dest
  const rays = Array.from({ length: 31 }, (_, i) => measure(g, d, l, track(s, i / 30)))
  const worst = rays.reduce((a, b) => (a.cover > b.cover ? a : b))
  return { ...worst, safe: rays.every((e) => e.safe), clear: rays.every((e) => e.clear), rays }
}
export const verdict = (a) => (!a.safe ? '外侧会拍到人' : !a.clear ? '校样也被挡住' : '只见纸，不见人')
export function rethink(s) {
  // Ward predicts from his last two obstructed views. He cannot read
  // upcoming plans. Each new location is announced before the next try.
  const o = s.ops
  const last = o.notes.at(-1)
  const tried = o.notes.slice(-2).map((e) => e.lock)
  const rank = [0, 1, 2, 3, 4]
    .map((i) => {
      const dx = Math.abs(lane(i) - last.block)
      const reverse = (i - o.lock) * o.direction
      let value = dx * 0.61 + Math.abs(i - o.lock) * 25 + (reverse > 0 ? 18 : 0)
      if (tried.includes(i)) value -= 210
      if (Math.abs(i - o.lock) > 3 && s.edition % 3 === 1) value -= 225
      if (i === o.lock && last.safe) value -= 400
      if (s.hard && Math.abs(i - o.lock) === 3) value += 93
      return { i, value }
    })
    .sort((a, b) => b.value - a.value || a.i - b.i)
  const next = rank[0].i
  o.direction = next > o.lock ? -1 : 1
  o.lock = next
  o.rank = rank
}
function begin(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 3) {
    o.verdict = p.verdict
    const [g, d, l] = s.team
    // Lin has withdrawn from the frame of her own accord. Only an
    // editor's face or a cropped empty rail can be made public.
    walkTo(l, point(71, 544))
    walkTo(g, p.verdict === 'author' ? point(710, 554) : point(461, 737))
    walkTo(d, point(1032, 568))
    walkTo(o.ward, point(1550, 483))
    o.ready = null
    return
  }
  o.ready = null
  o.current = {
    light: p.light,
    subject: o.colors[p.light],
    start: s.tick,
    path: stations(s),
    clear: 0,
    exposed: 0,
    trace: [],
  }
  const [g, d, l] = s.team
  const rest = track(s, 0)
  for (const [id, dest] of o.current.path.entries()) {
    const a = s.team[id]
    walkTo(a, dest)
    act(s, a, 'walk', true)
  }
  walkTo(o.ward, rest)
  act(s, o.ward, 'walk', true)
  log(
    s,
    '林乔安',
    '到' + lights[p.light] + '里去',
    '这一层可以读到「' + faces[o.current.subject] + '」。',
    1,
  )
}
export function cueTick(s) {
  return s.ops.ready == null ? null : s.tick - s.ops.ready
}
function routine(s) {
  const o = s.ops,
    p = o.plan,
    w = o.ward,
    [g, d, l] = s.team
  if (o.ready == null) {
    let ready = true
    for (const a of [...s.team, w]) {
      if (!move(s, a, a === l ? 121 : a === w ? 156 : 139)) {
        ready = false
        continue
      }
      a.moving = false
      face(a, axis(a, a === l || a === g ? d : l))
      act(s, a, 'idle')
    }
    if (ready) o.ready = s.tick
    return
  }
  const t = cueTick(s),
    v = o.current
  const cuts = [g, d, l, w]
  for (const a of cuts) face(a, axis(a, a === l || a === g ? d : l))
  for (const [a, at] of [
    [g, 2],
    [w, 7],
    [d, 12],
    [l, 16],
  ]) {
    if (t === at) act(s, a, 'up', true)
    if (t === at + 19 && (a !== l || v.check?.safe)) act(s, a, 'hold', true)
  }
  if (t === 18) {
    v.check = scan(s, s.team)
    delete v.check.rays
    if (!v.check.safe) {
      act(s, l, 'idle', true)
      log(s, '林乔安', '先收回去', '换个角度。他会从报纸边上看见我。', 3)
    }
  }
  if (t === 36)
    log(
      s,
      '段砚',
      v.check.safe ? '开始过片' : '暂停过片',
      v.check.safe ? '两台相机看的是同一个人。' : '别把证人卷进来。',
      2,
    )
  if (t >= 36 && t <= 66) {
    const old = here(w)
    Object.assign(w, track(s, (t - 36) / 30))
    w.stride += dist(old, w) / 10.15
    face(w, axis(w, l))
    const ray = measure(g, d, l, w)
    v.trace.push([s.tick, ray.safe, ray.clear])
    if (ray.safe) v.clear++
    if (ray.clear && v.check.safe) v.exposed++
    if (t === 48 && v.check.safe && ray.clear)
      log(s, '段砚', '留下一张近照', lights[p.light] + '透出了' + faces[v.subject] + '。', 1)
  }
  if (t === 67) {
    v.success = v.clear === 31 && v.exposed === 31
    v.end = s.tick
    o.notes.push({ lock: o.lock, block: g.y, safe: v.clear === 31, light: v.light })
    if (o.notes.length > 3) o.notes.shift()
    if (v.success) {
      const f = v.subject
      find(s, ['date', 'ticket', 'signer'][f], faces[f] + ' · ' + lights[v.light], texts[f])
      o.frames.push({ t: s.tick - 18, light: v.light, id: f, angle: p.shutter })
      if (distinct(o) === 3)
        find(
          s,
          'mirror',
          '三处倒影',
          '三个角度倒推出，外侧摄影师的相机系着第三张船票的空白票套。他手里有一联。',
        )
    } else {
      o.foul++
      log(
        s,
        '顾南桥',
        '先别急着拍',
        v.clear !== 31 ? '还得多挡住一边。' : '脸挡住了，可连文件一起挡住了。',
        3,
      )
    }
    o.roll.push(v)
    if (o.roll.length > 8) o.roll.shift()
  }
  if (t === 69) for (const a of cuts) if (a !== l || v.check.safe) act(s, a, 'down', true)
  if (t === 87) for (const a of cuts) act(s, a, 'idle', true)
  if (t < 91) return
  const phase = o.frames.length
  o.ready = null
  o.turn++
  if (phase === 3) {
    find(s, 'back', '底片边缘', '报纸背后沾了显影液。上面有一条手写校对指令，落款是顾南桥。')
    stop(s, 3, '他把相机递给段砚。「再拍一张。这回我站在前面。」')
    return
  }
  rethink(s)
  log(
    s,
    '外侧摄影师',
    '绕向' + bands[o.lock],
    s.hard ? '他记下了两次被挡住的位置。' : '他在找上一次报纸没挡住的角度。',
    3,
  )
  if (v.success) {
    p.light = [0, 1, 2].find((k) => !o.frames.some((e) => e.light === k))
    const name = ['林乔安', '段砚'][phase - 1]
    log(
      s,
      name,
      phase === 1 ? '我把报告交给你。' : '你把自己的名字也藏了？',
      phase === 1 ? '但家人的地址不能出现在晚报上。' : '顾南桥没答，把报纸反过来举。',
      1,
    )
  }
  stop(
    s,
    phase,
    !v.success
      ? '试拍未收录。光区保留，留意对面已经换位。'
      : phase === 1
        ? '对面的镜头换位了。接下来想读哪一层？'
        : '最后一次，他会在半途折返。',
  )
}
function tick(s) {
  const o = s.ops,
    [g, d, l] = s.team
  if (o.phase < 3) return routine(s)
  if (o.ready == null) {
    let ready = true
    for (const a of [...s.team, o.ward]) {
      if (!move(s, a, 157)) {
        ready = false
        continue
      }
      face(a, axis(a, a === d ? g : d))
      act(s, a, 'idle')
    }
    if (ready) o.ready = s.tick
    return
  }
  const age = s.tick - o.ready
  if (age === 6) {
    act(s, d, 'up', true)
    act(s, g, o.verdict === 'author' ? 'idle' : 'up', true)
  }
  if (age === 24) {
    act(s, d, 'hold', true)
    log(s, '顾南桥', '等我抬头', '当年我把她的获奖照片撤下来，她以为我想抢她的署名。', 1)
  }
  if (age === 48) {
    find(
      s,
      'negative',
      '第四张照片',
      o.verdict === 'author'
        ? '顾南桥本人在镜头里，脚边是摊开的换版申请。'
        : '只有他握住的纸角，铅字时间和右下的排字编号仍然清楚。',
    )
    s.exit = o.verdict
    s.end = 'won'
  }
}
function board(s) {
  const o = s.ops,
    p = o.plan,
    k = o.phase
  if (k === 3)
    return {
      title: phases[3],
      lead: o.hint,
      task: '三层已齐 · 谁在镜头里作证',
      showEvidence: false,
      rows: [
        menuRow(
          'verdict',
          '最后一张底片',
          [
            ['author', '顾南桥出镜', '他承担责任。晚报将暂停他的采访证。'],
            ['plain', '只拍排字章', '保留他的采访身份，下一位证人要补齐出处。'],
          ],
          { agent: 0 },
        ),
      ],
      cue: '林乔安已经退出取景范围。两种决定都可以拿到最高评价。',
      action: '拍第四张',
    }
  const a = scan(s)
  return {
    title: phases[k],
    lead: o.hint || '别让外侧摄影师拍到她。段砚的镜头必须看得见纸。',
    task: '取景 · ' + o.frames.length + '/3　外侧 → ' + bands[o.lock],
    rows: [
      menuRow(
        'light',
        '林乔安 · 选光区',
        lights.map((x, i) => [
          i,
          x,
          '显出' + faces[o.colors[i]] + '。',
          o.frames.some((q) => q.light === i),
        ]),
        { agent: 2 },
      ),
      menuRow('screen', '顾南桥 · 展报', values(bands), { agent: 0 }),
      menuRow(
        'shutter',
        '段砚 · 不同机位 ' + distinct(o) + '/3',
        trio.map((x, i) => [
          i,
          x + (o.frames.some((f) => f.angle === i) ? ' ✓' : ''),
          o.frames.some((f) => f.angle === i) ? '此处已有底片。' : '三处各一张可拼出倒影。',
        ]),
        { agent: 1 },
      ),
    ],
    cue: s.hard
      ? '沿两条来光检查边缘。遮住全部红线，避开蓝线。'
      : a.safe && a.clear
        ? '两条光路合适，可以拍了。'
        : verdict(a) + '。移动报纸或相机再看。',
    action: '分头就位，拍照',
  }
}
export const aperture = {
  key: 'aperture',
  number: 7,
  name: '借我一双眼',
  time: '17:42',
  area: '七路天桥 · 回叙',
  art: 'arcade',
  stages: phases,
  desc: '站在黄雀这边，让同一个人只出现在她同意的照片里。',
  intro:
    '现在，你是黄雀。时间回到 17:42，晚报校对员段砚在桥上等你。美方海洋项目联络员林乔安带着三层水印的撤回单，她只允许拍文件。',
  leadIn(s) {
    const prev = s.ops.context?.oriole
    if (!prev) return this.intro
    return (
      '回到 17:42。你是黄雀，顾南桥。' +
      s.ops.opening +
      '这是我留给白狐的三张底片。美方联络员林乔安只允许拍手上的文件。'
    )
  },
  voice: ['顾南桥', '你们以为我举起两根手指，是叫老段改道。是。可我想护住的人，就站在你们头顶。'],
  brief: '让林乔安分别走进三处光区。每次让顾南桥挡住外侧镜头，段砚单独拍下水印。',
  traits: (s) => [
    ['红线 · 拦住', '报纸要挡住外侧摄影师移动时的全部角度。'],
    ['蓝线 · 放过', '段砚只拍文件，避开报纸即可。'],
  ],
  help: [
    ['换一双眼', '这一关指挥顾南桥、段砚和林乔安。上一关拿到的底片记录了电车通过后的两分钟。'],
    [
      '先看站位',
      '三条纵列是林乔安、顾南桥、段砚的活动区。点任意标记或右侧选项换位置。左侧证人每轮选择一个未拍的光区。',
    ],
    [
      '双镜头',
      '两条红色虚线是外侧摄影师能走到的两端。让两条线都穿过报纸，蓝线从边上绕开。近景中，左半是段砚的取景，右半是对面能看到的东西。',
    ],
    [
      '万一站错了',
      '林乔安会先收回证明，重新安排。外侧摄影师会记住上次的障碍位置。专家难度下他移动范围更大，近景只预告某一刻。',
    ],
    [
      '不留人像',
      '三个不同机位各拍一次，三次试拍全合格。三张底片能拼出对面窗上的倒影。最后一张取景决定后续证词。',
    ],
  ],
  challenge: '不留人像',
  create,
  begin,
  tick,
  board,
  people: () => pressCast,
  draw: drawBridge,
  close: lensPair,
  showClose: (s) => s.ops.phase < 3,
  tap(s, pt, { choose, say }) {
    if (s.ops.live || s.ops.phase === 3) return false
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < (i === 0 ? 5 : 3); j++) {
        const dest = position(i, j)
        if (Math.abs(pt.x - dest.x) < 100 && Math.abs(pt.y - dest.y) < (i === 0 ? 40 : 63)) {
          if (i === 2 && s.ops.frames.some((x) => x.light === j)) say('这处光已经拍过。')
          else choose(poses[i], j)
          return true
        }
      }
    return false
  },
  panel(s) {
    const o = s.ops
    if (o.phase === 3)
      return `<div class="contactReel">${o.frames.map((x) => `<button data-seek="${x.t}"><b>${lights[x.light]}</b>${faces[x.id]}</button>`).join('')}</div>`
    return ''
  },
  report(s, r) {
    const o = s.ops
    return score(s, r, [
      ['三次取景', o.frames.length === 3, '在三种光线下取证', 150],
      ['拼出倒影', distinct(o) === 3, '三处机位各一张', 90],
      ['一镜到底', !o.foul, '每处一次合格', 100],
      ['不留人像', o.frames.length === 3 && distinct(o) === 3 && !o.foul, '三机位，一次合格', 160],
    ])
  },
  path: (s) => [lights[s.ops.frames[0].light], s.exit],
  routes: {
    rows: { 窗光: '先窗光', 顶灯: '先顶灯', 水光: '先水光' },
    cols: { author: '顾南桥出镜', plain: '排字章' },
    hint: '从任一处光区开始，留下不同的第四张照片。',
  },
  imprint: (s) => ({
    author: s.exit === 'author',
    sequence: s.ops.frames.map((f) => f.light),
    protected: !s.ops.foul,
    mirror: !!s.found.mirror,
  }),
  story(s) {
    return (
      (s.exit === 'author'
        ? '顾南桥放低报纸，让段砚拍清了脸。次日，晚报收回了他用了三十年的采访证。'
        : '段砚把取景框压到纸边。「顾老师，下次您自己跟她解释。」') +
      '\n林乔安翻开背页。白狐担保撤回名册时，还替许晴申请了匿名。等到第二次送审，许晴的名字又出现了。'
    )
  },
  epilogue: '空座联上，许晴的字条只写了一句。「老顾，你告诉她，我有权替自己签字。」',
}
