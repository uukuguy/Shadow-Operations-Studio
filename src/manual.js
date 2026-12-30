import { initial } from './simulation.js'
import { operatives } from './level.js'
import { direct } from './orders.js'
import { synchronize, takePlan, timeline } from './planning.js'
import { avatar } from './base.js'

const openings = {
  city: {
    title: '先取航线，再去接头',
    jobs: [
      [1, 'clue'],
      [0, 'contact'],
    ],
    steps: [
      '白狐用身份伪装接近便利店北侧，取出快艇航线。',
      '青龙在原地等她的信号，再去见黄伞下的记者。',
    ],
    try: '把青龙改成「直接出发」，看白狐还来不来得及。试完选回「等航线到手」。',
  },
  rail: {
    title: '02 与 06 车，同时开工',
    jobs: [
      [1, 'cabin'],
      [2, 'casefile'],
    ],
    steps: [
      '点 02 车，派白狐比对座位卡。点 06 车，派墨子核对行李签。',
      '切换车厢只移动镜头。下完两道命令，再一起执行。',
    ],
    try: '往右拖白狐的滑块，看她的最高关注度怎样变化。按「自动对时」可以再试一次。',
  },
  tide: {
    title: '同一条岸线，错开巡逻',
    jobs: [
      [1, 'towerLog'],
      [2, 'shipLog'],
    ],
    steps: [
      '白狐去西岸灯塔，墨子去东岸科考船。两人分头核实记录。',
      '两岸各有巡逻，试着让一人稍晚出发。留意时间轴上的折线。',
    ],
    try: '点「延迟归零」看看谁会引起警报，再点「自动对时」比较两岸的风险。',
  },
}
const exampleFor = (s) => s && s.tick === 0 && !s.puzzle && !s.end && openings[s.mode]

// The example is an ordinary, editable plan. Recreate the same opening so
// the caller's queue, selected gait, skills and bridge requests stay intact
// even when a player tries a demonstration after issuing other orders.
export function openingDraft(s) {
  const demo = exampleFor(s)
  if (!demo) return null
  const setup = initial(s.hard, s.mode, s.edition)
  if (s.stage !== setup.stage) return null
  for (const [id, key] of demo.jobs) {
    if (!direct(setup, [id], null, key).ok) return null
  }
  const wait = s.mode === 'city'
  if (wait) setup.team[0].orders[0].signal = 'clue'
  const plan = takePlan(setup, wait ? { 1: true } : {})
  const draft = timeline(s, plan).alerts ? synchronize(s, plan) : plan
  return { draft, prompt: demo.try }
}

function basics(demo, classic) {
  return `<section class="quickStart">
  <div><b>01</b><span>选头像，点<span class="gold">金色标记</span>。队员会走过去，自动完成任务。蓝标是可选目标。</span></div>
  <div><b>02</b><span>保持暂停，切换队员继续下令。点「预演」先看 12 秒，返回规划后点「同步执行」。</span></div>
  <div><b>03</b><span>避开<span class="red">红色视野</span>。关键时刻会自动暂停。点时钟上的「推进」，可停在指定事件，思考不计时。</span></div>
  </section>${
    demo
      ? `<aside class="sample">
    <h3>${demo.title}</h3>
    <p>${demo.steps.join('')}</p>
    <button data-do="example" class="wide">打开开局示范　→</button>
    <small>可自由修改。点「应用并返回」才会替换部署，队伍仍然暂停。</small>
    </aside>`
      : `<p class="muted">点左上角的任务文字可以定位目标。拖动平移，双指或滚轮缩放。${classic ? '双击头像定位队员。' : '双击头像近景跟拍。新开一关，在第一次执行前打开本页可以试用开局示范。'}</p>`
  }`
}
function cooperation() {
  return `<div class="tipsList">
    <p><b>按事件推进　N</b>点时钟上的「推进」，选择要停下的事件，也能前进 1 帧、0.1 秒、1 秒或 5 秒。选定后将越过中间停点。暂停期间可完整部署，不计时、不扣分。</p>
    <p><b>先快后慢　V</b>点拐角，切到快跑。再追加终点，切到轻步。暂停时改末段，行动中改当前段。快跑会引来附近的巡逻员，轻步适合躲远处视线。</p>
    <p><b>等人，还是等时机　T</b>在「协同」里按半秒调整延迟，也可以让队员等琴声、隧道或平潮。倒计时结束才等信号，技能在执行时就会生效。</p>
    <p><b>走一段，再停一下　P</b>拖动预演滑块，点「执行至此」。队员会实际走到那一刻，自动暂停，保留后续指令。</p>
    <p><b>同一个开局，两套部署　B</b>按一次保留方案 A，改好命令后再按一次。比较等候时间、完成时间和最高关注度，再选一套执行。</p>
  </div>`
}
function shortcuts(classic) {
  const rows = [
    ['1 / 2 / 3　·　A', '选一人或全选'],
    ['空格　·　P', '暂停或执行，预演 12 秒'],
    ['N　·　句点', '按事件推进，前进 0.1 秒'],
    ['Shift 点地面', '追加路线，最多 10 段'],
    ['右键　·　X', '清除指令或取消瞄准'],
    ['Tab　·　R', '情报视图，回溯 5 / 15 / 30 秒'],
    ['Q', '施放主技能'],
    ...(!classic
      ? [
          ['V　·　C', '切换步法，切换近景跟拍'],
          ['Ctrl Z / Ctrl Y', '撤销 / 重做暂停期间的部署'],
          ['E　·　G', '其他技能，编组'],
          ['Shift 拖动', '框选队员'],
          ['Shift + 4 / 5 / 6', '保存编组，按数字调出'],
          ['T　·　B', '协同时间轴，保留或对照方案'],
          ['D　·　← / →', '地图、时刻表或调度，切换车厢'],
        ]
      : []),
    ['F　·　M', '切换速度，开关声音'],
    ['Home　·　Esc', '全景，行动菜单'],
    ['S　·　L', '存档，读档'],
  ]
  return '<dl>' + rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>'
}

export function fieldManual(s, dialog, brief, demo) {
  const classic = s?.mode === 'classic'
  const team = operatives
    .map(
      (a, i) =>
        `<div class="row">${avatar(i)}<div><b style="color:${a.color}">${a.name} · ${a.skill}</b><br>${a.info}</div></div>`,
    )
    .join('')
  const pages = [
    ['起步', basics(exampleFor(s), classic)],
    ...(!classic ? [['配合', cooperation()]] : []),
    [
      '队员',
      `<section class="roster">${team}</section><p class="muted">点头像下的按钮或按 Q 使用主技能。${classic ? '' : '按 E 打开其他技能。'}暂停时可以先排好技能，执行时立即生效。</p>`,
    ],
    ['按键', shortcuts(classic)],
  ]
  dialog(
    'FIELD MANUAL',
    '操作指南',
    `<div id="handbook">
      <nav aria-label="指南章节">${pages.map(([title], i) => `<button aria-pressed="${i === 0}" aria-controls="guidePage">${title}</button>`).join('')}</nav>
      <div id="guidePage">${pages.map(([, body], i) => `<div ${i ? 'hidden' : ''}>${body}</div>`).join('')}</div>
      <div class="row">${s ? '<button data-do="brief">行动简报</button>' : ''}<button class="primary" data-do="close">知道了</button></div>
    </div>`,
    { brief, example: demo },
  )
  const nav = document.querySelectorAll('#handbook nav button')
  const body = document.getElementById('guidePage')
  nav.forEach(
    (button, i) =>
      (button.onclick = () => {
        nav.forEach((b, j) => {
          b.setAttribute('aria-pressed', String(i === j))
          body.children[j].hidden = i !== j
        })
        body.scrollTop = 0
      }),
  )
}
