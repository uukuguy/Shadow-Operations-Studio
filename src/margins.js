import { decide } from './mind.js'
import { halls } from './atrium.js'
import { operatives } from './level.js'

// Remove a single observation from a copy of the courier's notebook.
// Inertia, earlier refusals and every other person's last sighting stay put.
export function compareMemory(s) {
  const { mind: m, goal } = s.hall,
    t = s.tick
  const now = decide(m, t, goal)
  return m.seen.flatMap((v, id) => {
    if (!v || v.lift) return []
    const copy = { ...m, seen: m.seen.map((x, i) => (id === i ? null : x)) }
    const alternative = decide(copy, t, goal)
    const changes = alternative.rows.map((x, i) => x.score - now.rows[i].score)
    const key = changes.indexOf(Math.max(...changes))
    return [
      {
        id,
        from: now.site,
        to: alternative.site,
        delta: changes[key],
        key,
        wait: now.wait !== alternative.wait,
      },
    ]
  })
}
export function compareCard(s) {
  const observations = compareMemory(s)
  if (!observations.length || s.hall.identified) return ''
  const name = (i) => halls[i].short
  return `<details class="mindWhat"><summary>如果他没看见……</summary><small>假设此刻重新选路，每次只拿掉一人的位置记忆。现场不会改变。</small>${observations.map((r) => `<p><b style="color:${operatives[r.id].color}">${operatives[r.id].name}</b>${r.from === r.to ? '仍选' + name(r.from) : name(r.from) + ' → ' + name(r.to)}<span>${r.delta ? name(r.key) + ' 提高 ' + r.delta + ' 分' : '分值未变'}${r.wait ? ' · 犹豫改变了' : ''}</span></p>`).join('')}</details>`
}
// A torn top and a carbon backing. Both the tear and the guide marks
// are generated from the same pattern, so the visible fit is testable.
export function tear(edition) {
  const pattern = [-3, 3, 1, -4, 0, 4, -2, 2, -4, 4, 1, -3, 2, -1, 3, -4, 3, 1, -1]
  return Array.from({ length: 13 }, (_, i) => pattern[(i + edition) % pattern.length])
}
export const startingOffset = (e) => [-3, 2, -2, 3][e % 4]
export function tornEdge(s, dialog, act, back) {
  const cuts = tear(s.edition)
  const edge = cuts.map((v, i) => `L${34 + i * 28} ${102 + v * 2.85}`)
  const points = [0, 3, 6, 9, 12]
    .map((i) => `<circle cx="${34 + i * 28}" cy="0" r="4" fill="#143949"/>`)
    .join('')
  let offset = s.hall.margin ? 0 : startingOffset(s.edition)
  dialog(
    'MARGIN　/　04　·　可选调查',
    '夹层里的两片纸',
    `<section class="torn">
    <p>白狐　「红夹里有一条撕掉的边。能和译审席的复写联拼上吗？」</p>
    <svg viewBox="0 0 404 215" role="img" aria-label="两条不规则的纸边，移动下半张，对齐缺口与圆孔">
     <defs><linearGradient id="ivory"><stop stop-color="#b2a987"/><stop offset="0.5" stop-color="#f9efd7"/><stop offset="1" stop-color="#d9c99f"/></linearGradient></defs>
     <path fill="url(#ivory)" d="M20 13H383V102${edge.slice().reverse().join('')}H20Z"/>
     <g transform="translate(0 25)">${points}</g>
     <path d="M43 38H363 M43 42H363" stroke="#a54030"/>
     <text x="56" y="64" fill="#743832" font-size="13" letter-spacing="4">联 合 译 稿　  /　  待 核</text>
     <text x="58" y="85" fill="#494735" font-size="12">七路电车</text>
     <g id="tornLo">
      <path fill="url(#ivory)" d="M20 102${edge.join('')}H383V198H20Z"/>
      <g transform="translate(0 185)">${points}</g>
      <text x="58" y="132" font-size="13" fill="#2c5560">铃响后付印</text>
      <path d="M44 145H364" stroke="#765442"/>
      <text x="58" y="161" fill="#59452e" font-size="10" letter-spacing="3">EVENING EDITION • 17:40</text>
     </g>
     <g fill="none" stroke="#bc4434" stroke-width="2">
       <path d="M241 103 A30 30 0 0 1 301 103 M237 103 A34 34 0 0 1 305 103" />
       <path id="tornStamp" d="M241 103 A30 30 0 0 0 301 103 M237 103 A34 34 0 0 0 305 103"/>
     </g>
     <text x="271" y="99" fill="#a23c33" font-size="15" text-anchor="middle">晚报</text>
     <text id="tornText" x="271" y="120" fill="#a23c33" font-size="15" text-anchor="middle">排字房</text>
    </svg>
    <div><button id="nudgeL" aria-label="底联左移">← 左移</button><output id="tearMatch" aria-live="polite"></output><button id="nudgeR" aria-label="底联右移">右移 →</button></div>
    <p id="tearWords" aria-live="polite"></p>
   </section>
   <div class="pressActions"><button data-do="ret">返回</button><button class="primary" data-do="file" disabled>记下印记</button></div>`,
    {
      ret: back,
      close: back,
      file: () => {
        if (!offset) {
          act('margin')
          back()
        }
      },
    },
  )
  const id = (x) => document.getElementById(x)
  const refresh = () => {
    for (const node of ['tornLo', 'tornText', 'tornStamp'])
      id(node).setAttribute('transform', `translate(${offset * 11} ${offset ? 12 : 0})`)
    id('nudgeL').disabled = offset <= -3
    id('nudgeR').disabled = offset >= 3
    id('tearMatch').textContent = offset ? '底联偏移 ' + (offset > 0 ? '+' : '') + offset : '五孔相合'
    id('tearWords').textContent = offset
      ? '把底联左右移动，让上、下排穿孔和红章同时对齐。'
      : '七路电车，17:40。发布会还没开，晚报怎么就排好版了？'
    document.querySelector('#panel [data-do=file]').disabled = !!offset
  }
  id('nudgeL').onclick = () => {
    offset--
    refresh()
  }
  id('nudgeR').onclick = () => {
    offset++
    refresh()
  }
  refresh()
}
