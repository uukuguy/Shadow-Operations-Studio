import { icon } from './icons.js'
import { points, operatives } from './level.js'
import { caption } from './cases.js'
import {
  halls,
  profiles,
  personas,
  copies,
  copyReady,
  hallSkills,
  ongoing,
  sessionAt,
  hallPhases,
} from './atrium.js'
import { assess, strength } from './mind.js'
import { hallCharacter } from './gallery.js'
import { compareCard, tornEdge } from './margins.js'
import { observer, stepProgress } from './summit.js'

const $ = (id) => document.getElementById(id)
const short = (i) => halls[i]?.short
const n = (t) => (t / 30).toFixed(1) + 's'
const face = (i) => `<i class="pressFace v${i}"></i>`
const method = { complete: '纸页交接', abort: '临时收手', trace: '译审回执' }
const evidence = (h, proof = h.proof) => {
  if (!proof) return ''
  const d = personas[h.who],
    m = proof.method
  return m === 'trace'
    ? '译单附注「来件人随身带着' + d.prop + '」。'
    : m === 'abort'
      ? '纸页被抽回时，伸手的人身边有' + d.prop + '。'
      : d.signal
}
export function hallIntro(s, dialog, actions) {
  const m = s.hall.mind,
    profile = profiles[m.personality]
  dialog(
    'MISSION 04　/　' + caption(s) + '　·　' + (s.hard ? '专家' : '标准'),
    '请君入镜',
    `<div class="hallSplash"><div><small>09:10　/　国际会展中心</small><b>他会记住你。</b><p>发布会前，一名送稿人带着另一版译文走进会场。他要把那页纸交给谁？</p></div>${face(0)}</div>
 <div class="fileStrip"><b>${icon('eye', 16)} 送稿人 · ${profile.name}</b><span>${profile.memo}</span></div>
 <div class="pressGoals">
 <div>${icon('diamond', 19)}<p><b>保护中美联合声明</b>　${s.hard ? 66 : 100} 秒内核对中文稿和英文稿，由青龙在双讲台签发。签发即结案。</p></div>
 <div>${icon('focus', 19)}<p><b>可选 · 追查替换页</b>　青龙亮证，白狐在对方避让的方向守候。看到红夹递出纸页后，根据随身物品指认接应者。</p></div>
 </div>
 <div class="pressActions"><button data-do="home">返回</button><button data-do="help">操作指南</button><button data-do="deploy">自主部署</button><button class="primary" data-do="guided">${icon('play', 14)} 示范开局</button></div>
 <small class="pressAside">示范在送稿人选路时交给你。自主部署可点时钟上的「推进」，停在递页中途再决定。</small>`,
    actions,
    true,
  )
}
export function hallHelp(s, dialog, back) {
  dialog(
    'FIELD GUIDE　/　04',
    '怎样让他入镜',
    `<div class="pressHelp"><div class="fileStrip"><b>${icon('clock', 16)} 空格 · 战术暂停</b><span>点金色目标自动分派队员，点「同步执行」一起出发。</span></div>
 <h3>试一局</h3>
 <ol>
 <li>依次点「核对中文稿」「核对英文稿」。两名队员会分头前往。青龙签发正本就能过关，想追查红夹就先别签。</li>
 <li>点青龙头像下的「公开亮证」，让他在送稿人视野中出现。按 D 查看对方注意到的人和三个地点的得分。展屏、采访器材车会挡视线。</li>
 <li>点下方的西厅、圆厅或廊桥，派白狐去旁听。她会先完成已安排的英文稿。看见「能看清」后留在原地。也可让墨子架设主摄，按 E 切换取景。</li>
 <li>留下物证后点「指认」。没看清就跟到译审席，在文件送上发布台前查验回执。别忘了让青龙签发。</li></ol>
 <h3>时间由你掌握</h3>
 <p>自主部署时，送稿人选路、递页途中等关键时刻默认自动暂停。在暂停中给青龙安排亮证，点「同步执行」生效。点时钟上的「推进」或按 N，也能直接选「递页中途」停下，再决定是否亮证。</p>
 <h3>观察他的动作</h3>
 <p>近处的琥珀色扇形是主要识别区。远处亮出的证件也看得清。认出后，他会记住最后看见的位置，回看发现人已离开时，记忆衰减更快。脚步声只会让他转头。多疑和沉稳的送稿人会在开夹前回头确认。短时间内看见两次亮证，他会怀疑有人故意引路。</p>
 <p>太早靠近，他可能根本不开夹。等他递出一半再让青龙在正面亮证，可能拍到抽回纸页的动作。若他改问路线，再观察下一次选择。</p>
 <div class="hallHow">${hallSkills.map((p, i) => `<div><b style="color:${operatives[i].color}">${operatives[i].name} · ${p.skill}</b> ${p.info}</div>`).join('')}</div>
 <h3>多试几种打法</h3>
 <p>点「跟拍」或按 J，看清递页的手。用 V 改步速，快跑的脚步会让他转向。按 T 安排「选定会面点」等出发条件，P 可预演 12 秒，B 让你保留两份方案比较。R 回溯，H 重看指南。</p>
 <p>保全正本 660 分，取证、指认各 130 分。完整机位记录、引导改道后取证、拍下收手或查到回执可再加 80 分。每次指认失误扣 75 分，回溯或重试每次扣 20 分，后者最多扣 150 分。</p>
 <p>五条路线按追单、收手、引导、守候、保全的顺序归档。档案每次通关轮换，标准和专家分别记录。</p></div>
 <div class="row"><button class="primary" data-do="back">返回</button></div>`,
    { back },
  )
}
function traces(m, tick) {
  return (
    m.seen
      .map((v, i) => {
        if (!v || strength(m, v, tick) <= 0) return ''
        const label = v.lift
          ? '以为已上楼'
          : v.inView
            ? '在视野内'
            : ((tick - v.at) / 30).toFixed(1) + ' 秒前'
        return `<div><b style="color:${operatives[i].color}">${operatives[i].name}${v.badge ? ' · 证件' : ''}</b><i><u style="width:${strength(m, v, tick) * 100}%"></u></i><span>${label}</span></div>`
      })
      .join('') || `<small>${m.footstep ? '听见了脚步，还没看清人。' : '尚无有效的位置记忆'}</small>`
  )
}
export function decisions(log) {
  if (!log?.length) return ''
  return `<details class="judgeHistory"><summary>${icon('eye', 15)} 他为什么这样选　·　${log.length} 次决定</summary>
    ${log
      .slice()
      .reverse()
      .map((q) => {
        const seen = q.seen.flatMap((v, i) =>
          v
            ? [
                operatives[i].name +
                  (v.lift ? '进电梯' : v.inView ? '在视野内' : n(q.at - v.at) + ' 前露面'),
              ]
            : [],
        )
        return `<article><b>${n(q.at)}　${q.retry ? '重新选定' : q.changed ? '改道' : '选定'}${halls[q.site].name}</b>　${q.reason}
       <p>${seen.join('　·　') || '没有认出核验人员'}</p>
       <table><thead><tr><th>地点</th><th>偏好</th><th>人流</th><th>目击</th><th>避让</th><th>总分</th></tr></thead>
       <tbody>${q.rows.map((r) => `<tr class="${r.i === q.site ? 'chosen' : ''}"><th>${short(r.i)}</th><td>${r.base}</td><td>${r.crowd}</td><td>${-r.pressure}</td><td>${r.closed ? '中断' : -r.hesitation}</td><td>${r.score}</td></tr>`).join('')}</tbody></table>
     </article>`
      })
      .join(
        '',
      )}<small>表中是决定当时的分值，单项分别取整。刚放弃的路线会暂时排在其他地点之后。</small></details>`
}
function grades(h, tick) {
  return assess(h.mind, tick)
    .map(
      (r) =>
        `<div class="${h.goal === r.i ? 'picked' : ''}"><span>${short(r.i)}</span><b>${r.closed ? '避开' : r.score}</b></div>`,
    )
    .join('')
}
function explain(s) {
  const h = s.hall,
    m = h.mind
  if (h.identified) return personas[h.who].name + ' · 已确认接应者'
  if (h.proof) return h.proof.by + ' · ' + method[h.proof.method] + '已留存'
  if (h.phase === 'delivery') return '译审席已送出纸页，立即签发。'
  if (h.drop != null) return h.traced ? '回执已查验' : '去' + copies[h.drop].name + '查回执'
  if (h.phase === 'offer')
    return observer(s)
      ? observer(s) + '能看清，等他递出纸页。'
      : '无人目击，派白狐前往' + short(h.goal) + '。'
  return m.reason
}
export function pressBoard(s, ui, dialog, act) {
  const h = s.hall,
    m = h.mind,
    p = profiles[m.personality]
  const actives = hallSkills
    .map((p, i) => {
      const a = s.team[i]
      return `<button data-do="use${i}" ${a.cd ? 'disabled' : ''}><b style="color:${operatives[i].color}">${operatives[i].name} · ${p.skill}</b><small>${ui.plans[i] ? '已规划 · 取消' : a.active ? '生效中' : a.cd ? '冷却 ' + Math.ceil(a.cd) + 's' : p.duration + 's · ' + (ui.paused ? '规划' : '使用')}</small></button>`
    })
    .join('')
  const logs = h.journal
    .slice(0, 14)
    .map((q) => `<li class="${q.type}"><time>${n(q.t)}</time>${q.text}</li>`)
    .join('')
  const commands = ['proofCn', 'proofEn', 'approve', 'liftDoor', 'pressCam']
  if (h.drop != null && !h.traced && ['depart', 'box'].includes(h.phase)) commands.push('trace' + h.drop)
  const desk = commands
    .filter(
      (k) =>
        !s.found[k] &&
        (k !== 'approve' || copyReady(s)) &&
        (!(k === 'pressCam' || k === 'liftDoor') || ongoing(h)),
    )
    .map(
      (k) =>
        `<button data-do="${k}">${icon(points[k].side ? 'info' : 'diamond', 14)} ${points[k].label}</button>`,
    )
    .join('')
  const reason = explain(s)
  dialog(
    'OBSERVATION　/　' + caption(s) + '　·　' + n(s.tick),
    '现场研判',
    `<div id="pressBoard">
 <div class="profileStrip">${face(0)}<div><b>送稿人　·　${p.name}　/　${hallPhases[h.phase]}</b><p>${p.memo} ${reason}</p></div></div>
 <div class="hallReasons"><div><div class="hallValues">${grades(h, s.tick)}</div><small>得分越高越倾向前往。已在路上时，小幅变化不足以让他改道。</small></div>
 <div class="traces">${traces(m, s.tick)}<small>他只记得最后看见的位置。</small></div></div>
 ${compareCard(s)}${decisions(h.history)}
 <div class="fileStrip"><b>${icon('photo', 15)} 主摄取景</b><span>${s.found.pressCam ? (s.tick < h.camReady ? '对焦中' : '已架设，切换需 1.4 秒') : '可预选位置，由墨子架设'}</span></div>
 <div class="lensOpts">${halls.map((p, i) => `<button data-do="cam${i}" class="${i === h.cam ? 'live' : ''}" ${!ongoing(h) ? 'disabled' : ''}>${i === h.cam ? icon('focus', 14) : ''}${p.name}</button>`).join('')}</div>
 <div class="lensOpts uses">${actives}</div>
 <div class="fileStrip"><b>${icon('info', 15)} 行动记录</b><span>${sessionAt(s.tick)}</span></div>
 <ul class="pressJournal">${logs || '<li>从入口开始观察。点击下方目标可直接分派队员。</li>'}</ul>
 <div class="deskJump">${desk}</div>
 <div class="pressActions"><button data-do="help">指南</button><button data-do="evidence">${h.identified ? '查看物证' : '指认'}</button><button data-do="close" class="primary">返回现场</button></div>
 </div>`,
    Object.fromEntries(
      ['help', 'evidence', ...commands, ...[0, 1, 2].flatMap((i) => ['cam' + i, 'use' + i])].map((k) => [
        k,
        () => act(k),
      ]),
    ),
  )
}
export function installPress(dock, scope, act) {
  dock.innerHTML = `<span>白狐旁听</span>${halls.map((p, i) => `<button data-unit="listen${i}" id="listen${i}" data-tip="派白狐去${p.name}旁听。已安排核稿时会接着执行。">${p.short}</button>`).join('')}<button data-unit="trace" id="traceDesk"></button><button data-unit="evidence" id="identify">指认</button>`
  scope.innerHTML = `<div class="scopeHead"><button id="mindSwitch" data-unit="mind" data-tip="查看送稿人的视野、目击记忆与选点得分 · D">${icon('eye', 15)}<b>观察</b><kbd>D</kbd></button><button id="followLens" data-unit="follow" data-tip="跟拍红夹送稿人，交接后跟随接稿人 · J">${icon('focus', 15)}<b>跟拍</b></button></div>
 <button id="mindRead" data-unit="board" data-tip="查阅现场记录、调机位和派任务 · E">
 <div class="profileStrip">${face(0)}<div><b></b><small></small></div></div>
 <div class="hallValues"></div><div class="traces"></div>
 <p></p><span>现场研判　↗</span></button>`
  for (const node of [dock, scope])
    node.onclick = (e) => {
      const k = e.target.closest('[data-unit]')?.dataset.unit
      if (k) act(k)
    }
}
const set = (el, t) => {
  if (el.textContent !== t) el.textContent = t
}
const html = (el, t) => {
  if (el._snapshot !== t) {
    el.innerHTML = t
    el._snapshot = t
  }
}
export function updatePress(s, ui) {
  const h = s.hall
  if (!h) return
  const m = h.mind
  const on = ongoing(h),
    trace = h.drop != null && !h.traced && ['box', 'depart'].includes(h.phase)
  const dock = $('hallDock')
  const pending = s.team[1].orders
  for (let i = 0; i < 3; i++) {
    const b = $('listen' + i)
    b.hidden = !on
    b.classList.toggle('spot', on && h.goal === i)
    b.classList.toggle(
      'heading',
      pending.some((o) => o.key === 'listen' + i),
    )
  }
  dock.querySelector('span').hidden = !on && !trace
  set(dock.querySelector('span'), on ? '白狐旁听' : '白狐追单')
  const target = $('traceDesk')
  target.hidden = !trace
  if (trace)
    set(
      target,
      (pending.some((o) => o.key === 'trace' + h.drop) ? '前往' : '查验') + copies[h.drop].name,
    )
  const id = $('identify')
  id.classList.toggle('ready', !!h.proof && !h.identified && s.tick >= h.lock)
  set(
    id,
    h.identified
      ? '物证'
      : s.tick < h.lock
        ? '复核 ' + Math.ceil((h.lock - s.tick) / 30) + 's'
        : h.proof
          ? '指认！'
          : '指认',
  )
  const scope = $('hallScope')
  scope.classList.toggle('reading', ui.mind)
  $('mindSwitch').classList.toggle('active', ui.mind)
  $('mindSwitch').setAttribute('aria-pressed', String(!!ui.mind))
  $('followLens').classList.toggle('active', ui.track === 3)
  set($('followLens').querySelector('b'), ui.track === 3 ? '全景' : '跟拍')
  const b = $('mindRead')
  b.hidden = !ui.mind
  if (!ui.mind) return
  set(b.querySelector('b'), profiles[m.personality].name + ' · ' + hallPhases[h.phase])
  set(
    b.querySelector('small'),
    ui.previewing
      ? '预演 + 观察'
      : h.goal != null
        ? on
          ? '选定 · ' + halls[h.goal].name
          : '最后会面 · ' + short(h.goal)
        : '送稿人　/　' + sessionAt(s.tick),
  )
  html(b.querySelector('.hallValues'), grades(h, s.tick))
  html(b.querySelector('.traces'), traces(m, s.tick))
  set(b.querySelector('p'), explain(s))
}

// An evidence roll keeps the observed gesture times only. Intervals
// nobody saw never get filled with invented camera frames.
function playRoll(s, images, proof) {
  const display = $('filmView'),
    slider = $('frameSlider'),
    button = $('filmToggle')
  const c = display.getContext('2d')
  const h = s.hall,
    p = halls[proof.place],
    roll = proof.roll
  let live = !matchMedia('(prefers-reduced-motion: reduce)').matches,
    index = 0,
    start = null,
    rate = 1
  const setButton = () => {
    set(button, live ? '暂停' : '播放')
    button.setAttribute('aria-pressed', String(live))
  }
  const frame = () => {
    const [tick, from, phase, recant] = roll[index]
    const at = { tick, hard: s.hard, hall: { phase, from, recant, who: h.who } }
    const x = p.x,
      y = p.y
    c.setTransform(3, 0, 0, 3, 312 - 3 * x, 276 - 3 * y)
    c.drawImage(images[23], 0, 0, 1586, 992)
    c.fillStyle = '#05112533'
    c.fillRect(x - 110, y - 100, 220, 144)
    hallCharacter(c, { x: x - 25, y, plate: 0, face: 0 }, at, 1.32, images)
    hallCharacter(c, { x: x + 25, y, plate: h.who + 1, face: Math.PI }, at, 1.32, images)
    // Show the cuts between observed frames. Never synthesize the
    // transfer, its aftermath or a moment hidden behind scenery.
    const action =
      phase === 'offer'
        ? stepProgress(at) < 0.32
          ? '开夹'
          : stepProgress(at) < 0.75
            ? '递页'
            : '伸手接纸'
        : phase === 'recoil'
          ? '收回'
          : phase === 'map'
            ? '换上手册'
            : '纸页易手'
    const gap = index && tick - roll[index - 1][0] > 2 ? ' · 缺 ' + n(tick - roll[index - 1][0] - 2) : ''
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.font = '600 21px system-ui'
    c.fillStyle = '#061622df'
    c.fillRect(13, 14, Math.ceil(c.measureText(action + gap).width) + 26, 37)
    c.fillStyle = gap ? '#ffbf78' : '#83e6d5'
    c.fillText(action + gap, 26, 40)
    slider.setAttribute('aria-valuetext', n(tick) + ' ' + action + gap)
    slider.value = index
    set($('filmAt'), n(tick))
  }
  const seek = (i) => {
    index = Math.max(0, Math.min(roll.length - 1, i))
    live = false
    start = null
    setButton()
    frame()
  }
  button.onclick = () => {
    live = !live
    setButton()
    start = null
  }
  slider.oninput = () => seek(Number(slider.value))
  for (const b of document.querySelectorAll('#panel [data-cut]')) b.onclick = () => seek(+b.dataset.cut)
  $('filmPrev').onclick = () => seek(index - 1)
  $('filmNext').onclick = () => seek(index + 1)
  $('filmSpeed').onclick = () => {
    rate = rate === 1 ? 0.5 : 1
    set($('filmSpeed'), rate + '×')
    start = null
  }
  const loop = (now) => {
    if (!display.isConnected || !$('panel').open) return
    if (live) {
      if (start == null) start = now
      const span =
        index >= roll.length - 1
          ? 850
          : Math.min(430, ((roll[index + 1][0] - roll[index][0]) * 1000) / 30)
      if ((now - start) * rate >= span) {
        start = Math.max(start + span / rate, now - 130)
        index = (index + 1) % roll.length
        frame()
      }
    }
    requestAnimationFrame(loop)
  }
  if (!live) index = roll.length - 1
  setButton()
  frame()
  requestAnimationFrame(loop)
}
export function identifyPanel(s, images, dialog, act, index = null, returnTo = null) {
  const h = s.hall
  const records = [...(h.earlier || []), h.proof, h.receipt].filter(Boolean)
  const proof = records[index] || h.proof,
    open = !returnTo && proof && !h.identified && s.tick >= h.lock
  const switchShot = (i) => identifyPanel(s, images, dialog, act, i, returnTo)
  const tabs =
    records.length < 2
      ? ''
      : `<div class="lensOpts proofTabs">${records.map((d, i) => `<button data-do="record${i}" class="${d === proof ? 'live' : ''}" aria-pressed="${d === proof}">${method[d.method]} · ${n(d.at)}</button>`).join('')}</div>`
  const caption = proof
    ? method[proof.method] +
      '　/　' +
      (proof.method === 'trace' ? copies[h.drop].name : short(proof.place) + ' · ' + proof.by) +
      '　·　' +
      n(proof.at)
    : '待取证　/　3 位来宾'
  const all = personas
    .map(
      (p, i) =>
        `<button data-do="guest${i}" class="${h.identified && i === h.who ? 'confirmed' : ''}" ${open ? '' : 'disabled'}>${face(i + 1)}<b>${h.identified && i === h.who ? '✓ ' : ''}${p.name}</b><small>${p.job}</small></button>`,
    )
    .join('')
  const cue = proof
    ? evidence(h, proof)
    : h.phase === 'delivery'
      ? '译审席已送出纸页，尽快签发正本。'
      : h.drop != null
        ? '没能看清纸页。请让白狐去' + copies[h.drop].name + '查验回执。'
        : '观察红夹送稿人。在交接地点附近停下，或由墨子架设主摄。取得物证后可指认。'
  const cuts = (proof?.roll || []).flatMap(([t, from, k], i, r) => {
    if (!i || r[i - 1][2] !== k)
      return [[i, { offer: '递出', release: '交接', recoil: '收手', map: '换册' }[k]]]
    if (t - r[i - 1][0] > 2) return [[i, '缺帧后']]
    if (k === 'offer' && t - from >= (s.hard ? 53 : 75) && r[i - 1][0] - from < (s.hard ? 53 : 75))
      return [[i, '半途']]
    return []
  })
  const shotList =
    cuts.length < 2
      ? ''
      : `<div class="cutList">${cuts.map(([i, label]) => `<button data-cut="${i}">${label}</button>`).join('')}</div>`
  const image = proof?.roll?.length
    ? `<div class="roll"><canvas id="filmView" width="624" height="336" aria-label="目击片段回放"></canvas><div><button id="filmToggle">暂停</button><button id="filmPrev" aria-label="前一帧">‹</button><input id="frameSlider" type="range" aria-label="查看目击片段" value="0" min="0" max="${proof.roll.length - 1}"><button id="filmNext" aria-label="后一帧">›</button><button id="filmSpeed" aria-label="切换回放速度">1×</button><time id="filmAt"></time></div>${shotList}</div>`
    : proof
      ? `<div class="receiptCopy"><b>JOINT PRESS　/　译单 ` +
        String(s.edition + 1).padStart(2, '0') +
        `</b><p>${copies[h.drop].name}　//　未附双方签章<br>红色页眉　·　替换页已退回</p><span>退回</span></div>`
      : `<div class="hallSplash mini"><div><b>他会把纸递给谁？</b></div>${face(0)}</div>`
  const recordActions = Object.fromEntries(records.map((d, i) => ['record' + i, () => switchShot(i)]))
  if (returnTo) {
    dialog(
      'REPLAY　/　' + caption,
      h.identified ? '接应者 · ' + personas[h.who].name : '物证回顾',
      `${tabs}<section id="reviewOnly" class="proofPart">${image}<p>${cue}</p></section>
     <div class="pressActions"><button class="primary" data-do="returnTo">返回报告</button></div>`,
      { ...recordActions, returnTo, close: returnTo },
    )
  } else
    dialog(
      'EVIDENCE　/　' + caption,
      h.identified ? '接应者 · ' + personas[h.who].name : '指认接应者',
      `${tabs}<div id="contactReview"><div class="proofPart">${image}<p>${cue}</p></div><div class="guestList">${all}</div></div>
 <small class="pressAside">${h.identified ? '身份已记录。由青龙签发正本即可结案。' : open ? '点击肖像指认。选错扣 75 分，需要回到现场等待 5 秒。' : s.tick < h.lock ? '随身物品不符。请返回现场，' + Math.ceil((h.lock - s.tick) / 30) + ' 秒后再试。' : '目击片段仅记录视野内的动作。'}</small>
 <div class="pressActions"><button data-do="board">现场研判</button>${h.identified ? '<button data-do="edge">' + (h.margin ? '已合缝' : '比对纸边') + '</button>' : ''}<button class="${open ? '' : 'primary'}" data-do="close">返回现场</button></div>`,
      {
        board: () => act('board'),
        edge: () => tornEdge(s, dialog, act, () => switchShot(index)),
        ...recordActions,
        ...Object.fromEntries(personas.map((_, i) => ['guest' + i, () => act('guest' + i)])),
      },
    )
  if (proof?.roll?.length) playRoll(s, images, proof)
}
export function afterIdentity(s, dialog, act) {
  const h = s.hall
  const can = h.drop != null && !h.traced && ['depart', 'box'].includes(h.phase)
  dialog(
    'CONFIRMED　/　现场核实',
    '已确认 · ' + personas[h.who].name,
    `<div class="profileStrip big">${face(h.who + 1)}<div><b>${personas[h.who].job} · ${personas[h.who].prop}</b><p>${evidence(h)}</p></div></div>
 <p>${copyReady(s) ? '两版声明都已核实，青龙可以签发正本。' : '继续核对两版声明，再交由青龙签发正本。'}${h.traced ? '白狐已查验回执，替换页被退回。' : h.phase === 'release' ? '如果想继续追查，等接稿人离开，再去译审席查验回执。' : can ? '也可让白狐去译审席，追查这份译单。' : ''}</p>
 <div class="pressActions"><button data-do="continue">继续观察</button><button data-do="edge">${h.margin ? '✓ 已合缝' : '比对纸边'}</button>${can ? '<button data-do="trace">追查译单</button>' : ''}${copyReady(s) ? '<button data-do="approve" class="primary">青龙签发　→</button>' : ''}</div>`,
    {
      edge: () => tornEdge(s, dialog, act, () => afterIdentity(s, dialog, act)),
      continue: () => act('continue'),
      trace: () => act('trace'),
      approve: () => act('sign'),
    },
  )
}
export function guidedChoice(s, dialog, act) {
  const h = s.hall,
    goal = h.goal
  dialog(
    'FIELD NOTE　/　示范开局',
    (h.history.length > 1 ? '他改去' : '他选了') + halls[goal].name,
    `<div class="profileStrip">${face(0)}<div><b>${h.mind.reason}</b><p>${h.history.length > 1 ? '他在路上认出了核验人员，放弃刚才的地点。可以改派旁听。' : s.found.steer ? '他记住了亮证的位置，决定绕行。' : '目前他认为这里适合碰面。'}</p></div></div>
 <div class="hallValues">${grades(h, s.tick)}</div><p>派白狐去${short(goal)}守候，观察交接。听到快门后，根据物证指认。按 D 可查看对方记住的最后位置。</p>
 <div class="pressActions"><button data-do="takeover">自行接手</button><button class="primary" data-do="post">白狐去${short(goal)} · 跟拍</button></div>`,
    { takeover: () => act('takeover'), post: () => act('post') },
    true,
  )
}
