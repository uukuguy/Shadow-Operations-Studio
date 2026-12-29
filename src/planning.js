import { DT, simulatePlan } from './simulation.js'
import { operatives, points } from './level.js'
import { advanced } from './campaign.js'

export function takePlan(s, abilities) {
  return structuredClone({
    tick: s.tick,
    stage: s.stage,
    mode: s.mode,
    team: s.team.map(({ orders, delay }) => ({ orders, delay })),
    abilities,
  })
}
export function validPlan(s, p) {
  return p && p.tick === s.tick && p.stage === s.stage && p.mode === s.mode
}
export function restorePlan(s, p) {
  if (!validPlan(s, p)) throw new Error('The scene has changed')
  const { team, abilities } = structuredClone(p)
  for (const a of s.team) {
    a.orders = team[a.id].orders
    a.delay = team[a.id].delay
  }
  return abilities
}
export function timeline(s, p) {
  const copy = structuredClone(s)
  const abilities = restorePlan(copy, p)
  const { frames, end, alarmAt, missed } = simulatePlan(copy, abilities)
  const rows = copy.team.map((a, i) => {
    const risk = frames.map((f) => f.team[i].risk)
    const skills = advanced[i].filter((_, slot) => abilities[i + '.' + slot]).map(([name]) => name)
    if (abilities[i]) skills.unshift(operatives[i].skill)
    const jobs = a.orders.map((o) => (o.key ? points[o.key].label : '移动'))
    if (a.delay) jobs.unshift('延迟 ' + Math.ceil(a.delay) + 's')
    const desc = [...skills, ...jobs].join(' → ') || (a.gone ? '已撤离' : '原地待命')
    return { name: operatives[i].name, color: operatives[i].color, risk, peak: Math.max(...risk), desc }
  })
  const until = (frames.at(-1).tick - s.tick) * DT
  return { rows, alarmAt, end, until, missed }
}
function grade(t) {
  if (t.end === 'late') return '错过终点'
  if (t.end === 'lost') return '行动中断'
  if (t.alarmAt != null) return t.alarmAt.toFixed(1) + 's 触发警报'
  if (t.end === 'stage' || t.end === 'won') return '达成目标'
  return '未新增警报'
}
function chart(row) {
  const height = 26
  const bars = row.risk
    .map((v, j) => {
      const y = Math.max(2, height * Math.min(v / 1.55, 1))
      return `<rect x="${j * 2}" y="${height - y}" width="2" height="${y}" fill="${v >= 1 ? '#fe695c' : v > 0.4 ? '#ffcd60' : v > 0 ? row.color : '#45616f'}"/>`
    })
    .join('')
  return `<div class="trajectory"><div><b style="color:${row.color}">${row.name}</b>${row.desc}</div><svg aria-label="${row.name}的关注度走势" viewBox="0 0 242 26" preserveAspectRatio="none">${bars}<path d="M0 9h242" stroke="#ff836b88" stroke-dasharray="3 3"/></svg><small style="color:${row.peak >= 1 ? 'var(--danger)' : row.peak > 0.4 ? 'var(--b)' : '#ccc'}">${Math.round(row.peak * 100)}%</small></div>`
}
function panel(t, id, title) {
  return `<section><div class="row"><b>${id}　${title}</b><span class="${t.alarmAt != null || t.end === 'late' ? 'error' : 'tag'}">${grade(t)}</span></div>${t.rows.map(chart).join('')}${t.missed.length ? '<p class="error">有技能因距离或位置无法使用。</p>' : ''}<button class="wide ${id === 'B' ? 'primary' : ''}" data-do="pick${id}">采用方案 ${id}</button></section>`
}
export function choosePlan(s, stored, current, dialog, choose, clear) {
  const ref = timeline(s, stored),
    alt = timeline(s, current)
  dialog(
    'TACTICAL PREVIEW　/　暂停推演',
    '方案对照',
    `<div class="twoPlans">${panel(ref, 'A', '已保留')}${panel(alt, 'B', '当前部署')}</div><p class="muted">从同一时刻向后推演最多 12 秒。横轴表示时间，百分比是个人最高关注度，红线为警报阈值。切换场景后停止预测。</p><div class="row"><button data-do="clear">清除对照</button><button data-do="close">继续调整</button></div>`,
    { pickA: () => choose(stored), pickB: () => choose(current), clear },
  )
}
