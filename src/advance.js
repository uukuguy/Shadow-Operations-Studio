import { stopList, timeLabel } from './tempo.js'
import { icon } from './icons.js'

// The menu is a frozen, disposable projection of the current orders. A
// selected stop supplies a tick, not a snapshot to substitute for live play.
export function advancePanel(s, plans, auto, reason, dialog, run, changeMode) {
  const { items, horizon, limit, firstRisk, missed } = stopList(s, plans)
  const actions = {}
  const blocked = limit && ['lost', 'late'].includes(limit.kind)
  const time = (t) => timeLabel(t - s.tick)
  const label = limit
    ? blocked
      ? limit.kind === 'late'
        ? '期限结束'
        : '行动会中断'
      : limit.kind === 'won'
        ? '完成任务'
        : '进入下一段'
    : ''
  const line = (cue, i) => {
    const { key, tick, label, urgent } = cue
    const id = 'advance' + i
    actions[id] = () => run(tick, label, cue.hint)
    const risk = firstRisk != null && firstRisk <= tick
    const symbol = urgent
      ? 'eye'
      : key.startsWith('job-')
        ? 'check'
        : key.startsWith('ready-')
          ? 'plus'
          : 'flag'
    return `<button data-do="${id}" data-cue="${key}" class="${urgent ? 'warning' : ''}">${icon(symbol, 15)}
     <span>${label}</span><time>+${time(tick)}</time>${risk ? '<i>途经风险</i>' : ''}</button>`
  }
  const steps = [1, 3, 30, 150]
    .map((n) => {
      const tick = s.tick + n,
        name = n === 1 ? '1 帧' : timeLabel(n)
      const id = 'forward' + n
      actions[id] = () => run(tick, '已推进 ' + name)
      return `<button data-do="${id}" ${blocked && tick >= limit.tick ? 'disabled' : ''}>${name}</button>`
    })
    .join('')
  const warning =
    (missed.length ? '计划中有技能暂时无法使用。' : '') +
    (firstRisk ? '预计 ' + time(firstRisk) + ' 后有暴露风险。' : '')
  dialog(
    '战术暂停　/　行动用时 ' + timeLabel(s.tick - (s.began ?? s.tick)),
    '推进到哪一刻？',
    `<section id="advancePanel">
   <div class="turnPreference">
     <label><input type="checkbox" id="cueEnabled" ${auto ? 'checked' : ''}><b>关键时刻自动暂停</b></label>
     <span>暂停思考不计时，不扣分</span>
   </div>
   ${reason ? `<div id="lastCue"><strong></strong>　</div>` : ''}
   <div class="turnStep"><b>向前走</b>${steps}</div>
   <header><b>按事件停</b><small>按当前计划预演 · 最远 ${horizon} 秒</small></header>
   <div class="cueList">${items.map(line).join('') || '<div class="noCue">暂无中途停点，可先安排路线或用上方按钮推进。</div>'}</div>
   ${limit || warning ? `<div class="afterClock ${blocked || warning ? 'risk' : ''}">${warning}${limit ? '预计 ' + time(limit.tick) + ' 后' + label + '。' : ''}</div>` : ''}
   <p>选时刻会执行现有指令，越过中间停点，抵达后自动暂停。只想先看看，可返回点「预演」。</p>
   <button class="wide" data-do="close">返回部署</button>
   </section>`,
    actions,
  )
  if (reason) {
    const summary = document.getElementById('lastCue')
    summary.firstElementChild.textContent = reason.label
    summary.append(document.createTextNode(reason.hint))
  }
  document.getElementById('cueEnabled').onchange = (e) => changeMode(e.target.checked)
}
