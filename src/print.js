import { registration, matching } from './coast.js'
import { clamp } from './navigation.js'

const arrow = {
  left: [-1, 0, '←', '左移'],
  right: [1, 0, '→', '右移'],
  up: [0, -1, '↑', '上移'],
  down: [0, 1, '↓', '下移'],
}
const clues = [
  ['tower', '灯塔', 30.5, 31],
  ['bow', '船头', 83, 54],
  ['buoy', '浮标', 16, 64],
]
export function opticalPrint(s, dialog, submit, home, wrong = false) {
  const print = s.print
  const initial = registration(s)
  const nudge = (dx, dy) => {
    if (matching(s)) return
    print.x = clamp(print.x + dx, -5, 5)
    print.y = clamp(print.y + dy, -4, 4)
    paint()
  }
  const acts = { home, confirm: () => submit(print.subject) }
  const pad = Object.entries(arrow)
    .map(([id, [dx, dy, text, name]]) => {
      acts[id] = () => nudge(dx, dy)
      return `<button data-do="${id}" aria-label="底片${name}">${text}</button>`
    })
    .join('')
  const tags = clues
    .map(([key, label, x, y], i) => {
      acts[key] = () => {
        print.subject = i
        paint()
      }
      return `<button data-do="${key}" aria-label="标记${label}" style="left:${x}%;top:${y}%"><i></i><span>${label}</span></button>`
    })
    .join('')
  dialog(
    'PHOTO LAB　/　海事馆',
    '还原原始画幅',
    `<div id="optic">
 <div class="printWell" id="printWell" tabindex="0" aria-label="照片叠印台，使用方向键调整重影">
  <div class="negativeLayer"></div>
  <div class="maskMargin"></div>
  <div class="printIndex"><b></b><b></b></div>
  <div class="printTags">${tags}</div>
 </div>
 <section>
  <div class="printStatus" role="status"></div>
  <p class="printRequest"></p>
  <div class="nudge">${pad}</div>
  <p id="printHint" class="muted"></p>
  <div class="row"><button data-do="home">主菜单</button><button class="primary" data-do="confirm">核实证据</button></div>
 </section></div>`,
    acts,
    true,
  )
  const panel = document.getElementById('optic'),
    well = panel.querySelector('.printWell')
  const field = (k) => panel.querySelector(k)
  function paint() {
    const right = matching(s)
    panel.classList.toggle('registered', right)
    const x = print.x - initial.x,
      y = print.y - initial.y
    field('.negativeLayer').style.transform = `translate(${x * 3}%,${y * 4.5}%)`
    field('.printStatus').innerHTML = right
      ? '✓　画幅已复原'
      : `<span class="${!x ? 'on' : ''}">水平　${print.x > 0 ? '+' : ''}${print.x}</span><span class="${!y ? 'on' : ''}">垂直　${print.y > 0 ? '+' : ''}${print.y}</span>`
    field('.printRequest').textContent = right
      ? '船艉的白浪指向之前下水的仪器。点出原图左侧被裁掉的观测设备。'
      : '拖动半透明底片，让灯塔和桅杆的重影消失。也可用方向键或下方按钮微调。'
    field('.nudge').hidden = right
    field('.printTags').hidden = !right
    field('[data-do="confirm"]').disabled = !right || print.subject == null
    field('#printHint').textContent = right
      ? wrong
        ? '再看看船尾的白浪，观测设备是黄色的。'
        : print.subject != null
          ? '已标记 · ' + clues[print.subject][1]
          : '标记后即可核实，行动时间已暂停。'
      : s.found.exhibit
        ? '展厅定位十字　' +
          (x ? (x < 0 ? '向右' : '向左') + Math.abs(x) + ' 格' : '水平已对准') +
          '，' +
          (y ? (y < 0 ? '向下' : '向上') + Math.abs(y) + ' 格' : '垂直已对准')
        : '底片锁定后会显出完整画面。'
    for (const [i, el] of [...panel.querySelectorAll('.printTags button')].entries())
      el.setAttribute('aria-pressed', String(i === print.subject))
  }
  let start = null
  well.onpointerdown = (e) => {
    if (matching(s) || e.button !== 0 || !e.isPrimary) return
    well.setPointerCapture(e.pointerId)
    start = { x: e.clientX, y: e.clientY, u: print.x, v: print.y }
  }
  well.onpointermove = (e) => {
    if (!start || !e.isPrimary || matching(s)) return
    const d = well.clientWidth * 0.03
    nudge(
      start.u - print.x + Math.round((e.clientX - start.x) / d),
      start.v - print.y + Math.round((e.clientY - start.y) / d),
    )
  }
  well.onlostpointercapture = () => {
    start = null
  }
  panel.onkeydown = (e) => {
    const move = arrow[e.code.replace('Arrow', '').toLowerCase()]
    if (!move) return
    e.preventDefault()
    nudge(move[0], move[1])
  }
  paint()
  well.focus({ preventScroll: true })
}
