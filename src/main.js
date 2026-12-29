import { operatives, points, objectives, steps } from './level.js'
import { nav, clamp, distance } from './navigation.js'
import { DT, initial, step, order, cast, Timeline, report, simulatePlan } from './simulation.js'
import { View } from './render.js'
import { icon } from './icons.js'
import { Sound } from './sound.js'

const $ = (id) => document.getElementById(id)
const store = {
  read(key) {
    try {
      return JSON.parse(localStorage.getItem('so1.v1.' + key))
    } catch {
      return null
    }
  },
  write(key, data) {
    try {
      localStorage.setItem('so1.v1.' + key, JSON.stringify(data))
      return true
    } catch {
      return false
    }
  },
}
const ui = {
  id: 0,
  all: false,
  aim: false,
  paused: false,
  speed: 1,
  rewinds: 0,
  intel: false,
  append: false,
  plans: {},
  pointer: null,
  hoverGuard: null,
}
const prefs = { sound: true, cones: true, rain: true, music: 0.29, effect: 0.86, ...store.read('prefs') }
const audio = new Sound(prefs)
let s = initial(),
  history = new Timeline(s),
  checkpoint = structuredClone(s)
let previousMarkerKey, drawKey
let view,
  previous = performance.now(),
  acc = 0,
  toastTime = 0,
  stamp = '',
  lastHud = 0,
  forecast = null
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')
const time = () => (s.began == null ? 0 : (s.tick - s.began) * DT)
const safe = () => !s.end && !$('panel').open
const frozen = () => ui.paused || !safe() || !$('rewinds').hidden

const picture = (id) => '<div class="avatar" style="--pos:' + id * 50 + '%"></div>'
const keycap = (t) => '<kbd>' + t + '</kbd>'
const active = () => (ui.all ? s.team.filter((a) => !a.gone) : [s.team[ui.id]])
function note(message, duration = 3.2, id = -1, danger = false) {
  $('game').classList.toggle('lobby', s.stage === 2)
  let a = $('announcement')
  a.hidden = false
  a.classList.toggle('danger', danger)
  a.innerHTML = (id >= 0 ? picture(id) : '') + '<div>' + message + '</div>'
  previousMarkerKey = drawKey = null
  toastTime = performance.now() + duration * 1000
}
function hideNote() {
  previousMarkerKey = drawKey = null
  $('announcement').hidden = true
  toastTime = 0
}
function startClock() {
  s.began ??= s.tick
}
function persist() {
  store.write('prefs', prefs)
  audio.update(s.stage === 2, frozen())
  if (prefs.sound) audio.start()
  refresh()
}
function makeHud() {
  for (let [id, k] of Object.entries({
    intel: 'layers',
    help: 'help',
    settings: 'settings',
    back: 'rewind',
    center: 'focus',
    in: 'plus',
    out: 'minus',
  }))
    $(id).innerHTML = icon(k, ['in', 'out', 'center', 'back'].includes(id) ? 17 : 20)
  $('squad').innerHTML = operatives
    .map(
      (a, i) => `
  <div class="member" id="member${i}" style="--color:${a.color};--pos:${i * 50}%">
   <button class="portrait" id="agent${i}" aria-label="选择${a.name}" data-tip="<b>${a.name} · ${a.role}</b><br>点击选择，双击定位 · ${i + 1}">
    <span class="key">${i + 1}</span><span class="state"></span><b>${a.name}</b><i></i>
   </button>
   <button id="skill${i}" class="action" aria-label="${a.skill}" data-tip="<b>${a.skill} · Q</b><br>${a.info}<br>冷却 ${a.cd} 秒"></button>
  </div>`,
    )
    .join('')
  operatives.forEach((_, i) => {
    $('agent' + i).onclick = () => select(i)
    $('agent' + i).ondblclick = () => view.focus(s.team[i], true)
    $('skill' + i).onclick = () => skill(i)
  })
}
function stopForecast() {
  if (!forecast) return
  drawKey = null
  forecast = null
  previousMarkerKey = null
  $('game').classList.remove('forecast')
  $('forecast').hidden = true
}
function predict() {
  if (!ui.paused || forecast) return
  ui.aim = false
  refresh()
  hideNote()
  forecast = simulatePlan(s, ui.plans)
  $('game').classList.add('forecast')
  const { frames, alarmAt, end } = forecast
  const bar = $('forecast')
  bar.hidden = false
  const status =
    alarmAt != null
      ? '警报 ' + alarmAt.toFixed(1) + 's'
      : end === 'stage'
        ? '阶段完成'
        : end === 'won'
          ? '撤离成功'
          : '未新增警报'
  bar.innerHTML =
    '<div><b>路线预演</b><span id="ahead"></span><span style="color:' +
    (alarmAt != null ? 'var(--danger)' : 'var(--a)') +
    '">' +
    status +
    '</span><button id="stopForecast">返回规划 ' +
    icon('close', 15) +
    '</button></div><input id="scrub" aria-label="预演时间" type="range" step="1" min="0" max="' +
    (frames.length - 1) +
    '" value="0">'
  $('stopForecast').onclick = stopForecast
  $('scrub').oninput = () => {
    forecast.play = false
    forecast.index = +$('scrub').value
  }
  forecast.index = 0
  forecast.play = true
}
function peek(dt) {
  const max = forecast.frames.length - 1
  if (forecast.play) forecast.index = Math.min(max, forecast.index + dt * 16)
  const index = Math.round(forecast.index),
    future = forecast.frames[index]
  $('scrub').value = index
  $('ahead').textContent = '+' + ((future.tick - s.tick) * DT).toFixed(1) + 's'
  return future
}
function refresh() {
  drawKey = null
  previousMarkerKey = null
  stopForecast()
  stamp = ''
  if (!view) return
  $('pause').innerHTML = icon(ui.paused ? 'play' : 'pause', 16)
  $('pause').dataset.tip = ui.paused ? '同步执行 · 空格' : '战术暂停 · 空格'
  $('pause').ariaLabel = ui.paused ? '同步执行' : '战术暂停'
  $('speed').textContent = ui.speed + '×'
  $('sound').innerHTML = icon(prefs.sound ? 'audio' : 'muted')
  $('intel').classList.toggle('active', ui.intel)
  $('tactical').hidden = !ui.paused || !!s.end
  const delay = s.team[ui.id].delay
  $('tactical').innerHTML =
    '<b>战术暂停</b><button id="delay">延迟 ' +
    Math.ceil(delay) +
    's</button><button id="append" class="' +
    (ui.append ? 'active' : '') +
    '">追加路线</button><button id="cancel">清除指令</button>'
  $('delay').onclick = () => {
    let d = (Math.ceil(delay) + 1) % 6
    for (let a of active()) a.delay = d
    refresh()
  }
  $('append').onclick = () => {
    ui.append = !ui.append
    refresh()
  }
  $('cancel').onclick = cancel
  $('hints').innerHTML = ui.aim
    ? '<button id="exitAim">取消诱饵</button><b>选择声源位置</b>'
    : ui.paused
      ? '<button id="group">' +
        icon('team', 16) +
        (ui.all ? '取消全选' : '全选队员') +
        '</button><button id="predict">' +
        icon('eye', 15) +
        '预演</button><button id="execute">' +
        icon('play', 13) +
        '同步执行</button>'
      : '<span>' +
        icon('mouse', 16) +
        '点击移动</span><span>' +
        keycap('空格') +
        '战术暂停</span><span class="extra">' +
        keycap('Q') +
        '技能</span><span class="extra">' +
        keycap('R') +
        '回溯</span>'
  if ($('exitAim'))
    $('exitAim').onclick = () => {
      ui.aim = false
      refresh()
    }
  if ($('group')) $('group').onclick = group
  if ($('predict')) $('predict').onclick = predict
  if ($('execute')) $('execute').onclick = pause
  if (ui.all && !ui.paused && !ui.aim)
    $('hints').innerHTML = '<button id="single">' + icon('team', 16) + '全队行动 · 点击取消</button>'
  if ($('single')) $('single').onclick = group
  audio.update(s.stage === 2, frozen())
  updateHud()
}
function updateHud() {
  const done = s.team.filter((a) => a.gone).length
  const tick = clock(time())
  if ($('timer').textContent !== tick) $('timer').textContent = tick
  const risk = Math.max(...s.team.filter((a) => !a.gone).map((a) => a.risk), 0)
  let status =
    risk >= 1 ? '已暴露' : risk > 0 ? '受关注' : ui.intel ? '情报视图' : s.hard ? '专家潜行' : '隐蔽中'
  $('game').classList.toggle('alert', risk >= 1)
  if ($('status').textContent !== status) {
    $('status').innerHTML = icon(risk ? 'eye' : ui.intel ? 'layers' : 'stealth', 15) + status
    $('status').style.color = risk >= 1 ? 'var(--danger)' : risk ? 'var(--b)' : 'var(--a)'
  }
  const phase = [s.stage, s.clue, done, Math.ceil(s.window)].join('/')
  if (stamp !== phase) {
    stamp = phase
    $('area').textContent = steps[s.stage].area
    let title = [
      steps[0].hint,
      steps[1].hint,
      s.window ? '前台取证 · 剩余 ' + Math.ceil(s.window) + ' 秒' : '协作取得前台录音',
      '全员撤离  ' + done + '/3',
    ][s.stage]
    let optional =
      s.stage === 2
        ? '一人留守钢琴，另一人取证'
        : s.clue
          ? '已解锁快艇撤离'
          : s.stage === 3
            ? '登上西侧接应车'
            : '可选 · 收集隐秘情报'
    $('objectives').innerHTML =
      '<button id="goal">' +
      icon('diamond', 18) +
      title +
      '</button><button id="bonus" class="side ' +
      (s.clue && s.stage !== 2 ? 'done' : '') +
      '">' +
      icon(s.stage === 2 ? 'clock' : s.clue ? 'check' : s.stage === 3 ? 'flag' : 'info', 17) +
      optional +
      '</button>'
    $('goal').onclick = () => guide(false)
    $('bonus').onclick = () => guide(true)
    const marks = objectives(s)
    if ($('markers').dataset.keys !== marks.join()) {
      $('markers').dataset.keys = marks.join()
      $('markers').innerHTML = marks
        .map(
          (k) =>
            `<button id="mark-${k}" class="marker ${points[k].side ? 'side' : ''}" aria-label="${points[k].label}"><b>${points[k].label}</b><i>${icon(points[k].side ? 'info' : k === 'contact' ? 'signal' : k === 'piano' ? 'clock' : k === 'tape' ? 'info' : 'flag', 16)}</i></button>`,
        )
        .join('')
      for (let k of marks)
        $('mark-' + k).onclick = (e) => {
          if ($('mark-' + k).classList.contains('off')) view.focus(points[k])
          else command(points[k], k, e.shiftKey)
        }
    }
  }
  for (let a of s.team) {
    const i = a.id,
      member = $('member' + i),
      btn = $('skill' + i)
    member.classList.toggle('selected', !a.gone && (ui.all || i === ui.id))
    member.classList.toggle('gone', a.gone)
    const pending = a.orders[0]
    const label = a.gone
      ? '已撤离'
      : a.alert
        ? '警报'
        : a.risk > 0
          ? '警觉'
          : ui.plans[i]
            ? '待命'
            : a.delay > 0
              ? '+' + Math.ceil(a.delay) + 's'
              : a.orders.length > 1
                ? a.orders.length + ' 步'
                : pending
                  ? pending.path.length
                    ? ui.paused
                      ? '待命'
                      : '移动'
                    : pending.key === 'tape' && !s.window
                      ? '等待'
                      : '互动'
                  : s.window && s.operator === i
                    ? '留守'
                    : ''
    const state = member.querySelector('.state')
    if (state.textContent !== label) state.textContent = label
    let text = a.gone
      ? '已撤离'
      : ui.plans[i]
        ? '已规划'
        : ui.aim && i === 2
          ? '取消投放'
          : a.active > 0
            ? '生效 ' + Math.ceil(a.active) + 's'
            : a.cd > 0
              ? Math.ceil(a.cd) + 's'
              : operatives[i].skill
    if (btn.textContent !== text) btn.innerHTML = icon(operatives[i].icon, 15) + text
    btn.classList.toggle('using', !!(a.active || ui.plans[i] || (i === 2 && ui.aim)))
    btn.disabled = a.gone
  }
}
function markers() {
  // If a target would be obscured by the HUD (especially after zoom or on
  // phones), slide its label to the nearest unoccupied spot inside the view.
  const labels = objectives(s)
  const key = [
    view.width,
    view.height,
    view.left,
    view.top,
    view.k,
    ui.paused,
    ui.aim,
    labels.join(),
    s.stage,
  ].join('/')
  if (key === previousMarkerKey) return
  previousMarkerKey = key
  const blocks = [
    'mission',
    'time',
    'options',
    'tactical',
    'hints',
    'squad',
    'radar',
    'zoom',
    'announcement',
  ]
  const markerLayout = blocks.map((id) => $(id).getBoundingClientRect()).filter((r) => r.height)
  for (const k of labels) {
    const el = $('mark-' + k)
    if (!el) continue
    const p = view.screen(points[k])
    let x = p.x,
      y = p.y - (k === 'contact' ? 45 : 18) * view.u * view.k
    const off = p.x < 5 || p.x > view.width - 5 || p.y > view.height - 6 || p.y < 12
    const side = points[k].side
    const collides = (x, y, w, h) =>
      markerLayout.some(
        (r) => x + w > r.left - 4 && x - w < r.right + 4 && y + h > r.top - 4 && y - h < r.bottom + 4,
      )
    const compact =
      off || x < 54 || x > view.width - 54 || y < 95 || collides(x, y - 44, side ? 20 : 52, 45)
    el.classList.toggle('off', off)
    el.classList.toggle('compact', compact)
    if (compact) {
      const w = side ? 20 : 62,
        h = 19
      let px = clamp(x, w + 4, view.width - w - 4),
        py = clamp(p.y - 4, h + 3, view.height - h - 4),
        best = Infinity
      for (let dy = -192; dy <= 192; dy += 12)
        for (let dx = -168; dx <= 168; dx += 12) {
          const a = px + dx,
            b = py + dy,
            d = dx * dx + dy * dy
          if (
            d >= best ||
            a < w ||
            a > view.width - w ||
            b < h ||
            b > view.height - h ||
            collides(a, b, w, h)
          )
            continue
          best = d
          x = a
          y = b
        }
      if (!isFinite(best)) {
        x = px
        y = py
      }
    }
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    markerLayout.push(el.getBoundingClientRect())
  }
}
function guide(bonus) {
  const k =
    bonus && s.stage < 2 && !s.clue
      ? 'clue'
      : s.stage === 2
        ? bonus
          ? 'piano'
          : 'tape'
        : s.stage === 3 && s.clue && bonus
          ? 'boat'
          : objectives(s)[0]
  view.focus(points[k], true)
  note(k === 'clue' ? '取走北侧的情报箱，解锁码头快艇。' : steps[s.stage].intro, 5)
}
function select(id) {
  if (!safe() || s.team[id].gone) return
  ui.id = id
  ui.all = false
  ui.aim = false
  const p = view.screen(s.team[id])
  if (p.x < 28 || p.x > view.width - 28 || p.y < 80 || p.y > view.height - 35) view.focus(s.team[id])
  audio.cue()
  refresh()
}
function group() {
  ui.aim = false
  ui.all = !ui.all
  if (ui.all) note('全队已选中 · 点击地面编队移动', 2)
  else hideNote()
  refresh()
}
function cancel() {
  if (ui.aim) ui.aim = false
  else
    for (let a of active()) {
      a.orders = []
      a.delay = 0
      delete ui.plans[a.id]
    }
  hideNote()
  refresh()
}
function skill(id) {
  if (!safe() || s.team[id].gone) return
  if (s.team[id].cd > 0) {
    note('技能冷却中 · ' + Math.ceil(s.team[id].cd) + ' 秒', 1.5)
    return
  }
  if (ui.plans[id]) {
    delete ui.plans[id]
    refresh()
    return
  }
  if (id === 2 && ui.aim) {
    ui.aim = false
    refresh()
    return
  }
  select(id)
  if (id === 2) {
    ui.aim = true
    note('点击地面投放诱饵，引开范围内的巡逻员。', 3)
    refresh()
    return
  }
  use(id)
}
function use(id, target) {
  ui.aim = false
  if (ui.paused) {
    ui.plans[id] = target || true
    note(operatives[id].skill + '将在同步执行时启用', 2)
  } else {
    startClock()
    if (!cast(s, id, target)) note('此处不能投放，请选择空地。')
  }
  refresh()
}
function command(p, key, shift = false) {
  if (forecast) {
    stopForecast()
    return
  }
  if (!safe()) return
  if (ui.aim) {
    const dest = nav(s.stage).nearest(p)
    if (dest) use(2, dest)
    else note('请把诱饵放在可通行的地面上。')
    return
  }
  if (key && s.stage === 2) {
    if (ui.all) {
      note('钢琴和前台要分头行动，请点击头像选择单名队员。')
      return
    }
    if (
      (key === 'tape' && s.window && s.operator === ui.id) ||
      s.team[ui.id].orders.some((o) => o.key && o.key !== key)
    ) {
      note('需要两人配合，请选择另一名队员。')
      return
    }
  }
  const add = shift || ui.append
  let ok = 0
  for (let a of active()) {
    const dest = ui.all && !key ? { x: p.x + (a.id - 1) * 37, y: p.y + Math.abs(a.id - 1) * 26 } : p
    if (order(s, a.id, dest, key, add)) ok++
  }
  if (!ok) {
    note('无法到达 · 请选择附近空地或检查路线。', 2)
    return
  }
  startClock()
  hideNote()
  ui.follow = true
  drawKey = null
  audio.cue('move')

  if (ui.paused && s.stage === 2 && key && s.team.filter((a) => a.orders.length).length === 1)
    note('切换另一名队员，分别安排钢琴和前台的行动。', 3)
  if ((key === 'van' || key === 'boat') && !ui.all)
    note('每名队员都要撤离。暂停后可全选队员，再点击撤离点。', 3.5)
  updateHud()
}
function pause() {
  if (forecast) {
    stopForecast()
    return
  }
  if (!safe()) return
  $('rewinds').hidden = true
  ui.paused = !ui.paused
  ui.aim = false
  ui.append = false
  if (!ui.paused) {
    for (let [i, p] of Object.entries(ui.plans)) {
      startClock()
      cast(s, +i, p === true ? null : p)
    }
    ui.plans = {}
    hideNote()
  }
  audio.cue()
  refresh()
}
function nextStage() {
  if (view.width / view.height < 1 && s.stage === 1) view.focus(points.hotel)
  ui.aim = ui.all = ui.append = false
  ui.plans = {}
  if (s.stage >= 2) {
    ui.id = 0
    ui.paused = true
    ui.speed = 1
    view.home(s.stage)
  }
  checkpoint = structuredClone({ ...s, events: [] })
  store.write('auto', { s: checkpoint, rewinds: ui.rewinds })
  audio.cue('stage')
  refresh()
  note(
    '<b>' + steps[s.stage].name + '</b><br>' + steps[s.stage].intro,
    s.stage === 1 ? 7 : 16,
    s.stage === 2 ? 2 : 1,
  )
}
function handleEvents() {
  const events = s.events.splice(0)
  for (const e of events) {
    if (e.type === 'stage') nextStage()
    if (e.type === 'clue') {
      audio.cue('stage')
      note('找到航线图 · 撤离时可搭乘东侧的快艇。', 5, 1)
    }
    if (e.type === 'piano') {
      audio.cue('skill')
      note('机关已开启，15 秒内在前台取证。', 3, 2)
    }
    if (e.type === 'expire') note('机关已复位，重新点击钢琴即可启动。', 4)
    if (e.type === 'skill') {
      audio.cue('skill')
      note(operatives[e.id].name + ' · ' + operatives[e.id].skill, 1.8)
    }
    if (e.type === 'alarm') {
      audio.cue('alarm')
      note('身份暴露！立即离开红色视野或按 R 回溯。', 3, -1, true)
    }
    if (e.type === 'evac') {
      let next = s.team.find((a) => !a.gone)
      if (next && s.team[ui.id].gone) select(next.id)
      if (next)
        note(
          operatives[e.id].name + ' 已撤离。还有 ' + s.team.filter((a) => !a.gone).length + ' 人。',
          3,
        )
    }
    if (e.type === 'won' || e.type === 'lost') finish(e.id)
  }
}
function closeDialog() {
  $('panel').close()
  audio.update(s.stage === 2, frozen())
}
function restore(snapshot, rewinds = 0, checkpointState = snapshot, rewound = false) {
  if (!snapshot || snapshot.end) return
  hideNote()
  closeDialog()
  $('rewinds').hidden = true
  s = structuredClone(snapshot)
  s.events = []
  if (!rewound) {
    history.reset(s)
    checkpoint = structuredClone(checkpointState)
  }
  Object.assign(ui, {
    id: s.team.find((a) => !a.gone).id,
    rewinds,
    plans: {},
    paused: true,
    aim: false,
    append: false,
    all: false,
    speed: 1,
    hoverGuard: null,
  })
  view.home(s.stage)
  refresh()
}
function rewind(seconds) {
  const frame = history.back(s, seconds),
    dt = (s.tick - frame.tick) * DT
  if (!dt) {
    note('还没有更早的行动记录。', 2)
    $('rewinds').hidden = true
    audio.update(s.stage === 2, frozen())
    return
  }
  restore(frame, ui.rewinds + 1, frame.stage < checkpoint.stage ? frame : checkpoint, true)
  if (checkpoint.stage > s.stage || checkpoint.tick > s.tick) checkpoint = structuredClone(s)
  audio.cue('back')
  note('已回溯 ' + dt.toFixed(1) + ' 秒 · 调整指令后继续', 3)
}
function restart(hard = s.hard) {
  restore(initial(hard))
  ui.paused = false
  ui.intel = false
  refresh()
}
function dialog(tag, title, content, actions, locked = false) {
  stopForecast()
  $('rewinds').hidden = true
  $('tips').hidden = true
  const el = $('panel')
  el.innerHTML =
    (locked
      ? ''
      : '<button class="close" aria-label="关闭" data-do="close">' + icon('close') + '</button>') +
    '<div class="eyebrow"><i class="stripes"></i>' +
    tag +
    '</div><h2>' +
    title +
    '</h2>' +
    content
  el.querySelectorAll('[data-do]').forEach(
    (b) =>
      (b.onclick = () => {
        audio.cue()
        ;(actions[b.dataset.do] || closeDialog)()
      }),
  )
  if (!el.open) el.showModal()
  audio.update(s.stage === 2, true)
}
function brief() {
  dialog(
    'MISSION 01　/　行动简报',
    '霓虹之下',
    `
 <p>海港市 · 22:40　小雨<br>峰会前，一段疑似遭剪接的会谈录音即将流出。应林教授委托，国安小组需要低调取回原件，核验事实，保护与会双方。</p>
 <div class="group">${steps.map((p, i) => '<div class="row" style="color:' + (i === s.stage ? 'var(--b)' : i < s.stage ? 'var(--a)' : '#9fb1b9') + '">' + (i < s.stage ? icon('check', 17) : '0' + (i + 1)) + ' <b>' + p.name + '</b><span>' + p.area + '</span></div>').join('')}</div>
 <p>${steps[s.stage].intro}</p>
 <p class="muted">额外目标 · 找到便利店北侧的情报箱，解锁另一条撤离路线。<br>本作人物、地点与情节均属虚构。</p>
 <div class="row"><button data-do="help">操作指南</button><button class="primary" data-do="close">返回行动</button></div>`,
    { help },
  )
}
function help() {
  dialog(
    'FIELD MANUAL',
    '操作指南',
    `
 <p>点击头像或按 <b>1 / 2 / 3</b> 切换队员。点击地面移动，点击<b style="color:var(--b)">金色标记</b>自动前往并互动。按 <b>A</b> 全选。点击左上角任务可定位目标。</p>
 <p>避开<b style="color:var(--danger)">红色视野</b>。暴露条满后仍被注视将中断任务。离开视野可降低关注度。按 <b>Tab</b> 查看遮挡和巡逻路线，<b>R</b> 打开回溯。</p>
 <p><b>空格</b> 暂停，分别给队员下令，点击预演或按 P 查看接下来 12 秒，再按空格同步执行。暂停时可设置 0–5 秒出发延迟。按住 <b>Shift</b> 追加路点，右键或 <b>X</b> 清除指令。</p>
 <div class="group">${operatives.map((a, i) => '<div class="row">' + picture(i) + '<div><b style="color:' + a.color + '">' + a.name + ' · ' + a.skill + '</b><br>' + a.info + '</div></div>').join('')}</div>
 <p class="muted">点击技能按钮或按 Q 施放。拖动平移，双指或滚轮缩放，双击头像定位。F 切换速度，M 静音，Esc 打开菜单。<br>建议横屏游玩。</p>
 <div class="row"><button data-do="brief">行动简报</button><button class="primary" data-do="close">知道了</button></div>`,
    { brief },
  )
}
function save() {
  if (
    store.write('manual', { s: { ...s, events: [] }, checkpoint, rewinds: ui.rewinds, plans: ui.plans })
  ) {
    closeDialog()
    note('已保存到此设备 · ' + clock(time()), 2)
  } else note('无法存档，请检查浏览器存储权限。')
}
function load(key) {
  const item = store.read(key)
  if (item?.s) {
    restore(item.s, item.rewinds, item.checkpoint)
    ui.plans = item.plans || {}
    refresh()
    note('已恢复 · ' + steps[s.stage].name + '，按播放继续。', 3)
  }
}
function menu() {
  let manual = store.read('manual'),
    auto = store.read('auto')
  const slot = (data, key, name) =>
    '<button data-do="' +
    key +
    '" ' +
    (data ? '' : 'disabled') +
    '>' +
    name +
    (data ? ' · ' + steps[data.s.stage].name : ' · 空') +
    '</button>'
  dialog(
    'SHADOW OPERATIONS',
    '行动菜单',
    `
 <div class="row"><button data-do="save">${icon('save', 16)}保存进度</button>${slot(manual, 'load', '读档')}</div>
 <div class="row"><button data-do="checkpoint">重试本段</button>${slot(auto, 'auto', '自动档')}</div>
 <div class="group">
 <label>音乐<input type="range" id="music" min="0" max="1" step=".01" value="${prefs.music}"></label>
 <label>环境与音效<input type="range" id="effect" min="0" max="1" step=".01" value="${prefs.effect}"></label>
 <label>显示巡逻视野<input type="checkbox" id="cones" ${prefs.cones ? 'checked' : ''}></label>
 <label>雨滴效果<input type="checkbox" id="rain" ${prefs.rain ? 'checked' : ''}></label>
 </div>
 <div class="row group"><button data-do="restart">重新开始</button><button data-do="hard">${s.hard ? '标准' : '专家'}模式</button></div>
 <div class="row"><button data-do="brief">行动简报</button><button data-do="close" class="primary">继续</button></div>
 <p class="muted">存档仅保存在此浏览器。当前难度 · ${s.hard ? '专家' : '标准'}</p>`,
    {
      save,
      load: () => load('manual'),
      auto: () => load('auto'),
      checkpoint: () => retry(),
      brief,
      hard: () => confirmNew(!s.hard),
      restart: () => confirmNew(s.hard),
    },
  )
  for (let k of ['effect', 'music', 'cones', 'rain'])
    $(k).oninput = () => {
      let el = $(k)
      if (el.type === 'checkbox') prefs[k] = el.checked
      else {
        prefs[k] = +el.value
        prefs.sound = true
      }
      persist()
    }
}
function confirmNew(hard) {
  dialog(
    'MISSION 01',
    hard ? '开始专家模式？' : '重新开始标准模式？',
    '<p>本次未保存的进度将丢失。' +
      (hard ? '专家模式中巡逻更快、身份更容易暴露。' : '') +
      '</p><div class="row"><button data-do="menu">取消</button><button class="primary" data-do="start">开始行动</button></div>',
    { menu, start: () => restart(hard) },
  )
}
function retry() {
  restore(checkpoint, ui.rewinds + 1)
  note(steps[s.stage].intro, 9)
}
function finish(id) {
  const won = s.end === 'won'
  hideNote()
  audio.cue(won ? 'won' : 'alarm')
  if (!won) {
    dialog(
      'MISSION 01　/　行动中断',
      '身份暴露',
      `
   <div class="row">${picture(id)}<p>${operatives[id].name} 被持续关注，小队已停止行动。试试等巡逻员转身，或使用技能通过。</p></div>
   <div class="row"><button class="primary" data-do="back">${icon('back', 16)}回溯 5 秒</button><button data-do="long">回溯 15 秒</button></div>
   <div class="row"><button data-do="retry">重试本段</button><button data-do="restart">重新开始</button></div>`,
      { back: () => rewind(5), long: () => rewind(15), retry, restart: () => restart() },
      true,
    )
    return
  }
  const r = report(s, ui.rewinds)
  const bestKey = s.hard ? 'hardBest' : 'best'
  const best = Math.max(r.total, store.read(bestKey) || 0)
  store.write(bestKey, best)
  dialog(
    'MISSION COMPLETE　/　01',
    '霓虹之下 · 行动完成',
    `
 <div class="row"><b class="big">${r.rank}</b><span class="tag">${r.total} / 1000</span><span>个人最高　${best}</span></div>
 <p>三名队员均已安全撤离。国安小组将原始录音送交核验，澄清了峰会前的误会。教授在音轨末尾留下了第二条线索……</p>
 <div class="row"><span>用时 ${clock(time())}</span><span>警报 ${s.alarms}</span><span>回溯 / 重试 ${ui.rewinds}</span></div>
 <div class="group">${r.achievements.map(([n, ok]) => '<div class="row" style="color:' + (ok ? 'var(--a)' : '#95a7b2') + '">' + icon(ok ? 'check' : 'diamond', 17) + n + '<span>' + { 无声行动: '零警报', 隐秘航线: '找到情报', 一气呵成: '零回溯与重试', 争分夺秒: '两分钟内' }[n] + '</span></div>').join('')}</div>
 <div class="row group"><button data-do="again">再玩一次</button><button data-do="switch" class="primary">${s.hard ? '标准模式' : '挑战专家'}</button></div>`,
    { again: () => restart(), switch: () => restart(!s.hard) },
    true,
  )
}
function tap(x, y, append) {
  if (forecast) {
    stopForecast()
    return
  }
  const p = view.toWorld(x, y)
  if (ui.aim) {
    command(p)
    return
  }
  for (let k of objectives(s))
    if (distance(p, points[k]) < 26 * view.u) {
      command(points[k], k, append)
      return
    }
  let near = Infinity,
    id = null
  for (let a of s.team) {
    if (a.gone) continue
    const d = Math.hypot(a.x - p.x, Math.max(0, p.y - a.y, a.y - view.u * 77 - p.y))
    if (d < 17 * view.u && d < near) {
      near = d
      id = a.id
    }
  }
  if (id !== null) {
    select(id)
    return
  }
  command(p, null, append)
}
function controls() {
  const map = $('map'),
    touches = new Map()
  let drag = false,
    pinch = 0
  const spread = () => distance(...touches.values())
  map.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    let x = e.clientX,
      y = e.clientY
    touches.set(e.pointerId, { x, y, start: { x, y } })
    map.setPointerCapture(e.pointerId)
    if (touches.size === 2) {
      pinch = spread()
      drag = true
    }
  })
  map.addEventListener('pointermove', (e) => {
    const x = e.clientX,
      y = e.clientY,
      p = touches.get(e.pointerId)
    if (p) {
      if (distance(p.start, { x, y }) > 5) drag = true
      if (drag) {
        ui.follow = false
        map.classList.add('dragging')
        view.target = null
        view.x += (p.x - x) / view.k / touches.size
        view.y += (p.y - y) / view.k / touches.size
        view.update()
        p.x = x
        p.y = y
        if (touches.size === 2) {
          const [a, b] = touches.values()
          if (pinch) view.zoom(spread() / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2)
          pinch = spread()
        }
      }
    }
    ui.pointer = view.toWorld(x, y)
    ui.hoverGuard = s.guards.find(
      (g) => Math.hypot(g.x - ui.pointer.x, g.y - 25 * view.u - ui.pointer.y) < 24 * view.u,
    )
  })
  map.onpointerleave = () => {
    ui.pointer = ui.hoverGuard = null
  }
  map.onlostpointercapture = (e) => {
    touches.delete(e.pointerId)
    if (!touches.size) {
      drag = false
      map.classList.remove('dragging')
    }
  }
  map.onpointerup = (e) => {
    if (!drag && touches.has(e.pointerId)) tap(e.clientX, e.clientY, e.shiftKey)
  }
  map.oncontextmenu = (e) => {
    e.preventDefault()
    cancel()
  }
  map.onwheel = (e) => {
    e.preventDefault()
    view.zoom(Math.exp(-clamp(e.deltaY, -160, 160) * 0.0016), e.clientX, e.clientY)
  }
  function panMini(e) {
    const r = $('mini').getBoundingClientRect()
    view.target = null
    view.z = Math.max(1.5, view.z)
    view.x = ((e.clientX - r.left) * 1586) / r.width
    view.y = ((e.clientY - r.top) * 992) / r.height
    view.update()
  }
  $('mini').onpointerdown = (e) => {
    $('mini').setPointerCapture(e.pointerId)
    panMini(e)
  }
  $('mini').onpointermove = (e) => {
    if (e.buttons === 1) panMini(e)
  }
  $('in').onclick = () => view.zoom(1.25)
  $('out').onclick = () => view.zoom(0.8)
  $('center').onclick = () => view.home(s.stage)
  $('pause').onclick = pause
  $('speed').onclick = () => {
    ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 0.5 : 1
    refresh()
  }
  $('intel').onclick = () => {
    ui.intel = !ui.intel
    refresh()
    if (ui.intel) note('情报视图 · 虚线为巡逻路线，蓝色区域不可通行。', 3)
  }
  $('sound').onclick = () => {
    prefs.sound = !prefs.sound
    persist()
  }
  $('back').onclick = () => {
    $('rewinds').hidden = !$('rewinds').hidden
    audio.update(s.stage === 2, frozen())
  }
  for (let b of $('rewinds').querySelectorAll('button')) b.onclick = () => rewind(+b.dataset.back)
  $('help').onclick = help
  $('settings').onclick = menu
  $('brief').onclick = brief
  $('announcement').onclick = hideNote
  $('panel').oncancel = (e) => {
    e.preventDefault()
    if (!s.end) closeDialog()
  }
  $('panel').onclick = (e) => {
    const dlg = $('panel'),
      r = dlg.getBoundingClientRect()
    if (
      e.target === dlg &&
      !s.end &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      closeDialog()
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      audio.start()
      if (!e.target.closest('#back,#rewinds')) {
        $('rewinds').hidden = true
        audio.update(s.stage === 2, frozen())
      }
    },
    true,
  )
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if ($('panel').open) {
      if (e.code === 'KeyR' && s.end === 'lost') rewind(5)
      return
    }
    audio.start()
    if (forecast && ['Space', 'Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault()
      stopForecast()
      return
    }
    const keys = {
      KeyP: predict,
      Digit1: () => select(0),
      Digit2: () => select(1),
      Digit3: () => select(2),
      Space: pause,
      KeyA: group,
      KeyQ: () => skill(ui.id),
      KeyX: cancel,
      KeyH: help,
      KeyR: () => $('back').click(),
      KeyM: () => $('sound').click(),
      Tab: () => $('intel').click(),
      KeyF: () => $('speed').click(),
      Home: () => $('center').click(),
      Equal: () => $('in').click(),
      Minus: () => $('out').click(),
      Escape: () => (!$('rewinds').hidden ? $('back').click() : ui.aim ? cancel() : menu()),
      KeyS: save,
      KeyL: () => load('manual'),
    }
    if (keys[e.code]) {
      e.preventDefault()
      keys[e.code]()
    }
  })
  let tipTimer
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('[data-tip]')
    if (!b || e.pointerType === 'touch' || b.contains(e.relatedTarget)) return
    clearTimeout(tipTimer)
    tipTimer = setTimeout(() => {
      if (!b.matches(':hover') || $('panel').open) return
      const el = $('tips'),
        r = b.getBoundingClientRect()
      el.innerHTML = b.dataset.tip
      el.hidden = false
      const x = clamp(r.left + r.width / 2 - el.offsetWidth / 2, 8, innerWidth - el.offsetWidth - 8)
      el.style.left = x + 'px'
      el.style.top =
        (r.top < innerHeight / 2
          ? r.bottom + 9
          : (b.closest('#squad') ? $('squad').getBoundingClientRect().top : r.top) -
            el.offsetHeight -
            9) + 'px'
    }, 360)
  })
  document.addEventListener('pointerout', (e) => {
    const b = e.target.closest('[data-tip]')
    if (!b || b.contains(e.relatedTarget)) return
    clearTimeout(tipTimer)
    $('tips').hidden = true
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !ui.paused && safe() && s.began != null) pause()
    previous = performance.now()
    audio.update(s.stage === 2, frozen())
    if (!document.hidden) audio.start()
  })
  window.addEventListener('resize', () => {
    view.resize()
    drawKey = null
    previousMarkerKey = null
    if (view.z === 1) view.home(s.stage)
    view.paint(forecast ? peek(0) : s, { ...ui, cones: prefs.cones, rain: prefs.rain }, 0)
    markers()
  })
}
function frame(now) {
  const dt = clamp((now - previous) / 1000, 0, 0.17)
  previous = now
  if (!frozen()) {
    acc += dt * ui.speed
    while (acc >= DT && !frozen()) {
      step(s)
      acc -= DT
      if (s.events.length) handleEvents()
      if (s.tick % 8 === 0 && !s.end) history.save(s)
    }
  }
  if (toastTime && now > toastTime) hideNote()
  if (ui.follow && !frozen() && view.width / view.height < 1.1) {
    const a = s.team[ui.id],
      p = view.screen(a)
    if (a.moving && (p.x < 65 || p.x > view.width - 65 || p.y < 120 || p.y > view.height - 110))
      view.focus(a)
  }
  // In pause and menus the background is static. Skip expensive drawing
  // unless interaction, resizing, camera easing or the forecast changes it.
  const shown = forecast ? peek(dt) : s
  const key = [
    shown.tick,
    !!forecast,
    view.width,
    view.height,
    view.k,
    view.x,
    view.y,
    s.guards.indexOf(ui.hoverGuard),
  ].join('|')
  if (drawKey !== key || view.target || ui.aim) {
    drawKey = key
    if (now - lastHud > 80 || s.end) {
      updateHud()
      lastHud = now
    }
    view.paint(shown, { ...ui, cones: prefs.cones, rain: prefs.rain }, dt)
    markers()
  }
  requestAnimationFrame(frame)
}
async function start() {
  const images = await Promise.all(
    ['assets/harbor.webp', 'assets/hotel.webp'].map(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    }),
  )
  view = new View($('map'), $('mini'), images)
  view.home(0)
  makeHud()
  refresh()
  controls()
  $('boot').hidden = true
  previous = performance.now()
  requestAnimationFrame(frame)
}
start().catch((err) => {
  console.error(err)
  $('boot').textContent = '加载失败，请刷新页面重试。'
})
