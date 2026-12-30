import {
  halls,
  profiles,
  personas,
  copies,
  copyReady,
  hallSkills,
  ongoing,
  sessionAt,
} from './atrium.js'
import { passage } from './navigation.js'
import {
  span,
  delta,
  angleOf,
  visible,
  blockers,
  sampleEyes,
  notebook,
  decide,
  glance,
  rememberedFlow,
  expire,
  eyes,
  smooth,
} from './mind.js'
import { pressCart, visitors } from './pressflow.js'

const actor = (x, y, plate, face = -Math.PI / 2) => ({
  x,
  y,
  face,
  plate,
  stride: 0,
  look: 0,
  path: [],
  moving: false,
  civilian: true,
})
const point = (x, y) => ({ x, y })
const names = ['青龙', '白狐', '墨子']
const maxturn = (d, step) => Math.min(step, Math.max(-step, d))
function aim(a, angle, turn = 0.13) {
  a.face += maxturn(delta(a.face, angle), turn)
}
function stroll(h, a, to) {
  const map = passage(h)
  const dest = map.nearest(to)
  if (!dest) return false
  const path = map.path(a, dest)
  if (!path) return false
  a.path = path
  return true
}
function walk(a, speed) {
  a.moving = false
  if (!a.path.length) return true
  const p = a.path[0]
  const d = span(a, p)
  if (d < 0.0001) {
    a.path.shift()
    return !a.path.length
  }
  const target = angleOf(a, p)
  const turn = Math.abs(delta(a.face, target))
  aim(a, target, 0.228)
  // Allow the leading foot to plant before turning across the stride.
  const acceleration = 0.18 + 0.82 * smooth(1 - turn / 1.75)
  const dist = Math.min(d, (acceleration * speed) / 30)
  a.x += ((p.x - a.x) * dist) / d
  a.y += ((p.y - a.y) * dist) / d
  a.stride += dist / 8.1
  a.moving = true
  if (dist >= d - 0.00001) a.path.shift()
  return !a.path.length
}
function news(s, line, type = 'log', options = {}) {
  const h = s.hall
  const row = { text: line, t: s.tick, type, ...options }
  h.journal.unshift(row)
  h.journal.length = Math.min(h.journal.length, 36)
  if (type !== 'log') s.events.push({ ...row, type: 'hall', tone: type })
}
function change(s, phase) {
  const h = s.hall
  h.phase = phase
  h.from = s.tick
  h.courier.look = 0
  h.courier.moving = false
}
export function openHall(edition, hard) {
  const mind = notebook(edition, hard)
  const courier = actor(790, 798, 0)
  const who = [0, 2, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2][edition % 12]
  const h = {
    phase: 'enter',
    from: 0,
    deadline: 30 * (hard ? 66 : 100),
    mind,
    courier,
    guests: [actor(465, 472, 1, 1.1), actor(1090, 352, 2, 2.5), actor(835, 268, 3, 1.7)],
    who,
    goal: null,
    attempts: 0,
    reroutes: 0,
    history: [],
    turn: edition % 4 === 3 ? 1 : 0,
    closed: edition % 4 !== 3,
    rotate: null,
    cart: pressCart(0, edition),
    cam: 1,
    proof: null,
    photo: null,
    identified: false,
    lock: 0,
    recant: 0,
    probe: 0,
    drop: null,
    traced: false,
    alarm: null,
    journal: [],
    roll: [],
    earlier: [],
    review: null,
  }
  stroll(h, courier, point(790, 666))
  return h
}
export const age = (s) => (s.tick - s.hall.from) / 30
export function stepProgress(s) {
  const h = s.hall,
    a = age(s)
  if (h.phase === 'offer') return Math.min(1, a / offerTime(s))
  if (h.phase === 'recoil') return h.recant * (1 - smooth(a / 1.07))
  return 0
}
export const offerTime = (s) => (s.hard ? 3.5 : 5)
export function counter(s) {
  const h = s.hall
  if (h.phase === 'survey') return Math.max(0, (s.hard ? 4.7 : 6) - age(s))
  if (h.phase === 'offer') return Math.max(0, offerTime(s) - age(s))
  if (h.phase === 'box') return Math.max(0, boxTime(s) - age(s))
  if (h.phase === 'delivery') return Math.max(0, (h.alarm - s.tick) / 30)
  return 0
}
export function useHallSkill(s, id) {
  const a = s.team[id],
    skill = hallSkills[id]
  if (a.cd || s.end || a.inLift) return false
  if (id === 2) {
    const h = s.hall
    if (h.rotate) return false
    h.rotate = { start: s.tick, from: h.turn, to: 1 - h.turn }
  }
  a.active = skill.duration
  a.cd = skill.cd
  s.skills++
  news(
    s,
    skill.skill +
      ' · ' +
      (id === 0
        ? '让他亲眼看见，记住这个位置。'
        : id === 1
          ? '白狐可以靠近旁听。'
          : s.hall.closed
            ? '开启南北通道。'
            : '展屏将合拢。'),
    'skill',
    { id },
  )
  return true
}
function repath(s) {
  const h = s.hall,
    map = passage(h)
  for (const a of [h.courier, ...h.guests]) {
    if (a.path.length) stroll(h, a, a.path.at(-1))
  }
  for (const a of s.team) {
    let p = a
    for (const o of a.orders) {
      if (o.path.length) {
        const dest = map.nearest(o.dest, 85)
        if (dest) {
          const path = map.path(p, dest)
          if (path) {
            o.dest = dest
            o.path = path
          }
        }
      }
      p = o.dest
    }
  }
}
function rotate(s) {
  const h = s.hall,
    r = h.rotate
  if (!r) return
  const t = Math.min(1, (s.tick - r.start) / 52)
  if (
    !r.to &&
    t >= 0.76 &&
    [...s.team, h.courier, ...h.guests].some((a) => Math.abs(a.x - 793) < 37 && Math.abs(a.y - 390) < 25)
  ) {
    r.start++
    if (!r.wait) {
      r.wait = true
      news(s, '中央通道里还有人，展屏等待净空。', 'wait')
    }
    return
  }
  h.turn = r.from + (r.to - r.from) * smooth(t)
  const closed = h.turn < 0.09
  if (closed !== h.closed) {
    h.closed = closed
    repath(s)
  }
  if (t >= 1) {
    h.rotate = null
    news(s, closed ? '展屏合拢，南北两侧互不可见。' : '展屏已打开，可从中间穿行。', 'panel')
  }
}
export function hallAction(s, a, k) {
  const h = s.hall
  if (k === 'proofCn' || k === 'proofEn') {
    s.found[k] = true
    news(
      s,
      (k === 'proofCn' ? '中文底稿' : '英文译稿') +
        '已核实。' +
        (copyReady(s) ? '可由青龙签发。若要追查，暂缓签发。' : ''),
      'proof',
    )
  } else if (k === 'pressCam') {
    s.found.pressCam = true
    news(s, '三脚架已就位 · 当前取景 ' + halls[h.cam].name + '。可在研判台切换。', 'camera')
  } else if (k === 'liftDoor') {
    a.x = 121
    a.y = 211
    a.face = Math.PI
    a.inLift = false
    s.found.liftDoor = true
    repath(s)
    news(
      s,
      '青龙从电梯侧门走出。' +
        (h.mind.seen[0]?.lift ? '送稿人以为他上楼了。' : '送稿人没看清进厢动作。'),
      'lift',
    )
  } else if (k.startsWith('listen')) {
    const p = halls[Number(k.slice(-1))]
    a.face = angleOf(a, p)
    news(s, '白狐到达' + p.name + '旁听位。', 'post')
  } else if (k.startsWith('trace')) {
    h.traced = true
    s.found.trail = true
    h.alarm = null
    if (!h.proof) capture(s, 'trace')
    else h.receipt = { method: 'trace', by: '译审记录', at: s.tick, place: h.goal, roll: [] }
    news(s, '查到了第二份译单，替换页已被退回。核对接应者后就能签发。', 'trace')
  } else if (k === 'approve' && copyReady(s)) {
    s.exit = route(s)
    s.end = 'won'
    s.events.push({ type: 'won' })
  }
}
export function hallWait(s, a, o) {
  const h = s.hall
  if (o.key === 'liftDoor' && o.work >= 0.57) {
    a.inLift = true
    h.liftStart ??= s.tick
  }
  if (o.key?.startsWith('trace')) return h.phase !== 'box'
  return false
}
const boxTime = (s) => (s.hard ? 5.7 : 9)
const photoAt = (h) => h.goal != null && h.goal === h.cam
function observing(s, obstacles) {
  const h = s.hall
  if (h.goal == null) return null
  const p = halls[h.goal]
  for (const id of [1, 0, 2]) {
    const a = s.team[id]
    if (a.inLift || a.moving || !visible(obstacles, a, p)) continue
    const dist = span(a, p)
    if (dist <= (id === 1 ? (a.active ? 290 : 228) : id === 2 ? 200 : 168)) return names[id]
  }
  if (s.found.pressCam && photoAt(h) && s.tick >= (h.camReady || 0)) return '主摄'
  return null
}
export const observer = (s) => observing(s, blockers(s.hall))
function capture(s, method) {
  const h = s.hall
  if (h.proof && method !== 'complete') return
  const by = method === 'trace' ? '译审记录' : h.seer
  const label =
    method === 'abort' ? '看到收手动作' : method === 'complete' ? '完整记录交接' : '查到译审回执'
  if (h.proof) (h.earlier ??= []).push(h.proof)
  h.proof = { method, by, at: s.tick, place: h.goal, roll: method === 'trace' ? [] : h.roll }
  h.roll = []
  s.found.exchange = true
  if (method === 'abort') s.found.feint = true
  if (method === 'complete' && h.lens >= 24) s.found.film = true
  h.photo = { x: h.courier.x, y: h.courier.y, tick: s.tick }
  news(s, by + ' · ' + label + '。点「指认」查看物证。', 'evidence', { method })
}
export function nameGuest(s, index) {
  const h = s.hall
  if (
    s.end ||
    !h.proof ||
    h.identified ||
    s.tick < h.lock ||
    !Number.isInteger(index) ||
    !personas[index]
  )
    return false
  if (index === h.who) {
    h.identified = true
    s.clue = true
    s.found.identify = true
    news(
      s,
      '已确认接应者 · ' +
        personas[index].name +
        '。' +
        (copyReady(s) ? '青龙可以签发正本。' : '继续核对两版声明。'),
      'identify',
    )
    return true
  }
  s.errors++
  h.lock = s.tick + 150
  news(s, '这位来宾的随身物品对不上。5 秒后可以复核。', 'mistake')
  return false
}
export function recordCamera(s, i) {
  const h = s.hall
  if (s.end || !halls[i] || !Number.isInteger(i) || h.cam === i) return false
  h.cam = i
  h.camReady = s.tick + 42
  h.lens = 0
  news(
    s,
    '主摄方向 · ' + halls[i].name + (s.found.pressCam ? '，重新对焦 1.4 秒。' : '，还需墨子架设机位。'),
    'focus',
  )
  return true
}
const markSpots = [
  [
    [306, 476],
    [298, 352],
    [172, 593],
  ],
  [
    [818, 524],
    [585, 491],
    [1052, 484],
  ],
  [
    [1358, 427],
    [1291, 349],
    [1424, 515],
  ],
]
function dispatch(s, choice, changeOfMind) {
  const h = s.hall,
    c = h.courier,
    m = h.mind
  const i = choice.site,
    p = halls[i]
  const was = h.goal
  h.goal = i
  h.history.push({
    site: i,
    at: s.tick,
    reason: choice.reason,
    changed: changeOfMind,
    retry: h.phase === 'rethink',
    rows: choice.rows,
    seen: m.seen.map((v) => (v ? { ...v } : null)),
  })
  if (changeOfMind) m.refused[was] = s.tick + 30 * 27
  if (changeOfMind) h.reroutes++
  if (choice.avoid) s.found.steer = true
  m.reason = choice.reason + ' → ' + p.name
  change(s, 'go')
  // All three journalists move with the press pool. They receive the same
  // invitation, but only the actual contact steps up for the paper.
  const other = [0, 1, 2].filter((j) => j !== h.who)
  const locs = markSpots[i]
  const positions = [...h.guests].map((_, j) => (j === h.who ? 0 : other.indexOf(j) + 1))
  for (const [j, a] of h.guests.entries()) {
    let spot = locs[positions[j]]
    if (j === h.who) spot = [p.x + 64, p.y - 28]
    stroll(h, a, point(...spot))
  }
  stroll(h, c, point(p.x - 25, p.y))
  news(
    s,
    (changeOfMind ? halls[was].short + ' → ' + p.short : '选定' + p.name) + ' · ' + choice.reason + '。',
    changeOfMind ? 'switch' : 'choose',
    { site: i },
  )
}
function choose(s, changed = false) {
  const h = s.hall,
    m = h.mind
  const plan = decide(m, s.tick, changed ? h.goal : null)
  if (plan.wait && age(s) < profiles[m.personality].patience + 4 && !changed) return false
  dispatch(s, plan, changed)
  return true
}
function prepare(s) {
  const h = s.hall,
    p = halls[h.goal],
    a = h.guests[h.who]
  change(s, 'hold')
  stroll(h, a, point(p.x + 25, p.y))
}
function tryAnother(s) {
  const h = s.hall
  h.mind.avoid[h.goal] = s.tick + 30 * 20
  if (h.attempts >= 2) {
    change(s, 'abandon')
    news(s, '他合上了文件夹，不再尝试交接。可继续核稿、指认和签发。', 'abandon')
    stroll(h, h.courier, point(743, 898))
  } else {
    change(s, 'rethink')
    news(s, '他在重新选路。按 D 查看他还记得谁。', 'again')
  }
}
function dropPaper(s) {
  const h = s.hall,
    a = h.guests[h.who]
  h.drop = (s.edition + (h.goal === 0 ? 1 : 0)) % 2
  h.alarm = null
  h.courier.path = []
  stroll(h, a, copies[h.drop])
  stroll(h, h.courier, point(789, 876))
  change(s, 'depart')
  news(s, '接应者带稿去了' + copies[h.drop].name + '。可让白狐去查回执。', 'carry')
}
function fail(s, why) {
  s.hall.failure = why
  s.end = 'late'
  s.events.push({ type: 'late' })
}
function turnAside(h, c, t, amplitude) {
  const v = Math.sin(t)
  c.look = amplitude * v
  if (h.mind.footstep) {
    const angle = angleOf(c, h.mind.footstep)
    if (!c.moving) aim(c, angle, 0.235)
    c.look = maxturn(delta(c.face, angle), c.moving ? 1.2 : 0.92)
  }
}
function perceive(s, obstacles) {
  const h = s.hall,
    m = h.mind,
    c = h.courier
  const crowd = visitors(s.tick, s.edition)
  const notices = sampleEyes(h, s.team, s.tick, crowd, obstacles)
  for (const { kind, id } of notices) {
    const label =
      kind === 'pattern'
        ? '他认出了第二次亮证，防备有人刻意引路。'
        : kind === 'sound'
          ? '听见脚步，回头查看。'
          : kind === 'lift'
            ? '看见青龙进电梯，判断他已上楼。'
            : kind === 'badge'
              ? '看见核验徽章，记下青龙的位置。'
              : '认出了' + names[id] + '，记下当前位置。'
    m.reason = label
    news(s, label, 'notice', { kind, id })
  }
}
function advanceVisitors(s) {
  const h = s.hall
  for (const [j, a] of h.guests.entries()) {
    if (a.path.length) walk(a, (j === h.who && h.phase === 'depart' ? 69 : 89) + (s.hard ? 8 : 0))
    else {
      a.moving = false
      if (j === h.who && ['hold', 'check', 'offer', 'recoil', 'map', 'release'].includes(h.phase))
        aim(a, Math.PI)
      else if (ongoing(h)) aim(a, Math.sin(j + s.tick / 110) * 1.2 + 1)
    }
  }
}
function atMeeting(s, obstacles) {
  const h = s.hall,
    m = h.mind,
    p = profiles[m.personality],
    c = h.courier
  const t = age(s)
  const danger = () =>
    m.seen.some((v) => v?.inView && ((v.badge && span(c, v) < 402) || span(c, v) < 120))
  if (h.phase === 'hold') {
    aim(c, 0, 0.18)
    turnAside(h, c, t * 2.6, 1.03)
    if (h.guests[h.who].path.length || t < (s.hard ? 1.3 : 2.6)) return
    if (m.personality === 3 && t < p.patience && rememberedFlow(m, h.goal, s.tick) >= 3) {
      if (!h.waiting) {
        h.waiting = true
        m.reason = '附近人太多，先等采访团散开。'
        news(s, m.reason, 'wait')
      }
      return
    }
    h.waiting = false
    if (danger() && t < p.patience + 3) return
    if (danger() && m.personality !== 1) {
      h.attempts++
      news(s, '近处有人注视，送稿人没有打开文件夹。', 'skip')
      tryAnother(s)
      return
    }
    if (m.personality === 2 || m.personality === 3 || m.alertUntil > s.tick) {
      h.review = glance(m, c, s.tick)
      if (h.review) {
        m.reason = '回头确认' + names[h.review.id] + '最后出现的位置。'
        news(s, m.reason, 'notice', { kind: 'check', id: h.review.id })
      }
      change(s, 'check')
      return
    }
    startOffer(s)
    return
  }
  if (h.phase === 'check') {
    const old = h.review
    const facing = old ? angleOf(c, old) : Math.PI
    aim(c, t < 1.38 ? facing : 0, 0.235)
    c.look = t < 1.38 ? maxturn(delta(c.face, facing), 0.6) : 0
    if (old && !old.checked && t > 1.03 && eyes(c, m, old, 285) && visible(obstacles, c, old)) {
      old.checked = true
      const v = m.seen[old.id]
      if (!v || v.at === old.at) {
        m.reason = '刚才的位置空了，降低戒心。'
        news(s, m.reason, 'notice', { kind: 'empty', id: old.id })
      }
    }
    if (t > 2.85) {
      h.review = null
      startOffer(s)
    }
    return
  }
  if (h.phase === 'offer') {
    const f = stepProgress(s)
    c.face = 0
    c.look = 0.31 * Math.sin(t * 2)
    const seer = observing(s, obstacles)
    const lens = s.found.pressCam && photoAt(h) && s.tick >= (h.camReady || 0)
    if (seer && s.tick % 2 === 0) h.roll.push([s.tick, h.from, h.phase])
    if (f > 0.17 && (seer || lens)) {
      h.probe++
      if (lens) h.lens++
      h.seer = seer || '主摄'
    }
    if (f > 0.2 && danger()) {
      h.recant = f
      if (seer && h.probe >= (s.hard ? 17 : 11)) capture(s, 'abort')
      change(s, 'recoil')
      news(s, '他把纸页抽了回去，换上了蓝色手册。', 'flinch')
      return
    }
    if (f >= 1) {
      if (seer && h.probe >= (s.hard ? 28 : 19)) capture(s, 'complete')
      change(s, 'release')
      if (!h.proof) news(s, '文件已递出。没看清接应者，去译审席找回执。', 'missed')
    }
  } else if (h.phase === 'release') {
    if (
      h.proof?.method === 'complete' &&
      h.proof.at === h.from &&
      s.tick % 2 === 0 &&
      observing(s, obstacles)
    )
      h.proof.roll.push([s.tick, h.from, h.phase])
    if (t > 1.75) dropPaper(s)
  } else if (h.phase === 'recoil') {
    if (
      h.proof?.method === 'abort' &&
      h.proof.at === h.from &&
      s.tick % 2 === 0 &&
      observing(s, obstacles)
    )
      h.proof.roll.push([s.tick, h.from, h.phase, h.recant])
    if (t > 1.68) change(s, 'map')
  } else if (h.phase === 'map') {
    if (
      h.proof?.method === 'abort' &&
      h.proof.place === h.goal &&
      s.tick % 2 === 0 &&
      observing(s, obstacles)
    )
      h.proof.roll.push([s.tick, h.from, h.phase])
    if (t > 3.3) tryAnother(s)
  }
}
function startOffer(s) {
  const h = s.hall
  h.courier.face = 0
  h.guests[h.who].face = Math.PI
  change(s, 'offer')
  h.opened = true
  h.attempts++
  h.probe = 0
  h.lens = 0
  h.seer = null
  h.roll = []
  news(s, '红夹打开了 · ' + halls[h.goal].name + '。此时亮证可能让他收手。', 'offer')
}

export function hallStepTick(s) {
  const h = s.hall,
    c = h.courier,
    m = h.mind
  const t = age(s),
    profile = profiles[m.personality]
  if (s.tick >= h.deadline) {
    fail(s, '开场时间已到，正本还没有签发。')
    return
  }
  rotate(s)
  h.cart = pressCart(s.tick, s.edition)
  const obstacles = blockers(h)
  advanceVisitors(s)
  if (ongoing(h) && h.phase !== 'release') perceive(s, obstacles)
  else {
    m.light.fill(0)
    for (const v of m.seen) if (v) v.inView = false
    expire(m, c, s.tick, obstacles)
  }
  if (h.phase === 'enter') {
    if (walk(c, 63)) change(s, 'survey')
  } else if (h.phase === 'survey' || h.phase === 'rethink') {
    const survey = h.phase === 'survey'
    aim(c, survey ? -Math.PI / 2 : angleOf(c, point(793, 460)), 0.18)
    turnAside(h, c, profile.scan * t * 1.28, 1.03)
    if ((survey ? counter(s) <= 0 : t > 2.5) && s.tick % 3 === 0) choose(s)
  } else if (h.phase === 'go') {
    const arrived = walk(c, (s.hard ? 74 : 62) * (m.personality === 1 ? 1.12 : 1))
    turnAside(h, c, t * 2.15 * profile.scan, 0.54)
    if (t > 1.28 && s.tick % 12 === 0 && h.reroutes < 2) {
      const plan = decide(m, s.tick, h.goal)
      if (plan.site !== h.goal && plan.avoid && span(c, halls[h.goal]) > 109) {
        dispatch(s, plan, true)
        return
      }
    }
    if (arrived) prepare(s)
  } else if (['hold', 'check', 'offer', 'release', 'recoil', 'map'].includes(h.phase))
    atMeeting(s, obstacles)
  else if (h.phase === 'abandon') {
    if (walk(c, 68)) change(s, 'gone')
  } else {
    if (c.path.length) walk(c, 67)
    if (h.phase === 'depart' && !h.guests[h.who].path.length) {
      change(s, 'box')
      news(s, copies[h.drop].name + '收到文件 · ' + boxTime(s) + ' 秒后将送往发布台。', 'box')
    } else if (h.phase === 'box' && h.traced) {
      change(s, 'gone')
    } else if (h.phase === 'box' && t >= boxTime(s)) {
      h.alarm = s.tick + 30 * (s.hard ? 7 : 12)
      change(s, 'delivery')
      stroll(h, h.guests[h.who], point(851, 228))
      news(s, '替换页即将上台，立即让青龙签发！', 'alarm')
    } else if (h.phase === 'delivery' && s.tick >= h.alarm) fail(s, '替换页已抢先送上发布台。')
  }
  if (s.tick % 30 === 0 && sessionAt(s.tick) !== sessionAt(s.tick - 1))
    news(s, sessionAt(s.tick) + ' · 人流正在改变。', 'log')
}
export function route(s) {
  const h = s.hall
  if (h.traced) return 'trail'
  if (s.found.feint) return 'feint'
  if (s.found.steer && s.found.exchange) return 'steer'
  if (h.proof) return 'watch'
  return 'guard'
}
export function keepMargin(s) {
  if (!s.hall?.identified || s.end || s.hall.margin) return false
  s.hall.margin = s.found.margin = true
  news(s, '红夹夹层与复写联对上了。七路电车，17:40。', 'proof')
  return true
}
export function hallStory(s) {
  const h = s.hall
  return (
    {
      guard: '优先签发 · 两版声明在开场前通过核验。双方沿用原稿，替换页的去向仍待查明。',
      trail:
        '顺藤摸瓜 · 白狐在' +
        copies[h.drop]?.name +
        '找到了没有双方签章的译单。两种语言的联合声明同时发布。',
      feint: '打草惊蛇 · 红页变成了问路的蓝色手册。那只伸出去又缩回的手，留在了现场记录里。',
      steer: '请君入镜 · 送稿人临时换了会面地点，恰巧把纸页递到小队的视线里。双方当场澄清译文差异。',
      watch: '守株待兔 · 纸页越过两只手的瞬间被记录。核验组确认替换页未经双方认可。',
    }[s.exit || route(s)] +
    (h.identified ? '白狐确认了接应者是' + personas[h.who].name + '。' : '') +
    (h.margin
      ? '\n离开会场前，她把带着晚报排字章的纸边放进口袋。「七路车，下午五点四十。老师，你又在等谁？」'
      : '\n走到门口，白狐听见远处的电车铃。「我得去趟报馆。」')
  )
}
export function hallReport(s, rewinds) {
  const h = s.hall
  const proof = !!s.found.exchange
  const cap = !!(h.traced || s.found.feint || s.found.steer || s.found.film)
  const total = Math.max(
    0,
    660 +
      (proof ? 130 : 0) +
      (h.identified ? 130 : 0) +
      (proof && cap ? 80 : 0) -
      s.errors * 75 -
      Math.min(150, rewinds * 20),
  )
  return {
    total,
    rank: total >= 970 ? 'S' : total >= 830 ? 'A' : total >= 650 ? 'B' : 'C',
    achievements: [
      ['保护正本', copyReady(s)],
      ['交接物证', proof],
      ['确认接应者', !!h.identified],
      ['留有后手', cap && proof],
      ['一气呵成', !rewinds],
      ['借位成局', !!(s.found.steer && h.identified && proof)],
    ],
  }
}
