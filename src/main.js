import { historyFor, numberReport } from './lineage.js'
import { initialField } from './field.js'
import {
  decisions,
  hallIntro,
  installPress,
  updatePress,
  hallHelp,
  identifyPanel,
  afterIdentity,
  guidedChoice,
  pressBoard,
} from './press.js'
import { hallSkills, halls, hallPhases, hallLeft, sessionAt, ongoing } from './atrium.js'
import { subject } from './gallery.js'
import { keepMargin, nameGuest, recordCamera } from './summit.js'
import { stepWithCues, idle, ticks, canFinishAlone } from './tempo.js'
import { advancePanel } from './advance.js'
import { artwork } from './artwork.js'
import { fieldManual, openingDraft } from './manual.js'
import { signals, missingSignal } from './signals.js'
import { direct, Edits, dropOrphans } from './orders.js'
import { paces, paceOf, draftPace, changePace, besideWalker } from './stride.js'
import {
  bonus as doorBonus,
  chime,
  hasRelay,
  playback,
  afterHours,
  frontHandoff,
} from './connections.js'
import { simultaneousReadings } from './coast.js'
import { trainer } from './trainer.js'
import { bridgeClock, clearOrders, rideLabel, reroute } from './tide.js'
import { bridgePanel } from './pier.js'
import { opticalPrint } from './print.js'
import {
  takePlan,
  validPlan,
  restorePlan,
  choosePlan,
  synchronizer,
  timeline,
  danger,
} from './planning.js'
import { photo, record, progress, routeResult } from './archive.js'
import { districtPanel, districtBadge } from './district.js'
import { syncPanel } from './align.js'
import { setupBase, avatar } from './base.js'
import { fact, proofFor } from './cases.js'
import { advanced, missionName, number, heading, allowedCar, briefing } from './campaign.js'
import { transmission, inquiry, dossier, kitPanel, markerTip, railButtons } from './dispatch.js'
import { receivingDesk, railClock, carOf, CAR, LENGTH, cars } from './rail.js'
import { trainSchedule } from './timetable.js'
import { atHotel, operatives, points, objectives, steps, W, H } from './level.js'
import { nav, clamp, distance } from './navigation.js'
import {
  boost,
  launch,
  answer,
  travel,
  DT,
  initial,
  step,
  cast,
  Timeline,
  report,
  simulatePlan,
} from './simulation.js'
import { View, spaceTeam } from './render.js'
import { icon } from './icons.js'
import { Sound } from './sound.js'
import { files } from './episodes.js'
import { fieldPlayer } from './fieldplayer.js'
import { createStore } from './storage.js'

const $ = (id) => document.getElementById(id)
const store = createStore()
const ui = {
  id: 0,
  all: false,
  subset: null,
  selected: [0],
  box: null,
  groups: [[], [], []],
  follow: false,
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
const edits = new Edits()
const prefs = {
  autoPause: true,
  sound: true,
  cones: true,
  rain: true,
  music: 0.29,
  effect: 0.86,
  ...store.read('prefs'),
}
const audio = new Sound(prefs)
let s = initial(),
  history = new Timeline(s),
  checkpoint = structuredClone(s)
let previousMarkerKey, drawKey
let base,
  library,
  drills,
  field,
  view,
  previous = performance.now(),
  acc = 0,
  toastTime = 0,
  stamp = '',
  lastHud = 0,
  forecast = null
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')
const time = () => (s.began == null ? 0 : (s.tick - s.began) * DT)
const safe = () =>
  !$('sceneLoad').open &&
  !field?.open &&
  !drills?.active &&
  !s.end &&
  !s.puzzle &&
  $('base').hidden &&
  !$('panel').open
const frozen = () => document.hidden || ui.paused || !safe() || !$('rewinds').hidden

const picture = avatar
const keycap = (t) => '<kbd>' + t + '</kbd>'
const active = () => s.team.filter((a) => !a.gone && (ui.all || (ui.subset || [ui.id]).includes(a.id)))
const equipment = (i) => (s.hall ? hallSkills[i] : operatives[i])
const isRail = () => s.mode === 'rail'
const isClassic = () => s.mode === 'classic'
function sceneAudio() {
  if (field?.active) return field.sound()
  if (drills?.active) return audio.update(false, false)
  audio.update(
    atHotel(s.stage) && $('base').hidden,
    $('base').hidden && frozen(),
    isRail() && $('base').hidden ? railClock(s) : null,
  )
}
function note(message, duration = 3.2, id = -1, danger = false) {
  $('game').classList.toggle('lobby', atHotel(s.stage))
  let a = $('announcement')
  a.hidden = false
  a.classList.remove('decisionNotice')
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
  sceneAudio()
  if (prefs.sound) audio.start()
  refresh()
}
function makeHud() {
  installPress($('hallDock'), $('hallScope'), hallControl)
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
   <button class="portrait" id="agent${i}" aria-label="选择${a.name}" data-tip="<b>${a.name} · ${a.role}</b><br>点击选择，双击跟拍 · ${i + 1}">
    <span class="key">${i + 1}</span><span class="state"></span><b>${a.name}</b><i></i>
   </button>
   <button id="skill${i}" class="action" aria-label="${a.skill}" data-tip="<b>${a.skill} · Q</b><br>${a.info}<br>冷却 ${a.cd} 秒"></button>
  </div>`,
    )
    .join('')
  let previousTap,
    doubleTap = false
  // Touch-generated clicks may all have detail=1. Count consecutive taps
  // on the same portrait only. A tap elsewhere ends the gesture.
  document.addEventListener(
    'pointerdown',
    (e) => {
      const card = e.target.closest('.portrait')
      doubleTap = !!(
        card &&
        e.pointerType !== 'mouse' &&
        previousTap?.card === card &&
        e.timeStamp - previousTap.at <= 365
      )
      previousTap = card && !doubleTap ? { card, at: e.timeStamp } : null
    },
    true,
  )
  operatives.forEach((_, i) => {
    $('agent' + i).onclick = (e) => {
      select(i)
      if (((doubleTap && e.detail > 0) || e.detail === 2) && safe() && !s.team[i].gone) {
        if (isClassic()) view.focus(s.team[i], true)
        else closeFollow(i)
      }
      doubleTap = false
    }
    $('skill' + i).onclick = () => skill(i)
  })
}
function releaseCamera() {
  ui.track = null
  $('game').classList.remove('tracking')
}
function closeFollow(id = ui.id) {
  if (!safe() || isClassic() || s.team[id].gone) return
  if (ui.track === id) {
    releaseCamera()
    $('center').click()
    return
  }
  ui.track = id
  $('game').classList.add('tracking')
  const a = s.team[id]
  const z = isRail() ? 1.96 : 2.65
  if (isRail() && Math.abs(a.x - view.x) > CAR * 1.5) view.x = a.x
  view.target = { x: a.x, y: a.y - (isRail() ? 72 : 36), z }
  drawKey = null
}
function stopForecast() {
  if (!forecast) return
  drawKey = null
  forecast = null
  ui.previewing = false
  previousMarkerKey = null
  $('game').classList.remove('forecast')
  $('forecast').hidden = true
}
function newInstant() {
  edits.clear()
  ui.stop = null
  ui.pauseReason = null
  ui.idleTick = null
  ui.warning = null
}
function captureEdit() {
  if (!ui.paused) ui.stop = null
  return ui.paused && !isClassic() ? takePlan(s, ui.plans) : null
}
function recallEdit(redo = false) {
  if (!ui.paused || !safe() || forecast || isClassic()) return
  const plans = edits.swap(s, ui.plans, redo)
  if (!plans) return
  ui.plans = plans
  ui.aim = false
  hideNote()
  audio.cue()
  refresh()
  saveResume()
}
function nextPace() {
  if (isClassic() || !safe() || forecast) return
  planInput()
  const lead = s.team[ui.id]
  const next = ((ui.paused ? draftPace(lead) : paceOf(lead)) + 1) % 3
  edits.remember(captureEdit())
  for (const a of active()) {
    changePace(a, next, ui.paused)
    if (s.tide && (!a.route || a.route === 'auto')) reroute(s, a, nav(s.stage), 'auto')
  }
  const names = active()
    .map((a) => operatives[a.id].name)
    .join('、')
  const target = lead.orders.length > 1 && ui.paused ? ' · 末段' : ''
  note('<b>' + names + target + ' · ' + paces[next].label + '</b><br>' + paces[next].tip, 3.6)
  audio.cue()
  refresh()
}
function applyDraft(p) {
  edits.remember(captureEdit())
  ui.plans = restorePlan(s, p)
  closeDialog()
  refresh()
  saveResume()
  note('已更新部署，按同步执行开始。', 2)
}
function schedule() {
  if (isClassic() || !safe()) return
  stopForecast()
  if (!ui.paused) pause()
  hideNote()
  synchronizer(s, ui.plans, dialog, applyDraft)
}
function compare() {
  if (isClassic() || !safe()) return
  planInput()
  if (!ui.paused) return
  stopForecast()
  const current = takePlan(s, ui.plans)
  if (!validPlan(s, ui.reference)) {
    ui.reference = current
    note('方案 A 已保留。调整路线或技能后，点「方案对照」或按 B 比较。', 5)
    refresh()
    return
  }
  choosePlan(
    s,
    ui.reference,
    current,
    dialog,
    (p) => {
      edits.remember(captureEdit())
      ui.plans = restorePlan(s, p)
      closeDialog()
      refresh()
      note('已采用方案 ' + (p === current ? 'B' : 'A') + ' · 仍在暂停中', 3)
    },
    () => {
      ui.reference = null
      closeDialog()
      refresh()
    },
  )
}
function predict() {
  if (forecast || !safe()) return
  planInput()
  if (!ui.paused) return
  ui.aim = false
  refresh()
  hideNote()
  forecast = simulatePlan(s, ui.plans)
  ui.previewing = true
  $('game').classList.add('forecast')
  const { frames, alarmAt, end } = forecast
  const bar = $('forecast')
  bar.hidden = false
  const finish = { stage: '完成本段', won: '成功', late: '超时', lost: '中断' }
  const status =
    s.hall && !end
      ? forecastSummary(frames.at(-1))
      : alarmAt != null
        ? '预计 ' + alarmAt.toFixed(1) + 's 警报'
        : finish[end]
          ? '预计 ' + forecast.until.toFixed(1) + 's ' + finish[end]
          : forecast.missed.length
            ? '有技能未生效'
            : forecast.until.toFixed(0) + 's 内无新警报'
  bar.innerHTML =
    '<div><b>路线预演</b><span id="ahead"></span><span id="predictedResult" style="color:' +
    (alarmAt != null || end === 'lost' || end === 'late'
      ? 'var(--danger)'
      : forecast.missed.length
        ? 'var(--b)'
        : 'var(--a)') +
    '">' +
    status +
    '</span><button id="stopForecast">返回规划 ' +
    icon('close', 15) +
    '</button></div><input id="scrub" aria-label="预演时间" type="range" step="1" min="0" max="' +
    (frames.length - 1) +
    '" value="0">'
  {
    if (!isClassic())
      bar.insertAdjacentHTML(
        'beforeend',
        '<button id="pinPlan" data-tip="按 B 保留当前方案，修改后可以对照两组部署。">' +
          icon('layers', 14) +
          (validPlan(s, ui.reference) ? '方案对照　B' : '保留为方案 A　B') +
          '</button>',
      )
    const wrap = document.createElement('div')
    wrap.className = 'forecastTools'
    if (!isClassic()) wrap.append($('pinPlan'))
    if (ui.warning || alarmAt != null) {
      const go = document.createElement('button')
      go.id = 'findRisk'
      go.textContent = ui.warning?.sound ? '脚步声前' : '警觉前'
      go.dataset.tip = '移到风险出现前半秒，不执行行动。'
      go.onclick = () => {
        forecast.play = false
        forecast.index = Math.min(
          frames.length - 1,
          Math.max(0, Math.floor(((ui.warning?.at ?? alarmAt) - 0.5) * 10)),
        )
        if (isRail() && ui.warning) focusCar(carOf(ui.warning.x), true)
        peek(0)
        drawKey = null
      }
      wrap.append(go)
    }
    const run = document.createElement('button')
    run.id = 'executeTo'
    run.textContent = '执行至此'
    run.dataset.tip = '实际执行至当前预演时刻，随后自动暂停。'
    run.onclick = executeTo
    run.disabled = true
    wrap.append(run)
    bar.append(wrap)
    if (!isClassic()) $('pinPlan').onclick = compare
  }
  $('stopForecast').onclick = stopForecast
  $('scrub').oninput = () => {
    forecast.play = false
    forecast.index = +$('scrub').value
    peek(0)
    drawKey = null
  }
  forecast.index = 0
  forecast.play = true
}
function executeTo() {
  if (!forecast || !safe()) return
  const target = forecast.frames[Math.round(forecast.index)]
  if (target.end || target.tick <= s.tick) return
  runTo(target.tick, '预演所选时刻')
}
function runTo(tick, label, hint = '后续指令已保留，可调整后继续。') {
  if ($('panel').open) closeDialog()
  stopForecast()
  if (!safe() || tick <= s.tick || !ui.paused) return
  ui.lesson = null
  ui.reviewAt = null
  pause()
  ui.stop = { key: 'target', tick, label, hint }
  refresh()
}
function advance() {
  if (!safe()) return
  stopForecast()
  if (!ui.paused) pause()
  hideNote()
  advancePanel(s, ui.plans, prefs.autoPause, ui.pauseReason, dialog, runTo, (auto) => {
    prefs.autoPause = auto
    persist()
  })
}
// A player may take over while orders run. Starting a new deployment in
// assisted play freezes the other actors first, including their timers.
function planInput() {
  if (prefs.autoPause && safe() && !ui.paused) pause()
}
function stopHere(reason) {
  if (!safe() || ui.paused) return
  pause()
  ui.pauseReason = reason
  drawReason()
  saveResume()
}
// A restored game starts on the whole venue. On narrow displays the two
// people exchanging the page can be entirely outside that frame. Recenter
// the visible action once, without changing zoom or a chosen tracking shot.
function frameDecision() {
  if (!ui.pauseReason || ui.track != null || forecast || $('announcement').hidden) return
  if (!s.hall || !['offer', 'depart'].includes(s.hall.phase)) return
  const focus = subject(s.hall)
  const p = view.screen(focus)
  if (p.x >= 74 && p.x <= view.width - 96 && p.y >= 88 && p.y <= view.height - 98) return
  view.target = null
  view.x = focus.x + (s.hall.phase === 'offer' ? 25 : 0)
  view.y = focus.y - 55
  view.update()
}
function drawReason() {
  const reason = ui.pauseReason
  if (!reason) return
  note('<b></b><br>', Infinity, -1, reason.urgent)
  $('announcement').querySelector('b').textContent = reason.label + ' · 已暂停'
  $('announcement').lastElementChild.append(document.createTextNode(reason.hint))
  $('announcement').classList.add('decisionNotice')
  $('game').dataset.stop = reason.key
  frameDecision()
  drawKey = null
}
function peek(dt) {
  const max = forecast.frames.length - 1
  if (forecast.play) forecast.index = Math.min(max, forecast.index + dt * 16)
  const index = Math.round(forecast.index),
    future = forecast.frames[index]
  if ($('executeTo')) $('executeTo').disabled = index === 0 || !!future.end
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
  ui.selected = active().map((a) => a.id)
  $('game').classList.toggle('rail', isRail())
  $('game').classList.toggle('pier', !!s.tide)
  $('game').classList.toggle('summit', !!s.hall)
  $('hallScope').hidden = $('hallDock').hidden = !s.hall
  for (let i = 0; i < 3; i++) {
    const b = $('skill' + i),
      d = equipment(i)
    b.ariaLabel = d.skill
    b.dataset.tip = `<b>${d.skill} · Q</b><br>${d.info}<br>冷却 ${d.cd} 秒`
    if (b.dataset.skill !== d.skill) {
      b.dataset.skill = d.skill
      b.innerHTML = ''
    }
  }
  $('game').classList.toggle('isPaused', ui.paused)
  $('brief').querySelector('strong').textContent = missionName(s)
  $('brief').querySelector('.eyebrow').innerHTML = '<i class="stripes"></i>MISSION ' + number(s)
  $('kit').hidden = isClassic()
  if (!isClassic()) {
    const count = Object.keys(ui.plans).filter((k) => k.includes('.')).length
    $('kit').innerHTML =
      `<button id="kitOpen" data-tip="切换队员与规划技能 · E">${icon('layers', 15)}${operatives[ui.id].name}技能${count ? ' +' + count : '　E'}</button><button id="teamOpen" data-tip="多选队员与编组 · G">${icon('team', 15)}编组${ui.selected.length > 1 ? ' ' + ui.selected.length : ''}</button><button id="syncOpen" data-tip="协同时间轴 · T，调整出发时间与自动对时">${icon('clock', 15)}协同　T</button>`
    if (s.hall) {
      $('kitOpen').innerHTML = icon('layers', 15) + '研判台　E'
      $('kitOpen').dataset.tip = '现场记录、主摄、队员技能与目标 · E'
    }
    $('kitOpen').onclick = showKit
    $('teamOpen').onclick = groups
    $('syncOpen').onclick = schedule
  }
  $('carBar').hidden = !isRail()
  $('routeInfo').onclick = showMap
  $('routeInfo').ariaLabel = s.tide ? '转桥调度' : '列车时刻表'
  $('routeInfo').dataset.tip = s.tide
    ? '查看潮位与桥向，指定队员走桥或沿岸，申请延时或抢转 · D'
    : '预览行程、餐车开放时段和签收台位置 · D'
  $('district').hidden = s.mode !== 'city'
  $('district').onclick = () =>
    s.returnTo ? transfer(s.returnTo.stage) : districtPanel(s, dialog, transfer)
  $('district').dataset.tip = '城市区域地图 · D'
  $('timer').title = s.hall
    ? '距离发布会开场或替换页上台'
    : s.tide
      ? '距渡船开航'
      : isRail()
        ? '距离终点站'
        : '行动时间'
  $('pause').innerHTML = icon(ui.paused ? 'play' : 'pause', 16)
  $('pause').dataset.tip = ui.paused ? '同步执行 · 空格' : '战术暂停 · 空格'
  $('pause').ariaLabel = ui.paused ? '同步执行' : '战术暂停'
  $('speed').textContent = ui.speed + '×'
  $('advance').dataset.tip =
    '按事件或时长推进 · N<br>关键时刻自动暂停' + (prefs.autoPause ? '已开启' : '已关闭')
  $('advance').classList.toggle('assisted', !!prefs.autoPause)
  if (!ui.pauseReason) delete $('game').dataset.stop
  $('sound').innerHTML = icon(prefs.sound ? 'audio' : 'muted')
  $('intel').classList.toggle('active', ui.intel)
  $('tactical').hidden = !ui.paused || !!s.end
  $('compare').hidden = !ui.paused || !validPlan(s, ui.reference)
  $('compare').onclick = compare
  const delay = s.team[ui.id].delay
  $('tactical').innerHTML =
    '<b>战术暂停</b>' +
    (isClassic()
      ? ''
      : `<button id="undo" aria-label="撤销指令" data-tip="撤销上一步部署 · Ctrl Z" ${!edits.past.length ? 'disabled' : ''}>↶</button><button id="redo" aria-label="重做指令" data-tip="重做部署 · Ctrl Y" ${!edits.future.length ? 'disabled' : ''}>↷</button><button id="pace" data-tip="切换步法 · V<br>暂停时修改末段，并沿用到下一条路线。"></button>`) +
    '<button id="delay">延迟 ' +
    Number(delay.toFixed(1)) +
    's</button><button id="append" class="' +
    (ui.append ? 'active' : '') +
    '">追加路线</button><button id="cancel">清除指令</button>'
  if (!isClassic()) {
    $('pace').onclick = nextPace
    $('undo').onclick = () => recallEdit()
    $('redo').onclick = () => recallEdit(true)
  }
  $('delay').onclick = () => {
    edits.remember(captureEdit())
    const d = delay >= 5 ? 0 : Math.floor(delay) + 1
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
  if (ui.stop && !ui.paused && !ui.aim) {
    $('hints').innerHTML =
      '<button id="cancelCut" data-tip="取消定时暂停，返回部署。">' +
      ui.stop.label +
      ' <b></b> ×</button>'
    $('cancelCut').onclick = () => {
      pause()
      note('已取消定时暂停，可重新部署。')
    }
  }
  if ($('exitAim'))
    $('exitAim').onclick = () => {
      ui.aim = false
      refresh()
    }
  if ($('group')) $('group').onclick = group
  if ($('predict')) $('predict').onclick = predict
  if ($('execute')) $('execute').onclick = pause
  if (ui.all && !ui.paused && !ui.aim && !ui.stop)
    $('hints').innerHTML = '<button id="single">' + icon('team', 16) + '全队行动 · 点击取消</button>'
  if ($('single')) $('single').onclick = group
  sceneAudio()
  updateHud()
  updateWarning()
}
// Only evaluate orders when the player changes a paused plan. Forecasting
// a short branch here has no effect on the clock or the saved A/B versions.
function updateWarning(teaching = false) {
  const button = $('predict')
  if (isClassic() || !ui.paused || !button || s.end || s.puzzle || !$('syncOpen')) return
  const moving = s.team.filter((a) => a.orders.length)
  const t = moving.length && !s.hall ? timeline(s, takePlan(s, ui.plans), 12) : null
  const risk = !!(t && danger(t))
  const missing = moving.find((a) => missingSignal(s, s.team, a.orders[0]))
  if (missing) {
    const key = missing.orders[0].signal
    note(
      operatives[missing.id].name +
        '还在等「' +
        signals[key] +
        '」。可重新指派同伴，或在协同中改为直接出发。',
      4.5,
      -1,
      true,
    )
  }
  ui.warning = t?.warning
  $('undo').disabled = !edits.past.length
  $('redo').disabled = !edits.future.length
  for (const el of [button, $('syncOpen')]) el.classList.toggle('caution', risk)
  button.dataset.tip = risk
    ? t?.warning
      ? '预计 ' +
        t.warning.at.toFixed(1) +
        ' 秒后' +
        operatives[t.warning.id].name +
        (t.warning.sound ? '的脚步引起注意。' : '受关注。') +
        '可从预演中定时暂停。'
      : '预演中出现风险。查看红色区域或打开协同时间轴。'
    : '预演接下来 12 秒的行动 · P'
  button.ariaLabel = risk ? '预演 · 发现风险' : '路线预演'
  if (
    teaching &&
    s.stage === 16 &&
    s.edition === 0 &&
    s.stageTick === 0 &&
    moving.length === 2 &&
    risk
  ) {
    note('当前路线有风险。点「协同」试试自动对时，或安排青龙静默行军。', 5)
  }
}
function updateHud() {
  const done = s.team.filter((a) => a.gone).length
  const rail = isRail() ? railClock(s) : null
  const coast = s.tide ? bridgeClock(s) : null
  const timed =
    rail ||
    coast ||
    (s.hall
      ? { left: Math.min(hallLeft(s), s.hall.alarm == null ? Infinity : (s.hall.alarm - s.tick) / 30) }
      : null)
  if (ui.stop && $('cancelCut'))
    $('cancelCut').querySelector('b').textContent =
      Math.max(0, (ui.stop.tick - s.tick) * DT).toFixed(1) + 's'
  const tick = clock(timed ? Math.ceil(timed.left) : time())
  $('timer').classList.toggle('urgent', !!timed && timed.left < (s.hall ? 18 : 45))
  if ($('timer').dataset.tick !== String(s.tick)) $('timer').dataset.tick = s.tick
  if ($('timer').textContent !== tick) $('timer').textContent = tick
  const risk = Math.max(...s.team.filter((a) => !a.gone).map((a) => a.risk), 0)
  let status =
    risk >= 1 ? '已暴露' : risk > 0 ? '受关注' : ui.intel ? '情报视图' : s.hard ? '专家潜行' : '隐蔽中'
  if (s.hall) status = s.hall.alarm ? '抢先签发' : sessionAt(s.tick)
  $('game').classList.toggle('alert', risk >= 1 || !!s.hall?.alarm)
  if ($('status').textContent !== status) {
    $('status').innerHTML = icon(risk ? 'eye' : ui.intel ? 'layers' : 'stealth', 15) + status
    $('status').style.color = risk >= 1 ? 'var(--danger)' : risk ? 'var(--b)' : 'var(--a)'
  }
  if ($('pace') && ui.paused) {
    const pace = draftPace(s.team[ui.id])
    const label = (s.team[ui.id].orders.length > 1 ? '末段·' : '') + paces[pace].label
    if ($('pace').textContent !== label) $('pace').textContent = label
    $('pace').dataset.pace = pace
  }
  const phase = [
    s.mode,
    s.hall?.phase,
    s.hall?.drop,
    s.hall?.goal,
    s.hall?.identified,
    chime(s)?.left,
    chime(s)?.active,
    s.stage === 18 && simultaneousReadings(s),
    s.stage,
    Object.keys(s.found),
    s.clue,
    done,
    Math.ceil(s.window),
    Math.ceil(s.sealTime),
    Math.ceil(s.reservation),
    Math.ceil(s.sync * 10),
    Math.ceil(s.flex || 0),
    coast?.next,
    coast?.label,
    coast?.tideNext,
    coast?.flat,
    coast?.locked,
    s.tide?.rush,
    s.tide?.booked,
    rail?.label,
    rail?.next,
    rail?.mealChange,
    rail?.dining,
    rail ? carOf(view.x) : '',
    rail ? s.team.map((a) => carOf(a.x)) : '',
  ].join('/')
  if (stamp !== phase) {
    stamp = phase
    if (s.mode === 'city') $('district').innerHTML = districtBadge(s)
    $('area').textContent = rail ? cars[carOf(view.x)] : steps[s.stage].area
    if (rail) {
      sceneAudio()
      railButtons(s, $('carBar'), focusCar, carOf(view.x))
      const desk = receivingDesk(s)
      const label =
        s.stage === 15 && hasRelay(s)
          ? '分站接力 · 1/2'
          : s.stage === 15 && s.flex
            ? '双签收 · ' + Math.ceil(s.flex) + 's'
            : s.stage === 15
              ? '签收台 0' + desk.coach + ' 车 · ' + desk.remaining + 's'
              : rail.label + ' · ' + rail.next + 's'
      $('routeInfo').innerHTML = icon('clock', 14) + '<span>时刻表</span>' + label
    }
    if (coast) {
      const h = s.tide.rush ? '已抢转' : s.tide.booked ? '已延时' : coast.locked ? '延时中' : '转桥'
      $('routeInfo').innerHTML =
        icon('clock', 14) +
        '<span class="' +
        (h === '转桥' ? '' : 'adjusted') +
        '">' +
        h +
        '</span>' +
        coast.label +
        ' ' +
        coast.next +
        's'
    }
    $('routeInfo').hidden = !rail && !coast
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
    if (!isClassic()) [title, optional] = heading(s)
    $('objectives').innerHTML =
      '<button id="goal">' +
      icon('diamond', 18) +
      title +
      '</button><button id="bonus" class="side ' +
      (s.clue && [0, 3, 13].includes(s.stage) ? 'done' : '') +
      '">' +
      icon(
        s.stage === 2
          ? 'clock'
          : s.clue && [0, 3, 13].includes(s.stage)
            ? 'check'
            : s.stage === 3
              ? 'flag'
              : 'info',
        17,
      ) +
      optional +
      '</button>'
    $('goal').onclick = () => guide(false)
    $('bonus').onclick = () => guide(true)
    const marks = objectives(s).filter((k) => !points[k].remote)
    const markerStamp = [
      s.mode,
      s.stage,
      marks.join(),
      s.entry,
      !!s.flex,
      s.proofSource,
      ...marks.map((k) => doorBonus(s, k)),
    ].join('/')
    if ($('markers').dataset.keys !== markerStamp) {
      $('markers').dataset.keys = markerStamp
      previousMarkerKey = null
      $('markers').innerHTML = marks
        .map(
          (k) =>
            `<button id="mark-${k}" class="marker ${points[k].side ? 'side' : ''}" aria-label="${points[k].label}"><b>${points[k].label}${doorBonus(s, k) ? `<small>${doorBonus(s, k)}</small>` : ''}</b><i>${icon(points[k].side ? 'info' : k === 'contact' ? 'signal' : k === 'piano' ? 'clock' : k === 'tape' ? 'info' : 'flag', 16)}</i></button>`,
        )
        .join('')
      for (const k of marks) $('mark-' + k).dataset.tip = markerTip(s, k)
      for (let k of marks)
        $('mark-' + k).onclick = (e) => {
          if ($('mark-' + k).classList.contains('off')) {
            view.focus(points[k])
            if (isClassic()) return
          }
          command(points[k], k, e.shiftKey)
        }
    }
  }
  for (let a of s.team) {
    const i = a.id,
      member = $('member' + i),
      btn = $('skill' + i)
    member.classList.toggle('selected', !a.gone && ui.selected.includes(i))
    member.classList.toggle('gone', a.gone)
    const pending = a.orders[0]
    const pendingWitness = pending?.key === 'passenger'
    const tasks = a.orders
      .map((o) => (o.pace ? paces[o.pace].label + '·' : '') + (o.key ? points[o.key].label : '移动'))
      .join(' → ')
    const portrait = $('agent' + i)
    const tip =
      '<b>' +
      operatives[i].name +
      ' · ' +
      operatives[i].role +
      '</b><br>' +
      (pending?.signal ? '等' + signals[pending.signal] + ' → ' : '') +
      (tasks || (isClassic() ? '点击选择，双击定位 · ' : '双击近景跟拍 · C　') + (i + 1))
    if (portrait.dataset.tip !== tip) portrait.dataset.tip = tip
    const label = a.gone
      ? '已撤离'
      : a.alert
        ? '警报'
        : a.risk > 0
          ? '警觉'
          : pendingWitness && ui.paused
            ? '问询' + (a.orders.length > 1 ? ' +1' : '中')
            : ui.plans[i]
              ? '待命'
              : a.delay > 0
                ? '+' + Math.ceil(a.delay) + 's'
                : pending?.signal
                  ? '候令'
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
                      : s.window && s.operator === i && !playback(s)
                        ? '留守'
                        : ''
    const state = member.querySelector('.state')
    const now =
      (!a.alert &&
        !a.risk &&
        ((s.tide && rideLabel(a)) ||
          (besideWalker(s, a) ? '随伞' : a.moving && paceOf(a) ? paces[paceOf(a)].label : ''))) ||
      label
    if (state.textContent !== now) state.textContent = now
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
              : equipment(i).skill
    if (btn.textContent !== text) btn.innerHTML = icon(equipment(i).icon, 15) + text
    btn.classList.toggle('using', !!(a.active || ui.plans[i] || (i === 2 && ui.aim)))
    btn.disabled = a.gone
  }
}
function markers() {
  // If a target would be obscured by the HUD (especially after zoom or on
  // phones), slide its label to the nearest unoccupied spot inside the view.
  const labels = objectives(s).filter((k) => !points[k].remote)
  const busy = s.team.flatMap((a) => (a.orders[0]?.key && a.orders[0].work > 0 ? [a.orders[0].key] : []))
  const key = [
    busy.join(),
    view.width,
    view.height,
    view.left,
    view.top,
    view.k,
    ui.paused,
    ui.aim,
    s.hall && ui.mind ? $('mindRead').offsetHeight : 0,
    s.hall && view.exchangeBounds?.left,
    labels.join(),
    s.stage,
  ].join('/')
  if (key === previousMarkerKey) return
  previousMarkerKey = key
  const blocks = [
    'carBar',
    'hallScope',
    'hallDock',
    'mindRead',
    'kit',
    'routeInfo',
    'district',
    'mission',
    'time',
    'options',
    'tactical',
    'compare',
    'hints',
    'squad',
    'radar',
    'zoom',
    'announcement',
  ]
  const markerLayout = blocks.map((id) => $(id).getBoundingClientRect()).filter((r) => r.height)
  if (s.hall && view.exchangeBounds) markerLayout.push(view.exchangeBounds)
  for (const k of labels) {
    const el = $('mark-' + k)
    if (!el) continue
    el.classList.toggle('busy', !isClassic() && busy.includes(k) && !ui.paused)
    const p = view.screen(points[k])
    let x = p.x,
      y = p.y - (k === 'contact' ? 45 : 18) * view.u * view.k
    const off = p.x < 5 || p.x > view.width - 5 || p.y > view.height - 6 || p.y < 12
    el.hidden = isRail() && off && carOf(view.x) !== carOf(points[k].x)
    if (el.hidden) continue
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
      const w = side ? 20 : s.hall && view.width < 480 && view.height <= 675 ? 47 : 62,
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
function showMap() {
  if (s.hall) return hallControl('mind')
  planInput()
  if (s.tide) {
    stopForecast()
    if (!ui.paused) pause()
    hideNote()
    return bridgePanel(s, ui.plans, dialog, applyDraft)
  }
  if (isRail())
    return trainSchedule(s, dialog, (i) => {
      closeDialog()
      if (!ui.paused) pause()
      focusCar(i, true)
    })
  if (s.mode === 'city') districtPanel(s, dialog, transfer)
}
function focusCar(i, immediate = false) {
  if (!isRail()) return
  releaseCamera()
  const dest = { x: (clamp(i, 0, 7) + 0.5) * CAR, y: 496 }
  ui.follow = false
  if (immediate || Math.abs(view.x - dest.x) > CAR * 1.7) {
    view.target = null
    view.x = dest.x
    view.y = 496
    view.update()
  } else view.focus(dest)
  drawKey = null
  stamp = ''
}
function guide(bonus) {
  if (s.hall && bonus) return hallControl(s.hall.proof ? 'evidence' : 'board')
  if (s.hall) releaseCamera()
  if (!isClassic()) {
    let list = objectives(s).filter((k) => !!points[k].side === bonus)
    if (!list.length) list = objectives(s)
    const k = list[(list.indexOf(ui.lastGuide) + 1) % list.length]
    if (!k) return
    ui.lastGuide = k
    ui.follow = false
    if (isRail()) focusCar(carOf(points[k].x), true)
    view.focus(points[k], !isRail())
    note(markerTip(s, k), 4)
    return
  }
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
function select(id, follow = true) {
  if (!safe() || s.team[id].gone) return
  ui.id = id
  if (ui.track != null && follow) {
    ui.track = id
    const a = s.team[id]
    if (isRail() && Math.abs(view.x - a.x) > 1.5 * CAR) view.x = a.x
    view.target = { x: a.x, y: a.y - (isRail() ? 72 : 36), z: view.target?.z ?? view.z }
  }
  ui.subset = null
  ui.all = false
  ui.follow = follow
  ui.aim = false
  const p = view.screen(s.team[id])
  if (
    ui.track == null &&
    follow &&
    (p.x < 28 || p.x > view.width - 28 || p.y < 80 || p.y > view.height - 35)
  ) {
    if (isRail()) focusCar(carOf(s.team[id].x), true)
    view.focus(s.team[id])
    ui.follow = true
  }
  audio.cue()
  refresh()
}
function multi(ids, follow = false) {
  const list = ids.filter((i) => !s.team[i].gone)
  if (!list.length) return
  ui.id = list[0]
  ui.aim = false
  ui.subset = list.length === 1 ? null : list
  ui.all = list.length === s.team.filter((a) => !a.gone).length
  if (follow) view.focus(s.team[ui.id])
  refresh()
}
function assign(slot, save) {
  if (save) {
    ui.groups[slot] = [...ui.selected]
    note('已编组 · ' + (slot + 4) + '　' + ui.selected.map((id) => operatives[id].name).join(' / '), 2)
  } else if (ui.groups[slot].some((id) => !s.team[id].gone)) multi(ui.groups[slot], true)
  else note('按 Shift + ' + (slot + 4) + ' 保存当前编组。', 2)
}
function groups() {
  planInput()
  const actions = {}
  const team = operatives
    .map((a, i) => {
      actions['choose' + i] = () => {
        const list = ui.selected.includes(i) ? ui.selected.filter((id) => id !== i) : [...ui.selected, i]
        multi(list)
        groups()
      }
      return `<button data-do="choose${i}" class="${ui.selected.includes(i) ? 'active' : ''}" ${s.team[i].gone ? 'disabled' : ''}>${avatar(i)}${a.name}</button>`
    })
    .join('')
  const list = ui.groups
    .map((g, i) => {
      actions['write' + i] = () => {
        assign(i, true)
        groups()
      }
      actions['use' + i] = () => {
        closeDialog()
        assign(i, false)
      }
      return `<div class="row"><button data-do="write${i}">保存至 ${i + 4}</button><button data-do="use${i}" ${g.length ? '' : 'disabled'}>${g.length ? g.map((id) => operatives[id].name).join(' · ') : '未设置'}</button></div>`
    })
    .join('')
  dialog(
    'SQUAD　/　战术调度',
    '行动编组',
    `<div class="row selectKit">${team}</div><p>点选队员后，可保存到一个数字键。按住 Shift 拖动地图也可以框选队员。</p>${list}<button class="primary wide" data-do="close">使用当前选择</button>`,
    actions,
  )
}
function showKit() {
  planInput()
  if (s.hall) return hallControl('board')
  if (isClassic()) return
  kitPanel(
    s,
    ui,
    dialog,
    (id, i) => {
      closeDialog()
      if (ui.paused) {
        edits.remember(captureEdit())
        const key = id + '.' + i
        if (ui.plans[key]) delete ui.plans[key]
        else {
          ui.plans[key] = true
          note(advanced[id][i][0] + ' · 已加入同步计划', 2)
        }
      } else if (boost(s, id, i)) {
        startClock()
        handleEvents()
      } else note('附近没有可以交谈的巡逻员。', 2)
      refresh()
    },
    (id) => {
      closeDialog()
      skill(id)
    },
    (id) => {
      closeDialog()
      select(id, false)
      showKit()
    },
  )
}
function group() {
  ui.subset = null
  ui.aim = false
  ui.all = !ui.all
  if (ui.all) note('全队已选中 · 点击地面编队移动', 2)
  else hideNote()
  refresh()
}
function cancel() {
  planInput()
  if (ui.aim) ui.aim = false
  else {
    edits.remember(captureEdit())
    for (let a of active()) {
      clearOrders(a)
      delete ui.plans[a.id]
      for (let i = 0; i < 3; i++) delete ui.plans[a.id + '.' + i]
    }
    dropOrphans(s)
  }
  hideNote()
  refresh()
}
function skill(id) {
  if (!safe() || s.team[id].gone) return
  planInput()
  if (s.team[id].cd > 0) {
    note('技能冷却中 · ' + Math.ceil(s.team[id].cd) + ' 秒', 1.5)
    return
  }
  if (ui.plans[id]) {
    edits.remember(captureEdit())
    delete ui.plans[id]
    refresh()
    return
  }
  if (id === 2 && ui.aim) {
    ui.aim = false
    refresh()
    return
  }
  select(id, !s.hall)
  if (id === 2 && !s.hall) {
    ui.aim = true
    note('点击地面投放诱饵，引开范围内的巡逻员。', 3)
    refresh()
    return
  }
  use(id)
}
function use(id, target) {
  ui.aim = false
  edits.remember(captureEdit())
  if (ui.paused) {
    ui.plans[id] = target || true
    note(equipment(id).skill + '将在同步执行时启用', 2)
  } else {
    startClock()
    if (!cast(s, id, target)) note(s.hall ? '请等当前动作完成后再试。' : '此处不能投放，请选择空地。')
    if (s.hall) handleEvents()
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
    if (dest && isRail() && carOf(s.team[2].x) !== carOf(dest.x))
      note('声波诱饵只能投放到墨子所在的车厢。')
    else if (dest) use(2, dest)
    else note('请把诱饵放在可通行的地面上。')
    return
  }
  planInput()
  if (key && points[key].paired) multi([1, 2])
  if (key && points[key].relay) multi([0, points[key].relay])
  if (
    key &&
    points[key].who != null &&
    (!ui.selected.includes(points[key].who) || ui.selected.length !== 1)
  )
    select(points[key].who, false)
  if (['piano', 'tape'].includes(key) && s.stage === 2) {
    if (ui.selected.length > 1) {
      note('钢琴和前台要分头行动，请点击头像选择单名队员。')
      return
    }
    if (
      !playback(s) &&
      ((key === 'tape' && s.window && s.operator === ui.id) ||
        s.team[ui.id].orders.some((o) => o.key && o.key !== key && ['piano', 'tape'].includes(o.key)))
    ) {
      note('需要两人配合，请选择另一名队员。')
      return
    }
  }
  const before = captureEdit()
  const { ok, prior, auto, linked, repeat } = direct(s, ui.selected, p, key, shift || ui.append)
  if (repeat) {
    note('已在计划中，先到的队员会等候同伴。', 2)
    return
  }
  if (!ok) {
    note(
      isRail() && !allowedCar(s, ui.id, p.x)
        ? '此车厢需要通行凭证。查看左上角简报了解准入条件。'
        : '无法到达 · 请选择附近空地或检查路线。',
      3,
    )
    return
  }
  edits.remember(before)
  startClock()
  hideNote()
  ui.follow = true
  drawKey = null
  audio.cue('move')

  if (s.hall && key === 'approve' && ui.track === 3) followPress(false)
  if (frontHandoff(s) && ['frontDesk', 'terrace'].includes(key))
    note(key === 'frontDesk' ? '原件交给白狐，送往 01 车。' : '原件由青龙送往 08 车。', 2.5)
  if (key && points[key].paired) note('白狐与墨子会在 0' + points[key].desk + ' 车等候签收。', 3, 5)
  if (key && points[key].relay && isRail())
    note(
      linked
        ? s.team[0].orders.find((o) => points[o.key]?.relay)?.key === 'relayCase'
          ? '06 → 03 已排好。签收后可由白狐回 01 车交接。'
          : '03 → 06 已排好。签收后青龙可顺路去 08 车。'
        : hasRelay(s)
          ? '青龙已出发，先到的队员可以等候。'
          : key === 'relayCafe' && !afterHours(s)
            ? '餐车营业时接力。再点 06 车，青龙会继续前往行李车。'
            : '再点 0' + (key === 'relayCase' ? '3' : '6') + ' 车接力，青龙会依次前往两处。',
      3.5,
    )
  else if (key && points[key].relay)
    note(
      '青龙与' +
        operatives[points[key].relay].name +
        '会在' +
        (key === 'copyEast' ? '科考船' : '灯塔') +
        '会合冲印。',
      3,
    )
  if (prior === 'camera' || prior === 'fountain')
    note('已串联「' + points[prior].label + '」和「' + points[key].label + '」。', 2.8)
  if (prior === 'proofCn' || prior === 'proofEn')
    note('已串联 · ' + points[prior].label + ' → ' + points[key].label, 2)
  if (prior === 'wideShot') note('队员将先完成摄影师访谈，再继续执行。', 2.6)
  if (prior === 'passenger') note('队员会先完成乘客问询，再执行新指令。可以清除指令改派。', 4, 2)
  if (auto) note('已连好钢琴与前台。回放启动后将自动前往前台。', 3)
  else if (playback(s) && key === 'piano') note('继续点击前台即可安排单人取证。', 3)
  else if (
    ui.paused &&
    !playback(s) &&
    s.stage === 2 &&
    key &&
    s.team.filter((a) => a.orders.length).length === 1
  )
    note('切换另一名队员，分别安排钢琴和前台的行动。', 3)
  if ((key === 'van' || key === 'boat') && !ui.all)
    note('每名队员都要撤离。暂停后可全选队员，再点击撤离点。', 3.5)
  if (s.stage === 18 && simultaneousReadings(s)) note('两岸同读 · 三人将等到同一次平潮，再同步拍摄。', 3)
  updateHud()
  updateWarning(true)
}
function pause() {
  if (forecast) {
    stopForecast()
    return
  }
  if (!safe()) return
  $('rewinds').hidden = true
  ui.paused = !ui.paused
  acc = 0
  previous = performance.now()
  ui.stop = null
  ui.aim = false
  ui.append = false
  if (!ui.paused) {
    ui.reference = null
    newInstant()
    // All missions start frozen. Deliberately waiting is part of an operation.
    startClock()
    const missed = launch(s, ui.plans)
    ui.plans = {}
    hideNote()
    if (missed.length)
      note(
        s.hall
          ? '技能暂不可用，检查冷却、展屏和电梯状态。'
          : '有技能未生效，请检查巡逻员距离或诱饵位置。',
        3,
      )
    if (prefs.autoPause && idle(s) && !s.hall && !canFinishAlone(s)) ui.idleTick = s.tick + 12 * ticks
  }
  audio.cue()
  refresh()
}
function renderNow() {
  view.paint(s, { ...ui, cones: prefs.cones, rain: prefs.rain }, 0)
  markers()
}
function transfer(destination) {
  const plans = travel(s, destination, ui.plans)
  if (!plans) return
  newInstant()
  closeDialog()
  hideNote()
  Object.assign(ui, {
    id: 0,
    plans,
    reference: null,
    subset: null,
    all: false,
    paused: true,
    speed: 1,
    aim: false,
    follow: false,
    append: false,
    hoverGuard: null,
  })
  centerStage()
  refresh()
  saveResume()
  audio.cue('stage')
  note('<b>' + steps[s.stage].name + '</b><br>' + steps[s.stage].intro, 7)
  renderNow()
}
function snapshot() {
  return {
    s: { ...s, events: [] },
    checkpoint,
    rewinds: ui.rewinds,
    plans: ui.plans,
    groups: ui.groups,
    selected: active().map((a) => a.id),
    reference: validPlan(s, ui.reference) ? ui.reference : null,
    pauseReason: ui.pauseReason ?? null,
  }
}
function saveResume() {
  if (field?.active) return field.save()
  if (!drills?.active && !s.end && $('base').hidden) store.write('resume', snapshot())
}
function home() {
  saveResume()
  closeDialog()
  hideNote()
  stopForecast()
  base.show()
  audio.scene('city')
  sceneAudio()
}
function forecastSummary(future) {
  const h = future.hall
  const last = h.history.at(-1)
  return h.proof
    ? '预计可取得物证'
    : h.drop != null
      ? '去译审席追单'
      : last
        ? halls[last.site].short + ' · ' + hallPhases[h.phase]
        : '送稿人 · ' + hallPhases[h.phase]
}
function followPress(on) {
  if (!on || s.hall.phase === 'gone') {
    ui.follow = false
    releaseCamera()
    view.home(s.stage)
  } else {
    ui.track = 3
    ui.follow = false
    $('game').classList.add('tracking')
    const a = subject(s.hall)
    view.target = { x: a.x, y: a.y - 55, z: view.width < 600 ? 1.86 : 2.64 }
  }
  drawKey = previousMarkerKey = null
}
function guidedStart() {
  closeDialog()
  const before = captureEdit()
  if (s.tick !== 0) return
  direct(s, [2], points.proofCn, 'proofCn')
  direct(s, [1], points.proofEn, 'proofEn')
  ui.plans = { 0: true, 1: true }
  edits.remember(before)
  ui.lesson = 'look'
  ui.mind = view.width >= 950 && view.height >= 640
  if (view.width < 740) followPress(true)
  refresh()
  pause()
}
function hallMessage(e) {
  const h = s.hall
  if ((e.tone === 'choose' && ui.lesson === 'look') || (e.tone === 'switch' && ui.lesson === 'watch')) {
    ui.lesson = null
    if (!ui.paused) pause()
    hideNote()
    guidedChoice(s, dialog, hallControl)
    return
  }
  if (e.tone === 'evidence' && ui.lesson === 'watch') {
    ui.lesson = 'confirm'
    ui.reviewAt = s.tick + (e.method === 'abort' ? 47 : 48)
  }
  if (e.tone === 'skill') {
    audio.cue('skill')
    return
  }
  if (e.tone === 'alarm') audio.cue('alarm')
  if (e.tone === 'identify') audio.cue('stage')
  if (
    [
      'switch',
      'choose',
      'notice',
      'offer',
      'carry',
      'evidence',
      'flinch',
      'trace',
      'proof',
      'camera',
      'panel',
      'skip',
      'lift',
      'missed',
      'mistake',
      'alarm',
      'abandon',
      'again',
      'box',
      'post',
      'wait',
      'focus',
    ].includes(e.tone)
  ) {
    if (e.tone === 'notice' && ui.mind && view.width > 940) return
    note(
      e.text,
      ['alarm', 'trace', 'evidence', 'mistake', 'carry'].includes(e.tone) ? 4.1 : 2.65,
      -1,
      e.tone === 'alarm' || e.tone === 'mistake',
    )
  }
}
function hallControl(k) {
  if (!s.hall || s.end || !$('base').hidden) return
  const h = s.hall
  if (k === 'mind') {
    ui.mind = !ui.mind
    previousMarkerKey = drawKey = null
    audio.cue()
    return
  }
  if (k === 'follow') {
    followPress(ui.track !== 3)
    audio.cue()
    return
  }
  if (k === 'board' || k === 'evidence') {
    planInput()
    hideNote()
    if (k === 'board') pressBoard(s, ui, dialog, hallControl)
    else identifyPanel(s, library.images, dialog, hallControl)
    return
  }
  if (k === 'help') return hallHelp(s, dialog, () => hallControl('board'))
  if (k.startsWith('cam')) {
    const before = captureEdit()
    if (recordCamera(s, Number(k.slice(-1)))) {
      edits.remember(before)
      handleEvents()
      refresh()
    }
    return hallControl('board')
  }
  if (k === 'margin') {
    if (keepMargin(s)) {
      handleEvents()
      saveResume()
    }
    return
  }
  if (k.startsWith('guest')) {
    const hit = nameGuest(s, Number(k.slice(-1)))
    handleEvents()
    saveResume()
    if (hit) {
      ui.lesson = null
      return afterIdentity(s, dialog, hallControl)
    }
    closeDialog()
    return
  }
  if ($('panel').open) closeDialog()
  if (k.startsWith('use')) return skill(Number(k.slice(-1)))
  if (k === 'post') {
    command(points['listen' + h.goal], 'listen' + h.goal)
    followPress(true)
    ui.lesson = 'watch'
    if (ui.paused) pause()
    return
  }
  if (k === 'takeover') return
  if (k === 'continue') {
    if (ui.paused && ui.reviewAt != null) pause()
    ui.reviewAt = null
    return
  }
  if (k === 'trace') k = 'trace' + h.drop
  if (k === 'sign') {
    followPress(false)
    command(points.approve, 'approve')
    if (ui.paused) pause()
    if (view.width < 780) closeFollow(0)
    return
  }
  if (points[k]) {
    if (k.startsWith('listen') && !ongoing(h)) return
    if (k === 'approve' && ui.track === 3) followPress(false)
    command(points[k], k)
    if (k.startsWith('trace') && ui.paused && ui.reviewAt != null) pause()
  }
}

function launchScene(explanation) {
  hideNote()
  if (s.hall)
    return hallIntro(s, dialog, {
      home,
      deploy: closeDialog,
      guided: guidedStart,
      help: () => hallHelp(s, dialog, launchScene),
    })
  transmission(s, dialog, home, closeDialog, help, explanation)
}
function askEvidence(wrong = false) {
  hideNote()
  if (s.puzzle === 'lens')
    return opticalPrint(
      s,
      dialog,
      (id) => {
        if (answer(s, id)) {
          closeDialog()
          handleEvents('浮标在白浪末端，灯塔在船艉一侧。照片拍到的是科考船出航。')
        } else askEvidence(true)
      },
      home,
      wrong,
    )
  if (s.puzzle === 'align')
    return syncPanel(
      s,
      dialog,
      () => {
        if (answer(s, 0)) {
          closeDialog()
          handleEvents('两条声轨已经对齐。掌声中的断点证实录音遭到剪接。')
        } else askEvidence(true)
      },
      home,
      wrong,
    )
  inquiry(
    s,
    dialog,
    (i) => {
      const explanation = proofFor(s).explain
      if (answer(s, i)) {
        closeDialog()
        handleEvents(explanation)
      } else askEvidence(true)
    },
    home,
    wrong,
  )
}
function centerStage() {
  releaseCamera()
  view.home(s.stage)
  if (isRail()) {
    focusCar({ 10: 1, 11: 3, 12: 0, 13: frontHandoff(s) ? 0 : 7, 14: 5, 15: 3 }[s.stage], true)
    if (view.width / view.height < 0.88 && s.stage === 10) {
      view.x = (s.team[1].x + points.cabin.x) / 2
      view.update()
    }
  }
}
function nextStage(explanation) {
  newInstant()
  ui.follow = false
  ui.subset = null
  ui.hoverGuard = null
  ui.lastGuide = null
  if (view.width / view.height < 1 && s.stage === 1) view.focus(points.hotel)
  ui.aim = ui.all = ui.append = false
  ui.reference = null
  ui.plans = {}
  ui.paused = true
  acc = 0
  if (!isClassic() || s.stage >= 2) {
    ui.id = isRail() && [10, 12].includes(s.stage) ? 1 : 0
    ui.speed = 1
    centerStage()
  }
  checkpoint = structuredClone({ ...s, events: [] })
  store.write('auto', { s: checkpoint, rewinds: ui.rewinds })
  audio.cue('stage')
  refresh()
  saveResume()
  if (!isClassic()) return launchScene(explanation)
  note(
    '<b>' + steps[s.stage].name + '</b><br>' + steps[s.stage].intro,
    s.stage === 1 ? 7 : 16,
    s.stage === 2 ? 2 : 1,
  )
}
function handleEvents(explanation) {
  const events = s.events.splice(0)
  for (const e of events) {
    if (e.type === 'hall') hallMessage(e)
    if (e.type === 'stage') nextStage(explanation)
    if (e.type === 'puzzle') {
      saveResume()
      askEvidence()
    }
    if (e.type === 'evidence' && fact(s, e.key))
      note(
        fact(s, e.key) +
          (e.key === 'relayCafe' &&
          s.relayFirst === e.key &&
          s.proofSource === 'window' &&
          s.stage === 15
            ? '<br><b>目击者为 04、05 车安排通行 15 秒</b>'
            : '') +
          (s.returnTo && ['cabSlip', 'stationLog', 'pressPass'].includes(e.key)
            ? '<br><b>旁证已归档 · 可返回主线</b>'
            : ''),
        5,
      )
    if (e.type === 'prop')
      note(
        points[e.key].label +
          ' · ' +
          (e.key === 'coffee'
            ? '全队主技能已恢复'
            : e.key === 'fountain'
              ? '巡逻员会停留 10 秒'
              : '附近的巡逻员暂时停下了'),
        3,
      )
    if (e.type === 'boost') {
      audio.cue('skill')
      note(operatives[e.id].name + ' · ' + e.name, 2)
    }
    if (e.type === 'deskExpired' && !hasRelay(s))
      note('预约已结束，列车长恢复轮值。可重新预约，或按 D 查看时刻表。', 4, 5)
    if (e.type === 'sealExpired')
      note('签章已过期。请重新安排两人，在 25 秒内完成两处签章。', 5, 5, true)
    if (e.type === 'coastExpired') note('递交超时，两处已经重开。按 T 对时后再试。', 4, 6, true)
    if (e.type === 'flexExpired' && !hasRelay(s)) note('联合签收结束，列车长恢复轮值。', 3, 5)
    if (e.type === 'late') finish()
    if (e.type === 'clue') {
      audio.cue('stage')
      note('找到航线图 · 撤离时可搭乘东侧的快艇。', 5, 1)
    }
    if (e.type === 'piano') {
      audio.cue('skill')
      note(
        (playback(s) ? '已开启自动回放，可以离开钢琴。' : '机关已开启，') +
          Math.ceil(s.window) +
          ' 秒内在前台取证。',
        3,
        2,
      )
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
      ui.selected = active().map((a) => a.id)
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
  previous = performance.now()
  sceneAudio()
}
function restore(snapshot, rewinds = 0, checkpointState = snapshot, rewound = false) {
  if (!snapshot || snapshot.end) return
  hideNote()
  closeDialog()
  $('rewinds').hidden = true
  s = structuredClone(snapshot)
  newInstant()
  audio.scene(s.mode)
  s.events = []
  if (!rewound) {
    history.reset(s)
    checkpoint = structuredClone(checkpointState)
  }
  Object.assign(ui, {
    id: s.team.find((a) => !a.gone).id,
    rewinds,
    plans: {},
    reference: null,
    paused: true,
    aim: false,
    append: false,
    all: false,
    subset: null,
    box: null,
    follow: false,
    lastGuide: null,
    speed: 1,
    mind: false,
    lesson: null,
    reviewAt: null,
    hoverGuard: null,
  })
  if (isRail() && s.stage === 10) ui.id = 1
  centerStage()
  refresh()
  if (s.puzzle) askEvidence()
  renderNow()
}
function rewind(seconds) {
  const frame = history.back(s, seconds),
    dt = (s.tick - frame.tick) * DT
  if (!dt) {
    note('还没有更早的行动记录。', 2)
    $('rewinds').hidden = true
    sceneAudio()
    return
  }
  restore(frame, ui.rewinds + 1, checkpoint, true)
  if (checkpoint.tick > s.tick || checkpoint.mode !== s.mode) checkpoint = structuredClone(s)
  audio.cue('back')
  note('已回溯 ' + dt.toFixed(1) + ' 秒 · 调整指令后继续', 3)
}
function restart(hard = s.hard, mode = s.mode) {
  if (!library.ready(mode)) return library.prepare(mode, () => restart(hard, mode))
  base.hide()
  ui.groups = [[], [], []]
  ui.intel = false
  const edition = store.read('records')?.[mode + (hard ? 'X' : '')]?.clears || 0
  if (files[mode]) {
    closeDialog()
    return field.activate(
      initialField(
        files[mode],
        hard,
        edition % 12,
        historyFor(store.read('records'), files[mode].number),
      ),
    )
  }
  if (field?.active) field.dismiss()
  restore(initial(hard, mode, edition % 12))
  ui.paused = true
  store.write('auto', { s: checkpoint, rewinds: 0 })
  saveResume()
  refresh()
  if (!isClassic()) launchScene()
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
  el.scrollTop = 0
  el.setAttribute('aria-label', title)
  el.querySelector('[data-do=deploy]')?.focus({ preventScroll: true })
  sceneAudio()
}
function brief() {
  planInput()
  if (s.hall) return !s.tick ? launchScene() : hallControl('board')
  if (s.returnTo) return districtPanel(s, dialog, transfer)
  if (!isClassic()) return dossier(s, dialog, help)
  dialog(
    'MISSION 01　/　行动简报',
    '霓虹之下',
    `
 <p>海港市 · 22:40　小雨<br>峰会前，一段疑似遭剪接的会谈录音即将流出。应林教授委托，国安小组需要低调取回原件，核验事实，保护与会双方。</p>
 <div class="group">${steps
   .slice(0, 4)
   .map(
     (p, i) =>
       '<div class="row" style="color:' +
       (i === s.stage ? 'var(--b)' : i < s.stage ? 'var(--a)' : '#9fb1b9') +
       '">' +
       (i < s.stage ? icon('check', 17) : '0' + (i + 1)) +
       ' <b>' +
       p.name +
       '</b><span>' +
       p.area +
       '</span></div>',
   )
   .join('')}</div>
 <p>${steps[s.stage].intro}</p>
 <p class="muted">额外目标 · 找到便利店北侧的情报箱，解锁另一条撤离路线。<br>本作人物、地点与情节均属虚构。</p>
 <div class="row"><button data-do="help">操作指南</button><button class="primary" data-do="close">返回行动</button></div>`,
    { help },
  )
}
function help() {
  planInput()
  const current = $('base').hidden ? s : null
  if (current?.hall) return hallHelp(s, dialog, closeDialog)
  fieldManual(current, dialog, brief, () => {
    const example = openingDraft(s)
    if (!example) return closeDialog()
    synchronizer(
      s,
      ui.plans,
      dialog,
      (p) => {
        ui.aim = ui.append = false
        ui.paused = true
        applyDraft(p)
        if (isRail()) focusCar(1, true)
      },
      example,
    )
  })
}
function save() {
  planInput()
  const persisted = store.write('manual', snapshot())
  closeDialog()
  if (persisted) note('已保存到此设备 · ' + clock(time()), 2)
  else note('浏览器未能保存进度。存档暂时保留在当前页面内，刷新或关闭后会丢失。', 6, -1, true)
}
function load(key) {
  const item = store.read(key)
  if (item?.s) {
    if (!library.ready(item.s.mode)) return library.prepare(item.s.mode, () => load(key))
    base.hide()
    if (item.s.ops) {
      closeDialog()
      return field.activate(item.s, item)
    }
    if (field?.active) field.dismiss()
    restore(item.s, item.rewinds, item.checkpoint)
    ui.plans = item.plans || {}
    ui.groups = item.groups || [[], [], []]
    ui.reference = validPlan(s, item.reference) ? item.reference : null
    if (item.selected?.length) multi(item.selected)
    if (isRail()) focusCar(carOf(s.team[ui.id].x), true)
    refresh()
    if (!s.puzzle && item.pauseReason && item.pauseReason.tick === s.tick) {
      ui.pauseReason = item.pauseReason
      drawReason()
    } else if (!s.puzzle) note('已恢复 · ' + steps[s.stage].name + '，按播放继续。', 3)
  } else if (key === 'manual') note('还没有手动存档。按 S 或打开行动菜单保存。', 3)
}
function menu() {
  planInput()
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
 <label>关键时刻自动暂停<input type="checkbox" id="autoPause" ${prefs.autoPause ? 'checked' : ''}></label>
 <label>显示巡逻视野<input type="checkbox" id="cones" ${prefs.cones ? 'checked' : ''}></label>
 <label>雨滴效果<input type="checkbox" id="rain" ${prefs.rain ? 'checked' : ''}></label>
 </div>
 <div class="row group"><button data-do="restart">重新开始</button><button data-do="hard">${s.hard ? '标准' : '专家'}模式</button></div>
 <div class="row"><button data-do="brief">行动简报</button><button data-do="close" class="primary">继续</button></div>
 <button class="wide" data-do="home">保存并返回主菜单</button>
 <p class="muted">${store.temporary ? '存档仅在当前页面保留，刷新后可能丢失。' : '存档仅保存在此浏览器。'}当前难度 · ${s.hard ? '专家' : '标准'}</p>`,
    {
      save,
      home,
      load: () => load('manual'),
      auto: () => load('auto'),
      checkpoint: () => retry(),
      brief,
      hard: () => confirmNew(!s.hard),
      restart: () => confirmNew(s.hard),
    },
  )
  for (let k of ['effect', 'music', 'autoPause', 'cones', 'rain'])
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
    'MISSION ' + number(s),
    hard ? '开始专家模式？' : '重新开始标准模式？',
    '<p>本次未保存的进度将丢失。' +
      (hard ? '专家模式中巡逻更快、身份更容易暴露。' : '') +
      '</p><div class="row"><button data-do="menu">取消</button><button class="primary" data-do="start">开始行动</button></div>',
    { menu, start: () => restart(hard) },
  )
}
function retry() {
  restore(checkpoint, ui.rewinds + 1)
  note(isClassic() ? steps[s.stage].intro : briefing(s), 9)
}
function finish(id) {
  const won = s.end === 'won',
    late = s.end === 'late'
  hideNote()
  audio.cue(won ? 'won' : 'alarm')
  if (!won) {
    const reason = late
      ? s.hall
        ? picture(0) + '<p>' + s.hall.failure + ' 可以回溯，提前签发正本，或安排白狐追查回执。</p>'
        : s.tide
          ? picture(6) + '<p>渡船已经离港，本次递交结束。可回溯或重试本段。</p>'
          : picture(5) + '<p>列车已抵达终点，交接时间结束。可以回溯、重试本段或重新安排行动。</p>'
      : picture(id) +
        '<p>' +
        operatives[id].name +
        ' 被持续关注，小队已停止行动。试试等巡逻员转身，或使用技能通过。</p>'
    const remain = history.frames[0].tick < s.tick
    dialog(
      'MISSION ' + number(s) + '　/　行动中断',
      late ? (s.hall ? '未能及时签发' : '错过交接') : '身份暴露',
      `<div class="row">${reason}</div>
    ${remain ? '<div class="row"><button class="primary" data-do="back">' + icon('back', 16) + '回溯 5 秒</button><button data-do="long">回溯 15 秒</button></div>' : ''}
    <div class="row"><button data-do="retry">重试本段</button><button data-do="restart">重新开始</button></div><button data-do="home" class="wide">主菜单</button>`,
      { back: () => rewind(5), long: () => rewind(15), retry, restart: () => restart(), home },
      true,
    )
    return
  }
  const r = report(s, ui.rewinds)
  const key = s.mode + (s.hard ? 'X' : '')
  const records = store.read('records') || {}
  const old = records[key] || {}
  const entry = record(s, old, r, clock(time()))
  numberReport(records, entry)
  records[key] = entry
  const { story, best } = records[key]
  store.write('records', records)
  store.write('resume', null)
  store.write('auto', null)
  const meanings = {
    保护正本: '校对并签发两版声明',
    交接物证: '记录动作或查到回执',
    确认接应者: '按物证正确指认',
    留有后手: '引导、收手、主摄或追单',
    借位成局: '引导改道并取证指认',
    无声行动: '零警报',
    隐秘航线: '找到情报',
    独立证人: '收集速记稿',
    同秒双签: '签章相隔不超过 1 秒',
    独奏取证: '同一人启动钢琴并取证',
    流动接力: '分赴 03 与 06 车签收',
    两岸同潮: '双岸读数后从桥心传片',
    完整画幅: '找到摄影师',
    一气呵成: '零回溯与重试',
    争分夺秒: s.tide ? '2 分 35 秒内' : isClassic() ? '两分钟内' : isRail() ? '三分半内' : '五分钟内',
  }
  const showReport = () =>
    dialog(
      'MISSION COMPLETE　/　' + number(s),
      missionName(s) + ' · 行动完成',
      `${isClassic() ? '' : photo(s.hall ? 9 : s.tide ? 7 : isRail() ? 3 : 1)}<div class="debrief"><section><div class="row"><b class="big">${r.rank}</b><span class="tag">${r.total} / 1000</span><span>个人最高　${best}</span></div>
    <p>${story}</p>${s.hall?.proof ? '<button class="archiveReplay" data-do="replay">' + icon('play', 14) + ' 回看物证</button>' : ''}${s.hall ? decisions(s.hall.history) : ''}
    ${isClassic() ? '' : '<div class="routeAward">' + records[key].logs[0].route + '<span>' + routeResult(old, records[key]) + '　' + progress(s.mode, records[key]) + '</span></div>'}
    <div class="row"><span>用时 ${clock(time())}</span><span>${s.hall ? '选点 ' + s.hall.history.length + ' 次' : '警报 ' + s.alarms}</span><span>核验失误 ${s.errors}</span><span>回溯 / 重试 ${ui.rewinds}</span></div>
    </section><div class="group">${r.achievements.map(([n, ok]) => '<div class="row" style="color:' + (ok ? 'var(--a)' : '#95a7b2') + '">' + icon(ok ? 'check' : 'diamond', 17) + n + '<span>' + meanings[n] + '</span></div>').join('')}</div>
    </div><div class="finishActions"><div class="row group"><button data-do="again">再玩一次</button><button data-do="switch">${s.hard ? '标准模式' : '挑战专家'}</button></div>
    <div class="row"><button data-do="home">主菜单</button>${s.hall ? '<button data-do="dial">潮汐棋局</button><button data-do="next" class="primary">下一关 · 黄雀在后　→</button>' : s.tide ? '<button data-do="dial">潮汐棋局</button><button data-do="next" class="primary">下一关 · 请君入镜　→</button>' : '<button data-do="next" class="primary">下一关 · ' + (isRail() ? '潮汐回廊' : '午夜特快') + '　→</button>'}</div></div>`,
      {
        replay: () => identifyPanel(s, library.images, dialog, null, null, showReport),
        again: () => restart(),
        switch: () => restart(!s.hard),
        home,
        next: () => restart(s.hard, s.hall ? 'oriole' : s.tide ? 'summit' : isRail() ? 'tide' : 'rail'),
        dial: () => {
          closeDialog()
          drills.show()
        },
      },
      true,
    )
  showReport()
}
function tap(x, y, append) {
  if (forecast) {
    stopForecast()
    return
  }
  const p = view.toWorld(x, y)
  if ((s.tide || s.hall) && (p.x < 0 || p.x > W || p.y < 0 || p.y > H)) {
    if (!ui.aim) showMap()
    return
  }
  if (ui.aim) {
    command(p)
    return
  }
  if (s.hall && s.hall.phase !== 'gone' && distance({ ...p, y: p.y + 41 }, subject(s.hall)) < 30)
    return hallControl('follow')
  for (let k of objectives(s))
    if ((!points[k].remote || ui.mind) && distance(p, points[k]) < 26 * view.u) {
      command(points[k], k, append)
      return
    }
  let near = Infinity,
    id = null
  for (let a of spaceTeam(s, view.u)) {
    if (a.gone) continue
    const d = Math.hypot(
      a.x - p.x,
      Math.max(0, p.y - a.y, a.y - view.u * 77 - (a.bench || 0) * 32 - p.y),
    )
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
    touches.set(e.pointerId, { x, y, box: e.shiftKey && !isClassic(), start: { x, y } })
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
      if (drag && p.box && touches.size === 1) {
        ui.box = { x: p.start.x, y: p.start.y, w: x - p.start.x, h: y - p.start.y }
        drawKey = null
        return
      }
      if (drag) {
        releaseCamera()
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
    ui.box = null
    drawKey = null
    touches.delete(e.pointerId)
    if (!touches.size) {
      drag = false
      map.classList.remove('dragging')
    }
  }
  map.onpointerup = (e) => {
    if (ui.box) {
      const { x, y, w, h } = ui.box
      const inside = s.team.filter((a) => {
        const p = view.screen(a)
        return (p.x - x) * (p.x - x - w) <= 0 && (p.y - y - 20) * (p.y - y - 20 - h) <= 0
      })
      ui.box = null
      multi(inside.map((a) => a.id))
      drawKey = null
      return
    }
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
    releaseCamera()
    const r = $('mini').getBoundingClientRect()
    ui.follow = false
    if (isRail()) return focusCar(carOf(((e.clientX - r.left) * LENGTH) / r.width), true)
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
  $('center').onclick = () => {
    releaseCamera()
    const i = carOf(view.x)
    view.home(s.stage)
    if (isRail()) focusCar(i, true)
  }
  $('advance').onclick = advance
  $('pause').onclick = pause
  $('speed').onclick = () => {
    ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 0.5 : 1
    refresh()
  }
  $('intel').onclick = () => {
    ui.intel = !ui.intel
    refresh()
    if (ui.intel)
      note(
        s.hall
          ? '蓝色区域不可通行，琥珀色扇面是送稿人的视野。'
          : '情报视图 · 虚线为巡逻路线，蓝色区域不可通行。',
        3,
      )
  }
  $('sound').onclick = () => {
    prefs.sound = !prefs.sound
    persist()
  }
  $('back').onclick = () => {
    planInput()
    $('rewinds').hidden = !$('rewinds').hidden
    sceneAudio()
  }
  for (let b of $('rewinds').querySelectorAll('button')) b.onclick = () => rewind(+b.dataset.back)
  $('help').onclick = help
  $('settings').onclick = menu
  $('brief').onclick = brief
  $('announcement').onclick = hideNote
  $('panel').oncancel = (e) => {
    e.preventDefault()
    const back = $('panel').querySelector('[data-do=returnTo]')
    if (back) back.click()
    else if (!s.end && !s.puzzle) closeDialog()
  }
  $('panel').onclick = (e) => {
    const dlg = $('panel'),
      r = dlg.getBoundingClientRect()
    if (
      e.target === dlg &&
      !s.end &&
      !s.puzzle &&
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
        sceneAudio()
      }
    },
    true,
  )
  document.addEventListener('keydown', (e) => {
    if ($('sceneLoad').open) return
    if (field?.open) return field.keys(e)
    if (
      (e.ctrlKey || e.metaKey) &&
      ['KeyZ', 'KeyY'].includes(e.code) &&
      safe() &&
      ui.paused &&
      !isClassic()
    ) {
      e.preventDefault()
      recallEdit(e.shiftKey || e.code === 'KeyY')
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (drills?.active) return drills.keys(e)
    if ($('panel').open) {
      if (e.code === 'KeyN' && $('advancePanel')) {
        e.preventDefault()
        closeDialog()
        return
      }
      if (
        (e.code === 'KeyD' && ($('railSeek') || $('tideSeek'))) ||
        (e.code === 'KeyT' && $('syncClock'))
      )
        closeDialog()
      if (e.code === 'KeyR' && (s.end === 'lost' || s.end === 'late')) rewind(5)
      return
    }
    audio.start()
    if (!$('base').hidden) {
      base.keys(e)
      return
    }
    if (!isClassic() && /^Digit[456]$/.test(e.code)) {
      e.preventDefault()
      assign(Number(e.code.slice(-1)) - 4, e.shiftKey)
      return
    }
    if (isRail() && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault()
      focusCar(carOf(view.target?.x ?? view.x) + (e.code === 'ArrowLeft' ? -1 : 1))
      return
    }
    if (forecast && ['Space', 'Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault()
      stopForecast()
      return
    }
    if (forecast && e.code === 'Enter') {
      e.preventDefault()
      executeTo()
      return
    }
    const keys = {
      KeyJ: () => {
        if (s.hall) hallControl('follow')
      },
      KeyC: () => closeFollow(),
      KeyV: nextPace,
      KeyB: compare,
      KeyT: schedule,
      KeyN: advance,
      Period: () => {
        if (ui.paused && !forecast) runTo(s.tick + 3, '已推进 0.1 秒')
      },
      KeyP: predict,
      KeyD: showMap,
      KeyE: showKit,
      KeyG: () => {
        if (!isClassic()) groups()
      },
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
  window.addEventListener('pagehide', saveResume)
  document.addEventListener('visibilitychange', () => {
    if (field?.active && document.hidden) field.hidden()
    if (document.hidden && !ui.paused && safe()) pause()
    if (document.hidden) saveResume()
    previous = performance.now()
    acc = 0
    sceneAudio()
    if (!document.hidden) audio.start()
  })
  window.addEventListener('resize', () => {
    view.resize()
    drawKey = null
    previousMarkerKey = null
    if (field?.open || drills?.active || !$('base').hidden) return
    if (view.z === 1 && !isRail()) view.home(s.stage)
    frameDecision()
    view.paint(forecast ? peek(0) : s, { ...ui, cones: prefs.cones, rain: prefs.rain }, 0)
    markers()
  })
}
function frame(now) {
  const dt = clamp((now - previous) / 1000, 0, 0.17)
  previous = now
  if (field?.open) field.frame(dt)
  if (field?.open || drills?.active || !$('base').hidden) {
    requestAnimationFrame(frame)
    return
  }
  if (!frozen()) {
    acc += dt * ui.speed
    while (acc >= DT && !frozen()) {
      const watch = prefs.autoPause && !ui.lesson && !ui.stop
      const cues = watch ? stepWithCues(s) : null
      if (!watch) step(s)
      audio.action(s, view, ui.id)
      acc -= DT
      if (s.events.length) handleEvents()
      if (ui.lesson === 'confirm' && s.tick >= ui.reviewAt && !frozen()) {
        ui.lesson = null
        pause()
        hallControl('evidence')
      }
      if (s.tick % 8 === 0 && !s.end && !s.puzzle) history.save(s)
      if (ui.stop && s.tick >= ui.stop.tick && !frozen()) {
        stopHere(ui.stop)
      } else if (cues && !frozen()) {
        const reason = cues.find((c) => c.automatic)
        if (reason) stopHere(reason)
        else if (ui.idleTick && ui.idleTick <= s.tick && idle(s))
          stopHere({
            key: 'rest',
            tick: s.tick,
            label: '已等候 12 秒',
            hint: '可点「推进」选择接下来要等的时刻。',
          })
      }
    }
  }
  if (toastTime && now > toastTime) hideNote()
  if (ui.track == null && ui.follow && !frozen() && (isRail() || view.width / view.height < 1.1)) {
    const a = s.team[ui.id],
      p = view.screen(a)
    if (a.moving && (p.x < 65 || p.x > view.width - 65 || p.y < 120 || p.y > view.height - 110))
      view.focus(a)
  }
  // In pause and menus the background is static. Skip expensive drawing
  // unless interaction, resizing, camera easing or the forecast changes it.
  const shown = forecast ? peek(dt) : s
  if (ui.track != null) {
    const following = ui.track === 3 && shown.hall
    const a = following ? subject(shown.hall) : shown.team[ui.track]
    const y = a.y - (following ? 55 : isRail() ? 72 : 36)
    if (a.gone || (following && shown.hall.phase === 'gone')) {
      releaseCamera()
      if (following) view.home(s.stage)
    } else if (following) {
      const close = ['hold', 'check', 'offer', 'release', 'recoil', 'map'].includes(shown.hall.phase)
      view.target = { x: a.x + (close ? 25 : 0), y, z: view.target?.z ?? view.z }
    } else if (view.target || a.moving || (forecast && drawKey == null))
      view.target = { x: a.x, y, z: view.target?.z ?? view.z }
  }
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
    if (shown.hall) updatePress(shown, ui)
    view.paint(shown, { ...ui, cones: prefs.cones, rain: prefs.rain }, dt)
    markers()
  }
  requestAnimationFrame(frame)
}
async function start() {
  library = artwork($('sceneLoad'))
  view = new View($('map'), $('mini'), library.images)
  view.home(0)
  makeHud()
  refresh()
  controls()
  drills = trainer({
    audio,
    prefs,
    store,
    leave: () => {
      base.show()
      audio.scene('city')
      sceneAudio()
    },
  })
  field = fieldPlayer({
    library,
    audio,
    prefs,
    store,
    leave: () => {
      base.show()
      audio.scene('city')
      sceneAudio()
    },
    start: (mode, hard) => restart(hard, mode),
    load,
    playDial: () => drills.show(),
  })
  base = setupBase({
    store,
    playDial: () => drills.show(),
    playEvidence: (clip, ending) =>
      clip.ops
        ? library.prepare(clip.mode, () => field.archive(clip, ending))
        : library.prepare('summit', () =>
            identifyPanel(clip, library.images, dialog, null, null, closeDialog),
          ),
    start: (mode, hard) => restart(hard, mode),
    resume: () => load(store.read('resume') ? 'resume' : store.read('auto') ? 'auto' : 'manual'),
    prefs,
    persist,
    help,
    audio,
  })
  base.show()
  $('boot').hidden = true
  const directMode = location.hash.slice(1)
  if (files[directMode] || directMode === 'summit') {
    const last = store.read('resume') || store.read('auto')
    if (!last) restart(false, directMode)
    else if (last.s?.mode === directMode) load(store.read('resume') ? 'resume' : 'auto')
    else $('home-choose').click()
  }
  previous = performance.now()
  requestAnimationFrame(frame)
}
start().catch((err) => {
  console.error(err)
  $('boot').textContent = '加载失败，请刷新页面重试。'
})
