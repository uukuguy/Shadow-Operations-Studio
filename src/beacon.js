import {
  act,
  axis,
  clip,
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
import { pressCast, civilians } from './contacts.js'
import { operatives } from './cast.js'
import { bay, fieldGlass } from './seascape.js'

// The three marks sit at 1/3, 1/2 and 2/3 of the span. Record a
// sighting only at the end of a movement. No real-time shutter input.
export const spans = [1 / 3, 0.5, 2 / 3]
export const names = ['沙洲', '海心', '听潮']
export const hull = ['青艇', '黄艇']
export const windows = ['甲', '乙', '丙']
export const orders = ['下锚', '顺流', '逆流']
export const posts = [0, 1, 2]
export const crew = [
  { ...operatives[2], face: 2, color: '#78ffe0' },
  { ...pressCast[2], color: '#ffcd72' },
  civilians[0],
]
export const berth = (id, at) => point(392 + 802 * id, 165 + 139 * at)
export const pole = (o, id) =>
  point(392 + 802 * spans[id], 165 + 139 * (o.dial[id] / (id === 1 ? 2 : 3)))
export const banner = (i) => point(310 + 483 * i, 425)
export const sense = (stream) => (stream > 0 ? '向南 ↓' : '向北 ↑')
const stages = ['入湾', '第一束光', '最后一盏', '倒置的底片', '谁来更正']
const charts = [
  [5, 4, 8, 1, 0, 0],
  [4, 5, 9, 1, 0, 0],
  [4, 4, 8, 1, 0, 0],
  [4, 3, 9, 4, 1, 1],
  [3, 5, 8, 0, 1, 2],
  [4, 2, 8, 1, 0, 0],
  [7, 3, 8, 4, 0, 1],
  [5, 5, 9, 1, 0, 2],
  [9, 4, 7, 0, 1, 0],
  [5, 6, 4, 0, 3, 1],
  [4, 3, 6, 3, 4, 3],
  [4, 4, 7, 3, 4, 3],
]
const cycles = [
  [1, 1, -1, -1],
  [1, -1, 1, -1],
  [1, -1, -1, 1],
  [1, 1, 1, -1, -1, -1],
]
export const stream = (o, n = 0) => o.wave[(o.moves + n) % o.wave.length]
export const count = (n) => posts.reduce((a, i) => a + ((n >> i) & 1), 0)
export const read = (o, i) => !!(o.kept & (1 << i))
const fileKey = (i) => 'face' + i
const dock = [point(500, 898), point(792, 861), point(1074, 899)]
const land = [point(683, 891), point(816, 856), point(953, 900)]
function create(s) {
  const o = s.ops,
    context = o.context?.letters
  const j = (s.edition + (context?.first || 0) * 3) % 12
  const [a, b, c, x, y, k] = charts[j]
  const flip = context?.joint === false
  // Both mirrorings preserve incidence and the number of orders.
  const mirrorX = (j % 4 === 2) !== flip
  const mirrorY = j % 3 === 1
  const dial = mirrorX ? [c, b, a] : [a, b, c]
  const station = mirrorX ? [y, x] : [x, y]
  const perm = (j + (o.context?.ferry?.name ?? 1)) % 3
  Object.assign(o, {
    station: mirrorY ? station.map((k) => 4 - k) : station,
    dial: mirrorY ? dial.map((d, i) => (i === 1 ? 8 : 12) - d) : dial,
    wave: cycles[k].map((d) => (mirrorY ? -d : d)),
    plan: { west: 0, east: 0, film: 0, face0: 0, face1: 0, face2: 0, sign: null },
    boats: [],
    kept: 0,
    moves: 0,
    tows: 0,
    cooling: false,
    legs: [],
    photos: [],
    both: 0,
    trip: null,
    wrong: 0,
    forged: perm,
    negatives: posts.map(
      (i) => ((i + j + (o.context?.ferry?.live === false ? 1 : 0)) % 3 === 0) !== !!(j % 2),
    ),
  })
  o.boats = o.station.map((v, i) => ({ ...berth(i, v), id: i, face: i ? Math.PI : 0, trail: [] }))
  s.team = dock.map((p, i) => {
    const a = teamMember([p.x, p.y, -Math.PI / 2], i)
    a.role = ['operator', 'lin', 'xu'][i]
    return a
  })
  o.ward = teamMember([1341, 876, Math.PI], 3)
  o.ward.role = 'ward'
}
const keys = ['west', 'east']
export const destination = (o, i, n) => o.station[i] + stream(o) * n
export const outside = (n) => n < 0 || n > 4
export function plot(o, p = o.plan) {
  const dir = [p.west, p.east]
  const target = dir.map((n, i) => destination(o, i, n))
  let reason = ''
  if (dir[0] === -1 && dir[1] === -1) reason = '一艘拖船只能帮一边。让另一艘艇顺流或下锚。'
  else if (o.cooling && dir.includes(-1)) reason = '拖船正在收缆，下一潮再叫它。'
  else if (target.some(outside)) reason = '已经到航道尽头，请下锚或回到湾内。'
  const [x, y] = target
  const offsets = [2 * x + y, x + y, x + 2 * y].map((d, i) => d - o.dial[i])
  const sights = posts.filter((i) => !offsets[i])
  const fresh = reason ? [] : sights.filter((i) => !read(o, i))
  const bits = fresh.reduce((a, i) => a | (1 << i), 0)
  return { target, dir, reason, tow: dir.indexOf(-1), offsets, sights, fresh, bits }
}
export function negative(o, i) {
  const back = o.negatives[i] !== Boolean(o.plan[fileKey(i)])
  // Flipping the entire negative moves the tower as well as the knot.
  return { back, stringLeft: back !== (o.forged === i) }
}
const press = ['墨子', '林乔安', '许晴']
const photoText = [
  ['沙洲 · 温度值', '取样机在 21:38 正常回传了最后一组水温数据。'],
  ['海心 · 手写签名', '21:39，沈澜亲自在值班簿上签了「暂停公开传输」。'],
  ['听潮 · 图片社底片', '浮标上的编号与沃德今早在堤上连拍的三帧原片一致。三份简报各取一张。'],
]
const slip = ['21:38，温度读数还在变。', '表背面有人签了字。', '三张底片上都有我的伞。']
function begin(s) {
  const o = s.ops
  if (o.phase >= 3) {
    o.trip = { from: s.tick, ready: null, plate: o.plan.film }
    const final = o.phase === 4
    for (const [i, a] of s.team.entries()) {
      const p = final ? [point(819, 917), point(964, 855), point(1105, 899)][i] : land[i]
      walkTo(a, p)
      act(s, a, 'walk', true)
    }
    if (final) walkTo(o.ward, point(1224, 869))
    act(s, o.ward, final ? 'walk' : 'down', true)
    return
  }
  const v = (o.trip = { ...plot(o), from: s.tick, stream: stream(o), start: [...o.station], shot: null })
  const msg = v.tow === -1 ? (v.dir[0] || v.dir[1] ? '顺潮而行' : '双艇下锚') : hull[v.tow] + '拖带逆行'
  log(s, '北堤', msg, '青艇去 ' + (v.target[0] + 1) + ' 位，黄艇去 ' + (v.target[1] + 1) + ' 位。', 2)
  for (const [i, a] of s.team.entries()) act(s, a, ['tablet', 'listen', 'up'][i], true)
  act(s, o.ward, 'up', true)
}
const smooth = (t) => t * t * (3 - 2 * t)
function glide(s) {
  const o = s.ops,
    v = o.trip,
    k = s.tick - v.from
  const start = 17,
    end = 70,
    t = smooth(clip((k - start) / (end - start)))
  for (const a of s.team) {
    const target =
      a.id === 0 ? o.boats[v.tow === -1 ? 0 : v.tow] : a.id === 1 ? o.boats[1] : pole(o, v.fresh[0] ?? 1)
    face(a, axis(a, target))
  }
  face(o.ward, axis(o.ward, s.team[2]))
  for (const b of o.boats) {
    const i = b.id
    const direction = v.stream * v.dir[i]
    const p = berth(i, mix(v.start[i], v.target[i], t))
    b.x = p.x + (i ? 1 : -1) * Math.sin(Math.PI * t) * (v.dir[i] === -1 ? 26 : v.dir[i] ? 16 : 0)
    b.y = p.y
    face(b, direction && k < end ? (direction * Math.PI) / 2 : i ? Math.PI : 0, 0.132)
    if (k > start && t < 1 && direction && k % 2 === 0) b.trail.push(point(b.x, b.y))
    if (b.trail.length > 14 || (k > end && b.trail.length)) b.trail.shift()
  }
  if (k === 44) {
    act(s, s.team[1], 'up', true)
    act(s, s.team[2], 'listen', true)
  }
  if (k === 76) {
    act(s, s.team[0], 'camera', true)
    act(s, o.ward, 'hold', true)
  }
  if (k === 90) {
    v.shot = s.tick
    if (v.fresh.length > 1) o.both++
    for (const i of v.fresh) {
      find(s, 'wave' + i, ...photoText[i])
      o.photos.push({ i, t: s.tick, turn: o.moves + 1, station: v.target.slice() })
      log(s, press[i], slip[i], photoText[i][1], 1)
    }
    if (!v.fresh.length)
      log(
        s,
        '测量艇',
        '换到新的测线',
        v.sights.length ? '这枚标已经取过样。' : '浮标偏离了两艘船的连线。',
      )
    o.kept |= v.bits
  }
  if (k < 116) return
  o.moves++
  o.station = v.target
  if (v.tow !== -1) o.tows++
  o.cooling = s.hard && v.tow !== -1
  o.legs.push({ t: v.shot, from: v.start, to: v.target, drift: v.stream, tow: v.tow, bits: v.bits })
  o.trip = null
  o.plan.east = o.plan.west = 0
  for (const a of [...s.team, o.ward]) act(s, a, 'idle', true)
  if (o.kept === 7) {
    find(
      s,
      'press',
      '堤上的三张连拍',
      '沃德说拍摄只用了半秒。许晴记得，当时风向没变，伞柄的蓝线朝东，灯塔在西。',
    )
    stop(s, 3, '三张底片，一张换过伞柄。先对准灯塔，再查蓝线。')
  } else {
    const say = v.fresh.length
      ? v.fresh.map((i) => names[i]).join('、') + '已入镜。'
      : '本潮没有拍到新浮标。'
    stop(s, count(o.kept), say + (o.cooling ? '拖船收缆一潮。' : '下一潮' + sense(stream(o)) + '。'))
  }
}
function verify(s) {
  const o = s.ops,
    v = o.trip
  if (v.ready == null) {
    let arrived = true
    for (const a of [...s.team, o.ward]) {
      if (!move(s, a, 129)) {
        arrived = false
        continue
      }
      a.moving = false
      const target = a.id === 3 ? s.team[2] : a.id === 2 ? o.ward : s.team[2]
      face(a, axis(a, target))
      if (a.behavior === 'walk') act(s, a, 'idle')
    }
    if (arrived) v.ready = s.tick
    return
  }
  const t = s.tick - v.ready
  if (o.phase === 3) {
    if (t === 6) {
      act(s, s.team[2], 'motion', true)
      act(s, s.team[0], 'inspect', true)
    }
    if (t === 23) act(s, s.team[1], 'up', true)
    if (t === 36) {
      if (v.plate === o.forged) {
        find(
          s,
          'glue',
          '底片' + windows[v.plate] + ' · 接缝',
          '伞柄朝向与原片不合。图片社的原片里，许晴手里还拿着值班证。简报却把她写成了私下登船的游客。',
        )
        o.traced = { t: s.tick, i: v.plate }
        log(
          s,
          '沃德',
          '原片上她拿着值班证。',
          '他们给我看过成片。我知道照片不对，可那天我刚成了正式摄影师。',
          3,
        )
      } else {
        o.wrong++
        log(s, '许晴', '这一张是真的。', '试着让灯塔都在左边。我的线头，应该指向右边。', 3)
      }
    }
    if (t < 67) return
    o.trip = null
    if (!s.found.glue) {
      stop(s, 3, '这张整幅翻过来仍然对得上。找灯塔和线头在同一侧的。')
      return
    }
    stop(s, 4, '设备仍在运转。沈澜接通了电话。「直播画面，是我关的。」')
    return
  }
  if (t === 4) {
    act(s, o.ward, 'up', true)
    act(s, s.team[2], 'up', true)
  }
  if (t === 24) {
    act(s, s.team[0], 'ear', true)
    log(
      s,
      '沈澜',
      '水温可以公开。渔船的位置不行。',
      '跑船的人把坐标给我，是信我。这些地方，他们一家要靠着吃一辈子。',
      1,
    )
  }
  if (t === 54) {
    act(s, o.ward, 'down', true)
    act(s, s.team[1], 'motion', true)
    log(s, '林乔安', '停的是给媒体的画面。', '两国的观测员都还在自己的岗位上。', 1)
  }
  if (t === 86) {
    s.exit = o.plan.sign
    s.end = 'won'
  }
}
function tick(s) {
  if (s.ops.phase < 3) glide(s)
  else verify(s)
}
export const targetMoves = (s) => (s.hard ? 6 : 5)
const yaw = (d) => (d === 1 ? '↓' : d === -1 ? '↑' : '')
export function viewNote(o, i) {
  const { back, stringLeft } = negative(o, i)
  return (back ? '灯塔在右' : '灯塔在左') + '，线头' + (stringLeft ? '朝左' : '朝右')
}
function board(s) {
  const o = s.ops,
    p = o.plan
  if (o.phase === 4)
    return {
      title: '谁关了直播',
      lead: o.hint,
      task: '两份更正都隐去渔船位置。谁先开口？',
      rows: [
        menuRow('sign', '署名更正', [
          ['photo', '沃德交原片', '他承认看过假照片。图片社将复核他的全部作品。'],
          ['sea', '沈澜交日志', '她说明停播经过，新一季的海试资格要重新审核。'],
        ]),
      ],
      cue: '署名者将在听证会出席。两种选择得分相同。',
      action: '送交听证席',
      showEvidence: false,
    }
  if (o.phase === 3) {
    const id = p.film
    return {
      title: '谁动了伞柄',
      lead: o.hint,
      task: '朝海看，灯塔在左。蓝线的长头应朝右。',
      rows: [
        menuRow(
          'film',
          '可疑的底片',
          windows.map((w, i) => [i, w, viewNote(o, i)]),
        ),
        menuRow(fileKey(id), '底片' + windows[id], [
          [0, '收到的样子'],
          [1, '左右翻面'],
        ]),
      ],
      cue: '翻面不扣分。可以逐张调整，也可以点画面换片。选好后再送检。',
      action: '送检 ' + windows[id] + ' 片',
    }
  }
  const v = plot(o, p),
    water = stream(o)
  const hint = s.hard
    ? '停稳后，只有两艇连线穿过靶心的浮标能入镜。'
    : v.fresh.length
      ? '本潮对准 ' + v.fresh.map((i) => names[i]).join('、') + '。'
      : '白线穿过标底的圆心才能拍到新浮标。'
  const cap = targetMoves(s)
  return {
    title: '第 ' + (o.moves + 1) + ' 潮　' + sense(water),
    lead: o.hint || '两艇连线穿过标底圆心。点岸边的数字，或给艇下令。',
    task:
      '已拍 ' +
      count(o.kept) +
      ' / 3　·　' +
      (o.cooling ? '收缆中' : '拖船可用') +
      '　·　目标 ' +
      cap +
      ' 潮',
    rows: keys.map((k, i) =>
      menuRow(
        k,
        hull[i] + ' · ' + (i ? '东' : '西') + '岸',
        [0, 1, -1].map((d, j) => {
          const x = destination(o, i, d)
          return [
            d,
            orders[j] + yaw(water * d),
            o.station[i] + 1 + ' 位 → ' + (x + 1) + ' 位',
            outside(x) || (d === -1 && o.cooling),
          ]
        }),
        { agent: i },
      ),
    ),
    cue: hint + '同一潮对准两枚新标，可争取「一线双灯」。',
    block: v.reason,
    action: v.dir.some(Boolean) ? '两艇同时行动' : '下锚等一潮',
  }
}
export const beacon = {
  key: 'beacon',
  number: 11,
  name: '灯灭以后',
  time: '21:40',
  art: 'cove',
  area: '望潮湾',
  stages,
  desc: '传回岸上的画面忽然一片漆黑。关了灯的人，还在等我们把船开出去。',
  intro:
    '屏幕熄灭，先声说海上设备全部停机。两艘测量艇分守东西两侧，试着让它们从浮标两面同时取景。三枚都要查清。',
  leadIn(s) {
    const ctx = s.ops.context
    const intro = ctx.tide?.full
      ? '沈澜把清晨那张完整底片交给了墨子。'
      : '望潮湾的第一枚浮标，是沈澜今早亲手放下的。'
    return intro + this.intro
  },
  voice: ['沈澜', '墨子，从上船头一天起，我就没让这些灯灭过。你们得自己看一眼。'],
  brief:
    '每潮一次，同时给两艘艇下令。按潮走，或让一侧下锚。拖船只能帮一艘艇逆流。到位后，连接两艇的线穿过哪枚标的圆心，就拍下哪枚标。',
  traits: (s) => [
    ['看水面', '白线预报两艇停下后的取景方向。两侧数字是可选位置。上北下南。'],
    [
      '共用拖船',
      s.hard
        ? '一次只能拖一艘船。用过后要休息一潮，双艇可以同时下锚。'
        : '同一潮内只允许一艘艇逆流。两艘艇也能一起等到下一潮。',
    ],
  ],
  help: [
    [
      '从岸边的数字开始',
      '每一侧只有五处取景位。青艇在左，黄艇在右。先看本潮箭头，再看白线在哪儿穿过浮标。把线放到标底圆心上。',
    ],
    [
      '移动一档或留在原地',
      '顺流向箭头方向移动一位，逆流相反，下锚就留在原地。也可以直接点两岸的数字，自动换算成指令。',
    ],
    [
      '拖船',
      '同一潮内最多让一艘艇逆流。专家难度下，拖船收缆时不能逆流。潮向会按预报循环，不会在你读图时改变。',
    ],
    [
      '一线双灯',
      '在一潮里拍到两枚尚未记录的浮标。标准五潮内，专家六潮内，集齐三份记录并一次找出动过的底片，拿到满分。',
    ],
    [
      '翻面',
      '从堤岸面朝海湾，灯塔在左，许晴黄伞柄的长线头在右。翻过整张照片会同时改变灯塔和线头的位置。如果只改过一处呢？',
    ],
  ],
  challenge: '一线双灯',
  people: () => crew,
  create,
  begin,
  tick,
  board,
  dock: true,
  draw: bay,
  close: fieldGlass,
  showClose: (s) => s.ops.phase < 4,
  previewLimit: (s) => (s.ops.phase === 3 ? s.tick + 16 : Infinity),
  tap(s, pt, { choose, say }) {
    const o = s.ops
    if (o.live || o.phase === 4) return false
    if (o.phase === 3) {
      for (const i of posts) {
        const p = banner(i)
        if (Math.abs(pt.x - p.x) < 231 && Math.abs(pt.y - p.y) < 201) {
          if (o.plan.film === i) choose(fileKey(i), 1 - o.plan[fileKey(i)])
          else choose('film', i)
          return true
        }
      }
      return false
    }
    for (let i = 0; i < 2; i++) {
      const col = i ? 1362 : 223
      for (let j = 0; j < 5; j++) {
        const p = berth(i, j)
        if ((Math.abs(pt.x - col) < 86 || Math.abs(pt.x - p.x) < 64) && Math.abs(pt.y - p.y) < 68) {
          const diff = (j - o.station[i]) * stream(o)
          if (Math.abs(diff) > 1) say('每一潮只能移动一位')
          else if (diff === -1 && o.cooling) say('拖船正在收缆')
          else choose(keys[i], diff || 0)
          return true
        }
      }
    }
    return false
  },
  panel(s) {
    const o = s.ops
    if (o.phase === 3) return ''
    if (o.phase === 4)
      return `<div class="contactReel">${o.photos.map((f) => `<button data-seek="${f.t}"><b>${names[f.i]}</b>第${f.turn}潮↗</button>`).join('')}</div><article class="foFact"><b>沈澜　/　观测船</b><p>我停了公开画面。有人把渔船的位置也播了出去。船员同意帮我们测水温，没答应交出渔场。</p></article>`
    return `<div class="bayStrip" aria-label="潮汐预报">${Array.from({ length: 5 }, (_, i) => `<span>${i ? '第' + (i + o.moves + 1) + '潮' : '本潮'}<b>${stream(o, i) > 0 ? '↓ 南' : '↑ 北'}</b></span>`).join('')}</div>`
  },
  markers(s) {
    const o = s.ops
    if (o.phase > 2) return []
    return [
      [17, '起锚'],
      [70, '到位'],
      [90, '同时取景'],
    ]
      .map(([n, what]) => [o.from + n, what])
      .filter(([t]) => t > s.tick)
  },
  report(s, r) {
    const o = s.ops,
      all = o.kept === 7,
      clean = !!s.found.glue && !o.wrong,
      swift = all && o.moves <= targetMoves(s)
    return score(s, r, [
      ['海上三灯', all, '三枚浮标都有读数', 140],
      ['蓝线', clean, '一次辨出拼接的底片', 105],
      ['顺水', swift, '至多 ' + targetMoves(s) + ' 潮', 100],
      ['一线双灯', !!o.both && clean && swift, '同一潮拍到两枚新标并完成前两项挑战', 155],
    ])
  },
  routes: {
    label: '第一张',
    rows: { solo: '单灯', pair: '双灯' },
    cols: { sea: '沈澜署名', photo: '沃德署名' },
    hint: '第一张照片里有几枚浮标？谁为当天的画面负责？',
  },
  path: (s) => [count(s.ops.legs.find((x) => x.bits).bits) > 1 ? 'pair' : 'solo', s.exit],
  imprint: (s) => ({
    speaker: s.exit,
    both: !!s.ops.both,
    clean: s.ops.wrong === 0,
    plate: s.ops.forged,
    round: s.ops.moves,
  }),
  story(s) {
    const a =
      s.exit === 'photo'
        ? '沃德在三张底片背后都签了名。「原片是我拍的。第一次看见他们把手换掉，我就该开口。」'
        : '沈澜把海试申请压在日志下面。「我敢关一次，明天那条船上要是还写着我的名字，我就敢再关一次。」'
    return (
      a + '\n海上仍有三盏灯。先声把「暂停播出」改成了「停止观测」。三张底片，背面印着明早的三种头条。'
    )
  },
  epilogue:
    '三份预写的头条送进听证厅。一份说中方先退出，一份说美方先退出，第三份上，许晴替两方宣布了结果。',
}
