import {
  afterHours,
  frontHandoff,
  hasRelay,
  playback,
  perk,
  reception,
  approaches,
} from './connections.js'
import { photo } from './archive.js'
import { avatar } from './base.js'
import { icon } from './icons.js'
import { steps, sequences, points, objectives, operatives } from './level.js'
import { fact, proofFor, caption } from './cases.js'
import { missionName, number, briefing, advanced } from './campaign.js'
import { carOf, cars, railClock } from './rail.js'

const speakers = [
  '青龙',
  '白狐',
  '墨子',
  '许晴　/　驻场记者',
  '林闻川　/　声学教授',
  '陆遥　/　列车长',
  '沈澜　/　海洋学家',
]
const faces = {
  16: 6,
  17: 2,
  18: 0,
  19: 3,
  20: 6,
  0: 4,
  4: 3,
  1: 1,
  2: 2,
  5: 3,
  3: 0,
  6: 3,
  14: 4,
  15: 5,
  10: 5,
  11: 1,
  12: 4,
  13: 5,
}
const hints = {
  0: '点击金标下令，再按「同步执行」。蓝标是支线。想顺便拿到航线，可先派白狐去取，再让青龙在「协同」里等航线到手才接头。',
  4: '花店可延长礼宾接待，票据能解锁钢琴回放，报站声能校准大堂时钟。轻步跟着伞走，远处的人看不清你。',
  1: '选择入口后全队自动会合。若礼宾员接应，大堂更安全。若从检修口进入，取证时间更长。',
  2: '先选青龙点钢琴，再选白狐点前台。两人都布置好再执行。先到前台的队员会等候。',
  5: '先核实原声的队员能提前上天台。选签收单少绕路，选值班员方便开水幕，选放映机方便取全景底片。',
  3: '按 A 或点击「全选队员」，再点击撤离点。可先在暂停状态安排静默行军。',
  6: '点三个金标自动分工。想先办蓝标任务，选好队员点水幕或相机，再点他的金标即可连走。',
  14: '墨子校时后还需一份证据。02 车站务记录能在餐车打烊后办接力，04 车目击者能帮忙引导通行。',
  10: '点击下方有金点的车厢，依次给白狐和墨子下令。点击右上角时刻表或按 D 可预览行程。暂停时不计时。',
  11: '餐车开放时才能核验。提前到达会自动等候。蓝色标记代表额外证词，可以留到交接前收集。',
  12: '按 T 打开协同时间轴，试试「自动对时」。两份签章在 1 秒内完成，接下来 35 秒内两节车厢都能签收。',
  15: '点 04 或 05 车会合，或连点 03 和 06 车接力。先签 06 再签 03，白狐还能回 01 车交接。',
  13: '在隧道或停靠时，巡逻员视野会缩短。停留在已完成的任务点可避开视线。',
}
function hint(s) {
  if (frontHandoff(s))
    return '交接一处就能完成。若还缺证词，可先让墨子去 05 车，点「协同」安排白狐的出发时间。'
  if (s.stage === 1)
    return ['hotel', 'concierge', 'service']
      .map((k) => perk(s, k))
      .filter(Boolean)
      .join(' ')
  if (s.stage === 2 && playback(s))
    return '用同一名队员依次点击钢琴和前台，路线会自动相连。也可分头行动，先到前台的人自动等待。'
  if (s.stage === 19 && s.stereo) return '点桥心只派青龙。选灯塔或科考船要两个人会合。'
  if (s.stage === 20 && s.found.copyHub)
    return '依次点三个金标。留意转桥方向，按 D 可选择延时或抢转。照片送出前还能补齐摄影师证词。'
  if (s.stage === 15 && hasRelay(s)) return '第一枚签章已核对，点剩下的接力标记即可合并。'
  if (s.stage === 15 && !hasRelay(s))
    return (
      hints[15] +
      (s.proofSource === 'window'
        ? '先去 03 车，目击者会引导通行 15 秒。先去 06 车，餐车可夜间签收。'
        : '已有站务记录，餐车可以随时签收。')
    )
  return s.tide
    ? steps[s.stage].tip
    : s.edition && s.stage === 0
      ? '这份档案的巡逻班次和线索已更换。按 Tab 检查巡逻路线，用 P 预演。'
      : s.edition && s.stage === 10
        ? '列车更换了巡逻和餐车班次。按 D 查看时刻表，再分头行动。'
        : s.stage === 2 && s.entry !== 'concierge'
          ? '试试先等 ' +
            (s.hard ? '6' : '5') +
            ' 秒，再派青龙去钢琴、白狐去前台。也可以搭配技能直接出发。'
          : hints[s.stage]
}
const say = (id, text) =>
  `<div class="speaker">${avatar(id)}<div><b>${speakers[id]}</b><p>${text}</p></div></div>`
const observations = (s, keys) =>
  keys
    .filter((k) => s.found[k] && fact(s, k))
    .map((k) => `<div class="receipt"><b>${points[k].label}</b>${fact(s, k)}</div>`)
    .join('')
const tag = (s) => 'MISSION ' + number(s) + '　/　' + missionName(s)
export function transmission(s, dialog, home, close, help, explanation) {
  const n = sequences[s.mode].indexOf(s.stage) + 1
  const speaker = faces[s.stage]
  const still = { 0: 0, 6: 1, 10: 2, 16: 4, 18: 5 }[s.stage]
  const subtitle =
    s.stage === 16
      ? '湾区海事馆 · 06:20'
      : s.stage === 0
        ? '海港市 · 22:40'
        : s.stage === 10
          ? '南湾线 · 00:15'
          : '第 ' + n + ' 段 / 共 ' + sequences[s.mode].length + ' 段'
  dialog(
    tag(s),
    steps[s.stage].name,
    `${still != null ? photo(still) : ''}<div class="cueLine">${subtitle}　·　${s.hard ? '专家' : '标准'}　·　${caption(s)}</div>${explanation ? '<p class="verified">' + icon('check', 15) + explanation + '</p>' : ''}${say(speaker, briefing(s))}<p class="tipline">${hint(s)}${n === 1 ? '　点时钟的「推进」可按事件暂停，思考不计时。' : ''}</p>
 <div class="row"><button data-do="home">主菜单</button><button data-do="help">操作指南</button><button class="primary" data-do="deploy">布置行动　→</button></div>`,
    { home, help, deploy: close },
  )
}
export function inquiry(s, dialog, submit, home, wrong = false) {
  const puzzle = proofFor(s)
  const acts = { home }
  const opts = puzzle.options
    .map((label, i) => {
      const k = 'answer' + i
      acts[k] = () => submit(i)
      return `<button data-do="${k}"><em>${String.fromCharCode(i + 65)}</em>${label}</button>`
    })
    .join('')
  dialog(
    'EVIDENCE　/　线索核验',
    puzzle.title,
    `${say(puzzle.face, puzzle.question)}${observations(s, puzzle.keys)}<div class="answers">${opts}</div><div class="row"><button data-do="home">主菜单</button><span class="${wrong ? 'error' : 'muted'}" role="status">${wrong ? '与证据不符，请再核对一次。' : '核验期间行动暂停'}</span></div>`,
    acts,
    true,
  )
}
export function dossier(s, dialog, help) {
  const list = sequences[s.mode],
    idx = list.indexOf(s.stage)
  const progress = list
    .map(
      (k, i) =>
        `<div class="row" style="color:${i === idx ? 'var(--b)' : i < idx ? 'var(--a)' : '#9fb1b9'}">${i < idx ? icon('check', 17) : '0' + (i + 1)} <b>${steps[k].name}</b><span>${steps[k].area}</span></div>`,
    )
    .join('')
  const text = s.tide
    ? '海洋学家沈澜主动请求国安小组查清照片真相。两岸轮流通桥，桥上和指定停靠点可安全等候。按 D 查看通行时间、安排路线、延时或抢转。'
    : s.mode === 'rail'
      ? '林教授自愿携带录音原件，委托国安小组核验交接。01 车需要白狐的座位卡，07、08 车需要墨子的行李凭证。双签后全员可进入车尾。'
      : '一段疑似被剪接的录音可能影响中美代表间的沟通。应林教授委托，国安小组需要低调取回酒店备份，查明事实。'
  dialog(
    tag(s),
    '行动简报',
    `<p>${text}</p><div class="group">${progress}</div><p>${briefing(s)}</p><p class="tipline">${hint(s)}</p>${observations(s, Object.keys(s.found))}<div class="row"><button data-do="help">操作指南</button><button data-do="close" class="primary">返回行动</button></div>`,
    { help },
  )
}
export function kitPanel(s, ui, dialog, use, skill, pick) {
  const a = s.team[ui.id],
    id = a.id,
    role = operatives[id]
  const acts = { primary: () => skill(id) }
  const tabs = operatives
    .map((op, i) => {
      acts['pick' + i] = () => pick(i)
      return `<button data-do="pick${i}" class="${i === id ? 'active' : ''}" ${s.team[i].gone ? 'disabled' : ''}>${avatar(i)}${op.name}</button>`
    })
    .join('')
  const button = (key, label, body, cd, pending, live, recharge) =>
    `<button class="ability ${pending ? 'active' : ''}" data-do="${key}" ${cd > 0 ? 'disabled' : ''}><div><b>${label}</b><span>${pending ? '已规划 · 取消' : live ? '生效 ' + Math.ceil(live) + ' 秒' : cd ? '冷却 ' + Math.ceil(cd) + ' 秒' : '可用 · 冷却 ' + recharge + ' 秒'}</span></div><p>${body}</p></button>`
  const main = button('primary', role.skill, role.info, a.cd, ui.plans[id], a.active, role.cd)
  const extra = advanced[id]
    .map(([name, info, , cd], i) => {
      acts['use' + i] = () => use(id, i)
      return button('use' + i, name, info, a.cool[i], ui.plans[id + '.' + i], a.boosts[i], cd)
    })
    .join('')
  dialog(
    'FIELD KIT　/　' + role.role,
    '队员技能',
    `<div class="row selectKit">${tabs}</div>${main + extra}<p class="muted">${ui.paused ? '暂停中可规划多项技能，将在同步执行时一起启用。' : '当前为实时行动，选择技能后立即启用。'}</p>`,
    acts,
  )
}
export function markerTip(s, k) {
  const p = points[k],
    op = p.relay
      ? '青龙与' + operatives[p.relay].name + '一同前往'
      : p.paired
        ? '指派白狐和墨子一同前往'
        : p.who == null
          ? '当前队员'
          : '自动指派' + operatives[p.who].name
  const desc = {
    proofCn: '核实中方签章与底稿，和英文稿同时校对可节省时间。',
    proofEn: '核实美方确认的译文。随后点击旁听区，白狐会在核稿之后前往。',
    approve: '签发即结案。想追查交接，请等到有证据、确认接应者后再签发。',
    liftDoor: '进光梯，再从侧门出来。如果送稿人目送青龙进厢，他会以为青龙上楼了。',
    pressCam: '主摄会自动记录取景区域的交接。在研判台切换取景方向，重新对焦需 1.4 秒。',
    trace0: '先到可等待。趁文件还在译审席查对回执，阻止替换页上台。',
    trace1: '先到可等待。趁文件还在译审席查对回执，阻止替换页上台。',
    relayCafe:
      (afterHours(s) ? '随时可以签收。' : '营业时签收，先去 06 车可省去等候。') +
      (s.proofSource === 'window' && !hasRelay(s) ? '若先在此处签收，04、05 车有 15 秒通行协助。' : ''),
    relayCase: hasRelay(s)
      ? '青龙与墨子核对乘务签章，随后前往 08 车。'
      : '先签这里，03 车可随时签收，白狐还能回 01 车交接。',
    frontDesk: '白狐凭座位卡递交原件。与 08 车交接二选一。',
    reserve: '预约 04 车签收台 35 秒。',
    meet4: s.flex ? '同秒双签生效，两处均可签收。' : '隧道、过桥或预约期间可以签收。',
    meet5: s.flex ? '同秒双签生效，两处均可签收。' : '停站、山麓和夜行期间可以签收。',
    logbook: approaches.logbook.text,
    interview: approaches.interview.text,
    projector: approaches.projector.text,
    fountain: '开启水幕 10 秒，巡逻员暂时停下，便于队友通过。',
    camera: '可选 · 向摄影师取得全景底片。',
    podium: '校准后原地等候同伴。',
    editor: '校准后原地等候同伴。',
    console: '校准后原地等候同伴。',
    phone: '拨打工作电话，请附近的巡逻员协助接听 9 秒。',
    vendor: '售货机的退币声会让附近的巡逻员停下 9 秒。',
    taxi: '让附近的巡逻员协助指路 9 秒。',
    coffee: '为全队恢复主技能。',
    elevator: '请附近的工作人员协助等候电梯 9 秒。',
    clue: '找到码头航线，开启快艇撤离。',
    hotel: perk(s, 'hotel') || '由任一队员进入大堂。',
    concierge: '礼宾员接待全队，入场后有 ' + reception(s) + ' 秒安全时间。',
    service: perk(s, 'service') || '检修通道延长取证窗口至 25 秒。',
    tape: playback(s) ? '回放期间任何队员都能取证。' : '另一人启动机关后自动取证。',
    piano: playback(s) ? '自动回放 25 秒。可直接追加前台取证。' : '留在钢琴旁，给前台队员创造取证时间。',
    bar: '仅在餐车营业时核对。可提前到店等候。',
    passenger: '可选 · 留下独立证词，影响本关结局。',
    flower: '花店能请礼宾员多接待 6 秒。',
    ticket: '保留检修码，配合检修入口可让钢琴自动回放。',
    bell: '报站时核实时间。从正门进大堂还能利用报时。',
  }
  return `<b>${p.label} · ${p.time} 秒</b><br>${op}${p.tip || desc[k] ? '<br>' + (p.tip || desc[k]) : ''}`
}
export function railButtons(s, bar, focus, current) {
  const marks = objectives(s)
  bar.hidden = false
  if (!bar.firstElementChild) {
    bar.innerHTML = cars
      .map(
        (label, i) =>
          `<button data-car="${i}" aria-label="0${i + 1} 车 ${label}"><em>0${i + 1}</em><span>${label}</span><i></i></button>`,
      )
      .join('')
    bar.querySelectorAll('button').forEach((b, i) => (b.onclick = () => focus(i)))
  }
  for (const [i, b] of [...bar.children].entries()) {
    const target = marks.find((k) => carOf(points[k].x) === i)
    const team = s.team.filter((a) => carOf(a.x) === i)
    b.classList.toggle('current', i === current)
    b.classList.toggle('target', !!target)
    b.classList.toggle('optional', !!points[target]?.side)
    b.setAttribute('aria-current', i === current ? 'true' : 'false')
    b.dataset.tip = `<b>0${i + 1} 车 · ${cars[i]}</b>${target ? '<br>' + points[target].label : ''}${team.length ? '<br>' + team.map((a) => operatives[a.id].name).join(' · ') : ''}`
    const dots = b.querySelector('i')
    const key = team.map((a) => a.id).join()
    if (dots.dataset.team !== key) {
      dots.innerHTML = team.map((a) => `<u style="background:${operatives[a.id].color}"></u>`).join('')
      dots.dataset.team = key
    }
  }
}
