// Every stop is an edge between two fixed simulation ticks. Planning, reading
// and looking around take no game time. These helpers never look at a wall clock.
import { DT, launch, step } from './simulation.js'
import { operatives, points } from './level.js'
import { bridgeClock } from './tide.js'
import { railClock, receivingDesk } from './rail.js'
import { delivery, simultaneousReadings } from './coast.js'
import { chime, playback } from './connections.js'
import { offerTime } from './summit.js'
import { hallSkills, halls, copies } from './atrium.js'
import { missingSignal } from './signals.js'
import { fact } from './cases.js'

export const ticks = Math.round(1 / DT)
export const timeLabel = (n) => (n / ticks).toFixed(n % ticks === 0 ? 0 : n % 3 === 0 ? 1 : 2) + ' 秒'
const queued = (s, key) => s.team.some((a) => a.orders.some((o) => o.key === key))
export const idle = (s) => !s.team.some((a) => a.orders.length)
const roles = operatives.map((a) => a.name)

export function canFinishAlone(s) {
  const f = s.found
  if (s.stage === 6) return f.podium && f.editor && f.console
  if (s.stage === 17) return f.westBeam && f.eastBeam
  if (s.stage === 18)
    return (
      f.cameraDeck &&
      (simultaneousReadings(s) ? f.gaugeNorth && f.gaugeSouth : f.gaugeNorth || f.gaugeSouth)
    )
  return s.stage === 20 && f.copyHub && delivery.every((k) => f[k])
}

// Only stop automatically for decisions that still need an order. For example,
// a pianist and a clerk who are already in position should finish uninterrupted.
function jobCues(s, before, add) {
  const f = s.found
  if (!before.window && s.window) {
    add(
      'piano',
      '琴声响起',
      playback(s) ? '回放已开始，弹琴的队员也能去前台。' : '钢琴旁留一人，另派一人去前台。',
      !queued(s, 'tape'),
    )
  }
  if (!before.seal && s.sealTime) {
    const rail = s.mode === 'rail'
    const other = rail
      ? f.seal
        ? 'dispatch'
        : 'seal'
      : f.sendBoat
        ? f.copyWest
          ? 'signFox'
          : 'signMo'
        : 'sendBoat'
    add(
      'seal',
      rail ? '第一枚签章生效' : '第一处递交完成',
      '还剩 ' + timeLabel(Math.round(s.sealTime * ticks)) + '，可安排「' + points[other].label + '」。',
      !queued(s, other),
    )
  }
  let done = false
  for (const a of s.team) {
    const prev = before.squad[a.id],
      o = a.orders[0]
    if (prev.order && prev.order !== o) {
      done = true
      const key = prev.order.key
      const label = key ? points[key].label : '到达路点'
      add('job-' + (key || a.id), roles[a.id] + ' · ' + label, '可以调整后续路线。')
    }
    if (a.gone) continue
    if (prev.cd && !a.cd)
      add('ready-' + a.id, (s.hall ? hallSkills : operatives)[a.id].skill + '可用', '主技能已冷却。')
    if (o && ((prev.enRoute && !o.path.length) || (o.signal && s.stageTick === 1))) {
      const blocked =
        (o.key === 'tape' && !s.window && !queued(s, 'piano')) ||
        (o.key === 'cabSlip' && !f.till && !queued(s, 'till')) ||
        (o.key === 'pressPass' && !f.pressDesk && !queued(s, 'pressDesk')) ||
        missingSignal(s, s.team, o)
      if (blocked) add('waiting', roles[a.id] + '还在等候', '检查同伴的指令和出发条件。', true)
      else if (prev.order === o && prev.enRoute && o.key && (s.mode === 'city' || s.mode === 'classic'))
        add(
          'arrive-' + o.key,
          roles[a.id] + '就位 · ' + points[o.key].label,
          '下一步开始执行任务，可调整其他队员的行动。',
        )
    }
  }
  if (done && idle(s) && !s.hall && !canFinishAlone(s)) {
    const last = s.events
      .slice(before.event)
      .reverse()
      .find((e) => ['clue', 'evidence', 'prop', 'evac'].includes(e.type))
    const hint =
      last?.type === 'clue'
        ? '已找到航线图，撤离时可以搭快艇。'
        : last?.type === 'evidence'
          ? fact(s, last.key)
          : last?.type === 'prop'
            ? '「' + points[last.key].label + '」已生效。'
            : last?.type === 'evac'
              ? '还有 ' + s.team.filter((a) => !a.gone).length + ' 人需要撤离。'
              : null
    add('idle', '小队待命', hint || '当前指令已经走完，可以继续部署。', true)
  }
}

function transitCues(s, before, add) {
  if (s.mode === 'rail') {
    const clock = railClock(s),
      desk = receivingDesk(s)
    if (!before.rail.dining && clock.dining) add('meal', '餐车开始营业', '可提前派人等候。')
    if (!before.rail.tunnel && clock.tunnel) add('tunnel', '列车进入隧道', '巡逻视距缩短。')
    if (!before.rail.stop && clock.stop) add('trainStop', '列车临时停靠', '巡逻视距缩短。')
    if (s.stage === 15 && !s.flex && before.desk !== desk.coach)
      add('desk' + desk.coach, '签收台到 0' + desk.coach + ' 车', '两人可提前到达等候。')
    if (before.rail.left > 15 && clock.left <= 15)
      add('final', '距终点 15 秒', '请确认最后一段路线。', true)
  } else if (s.tide) {
    const now = bridgeClock(s)
    if (before.bridge.turn && !now.turn)
      add(now.q % 2 ? 'east' : 'north', now.q % 2 ? '东西通桥' : '南北通桥', '检查接下来要过桥的队员。')
    if (!before.bridge.flat && now.flat) add('flat', '平潮开始', '平潮持续 7 秒，可提前安排队员就位。')
    if (!now.turn && now.remain === ticks && s.tide.tokens > 0)
      add('rotate', '转桥变向前 1 秒', '可在转桥调度中延时。')
    if (before.bridge.left > 15 && now.left <= 15)
      add('final', '距渡船开航 15 秒', '确认队员能否按时递交。', true)
  } else if (!s.hall) {
    if (s.stage === 2 && chime(s)?.active && s.stageTick % 480 === 150)
      add('bell', '大堂整点报时', '巡逻暂停 5 秒。')
    if ((s.stage === 4 || s.stage === 8) && s.stageTick % 480 === 0)
      add('metro', '地铁进站', '站台正在换班。')
    if (s.stage === 7 && s.stageTick % 600 === 120) add('cab', '出租车抵达', '可提前派白狐等候。')
  }
}

// The stop list may show when to look, never the future destination,
// identity of a guest, or the contents of a piece of evidence.
function hallCues(s, before, add) {
  const h = s.hall,
    signing = queued(s, 'approve')
  const switched = h.history.length > before.choices
  if (switched)
    add('choice', '送稿人选定去向', '已选' + halls[h.goal].name + '，可派白狐旁听或调整主摄。', !signing)
  if (h.phase === 'offer') {
    if (before.phase !== 'offer') add('folder', '红夹打开', '可以先观察，等他伸手。')
    if (s.tick - h.from === Math.round(offerTime(s) * ticks * 0.4))
      add('offer', '递页中途', '此时亮证可能让他收手。也可保持隐蔽，等他递完。', !signing)
  }
  if (h.phase !== before.phase) {
    if (h.phase === 'map') add('withdraw', '送稿人换了动作', '留意蓝色手册和接应者。')
    if (h.phase === 'depart')
      add('depart', '接稿人动身', '可派白狐提前去' + copies[h.drop].name + '查回执。', !signing)
    if (h.phase === 'box')
      add(
        'box',
        '文件到达译审席',
        '可先查译单，也可直接签发。',
        !signing && !queued(s, 'trace' + h.drop),
      )
    if (h.phase === 'delivery') add('send', '译单已送出', '检查青龙能否及时签发正本。', true)
    if (h.phase === 'abandon') add('abandon', '送稿人离场', '可继续核稿和签发。', !signing)
  }
  if (!before.traced && h.traced) add('receipt', '回执已留存', '可以查看物证，或安排签发。', !signing)
  if (!h.identified && h.lock === s.tick)
    add('retry', '可以重新指认', '暂停中可以反复查看物证。', !signing)
  if (s.tick === h.deadline - 15 * ticks && !h.alarm)
    add('final', '距开场 15 秒', '检查核稿和签发任务。', !signing)
}

// A brief sighting can clear on its own. Interrupt only if the current plan
// cannot carry the operative back to safety without help.
const attention = 0.58
function needsCover(s, id) {
  const trial = structuredClone({ ...s, events: [] })
  for (let i = 0; i < 3 * ticks; i++) {
    step(trial)
    if (trial.events.some((e) => e.type === 'alarm' && e.id === id)) return true
    if (
      trial.stage !== s.stage ||
      trial.puzzle ||
      trial.end ||
      trial.team[id].gone ||
      trial.team[id].risk < attention
    )
      return false
  }
  return true
}
export function stepWithCues(s, onTask) {
  if (s.end || s.puzzle) return []
  const before = {
    stage: s.stage,
    event: s.events.length,
    window: s.window,
    seal: s.sealTime,
    squad: s.team.map((a) => ({
      order: a.orders[0],
      enRoute: a.orders[0]?.path.length,
      risk: a.risk,
      cd: a.cd,
    })),
    bridge: s.tide && bridgeClock(s),
    rail: s.mode === 'rail' && railClock(s),
    desk: s.mode === 'rail' && receivingDesk(s).coach,
    choices: s.hall?.history.length,
    phase: s.hall?.phase,
    traced: s.hall?.traced,
  }
  step(s, onTask)
  if (s.stage !== before.stage || s.end || s.puzzle) return []
  const cues = []
  const add = (key, label, hint, automatic = false, urgent = false) => {
    cues.push({ key, label, hint, automatic, urgent, tick: s.tick })
  }
  for (const a of s.team) {
    if (a.gone) continue
    if (a.risk >= attention && before.squad[a.id].risk < attention && !a.alert && needsCover(s, a.id))
      add(
        'attention',
        roles[a.id] + '引起注意',
        '尚未触发警报。可以换路线、安排技能或先预演。',
        true,
        true,
      )
    if (a.heardAt === s.tick) add('sound', '巡逻员听见脚步', '可换成轻步或调整路线。')
  }
  for (let i = before.event; i < s.events.length; i++) {
    const ev = s.events[i]
    if (ev.type === 'alarm') add('alarm', '警报响起', '可以改令离开视野，或回溯。', true, true)
    if (ev.type === 'expire') add('expire', '机关复位', '可重新安排钢琴和前台。', true)
    if (ev.type === 'sealExpired' || ev.type === 'coastExpired')
      add('expired', '两处任务重新开放', '可在协同时间轴上自动对时。', true)
  }
  if (s.hall) hallCues(s, before, add)
  jobCues(s, before, add)
  transitCues(s, before, add)
  return cues
}

// Use the same simulation as normal play. Never change a live clock, queue,
// active ability, tile of the bridge, sighting, or archive during inspection.
export function stopList(source, plans = {}) {
  const sim = structuredClone({ ...source, events: [] })
  sim.began ??= sim.tick
  const missed = launch(sim, structuredClone(plans))
  sim.events = []
  const horizon = source.mode === 'rail' ? 80 : source.hall ? 50 : source.tide ? 48 : 30
  const seen = new Set(),
    items = []
  let firstRisk = null,
    limit = null
  for (let n = 1; n <= horizon * ticks; n++) {
    const cues = stepWithCues(sim)
    if (sim.end || sim.puzzle || sim.stage !== source.stage) {
      limit = { tick: sim.tick, kind: sim.end || 'stage' }
      break
    }
    sim.events.length = 0
    for (const cue of cues) {
      if (seen.has(cue.key)) continue
      seen.add(cue.key)
      if (cue.urgent) {
        firstRisk ??= cue.tick
        if (cue.key === 'alarm' && seen.has('attention')) continue
        if (cue.tick - source.tick > ticks / 2) {
          cue.tick -= ticks / 2
          cue.label += '前 0.5 秒'
        }
      }
      // Holding the bridge can line up the next crossing with slack water.
      // Show coincident events on one button, with one exact stop.
      const same = items.find((p) => p.tick === cue.tick)
      if (!same) items.push(cue)
      else if (cue.key !== 'idle' && !cue.key.startsWith('job-')) {
        same.also ??= []
        same.also.push(cue.key)
        same.label += ' · ' + cue.label
        if (cue.hint !== same.hint) same.hint += cue.hint
        same.urgent ||= cue.urgent
        same.automatic ||= cue.automatic
      }
    }
  }
  items.sort((a, b) => a.tick - b.tick)
  return { items, limit, firstRisk, horizon, missed }
}
