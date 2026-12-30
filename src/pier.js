import { bridgeClock, bookBridge, rushBridge, leaving, reroute, quayNames } from './tide.js'
import { operatives, points } from './level.js'
import { nav } from './navigation.js'
import { takePlan } from './planning.js'

export function tideChart(s) {
  const limit = Math.max(0, Math.min(48, Math.ceil(bridgeClock(s).left) - 1))
  const rows = [[], []],
    moments = []
  for (let i = 0; i <= limit; i++) {
    const b = bridgeClock(s, i)
    moments.push(b)
    const labels = [
      b.locked
        ? ['延时', 'booked']
        : b.turn
          ? ['转', 'closed']
          : b.q % 2
            ? ['东西', 'five']
            : ['南北', 'four'],
      b.flat ? ['平潮', 'open'] : ['起伏', 'tunnel'],
    ]
    for (const [j, [label, cls]] of labels.entries()) {
      const last = rows[j].at(-1)
      if (last?.cls === cls) last.n++
      else rows[j].push({ cls, label, n: 1 })
    }
  }
  return { limit, moments, rows }
}
export function bridgePanel(s, abilities, dialog, apply) {
  const branch = structuredClone(s)
  function adjust(action) {
    if (!action(branch)) return
    for (const a of branch.team)
      if (!a.route || a.route === 'auto') reroute(branch, a, nav(s.stage), 'auto')
    paint()
  }
  const actions = {
    book: () => adjust(bookBridge),
    rush: () => adjust(rushBridge),
    dispatch: () => apply(takePlan(branch, abilities)),
  }
  const lanes = branch.team
    .map((a) => {
      const opts = [
        ['auto', '自动'],
        ['deck', '转桥'],
        ['shore', '沿岸'],
      ]
        .map(([k, name]) => {
          const button = 'via' + a.id + k
          actions[button] = () => {
            if (reroute(branch, a, nav(s.stage), k)) paint()
          }
          return `<button data-do="${button}" data-pref="${k}" aria-label="${operatives[a.id].name}${name}">${name}</button>`
        })
        .join('')
      return `<div class="via" id="via${a.id}"><div><b style="color:${operatives[a.id].color}">${operatives[a.id].name}</b><small></small></div>${opts}</div>`
    })
    .join('')
  dialog(
    'TIDAL OBSERVATORY　/　海事馆',
    '转桥调度',
    `<div class="tideSchedule" id="pier">
 <div><div class="projection"><b id="pierTime"></b><span id="pierTokens"></span></div>
 <div id="railChart"></div>
 <div class="seekRail"><input type="range" min="0" value="0" id="tideSeek" aria-label="预览桥向与潮汐"><div><span>现在</span><span id="tideLimit"></span></div></div>
 <div class="receipt" id="pierClock"></div>
 <div class="bridgeActions"><button data-do="book"></button><button data-do="rush"></button></div></div>
 <section>${lanes}
 <p class="muted">停靠 8 秒，转向 4 秒。消耗一次调度，可多停 8 秒或立即转向。队员下桥期间不能抢转。桥上按固定速度通行。</p></section>
 </div>
 <div class="row"><button data-do="close">放弃修改</button><button class="primary" data-do="dispatch">应用调度</button></div>`,
    actions,
  )
  const seek = document.getElementById('tideSeek')
  const el = (id) => document.getElementById(id)
  function paint() {
    const { limit, moments, rows } = tideChart(branch)
    seek.max = limit
    el('tideLimit').textContent = '+' + limit + ' 秒'
    el('railChart').innerHTML =
      rows
        .map(
          (row, i) =>
            `<div class="serviceRow"><b>${i ? '潮位' : '转桥'}</b><div>${row.map(({ cls, label, n }) => `<span class="${cls}" style="width:${(n / (limit + 1)) * 100}%">${n / (limit + 1) >= 0.098 ? label : ''}</span>`).join('')}</div></div>`,
        )
        .join('') + '<i></i>'
    function preview() {
      const i = +seek.value,
        b = moments[i]
      el('railChart').style.setProperty('--at', ((i + 0.5) / (limit + 1)) * 100 + '%')
      el('pierTime').textContent = i ? '预览 +' + i + ' 秒' : '当前时刻'
      el('pierClock').innerHTML =
        `<b>${b.label}${b.turn ? '' : '通桥'}　·　${b.next} 秒后${b.turn ? '靠岸' : '转向'}</b>${b.flat ? '平潮剩余 ' + b.tideNext + ' 秒' : '距平潮 ' + b.tideNext + ' 秒'}${b.locked ? '　·　延时中' : ''}`
    }
    seek.oninput = preview
    preview()
    const b = moments[0],
      h = branch.tide
    el('pierTokens').textContent = '可调度 ' + (h.tokens - Number(!!(h.booked || h.rush))) + ' 次'
    const book = document.querySelector('#pier [data-do=book]')
    const rush = document.querySelector('#pier [data-do=rush]')
    book.disabled = !!h.locked || !h.tokens || (b.turn && !h.rush)
    rush.disabled = book.disabled || leaving(branch)
    rush.textContent = h.rush ? '取消抢转' : leaving(branch) ? '队员下桥中' : '立即转向'
    rush.classList.toggle('active', !!h.rush)
    rush.setAttribute('aria-pressed', String(!!h.rush))
    book.setAttribute('aria-pressed', String(h.booked))
    book.textContent = h.booked
      ? '取消延时'
      : h.locked
        ? '延时剩余 ' + b.locked + ' 秒'
        : b.turn && !h.rush
          ? '靠岸后可延时'
          : !h.tokens
            ? '调度已用完'
            : '延时 8 秒'
    book.classList.toggle('active', h.booked)
    for (const a of branch.team) {
      const row = el('via' + a.id)
      const leg = a.orders.flatMap((o) => o.path).find((p) => p.from != null)
      const key = a.orders[0]?.key
      const desc = leg
        ? quayNames[leg.from] + ' → ' + quayNames[leg.to]
        : a.orders.length
          ? key
            ? points[key].label
            : '岸上步行'
          : '待命'
      row.querySelector('small').textContent = desc
      for (const button of row.querySelectorAll('button'))
        button.setAttribute('aria-pressed', String(button.dataset.pref === (a.route || 'auto')))
    }
  }
  paint()
}
