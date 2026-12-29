import { DT, launch, step } from './simulation.js'
import { operatives, points } from './level.js'
import { advanced } from './campaign.js'
import { onBoard, quayNames } from './tide.js'

export function takePlan(s, abilities) {
  return structuredClone({
    tick: s.tick,
    stage: s.stage,
    mode: s.mode,
    team: s.team.map(({ orders, delay, route }) => ({ orders, delay, ...(route ? { route } : {}) })),
    ...(s.tide ? { tide: s.tide } : {}),
    abilities,
  })
}
export function validPlan(s, p) {
  return p && p.tick === s.tick && p.stage === s.stage && p.mode === s.mode
}
export function restorePlan(s, p) {
  if (!validPlan(s, p)) throw new Error('The scene has changed')
  const { team, abilities, tide } = structuredClone(p)
  if (tide) s.tide = tide
  for (const a of s.team) {
    a.orders = team[a.id].orders
    a.delay = team[a.id].delay
    if (team[a.id].route) a.route = team[a.id].route
    else delete a.route
  }
  return abilities
}
export const seconds = (t) => (t == null ? '—' : t.toFixed(1) + 's')
function rowFor(a, abilities) {
  const i = a.id
  const skills = advanced[i].filter((_, slot) => abilities[i + '.' + slot]).map(([name]) => name)
  if (abilities[i]) skills.unshift(operatives[i].skill)
  const jobs = a.orders.map((o) => (o.key ? points[o.key].label : '移动'))
  if (a.delay) jobs.unshift('延迟 ' + seconds(a.delay))
  const desc = [...skills, ...jobs].join(' → ') || (a.gone ? '已撤离' : '原地待命')
  const span = a.orders.flatMap((o) =>
    o.path.filter((p) => p.from != null).map((p) => quayNames[p.from] + '至' + quayNames[p.to]),
  )
  return {
    name: operatives[i].name,
    color: operatives[i].color,
    risk: [a.risk],
    peak: a.risk,
    desc,
    skills,
    via: span.join('、'),
    done: [],
    wait: 0,
    arrive: null,
    finish: null,
    lanes: [],
    n: a.orders.length,
    delay: a.delay,
    air: 0,
  }
}
function interval(row, mode, at) {
  if (!mode) return
  const prev = row.lanes.at(-1)
  if (prev?.mode === mode && Math.abs(prev.to + DT - at) < 1e-6) prev.to = at
  else row.lanes.push({ from: at - DT, to: at, mode })
  if (mode === 'wait') row.wait += DT
}
// Keep summary spans only. P uses full snapshots for scrubbing the map.
// No rendering, animation clocks, storage, or events escape this branch.
export function timeline(s, plan, horizon = 60) {
  const sim = structuredClone({ ...s, events: [] })
  const abilities = restorePlan(sim, plan)
  sim.began ??= sim.tick
  const rows = sim.team.map((a) => rowFor(a, abilities))
  const tasks = sim.team.map((a) => a.orders.at(-1))
  const missed = launch(sim, abilities)
  let until = 0,
    alarmAt = null,
    end = null,
    alerts = 0
  const actual = []
  const complete = (id, o) => {
    const p = points[o.key]
    const ids = p?.paired ? [1, 2] : p?.relay ? [0, p.relay] : [id]
    if (o.key) actual.push({ key: o.key, at: until })
    for (const i of ids) {
      const job = sim.team[i].orders[0]
      const row = rows[i]
      row.done.push({ key: o.key, at: until })
      if (job === tasks[i]) {
        row.arrive ??= until
        row.finish = until
      }
    }
  }
  const modes = [],
    before = [],
    work = [],
    actors = sim.team.slice()
  let reason = ''
  for (let tick = 1; tick <= Math.round(horizon / DT); tick++) {
    until = tick * DT
    for (const a of actors) {
      const i = a.id,
        o = a.orders[0]
      before[i] = o
      work[i] = o?.work
      const leg = o?.path[0]
      modes[i] = onBoard(a)
        ? leg.phase === 'hub'
          ? 'wait'
          : 'ride'
        : a.delay > 0
          ? 'delay'
          : !o
            ? null
            : leg
              ? leg.from != null
                ? 'wait'
                : 'move'
              : o.key
                ? 'job'
                : null
      if (o && o === tasks[i] && !leg && !a.delay) rows[i].arrive ??= until - DT
    }
    step(sim, complete)
    if (sim.alarms > s.alarms) alarmAt ??= until
    alerts = sim.alarms - s.alarms
    for (const e of sim.events)
      if (['sealExpired', 'coastExpired', 'expire'].includes(e.type))
        reason = e.type === 'expire' ? '机关复位' : '递交超时'
    sim.events.length = 0
    for (const a of actors) {
      const i = a.id,
        row = rows[i],
        o = before[i]
      let mode = modes[i]
      if (mode === 'job' && o.work <= work[i] && row.finish !== until) mode = 'wait'
      if (mode === 'wait' && onBoard(a)?.phase === 'in') mode = 'ride'
      interval(row, mode, until)
      if (o && o === tasks[i] && !o.path.length && !a.delay) row.arrive ??= until
      row.peak = Math.max(row.peak, a.risk)
      if (tick % 6 === 0 || sim.end) row.risk.push(a.risk)
    }
    if (sim.end || sim.stage !== s.stage || sim.puzzle) {
      end = sim.end || 'stage'
      break
    }
    // No additional order can affect this scene after the last one, except
    // an armed timed window, a joint exposure or a held calibration.
    const hold =
      sim.sealTime ||
      sim.window ||
      sim.sync ||
      (sim.stage === 17 && sim.found.westBeam && sim.found.eastBeam) ||
      (sim.stage === 18 && sim.found.cameraDeck && (sim.found.gaugeNorth || sim.found.gaugeSouth))
    if (tick >= 360 && !hold && !sim.team.some((a) => a.orders.length || a.delay)) break
  }
  const times = rows.filter((r) => r.finish != null).map((r) => r.finish)
  const spread = times.length > 1 ? Math.max(...times) - Math.min(...times) : null
  return {
    rows,
    alarmAt,
    alerts,
    end,
    until,
    missed,
    actual,
    reason,
    spread,
    simultaneous: s.stage === 12 && sim.parallel,
    booked: plan.tide?.booked,
  }
}
export function grade(t) {
  if (t.end === 'late') return '错过时限'
  if (t.end === 'lost') return '行动中断'
  if (t.alarmAt != null) return seconds(t.alarmAt) + ' 触发警报'
  if (t.simultaneous) return '同秒双签'
  if (t.end === 'stage' || t.end === 'won') return '达成目标'
  if (t.reason) return t.reason
  return '未新增警报'
}
export const danger = (t) => t.alarmAt != null || ['lost', 'late'].includes(t.end) || !!t.reason

// For synchronisation only, estimate the arrival of each last command
// independently. The *actual* proposal is always graded with the full guards,
// real time windows, bridge movement, queued tasks and scene transitions.
function measure(s, p) {
  const sim = structuredClone({ ...s, guards: [], events: [] })
  const skills = restorePlan(sim, p)
  sim.began ??= sim.tick
  launch(sim, skills)
  const targets = sim.team.map((a) => a.orders.at(-1))
  const results = []
  for (let tick = 0; tick <= 1800; tick++) {
    let pending = false
    for (const a of sim.team) {
      const i = a.id,
        o = targets[i]
      if (!o || results[i] != null) continue
      if (a.orders[0] === o && !o.path.length && !a.delay) {
        const pt = points[o.key]
        let need = pt && !pt.relay && !pt.paired ? Math.max(0, pt.time - o.work) : 0
        need -= Math.min(need / 2, sim.team[1].boosts[2])
        results[i] = tick * DT + need + (o.key === 'clue' ? 0.4 : o.key === 'piano' ? 0.6 : 0)
        // The last action could switch scenes before others reach their goals.
        a.orders = []
      } else pending = true
    }
    if (!pending || sim.end || sim.puzzle || sim.stage !== s.stage) break
    step(sim)
  }
  return results
}
export function synchronize(s, p) {
  const ids = p.team.flatMap((a, i) => (a.orders.length ? [i] : []))
  if (ids.length < 2) return null
  const next = structuredClone(p)
  for (const i of ids) next.team[i].delay = 0
  let best = null,
    bestTime,
    score = Infinity,
    tried = new Set()
  const evaluate = (plan) => {
    const k = plan.team.map((a) => a.delay.toFixed(3)).join(':')
    if (tried.has(k)) return
    tried.add(k)
    const t = timeline(s, plan)
    const arrivals = ids.map((i) => t.rows[i].arrive).filter((n) => n != null)
    const finish = ids.map((i) => t.rows[i].finish).filter((n) => n != null)
    const span = arrivals.length ? Math.max(...arrivals) - Math.min(...arrivals) : 60
    // For joint waits, catching today's connection is more useful than
    // arriving in perfect unison just after it closes.
    const windowed = [17, 18, 19, 15, 6].includes(s.stage)
    const cost =
      (t.end === 'lost' || t.end === 'late' ? 100000 : 0) +
      1000 * (ids.length - arrivals.length) +
      500 * (ids.length - finish.length) +
      t.alerts * 150 +
      (t.reason ? 90 : 0) +
      (t.spread ?? 60) * (windowed ? 0.75 : 6) +
      span * (windowed ? 0.34 : 1.4) +
      Math.max(...t.rows.map((r) => r.peak)) * 0.36 +
      t.until * (windowed ? 1 : 0.04)
    if (cost < score) {
      best = structuredClone(plan)
      bestTime = t
      score = cost
    }
  }
  evaluate(p)
  evaluate(next)
  for (let j = 0; j < 4; j++) {
    const times = measure(s, next)
    if (ids.some((i) => times[i] == null)) break
    const end = Math.max(...ids.map((i) => times[i]))
    let changed = false
    for (const i of ids) {
      const r = next.team[i]
      const delay = Math.min(45, Math.max(0, Math.round((r.delay + end - times[i]) * 2) / 2))
      if (delay !== r.delay) changed = true
      r.delay = delay
    }
    evaluate(next)
    if (!changed) break
  }
  for (const span of [1, 2.5, 4, 6, 9]) {
    const option = structuredClone(next)
    for (const i of ids) option.team[i].delay = Math.min(45, option.team[i].delay + span)
    evaluate(option)
  }
  // A shift of both departures can cost an entire revolution. If the
  // opening plan misses the first bridge, try sending the rider ahead
  // while the teammate on shore waits out the local patrol instead.
  if (s.stage === 16 && bestTime.rows.some((r) => r.wait >= 5)) {
    for (const id of ids.filter((i) => bestTime.rows[i].via)) {
      const split = structuredClone(best)
      split.team[id].delay = 0
      for (const delay of [0, 1, 2.5, 3.5, 5, 7, 9]) {
        for (const other of ids) if (other !== id) split.team[other].delay = delay
        evaluate(split)
      }
    }
  }
  // A patrol can intercept just one route even after a shared departure
  // shift. Try a few offsets for that operative before reporting the risk.
  if (bestTime.alarmAt != null || bestTime.end === 'lost') {
    for (const id of ids.filter((i) => bestTime.rows[i].peak >= 1)) {
      const baseline = structuredClone(best)
      for (const delay of [0, 1.5, 3, 5, 7, 9, 12, 15, 19]) {
        const proposal = structuredClone(baseline)
        proposal.team[id].delay = delay
        evaluate(proposal)
        if (!danger(bestTime) && bestTime.rows[id].finish != null) break
      }
    }
  }
  return best
}

export function scaleOf(...ts) {
  return Math.min(60, Math.max(5, Math.ceil(Math.max(...ts.map((t) => t.until)) / 5) * 5))
}
const modeLabel = { job: '互动', move: '步行', ride: '乘桥', delay: '延迟', wait: '等待' }
export function lane(row, limit, overlay = true) {
  const x = (t) => (500 * t) / limit
  const bars = row.lanes
    .map(
      (r) =>
        `<rect x="${x(r.from)}" y="3" height="20" width="${Math.max(1, x(r.to - r.from))}" rx="1" class="phase-${r.mode}"><title>${modeLabel[r.mode]}　${seconds(r.from)} – ${seconds(r.to)}</title></rect>`,
    )
    .join('')
  const line = row.risk.map((v, i) => x(i * 0.2) + ',' + (28 - 25 * Math.min(v / 1.55, 1))).join(' ')
  const risks = overlay
    ? `<path d="M0 11.87H500" stroke="#fa7b6694" stroke-dasharray="4 3"/><polyline points="${line}" fill="none" stroke="${row.peak > 0.4 ? '#ffa684' : '#bdcde0'}" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`
    : ''
  const pins = row.done
    .map(
      (o) =>
        `<line x1="${x(o.at)}" x2="${x(o.at)}" y1="0" y2="28" stroke="white" opacity=".86" stroke-width="2" vector-effect="non-scaling-stroke"/>`,
    )
    .join('')
  return `<svg viewBox="0 0 500 30" preserveAspectRatio="none" class="lane" style="--who:${row.color}" aria-label="${row.name}的行程，抵达 ${seconds(row.arrive)}，完成 ${seconds(row.finish)}，等待 ${seconds(row.wait)}">${bars + risks + pins}</svg>`
}
export function metric(row) {
  if (!row.n) return '—'
  return `到 ${seconds(row.arrive)}　完 ${seconds(row.finish)}${row.wait > 0.049 ? '　等 ' + seconds(row.wait) : ''}`
}
const peak = (row) =>
  `<small class="riskValue" style="color:${row.peak >= 1 ? 'var(--danger)' : row.peak > 0.4 ? 'var(--b)' : '#b7cad4'}">${Math.round(row.peak * 100)}%</small>`
export function trackSummary(t) {
  return `${seconds(t.until)}　·　${t.actual.length} 项互动${t.spread != null ? '　·　相差 ' + seconds(t.spread) : ''}${t.booked ? '　·　转桥延时' : ''}`
}
function panel(t, id, title, limit) {
  const chart = (row) =>
    `<div class="trajectory"><div><b style="color:${row.color}">${row.name}</b>${row.desc}${row.via ? ' · ' + row.via : ''}</div>${lane(row, limit)}${peak(row)}<span class="counts">${metric(row)}</span></div>`
  return `<section><div class="row"><b>${id}　${title}</b><span class="${danger(t) ? 'error' : 'tag'}">${grade(t)}</span></div><div class="syncSummary">${trackSummary(t)}</div>${t.rows.map(chart).join('')}${t.missed.length ? '<p class="error">有技能因距离或位置无法使用。</p>' : ''}<button class="wide ${id === 'B' ? 'primary' : ''}" data-do="pick${id}">采用方案 ${id}</button></section>`
}
export function legend(limit) {
  return `<div class="syncLegend"><span>0 – ${limit}s</span><span>步行</span><span>等待</span><span>互动</span><span>乘桥</span><span>延迟</span></div>`
}
export function choosePlan(s, stored, current, dialog, choose, clear) {
  const ref = timeline(s, stored),
    alt = timeline(s, current),
    limit = scaleOf(ref, alt)
  dialog(
    'TACTICAL PREVIEW　/　暂停推演',
    '方案对照',
    `${legend(limit)}<div class="twoPlans">${panel(ref, 'A', '已保留', limit)}${panel(alt, 'B', '当前部署', limit)}</div><p class="muted">最多推演 60 秒，折线与百分比代表关注度和峰值，虚线为警报阈值。白线标记完成的指令，转场时推演停止。</p><div class="row"><button data-do="clear">清除对照</button><button data-do="close">继续调整</button></div>`,
    { pickA: () => choose(stored), pickB: () => choose(current), clear },
  )
}
export function synchronizer(s, abilities, dialog, apply) {
  const original = takePlan(s, abilities)
  let draft = structuredClone(original)
  const actions = {
    autoTime: () => {
      const proposed = synchronize(s, draft)
      if (proposed) draft = proposed
      render(
        proposed ? '已试算多组延迟。请检查等待、风险和任务完成情况。' : '请先给至少两名队员下达指令。',
      )
    },
    noDelay: () => {
      for (const a of draft.team) a.delay = 0
      render('出发延迟已归零，原有指令保持不变。')
    },
    applyTime: () => apply(draft),
  }
  const lanes = operatives
    .map(({ name, color }, id) => {
      for (const j of [-1, 1]) {
        actions[(j > 0 ? 'more' : 'less') + id] = () => {
          const a = draft.team[id]
          a.delay = Math.max(0, Math.min(45, (Math.round(a.delay * 2) + j) / 2))
          render()
        }
      }
      const empty = draft.team[id].orders.length === 0
      return `<div class="syncLane" id="sync${id}" style="--who:${color}">
    <div class="who"><b>${name}</b><span></span></div>
    <div class="graph"></div>
    <div class="knobs">
    <button aria-label="减小${name}的延迟" data-do="less${id}">−</button>
    <input aria-label="${name}出发延迟（秒）" id="depart${id}" type="range" min="0" max="45" step="0.5" ${empty ? 'disabled' : ''}>
    <button aria-label="增加${name}的延迟" data-do="more${id}">+</button><output for="depart${id}"></output></div>
   </div>`
    })
    .join('')
  dialog(
    'TEAM TIMELINE　/　暂停推演',
    '协同时间轴',
    `<div id="syncClock">
 <div class="row"><b id="syncGrade"></b><div class="syncSummary"></div></div>
 <div id="timeLegend"></div>${lanes}
 <p id="advice" class="muted" role="status"></p>
 <div class="row syncActions"><button data-do="noDelay">延迟归零</button><button data-do="autoTime">自动对时</button><button data-do="applyTime" class="primary">应用并返回</button></div></div>`,
    actions,
  )
  const root = document.getElementById('syncClock')
  const draw = (i) => document.getElementById('sync' + i)
  for (let i = 0; i < 3; i++)
    draw(i).querySelector('input').oninput = (e) => {
      draft.team[i].delay = +e.target.value
      render()
    }
  function render(hint = '') {
    const t = timeline(s, draft),
      limit = scaleOf(t)
    root.querySelector('#syncGrade').className = danger(t) ? 'error' : 'tag'
    root.querySelector('#syncGrade').textContent = grade(t)
    root.querySelector('.syncSummary').textContent = trackSummary(t)
    root.querySelector('#timeLegend').innerHTML = legend(limit)
    for (const [i, r] of t.rows.entries()) {
      const el = draw(i)
      const field = el.querySelector('input')
      field.value = r.delay
      el.querySelector('.who span').textContent = r.desc
      el.querySelector('.graph').innerHTML =
        `${lane(r, limit)}<div class="counts">${metric(r)}${peak(r)}</div>`
      el.querySelector('output').textContent = '+' + seconds(r.delay)
      el.querySelector('[data-do^=less]').disabled = !r.delay
      el.querySelector('[data-do^=more]').disabled = !r.n || r.delay >= 45
    }
    const warning =
      t.end === 'late'
        ? '这组指令会错过时限。减少延迟，检查路线或安排疾行。'
        : t.alarmAt != null
          ? '预计 ' + seconds(t.alarmAt) + ' 触发警报。试试调整高风险队员的时间，或返回安排静默行军。'
          : t.reason
            ? '预计' + t.reason + '。调整两人完成任务的间隔。'
            : ''
    root.querySelector('#advice').textContent =
      warning ||
      hint ||
      (t.missed.length
        ? '部分技能无法使用。请检查与巡逻员的距离。'
        : t.rows.filter((r) => r.n).length < 2
          ? '先给两名队员下令，再点自动对时。延迟只影响移动与互动，技能在同步执行时生效。'
          : '拖动滑块调节出发时间。图中显示抵达、完成、等待和最高关注度。技能会在执行时立即生效。')
  }
  render()
}
