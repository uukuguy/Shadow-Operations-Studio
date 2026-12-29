import { steps, sequences } from './level.js'
import { icon } from './icons.js'

export const districts = [
  {
    key: 'street',
    area: '海港街区',
    first: 0,
    side: 7,
    record: 'cabSlip',
    title: '红灯下的出租车',
    benefit: '核对两份票据，司机会在撤离时协助引导交通。',
  },
  {
    key: 'plaza',
    area: '地铁广场',
    first: 4,
    side: 8,
    record: 'stationLog',
    title: '列车到站前',
    benefit: '跟随进站广播找到换班表。巡逻员交接班会多停留 4 秒。',
  },
  {
    key: 'lobby',
    area: '酒店大堂',
    first: 2,
    side: 9,
    record: 'pressPass',
    title: '记者席的空位',
    benefit: '找回记者遗落的采访证。离开酒店后，巡逻视距缩短。',
  },
  {
    key: 'roof',
    area: '屋顶花园',
    first: 6,
    side: null,
    record: 'camera',
    title: '全景底片',
    benefit: '向摄影师调取底片，获得声轨校准提示。',
  },
]
export function unlocked(s, d) {
  const main = s.returnTo?.stage ?? s.stage
  return sequences.city.indexOf(main) > sequences.city.indexOf(d.first)
}
export function supplements(s) {
  return districts.filter((d) => s.found[d.record]).length
}
export function districtPanel(s, dialog, transfer) {
  const main = s.returnTo?.stage ?? s.stage
  const actions = { back: () => transfer(main) }
  const heading = s.returnTo ? '返回主线 · ' + steps[main].name : '当前主线 · ' + steps[main].name
  const list = districts
    .map((d, i) => {
      const visit = unlocked(s, d) && d.side != null
      const active = s.stage === d.side || s.stage === d.first
      const done = !!s.found[d.record]
      const available = visit && !active && !s.team.some((a) => a.gone)
      const label = active
        ? '当前位置'
        : visit
          ? available
            ? done
              ? '再次前往'
              : '前往补证'
            : '撤离中'
          : d.side == null
            ? unlocked(s, d)
              ? '调查结束'
              : '主线解锁'
            : '尚未开放'
      actions['area' + i] = () => transfer(d.side)
      return `<button data-do="area${i}" ${available ? '' : 'disabled'} class="district ${d.key} ${active ? 'here' : ''}"><i></i><div><b>${d.area}${done ? '　✓' : ''}</b><span>${label}</span><p>${d.title}　·　${d.benefit}</p></div></button>`
    })
    .join('')
  dialog(
    'HAIGANG　/　城市调查',
    '区域地图',
    `<p>${heading}　·　旁证 ${supplements(s)} / 4</p><div class="atlas">${list}</div>
 <p class="muted">支线可自由往返，当前区域的部署会保留。完成四项旁证将解锁另一份行动报告。</p>
 <div class="row">${s.returnTo ? '<button class="primary" data-do="back">返回主线 · ' + steps[main].name + '</button>' : ''}<button data-do="close">留在这里</button></div>`,
    actions,
  )
}
export const districtBadge = (s) =>
  s.returnTo
    ? icon('back', 15) + ' 返回主线'
    : icon('layers', 15) + ' 区域地图　' + supplements(s) + '/4'
