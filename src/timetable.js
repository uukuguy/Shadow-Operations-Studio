import { hasRelay } from './connections.js'
import { railClock, receivingDesk } from './rail.js'

// Project the same integer-second readouts used by the live HUD, including
// existing reservations. Nothing here advances a clock or activates a skill.
export function itinerary(s) {
  const limit = Math.min(80, Math.max(0, Math.ceil(railClock(s).left) - 1))
  const lanes = [[], [], []],
    moments = []
  for (let i = 0; i <= limit; i++) {
    const clock = railClock(s, i),
      desk = receivingDesk(s, i)
    moments.push({ clock, desk })
    const labels = [
      clock.stop
        ? ['停靠', 'stop']
        : clock.tunnel
          ? ['隧道', 'tunnel']
          : clock.bridge
            ? ['大桥', 'bridge']
            : clock.mountains
              ? ['山麓', 'hills']
              : ['夜行', 'river'],
      clock.dining ? ['营业', 'open'] : ['休息', 'closed'],
      desk.both
        ? ['04 + 05', 'open']
        : desk.held
          ? ['预约 04', 'booked']
          : desk.coach === 4
            ? ['04', 'four']
            : ['05', 'five'],
    ]
    labels.forEach(([label, key], j) => {
      const prev = lanes[j].at(-1)
      if (prev?.key === key) prev.to = i
      else lanes[j].push({ label, key, from: i, to: i })
    })
  }
  return { lanes, moments, limit }
}

export function trainSchedule(s, dialog, locate) {
  const { lanes, moments, limit } = itinerary(s)
  const names = ['沿线', '餐车', '签收']
  const relay = s.stage === 15 && hasRelay(s)
  const step = relay ? (s.found.relayCafe ? 6 : 3) : 0
  const rows = lanes
    .map(
      (lane, i) =>
        `<div class="serviceRow"><b>${names[i]}</b><div>${lane
          .map((seg) => {
            const fraction = (seg.to - seg.from + 1) / (limit + 1)
            return `<span class="${seg.key}" style="width:${fraction * 100}%" title="第 ${seg.from}–${seg.to} 秒 · ${seg.label}">${fraction > 0.088 ? seg.label : ''}</span>`
          })
          .join('')}</div></div>`,
    )
    .join('')
  let desk = 0
  dialog(
    'NANWAN EXPRESS　/　南湾线',
    '列车时刻表',
    `
 <div class="schedule"><section><div class="projection"><b id="offset"></b><span id="arrival"></span></div>
 <div id="railChart">${rows}<i></i></div>
 <div class="seekRail"><input type="range" aria-label="预览未来的列车时刻" id="railSeek" min="0" max="${limit}" value="0" ${limit ? '' : 'disabled'}><div><span>现在</span><span>+${limit} 秒</span></div></div>
 </section><section><div class="receipt" id="forecastRail" role="status"></div>
 <p class="muted">${step ? '第一枚签章已核验。青龙在 0' + step + ' 车完成第二次交接即可，无需等列车长。' : s.stage === 15 ? '04 或 05 车一次会合。也可以在 03 和 06 车接力，两处各签一次。' : '拖动滑块预览行程。餐车未开放或签收台尚未到位时，提前抵达的队员会原地等候。'}</p></section></div>
 <div class="row stationActions"><button data-do="dining">定位餐车</button><button data-do="desk" id="locateDesk"></button><button data-do="close" class="primary">返回行动</button></div>`,
    { dining: () => locate(2), desk: () => locate((step || desk) - 1) },
  )
  const field = (id) => document.getElementById(id)
  function preview() {
    const i = +field('railSeek').value,
      point = moments[i],
      c = point.clock,
      d = point.desk
    desk = d.coach
    field('railChart').style.setProperty('--at', ((i + 0.5) / (limit + 1)) * 100 + '%')
    field('offset').textContent = i ? '预览　+' + i + ' 秒' : '当前时刻'
    field('arrival').textContent = '距终点 ' + Math.ceil(c.left) + ' 秒'
    const change = (inSec, label) =>
      inSec < c.left ? '　·　' + inSec + ' 秒后' + label : '　·　直至终点'
    field('forecastRail').innerHTML =
      `<b>${c.label}${c.tunnel ? '　/　视距减半' : c.stop ? '　/　视距缩短' : ''}</b><div>03 餐车　${c.dining ? '营业中' : '休息中'}${change(c.mealChange, c.dining ? '休息' : '营业')}</div><div>签收台　${d.both ? '04、05 车均可 · ' + d.both + ' 秒' : '0' + desk + ' 车' + (d.held ? '（已预约）' : '') + change(d.remaining, d.held ? '预约结束' : '换车')}</div>`
    if (s.stage === 15) {
      const available = c.dining || d.both || s.proofSource === 'bulletin' || s.found.relayCase
      field('forecastRail').innerHTML +=
        '<div class="relayForecast">接力　' +
        (step ? '剩余 0' + step + ' 车' : available ? '03、06 均可办理' : '06 开放 · 03 等候营业') +
        '</div>'
    }
    field('locateDesk').textContent = '定位 0' + (step || desk) + ' 车'
  }
  field('railSeek').oninput = preview
  preview()
}
