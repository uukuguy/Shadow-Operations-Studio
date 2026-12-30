import { afterword } from './afterword.js'
import { numberReport } from './lineage.js'
import { episode } from './episodes.js'
import { icon } from './icons.js'
import { initialField, advanceField, beginField, clip, stamp, selectOrder, dist } from './field.js'
import { W, H, mint, amber, snow, glow, words, box } from './cinematography.js'
import { closeStreet, drawStreet } from './streetview.js'
import { kiosk, markNames, markersFor, destinations, crossing, prepareBadge } from './oriole.js'
import { record, progress, photo, routeResult } from './archive.js'
import { castFor, castButtons, mirrorQuote } from './contacts.js'

const $ = (id) => document.getElementById(id)
const no = (n) => String(n).padStart(2, '0')
const fileName = (s) => '档案 ' + no(s.edition + 1) + (s.hard ? ' · 专家' : '')
const action = (cmd, label, cls = '', disabled = false) =>
  `<button data-op="${cmd}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`
const tool = (key, label, ic) =>
  `<button type="button" title="${label}" data-op="${key}" aria-label="${label}">${icon(ic, 18)}</button>`
const clock = (t) => stamp(t) + '.' + Math.floor((t % 30) / 3)
const phaseTitle = (m, s) => m.stages[s.ops.phase] || m.name
const twin = (m) => m.close || (m.key === 'oriole' ? closeStreet : null)
const paint = (ctx, images, s, opts) => (episode(s).draw || drawStreet)(ctx, images, s, opts)
const evidence = (s) =>
  Object.entries(s.ops.proof)
    .map(
      ([k, [title, text]]) =>
        `<article class="foFact" data-proof="${k}"><b>${title}</b><p>${text}</p></article>`,
    )
    .join('')
const logItem = (r, index) =>
  `<button class="foLine t${r.tone}" data-seek="${r.t}" data-rec="${index}"><time>${clock(r.t)}</time><span><b>${r.who}</b>　${r.text}${r.detail ? '<small>' + r.detail + '</small>' : ''}</span></button>`
const hintList = (arr) =>
  arr.map(([title, info]) => `<article class="foFact"><b>${title}</b><p>${info}</p></article>`).join('')
const getBoard = (s) => episode(s).board(s)
function reviewAt(s, m, format = false) {
  const list = s.ops.history
  const recent = list.slice(-3)
  return recent.length
    ? recent
        .map((e) => `<div class="t${e.tone}"><time>${clock(e.t)}</time><b>${e.who}</b> ${e.text}</div>`)
        .join('')
    : `<div class="t1"><time>${m.time}</time><b>${m.area}</b>　${format ? '待执行' : '预令就绪后执行'}</div>`
}
function newLens(target, nativeW, ratio) {
  const w = Math.round(nativeW),
    h = Math.round(w / ratio)
  if (target.width !== w || target.height !== h) {
    target.width = w
    target.height = h
  }
  const c = target.getContext('2d')
  c.imageSmoothingQuality = 'high'
  return c
}
// Rebuild from committed preorders only. The viewer is an isolated world
// and cannot read future player input, award proofs, or advance a live save.
export function expose(source) {
  const { hard, mode, edition, ops } = source
  const m = episode(source)
  const cuts = []
  let i = 0,
    state = initialField(m, hard, edition, ops.context)
  const originals = ops.choices
  m.restoreTape?.(state, source)
  function decide() {
    const item = originals[i]
    if (item?.t === state.tick && !state.ops.live) {
      Object.assign(state.ops.plan, item.plan)
      m.replayPlan?.(state, item)
      beginField(state, m)
      i++
    }
  }
  cuts.push({ state: structuredClone(state), i })
  const toward = (t) => {
    t = clip(Math.floor(t), 0, source.tick)
    if (t === source.tick) return source
    if (state.tick > t) {
      const prev = cuts.findLast((x) => x.state.tick <= t)
      state = structuredClone(prev.state)
      i = prev.i
    }
    while (state.tick < t) {
      decide()
      if (!advanceField(state, m)) break
      if (state.tick % 60 === 0 && state.tick > cuts.at(-1).state.tick)
        cuts.push({ state: structuredClone(state), i })
    }
    return state
  }
  return toward
}
function wrapPage(el, label, title, body, canClose = true) {
  el.setAttribute('aria-label', title)
  el.innerHTML = `<div class="foInner">${canClose ? tool('close', '关闭', 'close') : ''}<div class="foCaption"><i class="stripes"></i>${label}</div><h2>${title}</h2>${body}</div>`
  if (!el.open) el.showModal()
  el.scrollTop = 0
  el.querySelector('button.primary')?.focus({ preventScroll: true })
}
export function fieldPlayer({ library, audio, prefs, store, leave, start, load, playDial }) {
  const root = $('fieldOps'),
    dlg = $('fieldDialog')
  let s,
    m,
    active = false,
    running = false,
    speed = 1,
    acc = 0,
    intel = true,
    guide = false,
    stopAt = null,
    selected = -1,
    sceneKey = '',
    over = false
  let checkpoints = [],
    rewinds = 0,
    revision = [],
    redo = [],
    page = '',
    lastPanel = '',
    replay = null,
    screen = null,
    tape = null,
    note = '',
    aim = null
  let zoom = 1,
    camera = { x: W / 2, y: H / 2 },
    drag = null,
    reference = null
  let spotlight = false,
    faceMode = false
  const ids = () => [root.querySelector('#foStage'), root.querySelector('#foLens')]
  root.innerHTML = `
 <header class="foTop">
  <button data-op="brief" class="foTitle"><i class="stripes"></i><span id="foNo"></span><b id="foName"></b></button>
  <div class="foSteps" id="foSteps"></div>
  <div class="foBar">
    ${tool('undo', '撤销预令 · Ctrl Z', 'reset')}${tool('back', '回溯决策 · R', 'rewind')}
    <button data-op="time" id="foTime" aria-label="推进到事件">00:00.0</button>
    <button data-op="speed" id="foSpeed">1×</button>
    ${tool('audio', '声音 · M', 'audio')}${tool('help', '操作指南', 'help')}${tool('menu', '行动菜单 · Esc', 'settings')}
  </div>
 </header>
 <div class="foBody">
  <section class="foScene">
   <div id="foStageFrame"><canvas id="foStage" tabindex="0" aria-label="行动现场，点按人物或地标，放大后可拖动"></canvas>
    <div class="foStatus"><span id="foStatus"></span><span id="foPlace"></span></div>
    <div class="foView">${tool('intel', '态势 · D', 'eye')}${tool('minus', '缩小', 'minus')}${tool('center', '全景', 'focus')}${tool('plus', '放大', 'plus')}${tool('capture', '保存现场照片', 'photo')}</div>
    <div class="foToast" id="foToast" hidden aria-live="polite"></div>
   </div>
   <div id="foTools" hidden></div>
   <footer class="foBottom">
    <div class="foCast"></div>
    <button id="foFeed" data-op="feed" aria-label="行动记录"></button>
    <div class="foShortcuts">
     ${action('advance', icon('clock', 16) + '<span>推进</span>', 'foAdv')}
     ${action('review', icon('photo', 16) + '<span>回看</span>', 'foRvw')}
     ${action('book', icon('layers', 16) + '<span>研判</span>', 'foBook')}
    </div>
   </footer>
  </section>
  <aside class="foRail">
   <div class="foScroll" id="foScroll">
    <div id="foKicker"></div>
    <h2 id="foPhase"></h2>
    <div id="foLead"></div>
    <button id="foLensBtn" data-op="lens" aria-label="放大近景"><canvas id="foLens" width="600" height="282"></canvas></button>
    <div id="foCustom"></div>
    <div id="foForm"></div>
    <div id="foCue" role="status"></div>
   </div>
   <div class="foExecute">
    ${action('plan', icon('eye', 16) + '<span>预演</span>', 'foPredict')}
    ${action('go', '', 'primary')}
   </div>
  </aside>
 </div>`
  const [canvas, lens] = ids()
  const ctl = (name) => root.querySelector('[data-op="' + name + '"]')
  function sound() {
    audio.update(false, !running || dlg.open)
    ctl('audio').innerHTML = icon(prefs.sound ? 'audio' : 'muted', 18)
  }
  function suspend() {
    running = false
    acc = 0
    if (active) {
      sound()
      hud(true)
    }
  }
  function say(t) {
    note = t
    $('foToast').textContent = t
    $('foToast').hidden = !t
  }
  function close() {
    replay = null
    dlg.close()
    page = ''
    dlg.innerHTML = ''
    if (active) {
      sound()
      hud(true)
    }
  }
  function show(kind, title, body, tag = '', canClose = true) {
    suspend()
    replay = null
    page = kind
    dlg.dataset.page = kind
    dlg.dataset.mode = m?.key || ''
    wrapPage(dlg, tag || 'MISSION ' + no(m.number) + '　/　' + fileName(s), title, body, canClose)
  }
  function introduction() {
    const traits = m.traits?.(s) || []
    show(
      'intro',
      m.name,
      `<div class="foIntroArt ${m.key}"><span>${m.area}　/　${m.time}</span></div>
   <div class="foIntroGrid"><div><p>${m.leadIn?.(s) || m.intro}</p>${mirrorQuote(...(m.quote?.(s) || m.voice))}</div>
   <div class="foObjectives"><b>本关任务</b><p>${m.brief}</p>${hintList(traits)}</div></div>
   <div class="foHint">${icon('pause', 14)} 关键判断自动暂停，所有命令都能从容安排。</div>
   <div class="foActions">${action('home', '主菜单')}${action('help', '行动手册')}${action('deploy', '进入现场　→', 'primary')}</div>`,
      '',
      false,
    )
  }
  function snapshot() {
    return {
      s,
      checkpoint: checkpoints.at(-1) || s,
      rewinds,
      guide,
      selected,
      stopAt,
      intel,
      speed,
      zoom,
      camera,
      reference,
    }
  }
  function save(auto = true) {
    if (!active || s.end) return
    const v = snapshot()
    store.write('resume', v)
    if (!auto) {
      const ok = store.write('manual', v)
      say(ok ? '手动存档已保存' : '已在本页暂存')
    }
  }
  function activate(source, item) {
    close()
    active = true
    root.hidden = false
    $('game').inert = true
    s = structuredClone(source)
    m = episode(s)
    aim = -1
    $('foScroll').scrollTop = 0
    audio.scene(s.mode)
    Object.assign(root.dataset, { mode: s.mode })
    const dock = $('foTools')
    dock.hidden = !m.dock
    const target = m.dock ? dock : $('foStageFrame')
    for (const node of root.querySelectorAll('.foStatus,.foView')) target.append(node)
    running = over = false
    stopAt = item?.stopAt ?? null
    revision = []
    redo = []
    acc = 0
    selected = item?.selected ?? -1
    reference = item?.reference || null
    guide = item?.guide ?? false
    speed = item?.speed || 1
    intel = item?.intel ?? prefs.cones
    zoom = item?.zoom || 1
    camera = item?.camera || { x: W / 2, y: H / 2 }
    checkpoints = item?.checkpoint ? [structuredClone(item.checkpoint)] : []
    rewinds = item?.rewinds || 0
    spotlight = false
    faceMode = false
    $('foNo').textContent = 'MISSION ' + no(m.number)
    root.querySelector('.foCast').innerHTML = castButtons(m, s)
    $('foName').textContent = m.name
    $('foPlace').textContent = m.area + '  /  ' + fileName(s)
    say(item ? '已恢复 · 暂停中' : '')
    hud(true)
    render(true)
    sound()
    if (!item) {
      store.write('auto', snapshot())
      save()
      introduction()
    }
  }
  function dismiss(shouldSave = true) {
    if (shouldSave) save()
    active = false
    running = false
    root.hidden = true
    close()
    audio.tram.pause()
  }
  function remember() {
    revision.push(structuredClone(s.ops.plan))
    if (revision.length > 40) revision.shift()
    redo = []
  }
  function undo(forward = false) {
    suspend()
    const a = forward ? redo : revision,
      b = forward ? revision : redo
    if (!a.length) return say(forward ? '还没有可重做的预令' : '当前没有可撤销的预令')
    b.push(structuredClone(s.ops.plan))
    s.ops.plan = a.pop()
    if (s.ops.live && s.ops.phase === 0 && s.ops.badgeAt == null && m.key === 'oriole') {
      const key = s.ops.plan.badge
      if (key !== 'none' && crossing(s, kiosk[key]) < s.tick) s.ops.plan.badge = 'none'
    }
    if (s.ops.live && s.ops.choices.length) Object.assign(s.ops.choices.at(-1).plan, s.ops.plan)
    say('')
    hud(true)
    render(true)
  }
  function choose(key, value) {
    suspend()
    const o = s.ops
    if (o.live && !(key === 'badge' && m.key === 'oriole' && !o.phase && o.badgeAt == null))
      return say('本段正在执行。可回溯到刚才的决策。')
    remember()
    if (o.live && key === 'badge') {
      if (!prepareBadge(s, value)) return revision.pop()
    } else if (!selectOrder(s, m, key, value)) {
      revision.pop()
      return
    }
    say('')
    audio.cue('move')
    hud(true)
    render(true)
    save()
  }
  function play() {
    if (s.end) return
    if (running) {
      suspend()
      save()
      return
    }
    if (!s.ops.live) {
      const before = structuredClone(s)
      if (!beginField(s, m)) {
        stopAt = null
        if (s.ops.hint && s.errors > before.errors) {
          audio.cue('alarm')
          say(s.ops.hint)
          revision = []
          redo = []
          hud(true)
          save()
          render(true)
        } else say(getBoard(s).block || '请先完成各项选择')
        return
      }
      checkpoints.push(before)
      if (checkpoints.length > 14) checkpoints.shift()
      revision = []
      redo = []
    }
    say('')
    audio.start()
    running = true
    acc = 0
    sound()
    hud(true)
    audio.cue('stage')
    save()
  }
  function rewind() {
    if (!checkpoints.length) return say('还没有更早的决策')
    const old = s
    s = checkpoints.pop()
    // A resumed save usually only needs one full checkpoint. Reconstruct
    // older ones from the committed choices on demand.
    if (!checkpoints.length && s.ops.choices.length) {
      const recover = expose(s)
      for (const step of s.ops.choices.slice(-12)) {
        const v = structuredClone(recover(step.t))
        v.ops.plan = structuredClone(step.plan)
        if (!v.ops.live) checkpoints.push(v)
      }
    }
    s.errors = Math.max(old.errors, s.errors)
    rewinds++
    revision = []
    redo = []
    running = false
    stopAt = null
    audio.cue('back')
    resetCamera()
    say('已回溯 · 可修改预令')
    hud(true)
    render(true)
    save()
  }

  function preview() {
    const demo = structuredClone(s)
    const b = getBoard(demo),
      o = demo.ops
    const compare = reference?.phase === o.phase && reference?.tick === s.tick
    if (o.phase >= m.stages.length - 1 && !m.forecast) return journal()
    if (!o.live && !beginField(demo, m)) return say(b.block || demo.ops.hint || '先选好这一段的预令')
    // The rehearsal shows movements and visibility, not intentions or
    // evidence yet to be obtained. End before the next decision.
    const info =
      m.forecast?.(s) ||
      b.rows.map((r) => [r.label, r.items.find((i) => i.value === s.ops.plan[r.key])?.why || '已安排'])
    const marks =
      m.key === 'oriole' && o.phase === 0 ? markersFor(s).filter((x) => x[2] || x[0] === o.cover) : []
    const strip = (v) =>
      b.rows
        .map((r) => r.label + ' · ' + (r.items.find((i) => i.value === v[r.key])?.text || '—'))
        .join('　/　')
    show(
      'preview',
      '预演 · ' + b.title,
      `<canvas id="foDemo" width="1100" height="688"></canvas><div class="foTimeLine">${marks.map(([t, title, key]) => `<span class="${key && key === o.plan.badge ? 'lit' : ''}">${title}<b>${clock(t)}</b></span>`).join('')}</div>
  <div class="foFacts">${hintList(info)}</div>${compare ? `<p>方案 A　${strip(reference.plan)}</p><p>当前　${strip(s.ops.plan)}</p>` : ''}
  <div class="foActions">${compare ? action('recall', '换回 A') : ''}${action('mark', '记作方案 A')}${action('close', '返回部署', 'primary')}</div>`,
    )
    replay = {
      demo,
      acc: 0,
      loop: true,
      time: 0,
      limit: m.previewLimit?.(s) ?? (m.key === 'oriole' && o.phase === 0 ? o.cover + 1 : Infinity),
    }
    drawDemo()
  }
  function drawDemo() {
    const target = $('foDemo'),
      c = target.getContext('2d')
    c.save()
    c.scale(target.width / W, target.height / H)
    paint(c, library.images, replay.demo, {
      label: 1.19,
      preview: true,
      intel: true,
      clean: false,
      rain: false,
      selected: -1,
    })
    chipTime(c, replay.demo.tick, '预演')
    c.restore()
  }
  function chipTime(c, t, label) {
    box(c, 22, 22, 215, 44, '#061828e3', 4)
    words(c, 129, 42, label + '    ' + clock(t), mint, 20)
  }
  function rewindFilm(source = s, back = 'close', seek) {
    tape = source
    const m = episode(tape),
      log = tape.ops.history,
      hasTwin = twin(m)
    const marker = seek ?? (tape.mode === 'oriole' ? Math.min(tape.tick, tape.ops.cover) : tape.tick)
    const twinView = hasTwin ? '<canvas id="foFaces" width="620" height="290"></canvas>' : ''
    show(
      'review',
      m.name + ' · 现场回看',
      `<div class="foPlayback"><div>
  <canvas id="foMovie" width="1056" height="660"></canvas>
  <div class="foTransport">${tool('filmPrev', '上一个事件', 'rewind')}${tool('filmPlay', '播放或暂停', 'play')}<input type="range" id="foSeeker" min="0" max="${tape.tick}" value="${marker}" step="1" aria-label="回看进度"><output id="foMoment"></output>${tool('filmNext', '下一个事件', 'play')}</div>
  ${m.playback?.(tape) || ''}<div id="foTranscript"></div></div>
  <div class="foPlaybackAside">${twinView}<div id="foJournal">${log.map(logItem).join('') || '<p>行动后会留下记录。</p>'}</div></div></div>
  <div class="foActions">${action('filmRate', '0.5×')}${action('filmStart', '从头回看')}${action(back, back === 'report' ? '回到结案' : back === 'archive' ? '情报档案' : '回到现场', 'primary')}</div>`,
      'FIELD RECORD　/　' + fileName(tape),
      false,
    )
    replay = { at: expose(tape), t: marker, acc: 0, rate: 0.5, playing: false, back }
    $('foSeeker').oninput = () => showFrame(+$('foSeeker').value, true)
    showFrame(marker, true)
  }
  function showFrame(t, pause = false) {
    if (!replay?.at) return
    if (pause) replay.playing = false
    replay.t = t = clip(Math.floor(t), 0, tape.tick)
    if (t >= tape.tick) replay.playing = false
    const shown = replay.at(t)
    const target = $('foMovie'),
      c = target.getContext('2d')
    c.save()
    c.scale(target.width / W, target.height / H)
    paint(c, library.images, shown, { label: 1.24, intel: true, rain: prefs.rain, selected: -1 })
    c.restore()
    const faces = $('foFaces')
    if (faces)
      twin(episode(tape))(faces.getContext('2d'), library.images, shown, faces.width, faces.height)
    const strip = dlg.querySelector('.sightStrip')
    if (strip)
      for (const dot of strip.querySelectorAll('.sightNow')) {
        dot.hidden = t < +strip.dataset.in || t > +strip.dataset.out
        dot.style.left =
          100 * clip((t - strip.dataset.in) / (strip.dataset.out - strip.dataset.in + 1)) + '%'
      }
    $('foMoment').textContent = clock(t)
    $('foSeeker').value = t
    dlg.querySelector('[data-op=filmPlay]').innerHTML = icon(replay.playing ? 'pause' : 'play', 17)
    const index = tape.ops.history.findLastIndex((e) => e.t <= t)
    if (replay.index !== index) {
      replay.index = index
      const r = tape.ops.history[index],
        journal = $('foJournal')
      $('foTranscript').innerHTML = r ? `<b>${r.who}　·　${r.text}</b><p>${r.detail}</p>` : '等待行动'
      journal.querySelector('.current')?.classList.remove('current')
      const row = journal.children[index]
      if (row) {
        row.classList.add('current')
        journal.scrollTop = Math.max(0, row.offsetTop - journal.offsetTop - journal.clientHeight * 0.35)
      }
    }
  }
  function journal() {
    const o = s.ops,
      history = o.history
    show(
      'book',
      '研判台',
      `<div class="foFacts">${hintList(m.traits?.(s) || [])}${evidence(s)}</div>
  <p>${m.brief}</p><div class="foLog">${history.length ? history.map(logItem).join('') : '执行预令后，在这里核对现场记录。'}</div>
  <div class="foActions">${action('review', '现场回看', '', !s.tick)}${action('close', '回到现场', 'primary')}</div>`,
    )
  }
  function advance() {
    const items = m.markers?.(s) || (m.key === 'oriole' ? markersFor(s) : [])
    const note = s.ops.live ? '在此处停下，保留剩余指令。' : '将按当前预令执行，在选择的时刻停下。'
    show(
      'advance',
      '推进到事件',
      `<p>${note} 关键决策始终自动暂停。</p>${items.map(([t, label]) => action('stop-' + t, `<time>${clock(t)}</time>${label}<span>→</span>`, 'foStop')).join('')}
  <div class="foActions">${action('close', '返回')}${action('nextStop', '下一次决策　→', 'primary')}</div>`,
    )
  }
  function menu() {
    const manual = store.read('manual')
    show(
      'menu',
      '行动菜单',
      `<p>${m.name}　/　${phaseTitle(m, s)}　·　${clock(s.tick)}</p>
  <div class="foPrefs"><label>配乐<input type="range" min=0 max=1 step=.01 value="${prefs.music}" data-fo-pref="music"></label><label>环境与动作<input type="range" min=0 max=1 step=.01 value="${prefs.effect}" data-fo-pref="effect"></label></div>
  <div class="foMenu">${action('toggleSound', prefs.sound ? '关闭声音' : '打开声音')}${action('undoPlan', '撤销预令', '', !revision.length)}${action('save', '保存进度　S')}${action('load', '读档' + (manual?.s ? ' · ' + (episode(manual.s)?.name || '前四关') : ''), '', !manual?.s)}${action('reset', '本关重开')}${action('switch', s.hard ? '切到标准' : '挑战专家')}${action('help', '行动手册')}${action('home', '主菜单')}</div><div class="foActions">${action('close', '返回游戏', 'primary')}</div>`,
    )
  }
  function finish() {
    running = false
    over = true
    const r = m.report(s, rewinds)
    const key = s.mode + (s.hard ? 'X' : '')
    const records = store.read('records') || {}
    const old = records[key] || {}
    const entry = record(s, old, r, stamp(s.tick))
    numberReport(records, entry)
    records[key] = entry
    store.write('records', records)
    store.write('resume', null)
    store.write('auto', null)
    lastPanel = { entry, r, old }
    audio.cue('won')
    sound()
    endCard()
  }
  let reading = null
  function leaf(tape, n = 0, taps = 0, archive = false) {
    const entry = afterword(tape, n, taps, archive)
    reading = { tape, n, taps, archive }
    show('leaf', entry.title, entry.content, entry.tag, false)
  }
  function endCard() {
    const { entry, r, old } = lastPanel
    const summary = entry.logs[0]
    show(
      'report',
      m.name + ' · 行动完成',
      `<div class="foSummary">
   <section><div class="foScore"><strong>${r.rank}</strong>${r.total} / 1000<small>最高 ${entry.best}</small></div>
    <p>${entry.story.replaceAll('\n', '<br>')}</p><div class="foStats">${summary.route}　·　${routeResult(old, entry)}　·　${progress(s.mode, entry)}</div></section>
   <section><div class="foAwards">${r.achievements.map(([name, ok, why]) => `<div class="${ok ? 'got' : ''}">${icon(ok ? 'check' : 'diamond', 17)} <b>${name}</b><span>${why}</span></div>`).join('')}</div>
   <p>用时 ${clock(s.tick)}　回溯 ${rewinds}　复核 ${s.errors}</p></section>
   </div>
   <p class="foHook">${m.epilogue}</p>
   <div class="foActions">${action('home', '主菜单')}${action('again', '再玩一次')}${action('againHard', s.hard ? '标准' : '专家')}${action('review', '回看物证')}${action('next', m.next ? '下一关 · ' + m.next.name + ' →' : m.key === 'hearing' ? '尾声 · 天亮以后 →' : '潮汐棋局 →', 'primary')}</div>`,
      'MISSION COMPLETE　/　' + fileName(s),
      false,
    )
  }
  function help() {
    const back = page === 'intro' ? 'brief' : 'close'
    show(
      'help',
      m.name + ' · 行动手册',
      `<div class="foFacts">${hintList(m.help)}</div>
  <p>在暂停中选择指令，点「执行」或按空格。关键判断自动停下，暂停多久都不计时。可预演、回看、存档和回溯。</p>
  <div class="foKeymap">1–3 跟拍　D 态势　P 预演　N 推进　F 回看　S 存档　R 回溯　Esc 菜单</div>
  <div class="foActions">${action(back, back === 'brief' ? '任务简报' : '回到现场', 'primary')}</div>`,
    )
  }

  function hud(force = false) {
    if (!s || !active) return
    $('foTime').dataset.tick = s.tick
    const o = s.ops,
      p = o.plan,
      b = getBoard(s),
      phase = o.phase
    const live = o.live
    root.dataset.phase = phase
    root.dataset.running = running ? '1' : '0'
    $('foTime').textContent = clock(s.tick)
    const showTwin = !!twin(m) && (m.showClose?.(s) ?? phase < 2)
    const status = running ? '行动中' : live ? '战术暂停' : '等待部署'
    $('foStatus').textContent = status + (stopAt ? ' · 至 ' + clock(stopAt) : '')
    $('foSpeed').textContent = speed + '×'
    $('foFeed').innerHTML = reviewAt(s, m)
    if (showTwin && spotlight) root.classList.add('spot')
    else root.classList.remove('spot')
    if (!force) return
    $('foSteps').innerHTML = m.stages
      .map(
        (name, i) =>
          `<span class="${phase === i ? 'on' : i < phase ? 'past' : ''}"><i>${i < phase ? '✓' : no(i + 1)}</i><b>${name}</b></span>`,
      )
      .join('')
    $('foKicker').textContent =
      no(phase + 1) + '  /  ' + no(m.stages.length) + (s.hard ? '   ·   专家' : '   ·   ' + m.area)
    $('foPhase').textContent = b.title
    $('foLead').textContent = b.lead || ''
    $('foLensBtn').hidden = !showTwin
    if (showTwin) drawTwin()
    const evidenceLast = b.showEvidence ?? phase === m.stages.length - 1
    $('foCustom').innerHTML =
      (m.panel?.(s, b) || '') + (evidenceLast ? '<div class="foDocs">' + evidence(s) + '</div>' : '')
    $('foForm').innerHTML = `<div class="foTask">${b.task || ''}</div>${b.rows
      .map((r, j) => {
        const choice = r.items.find((f) => f.value === p[r.key])
        const canArm =
          live && !running && r.key === 'badge' && m.key === 'oriole' && phase === 0 && !o.badgeAt
        const locked = r.locked || (live && !canArm)
        return `<div class="foRow" data-row="${r.key}"><div class="foLabel" style="--team:${castFor(m, s)[r.agent]?.color || '#b3cdd6'}">${r.label}${choice?.why ? '<span>' + choice.why + '</span>' : ''}</div>
   <div class="foOpts ${r.compact ? 'compact' : ''}">${r.items
     .map(({ value, text, why, disabled }, i) => {
       const late = canArm && value !== 'none' && crossing(s, kiosk[value]) < s.tick
       return `<button type="button" data-option="${j}-${i}" aria-pressed="${value === p[r.key]}" title="${why || text}" ${disabled || locked || late ? 'disabled' : ''}>${text}</button>`
     })
     .join('')}</div></div>`
      })
      .join('')}`
    $('foCue').textContent = b.block || b.cue || ''
    ctl('go').innerHTML =
      icon(running ? 'pause' : 'play', 16) +
      (running ? '战术暂停' : live ? '继续执行' : b.action || '执行')
    ctl('go').disabled = !!(
      !live &&
      (b.block ||
        b.rows.some((r) => !r.locked && !r.items.some((x) => x.value === p[r.key] && !x.disabled)))
    )
    ctl('plan').disabled = !!running
    ctl('plan').innerHTML =
      icon('eye', 16) + (phase === m.stages.length - 1 && !m.forecast ? '研判' : '预演')
    ctl('intel').classList.toggle('on', intel)
    ctl('undo').disabled = !revision.length || running
    ctl('back').disabled = !checkpoints.length
    for (let i = 0; i < 3; i++) ctl('agent' + i).classList.toggle('on', selected === i)
    if (aim !== phase) {
      $('foScroll').scrollTop = 0
      aim = phase
    }
  }
  function drawTwin() {
    const c = lens.getContext('2d')
    twin(m)(c, library.images, s, lens.width, lens.height)
  }
  function resetCamera() {
    selected = -1
    zoom = 1
    camera = { x: W * 0.5, y: H * 0.5 }
  }
  function frameAt(p, level = 1.9) {
    zoom = level
    camera = { x: p.x, y: p.y }
    render(true)
  }
  function render(force = false) {
    if (!active || root.hidden) return
    if (selected >= 0 && zoom > 1) {
      const head = m.follow?.(s, selected) || s.team[selected]
      camera = { x: head.x, y: head.y - 38 }
    }
    const key = [
      s.tick,
      canvas.clientWidth,
      canvas.clientHeight,
      zoom,
      camera.x,
      camera.y,
      selected,
      intel,
    ].join('/')
    if (!force && sceneKey === key) return
    sceneKey = key
    const dpr = clip(devicePixelRatio, 1, 2)
    const w = Math.min(3200, Math.max(1, Math.round(canvas.clientWidth * dpr)))
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
    const k = Math.min(w / W, h / H) * zoom
    const cx = w > k * W ? W * 0.5 : clip(camera.x, w / (2 * k), W - w / (2 * k))
    const cy = h > k * H ? H * 0.5 : clip(camera.y, h / (2 * k), H - h / (2 * k))
    camera = pointFor(cx, cy)
    screen = { w, h, k, x: w / 2 - cx * k, y: h / 2 - cy * k }
    const c = newLens(canvas, w, w / h)
    c.save()
    c.setTransform(k, 0, 0, k, screen.x, screen.y)
    c.fillStyle = '#081b25'
    c.fillRect(-W, -H, 3 * W, 3 * H)
    c.beginPath()
    c.rect(0, 0, W, H)
    c.clip()
    const label = clip((1.06 * dpr) / k, 0.94, 1.69)
    paint(c, library.images, s, { intel, selected, clean: false, label, rain: prefs.rain })
    c.restore()
    if (!programHidden()) drawTwin()
  }
  function programHidden() {
    return !twin(m) || $('foLensBtn').hidden
  }
  function pointFor(x, y) {
    return { x, y }
  }
  function coords(e) {
    const r = canvas.getBoundingClientRect()
    return pointFor(
      (((e.clientX - r.left) * screen.w) / r.width - screen.x) / screen.k,
      (((e.clientY - r.top) * screen.h) / r.height - screen.y) / screen.k,
    )
  }
  function tapMap(pt) {
    const o = s.ops
    if (m.tap?.(s, pt, { choose, say, frameAt, review: () => rewindFilm(s) })) return
    if (m.key === 'oriole') {
      const hit = Object.entries(destinations).find(
        ([k, a]) => Math.abs(pt.x - a.x) < 105 && Math.abs(pt.y - a.y) < 162,
      )
      if (o.phase === 2 && hit)
        return choose(['clock', 'press'].includes(hit[0]) ? 'paper' : 'tail', hit[0])
      if (!o.phase && pt.y >= 198 && pt.y <= 540 && pt.x > 195 && pt.x < 520) {
        const near = Object.entries(kiosk).sort(
          (a, b) => Math.abs(a[1] - pt.x) - Math.abs(b[1] - pt.x),
        )[0]
        return choose('badge', near[0])
      }
      const a = [o.g, o.w].find((a) => dist(pt, { x: a.x, y: a.y - 40 }) < 86)
      if (a) {
        spotlight = !spotlight
        return hud(true)
      }
    }
    const actor = s.team.find((a) => dist(pt, { x: a.x, y: a.y - 40 }) < 73)
    if (actor) return cmd('agent' + actor.id)
    if (zoom > 1) cmd('center')
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !screen) return
    drag = { x: e.clientX, y: e.clientY, camera: { ...camera }, move: false }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.abs(dx) + Math.abs(dy) > 7) drag.move = true
    if (zoom > 1 && drag.move) {
      selected = -1
      const scale = screen.w / canvas.clientWidth / screen.k
      frameAt({ x: drag.camera.x - dx * scale, y: drag.camera.y - dy * scale }, zoom)
    }
  }
  canvas.onpointerup = (e) => {
    if (drag && !drag.move) tapMap(coords(e))
    drag = null
  }
  canvas.onpointercancel = () => (drag = null)
  canvas.onwheel = (e) => {
    e.preventDefault()
    selected = -1
    const pt = coords(e),
      a = zoom
    zoom = clip(zoom * Math.exp(-0.001 * e.deltaY), 1, 3.6)
    frameAt({ x: pt.x - ((pt.x - camera.x) * a) / zoom, y: pt.y - ((pt.y - camera.y) * a) / zoom }, zoom)
    hud(true)
  }
  function capture() {
    const out = document.createElement('canvas')
    out.width = 2 * W
    out.height = 2 * H
    const c = out.getContext('2d')
    c.scale(2, 2)
    paint(c, library.images, s, { intel: false, clean: true, selected: -1, rain: prefs.rain, label: 1 })
    out.toBlob((blob) => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = m.name + '-' + s.tick + '.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    })
  }
  function cmd(k) {
    if (k === 'next' && m.key === 'hearing' && s?.end) return leaf(s)
    if (k.startsWith('leaf-') && reading)
      return leaf(reading.tape, Number(k.slice(5)), 0, reading.archive)
    if (k === 'clap' && reading && reading.taps < 2) {
      audio.clap(reading.taps)
      return leaf(reading.tape, reading.n, reading.taps + 1, reading.archive)
    }
    if (k === 'close' || k === 'deploy' || k === 'archive') return close()
    if (k === 'filmPlay') {
      replay.playing = !replay.playing
      return showFrame(replay.t >= tape.tick ? 0 : replay.t)
    }
    if (k === 'filmStart') {
      replay.playing = true
      return showFrame(0)
    }
    if (k === 'filmRate') {
      replay.rate = replay.rate === 0.5 ? 1 : replay.rate === 1 ? 2 : 0.5
      dlg.querySelector('[data-op=filmRate]').textContent = replay.rate + '×'
      return
    }
    if (k === 'filmPrev' || k === 'filmNext') {
      const list = tape.ops.history.map((x) => x.t)
      return showFrame(
        k === 'filmNext'
          ? (list.find((t) => t > replay.t) ?? tape.tick)
          : (list.findLast((t) => t < replay.t) ?? 0),
        true,
      )
    }
    if (k === 'home') {
      dismiss()
      leave()
      return
    }
    if (k === 'brief') return introduction()
    if (k === 'menu') return menu()
    if (k === 'toggleSound') {
      cmd('audio')
      return menu()
    }
    if (k === 'undoPlan') {
      close()
      return undo()
    }
    if (k === 'report') return endCard()
    if (k === 'review' || k === 'feed') return rewindFilm(s, over ? 'report' : 'close')
    if (k === 'book') return journal()
    if (k === 'help') return help()
    if (k === 'reset' || k === 'switch')
      return show(
        'confirm',
        '重新开始这一关？',
        `<p>未保存的进度将被替换，已完成的行动档案会保留。</p><div class="foActions">${action('menu', '返回')}${action(k === 'reset' ? 'again' : 'againHard', '确认开始', 'primary')}</div>`,
      )
    if (k === 'again' || k === 'againHard' || k === 'next') {
      if (k === 'next' && !m.next) {
        dismiss(false)
        playDial()
        return
      }
      const mode = k === 'next' ? m.next.key : m.key
      start(mode, k === 'againHard' ? !s.hard : s.hard)
      return
    }
    if (k === 'save') {
      suspend()
      close()
      save(false)
      return
    }
    if (k === 'load') return load('manual')
    if (k === 'advance' || k === 'time') return advance()
    if (k === 'nextStop' || k.startsWith('stop-')) {
      close()
      stopAt = k === 'nextStop' ? null : Number(k.slice(5))
      play()
      return
    }
    if (k === 'mark') {
      reference = { phase: s.ops.phase, tick: s.tick, plan: structuredClone(s.ops.plan) }
      close()
      return say('已保存方案 A，改动预令后可对照')
    }
    if (k === 'recall') {
      remember()
      ;[s.ops.plan, reference.plan] = [reference.plan, s.ops.plan]
      close()
      render(true)
      return
    }
    if (k === 'plan') return preview()
    if (k === 'capture') return capture()
    if (k === 'go') return play()
    if (k === 'undo') return undo()
    if (k === 'back') return rewind()
    if (k === 'audio') {
      prefs.sound = !prefs.sound
      store.write('prefs', prefs)
      sound()
      if (prefs.sound) audio.start()
    } else if (k === 'speed') speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1
    else if (k === 'intel') intel = !intel
    else if (k === 'lens') spotlight = !spotlight
    else if (k === 'center') resetCamera()
    else if (k === 'plus') zoom = clip(zoom + 0.5, 1, 3.6)
    else if (k === 'minus') {
      zoom = clip(zoom - 0.5, 1, 3.6)
      if (zoom === 1) resetCamera()
    } else if (k.startsWith('agent')) {
      const i = Number(k.slice(-1))
      if (selected === i) resetCamera()
      else {
        selected = i
        zoom = 2
      }
    }
    hud(true)
    render(true)
  }
  function click(e) {
    const el = e.target.closest('button')
    if (!el || el.disabled) return
    if (el.dataset.op) {
      if (el.dataset.op !== 'clap') audio.cue()
      return cmd(el.dataset.op)
    }
    if (el.dataset.seek != null) {
      if (!replay?.at) return rewindFilm(s, 'close', +el.dataset.seek)
      return showFrame(+el.dataset.seek, true)
    }
    if (el.dataset.option) {
      const [i, j] = el.dataset.option.split('-').map(Number)
      const row = getBoard(s).rows[i]
      choose(row.key, row.items[j].value)
    }
  }
  root.onclick = click
  dlg.onclick = click
  dlg.oninput = (e) => {
    const k = e.target.dataset.foPref
    if (k) {
      prefs[k] = +e.target.value
      prefs.sound = true
      store.write('prefs', prefs)
      sound()
      audio.start()
    }
  }
  dlg.oncancel = (e) => {
    e.preventDefault()
    if (page === 'leaf') return cmd(reading.archive ? 'archive' : 'report')
    cmd(page === 'report' ? 'home' : replay?.back || 'close')
  }
  function keys(e) {
    if (e.repeat || e.altKey) return
    if (dlg.open) {
      if (page === 'review' && e.code === 'Space' && !e.target.matches('button,input')) {
        e.preventDefault()
        cmd('filmPlay')
      }
      return
    }
    if (!active) return
    if (e.ctrlKey || e.metaKey) {
      if (['KeyZ', 'KeyY'].includes(e.code)) {
        e.preventDefault()
        undo(e.shiftKey || e.code === 'KeyY')
      }
      return
    }
    const k = {
      Space: 'go',
      KeyR: 'back',
      KeyD: 'intel',
      KeyN: 'advance',
      KeyP: 'plan',
      KeyF: 'review',
      KeyM: 'audio',
      KeyS: 'save',
      KeyT: 'book',
      Escape: 'menu',
      Digit1: 'agent0',
      Digit2: 'agent1',
      Digit3: 'agent2',
      Equal: 'plus',
      Minus: 'minus',
      Digit0: 'center',
    }[e.code]
    if (k) {
      e.preventDefault()
      cmd(k)
    }
  }
  function frame(dt) {
    if (document.hidden) return
    if (dlg.open) {
      if (replay?.playing) {
        replay.acc += dt * 30 * replay.rate
        if (replay.acc >= 1) {
          showFrame(replay.t + Math.floor(replay.acc))
          replay.acc %= 1
        }
      }
      if (replay?.demo) {
        replay.acc += dt * 30
        while (replay.acc >= 1) {
          if (replay.demo.ops.live && replay.demo.tick < replay.limit) advanceField(replay.demo, m)
          else if (++replay.time > 20) {
            replay.demo = structuredClone(s)
            if (!replay.demo.ops.live) beginField(replay.demo, m)
            replay.time = 0
          }
          replay.acc--
        }
        drawDemo()
      }
      return
    }
    if (!active) return
    if (running) {
      const started = s.tick
      acc += dt * 30 * speed
      while (running && acc >= 1) {
        acc--
        advanceField(s, m)
        audio.field(s, speed)
        if (s.end) {
          render(true)
          hud(true)
          finish()
        } else if (!s.ops.live || (stopAt && s.tick >= stopAt)) {
          const at = stopAt
          stopAt = null
          revision = []
          redo = []
          if (!s.ops.live) resetCamera()
          suspend()
          save()
          if (at && s.ops.live)
            say(
              !s.ops.phase && m.key === 'oriole' && !s.ops.badgeAt
                ? '地标已到 · 可在暂停中改令'
                : '已停在指定事件，预令保留',
            )
          audio.cue('stage')
        }
      }
      if (s.tick !== started && running) hud(false)
    }
    render(false)
  }
  return {
    activate,
    dismiss,
    keys,
    frame,
    sound,
    save,
    hidden() {
      if (active) {
        suspend()
        save()
      }
    },
    archive(clip, ending = false) {
      m = episode(clip)
      if (ending && m.key === 'hearing') return leaf(clip, 0, 0, true)
      rewindFilm(clip, 'archive')
    },
    get active() {
      return active
    },
    get open() {
      return active || dlg.open
    },
  }
}
