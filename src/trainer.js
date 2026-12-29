import { icon } from './icons.js'
import { operatives } from './level.js'
import { animateTurn, instrument, showBoard } from './instrument.js'
import {
  drills,
  codedBoard,
  dailyCode,
  fromSpec,
  initialDial,
  replay,
  solve,
  beam,
  finished,
  change,
  rating,
  options,
  sailor,
  destination,
  incident,
  bearings,
  stepCode,
  axis,
} from './rotation.js'

const $ = (id) => document.getElementById(id)
const two = (n) => String(n).padStart(2, '0')
const label = (i) => operatives[i].name
const stars = (n) =>
  '<span class="dialStars">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>'
const keypad = ['逆时针', '顺时针', '过桥']
function describe(s, m) {
  const id = sailor(m),
    p = destination(s, m)
  const buddy = s.pos.indexOf(p)
  return (
    label(id) +
    ' · ' +
    (buddy < 0 ? keypad[m % 3] + '到' + bearings[p] + '岸' : '与' + label(buddy) + '过桥换位')
  )
}
function moveKeys() {
  return [0, 2, 1]
    .map(
      (i) =>
        `<button data-dir="${i}" id="dir${i}"><span>${['↶', '↷', '⇄'][i]}</span><b>${keypad[i]}</b></button>`,
    )
    .join('')
}
const portraits = () =>
  operatives
    .map(
      (op, i) =>
        `<button class="drillProfile" data-piece="${i}" id="drillProfile${i}" style="--p:${op.color};--pos:${i * 50}%"><i></i><span>${i + 1}　${op.name}<small></small></span></button>`,
    )
    .join('')

function layout() {
  return `<header>
   <button data-dial="leave" aria-label="返回主菜单">‹ <span>主菜单</span></button>
   <div class="instrumentTitle"><i class="stripes"></i>潮汐棋局</div>
   <nav><button data-dial="music" aria-label="切换声音"></button><button data-dial="help">${icon('help', 17)}<span>规则</span></button><button data-dial="library" id="dialLibrary">${icon('layers', 17)}选题</button></nav>
 </header>
 <div class="trainingFloor">
   <div class="tabletop">${instrument()}</div>
   <div class="orderBook">
     <div class="chapterLine"><span id="serial"></span><span id="medals"></span></div>
     <div class="dialTitle"><h2 id="chartName"></h2><button data-dial="today" id="drillToday">今日海图</button></div>
     <div id="stats"></div>
     <div class="drillPlay">
      <div class="drillRoster">${portraits()}</div>
      <p id="radioLine" role="status"></p>
      <div class="directions">${moveKeys()}</div>
      <div class="stepTools">
       <button id="dialUndo" data-dial="undo">${icon('rewind', 16)}撤一步</button>
       <button data-dial="suggest" id="dialSuggestion">${icon('eye', 17)}提示</button>
       <button data-dial="retry">${icon('back', 16)}重置</button>
      </div>
     </div>
     <section id="drillComplete" hidden></section>
     <div id="drillReplay" hidden><p></p><button data-dial="stopReplay">结束回放</button></div>
     <div class="drillRules"><i></i>每走一步，转桥转过 90°<br><span id="lightRule"></span></div>
   </div>
 </div>
 <dialog id="charts"></dialog>`
}
export function trainer({ audio, prefs, store, leave }) {
  const root = $('training')
  root.innerHTML = layout()
  const charts = $('charts')
  const stored = store.read('dials')
  const data = { current: stored?.current, history: {}, records: {} }
  // Reconstruct scores from legal moves before displaying a saved notebook.
  for (const [entry, item] of Object.entries(stored?.history || {})) {
    if (
      !/^(?:d(?:[0-9]|1[01])|n\d{6})$/.test(entry) ||
      !Array.isArray(item?.trail) ||
      !item.trail.every(Number.isInteger)
    )
      continue
    data.history[entry] = {
      trail: item.trail,
      selected: [0, 1, 2].includes(item.selected) ? item.selected : 0,
    }
  }
  for (const [entry, item] of Object.entries(stored?.records || {})) {
    if (!/^(?:d(?:[0-9]|1[01])|n\d{6})$/.test(entry) || !Array.isArray(item?.moves)) continue
    const chart =
      entry[0] === 'n' ? codedBoard(entry.slice(1)) : fromSpec(drills[Number(entry.slice(1))])
    const last = replay(chart, item.moves)?.at(-1)
    if (last && finished(chart, last))
      data.records[entry] = { moves: item.moves, stars: rating(chart, last) }
  }
  let board,
    s,
    index = 0,
    slot,
    trail = [],
    selected = 0,
    suggestion = null,
    cancel = null,
    playing = false,
    run = 0
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cue = (type = 'tap') => audio.cue(type)
  function save() {
    data.current = index
    data.history[slot] = { trail, selected }
    // A small notebook, even after playing many numbered boards.
    for (const key of ['history', 'records']) {
      const book = data[key]
      const numeric = Object.keys(book).filter((k) => k.startsWith('n') && k !== slot)
      for (const k of numeric.slice(0, Math.max(0, numeric.length - 64))) delete book[k]
    }
    store.write('dials', data)
  }
  function settle() {
    if (!cancel) return
    cancel()
    cancel = null
    root.classList.remove('turning')
    paint()
  }
  function halt() {
    settle()
    run++
    playing = false
    s = replay(board, trail).at(-1)
    paint()
  }
  function load(k, reset = false) {
    if (playing) halt()
    settle()
    charts.close()
    const code = typeof k === 'string'
    const next = code ? codedBoard(k) : drills[k] && fromSpec(drills[k])
    if (!next) return
    index = k
    board = next
    slot = code ? 'n' + index : 'd' + index
    const item = data.history[slot]
    const history = !reset && item && Array.isArray(item.trail) && replay(board, item.trail)
    s = history ? history.at(-1) : initialDial(board)
    trail = history ? item.trail.slice() : []
    selected = history ? item.selected : index === 1 ? 1 : 0
    suggestion = null
    chooseReady()
    save()
    paint()
  }
  function chooseReady() {
    const stuck = s.pos.indexOf(beam(board, s, 1))
    if (stuck !== -1) {
      selected = stuck
      return
    }
    if (
      s.pos[selected] !== board.goal[selected] &&
      options(board, s).some((m) => sailor(m) === selected)
    )
      return
    const better = options(board, s).find((m) => s.pos[sailor(m)] !== board.goal[sailor(m)])
    if (better != null) selected = sailor(better)
  }
  function progress() {
    return drills.reduce((sum, _, i) => sum + (data.records['d' + i]?.stars || 0), 0)
  }
  function instruction() {
    if (suggestion != null) return '建议　' + describe(s, suggestion)
    const must = s.pos.indexOf(beam(board, s, 1))
    if (!options(board, s).length) return '这一步无路可走。撤回上一步，换个顺序。'
    if (must >= 0) return '红灯将照到' + label(must) + '。这一步要先让' + label(must) + '离开。'
    if (index === 0 && s.n === 0 && selected === 0)
      return '把三人送到同号泊位。点南岸亮起的箭头，或点「过桥」。'
    if (index === 1 && s.n === 0)
      return selected === 0
        ? '选白狐或墨子试试「换位」。取回蓝色底片可以多拿一颗星。'
        : '桥两头都有人。点「换位」同时过桥，别忘了去取底片。'
    if (!options(board, s).some((m) => sailor(m) === selected))
      return label(selected) + ' 暂时无路可走。试试先动另一位队员。'
    return (
      label(selected) +
      ' 在' +
      bearings[s.pos[selected]] +
      '岸，目标在' +
      bearings[board.goal[selected]] +
      '岸。' +
      (s.pos[selected] === board.goal[selected]
        ? '已经就位，可以换人。'
        : s.pos[selected] % 4 === axis(board, s)
          ? '可以过桥。'
          : '沿岸走一格，或换人。')
    )
  }
  function completed() {
    const n = rating(board, s),
      best = data.records[slot]
    const fresh = !best || best.stars < n || (best.stars === n && best.moves.length > s.n)
    if (fresh) {
      data.records[slot] = { stars: n, moves: trail.slice() }
      save()
    }
    const reason =
      n === 3
        ? board.film < 0
          ? '三人三步，刚好就位。'
          : '带齐线索，步数最少。'
        : n === 2
          ? '全员就位。再省 ' + (s.n - board.par) + ' 步即可拿满三颗星。'
          : '三人已经就位。尝试顺路取回蓝色底片。'
    $('drillComplete').innerHTML =
      `<div class="victory">${stars(n)}<h3>${n === 3 ? '完美配合' : '全员就位'}</h3><p>${reason}</p></div>
    <div class="resultButtons"><button data-dial="replay">回看最佳</button><button data-dial="retry">再试一次</button><button class="nextDial" data-dial="next">${typeof index === 'number' && index === drills.length - 1 ? '今日海图' : '下一题'}　→</button></div>`
  }
  function paint() {
    const done = finished(board, s) && !playing
    const num = typeof index === 'string'
    const placed = showBoard(board, s, selected, suggestion)
    $('drillComplete').hidden = !done
    $('drillReplay').hidden = !playing
    root.querySelector('.drillPlay').hidden = done || playing
    if (done) completed()
    root.querySelector('[data-dial=music]').innerHTML = icon(prefs.sound ? 'audio' : 'muted', 17)
    $('serial').textContent = num
      ? '航海图　/　' + (index === dailyCode() ? '今日' : '编号')
      : '回合演练　/　' + two(index + 1) + ' · ' + two(drills.length)
    $('medals').innerHTML = stars(data.records[slot]?.stars || 0)
    $('chartName').textContent = board.name
    $('drillToday').hidden = num && index === dailyCode()
    $('stats').innerHTML =
      `<span>步数 <b>${s.n}</b></span><span>三星 <b>${board.par}</b> 步</span><span>就位 <b>${placed.length}/3</b></span>${board.film < 0 ? '' : `<span class="filmCount ${s.film ? 'hasFilm' : ''}">${icon('photo', 17)}${s.film ? '已取' : '底片'}</span>`}`
    $('lightRule').textContent =
      board.light < 0
        ? '选队员，点亮起的落点或方向按钮'
        : '红灯' +
          (board.turn > 0 ? '顺' : '逆') +
          '时针走一格。下一步不能停在' +
          bearings[beam(board, s, 1)] +
          '岸。'
    for (const [i, op] of operatives.entries()) {
      const el = $('drillProfile' + i)
      el.setAttribute('aria-pressed', String(selected === i))
      el.querySelector('small').textContent = placed.includes(i)
        ? '✓ 已就位'
        : '→ ' + bearings[board.goal[i]] + '岸'
    }
    $('dialUndo').disabled = !s.n
    $('radioLine').textContent = instruction()
    $('radioLine').classList.toggle('suggested', suggestion != null)
    const orders = options(board, s)
    for (let i = 0; i < 3; i++) {
      const node = $('dir' + i),
        m = stepCode(selected, i)
      const swap = i === 2 && s.pos.includes(destination(s, m)) && s.pos[selected] % 4 === axis(board, s)
      node.disabled = !orders.includes(m)
      node.querySelector('b').textContent = swap ? '换位' : keypad[i]
      node.title = node.disabled ? incident(board, s, m) : describe(s, m)
      node.classList.toggle('guided', m === suggestion)
    }
    if (playing) $('drillReplay').querySelector('p').textContent = '最佳路线　·　第 ' + s.n + ' 步'
  }
  function pick(i) {
    if (playing || finished(board, s)) return
    settle()
    selected = i
    suggestion = null
    cue()
    paint()
    save()
  }
  function animate(prev, next, then) {
    s = next
    if (reduce()) {
      then()
      return
    }
    root.classList.add('turning')
    cancel = animateTurn(board, prev, next, playing ? 640 : 485, () => {
      cancel = null
      root.classList.remove('turning')
      then()
    })
  }
  function move(m) {
    if (playing || finished(board, s)) return
    settle()
    const next = change(board, s, m)
    if (!next) {
      $('radioLine').textContent = incident(board, s, m)
      return
    }
    trail.push(m)
    suggestion = null
    cue(next.film && !s.film ? 'stage' : 'move')
    animate(s, next, () => {
      chooseReady()
      paint()
      if (finished(board, s)) cue('won')
      save()
    })
    save()
  }
  function target(i) {
    if (playing || finished(board, s)) return
    settle()
    const m = options(board, s).find((m) => sailor(m) === selected && destination(s, m) === i)
    if (m != null) move(m)
    else if (s.pos.includes(i)) pick(s.pos.indexOf(i))
    else
      $('radioLine').textContent =
        i === beam(board, s, 1)
          ? '这里下一步会被照到，换个落点。'
          : '沿岸每步只能走一格。转桥对准时，可直达对岸。'
  }
  function undo() {
    if (playing || !trail.length) return
    settle()
    suggestion = null
    selected = sailor(trail.pop())
    const next = replay(board, trail).at(-1)
    cue('back')
    animate(s, next, paint)
    save()
  }
  function suggest() {
    if (playing || finished(board, s)) return
    settle()
    const path = solve(board, s) || solve(board, s, false)
    if (!path?.length) {
      $('radioLine').textContent = '从这里已经无法完成配合，请撤一步。'
      return
    }
    suggestion = path[0]
    selected = sailor(suggestion)
    cue()
    paint()
  }
  function playback() {
    settle()
    const path = data.records[slot]?.moves
    if (!path?.length) return
    const list = replay(board, path)
    if (!list) return
    playing = true
    const session = ++run
    s = list[0]
    suggestion = null
    function follow() {
      if (session !== run || !playing) return
      if (s.n === path.length) {
        halt()
        return
      }
      selected = sailor(path[s.n])
      paint()
      cue('move')
      animate(s, list[s.n + 1], () => {
        paint()
        setTimeout(follow, s.n === path.length ? 580 : 280)
      })
    }
    paint()
    setTimeout(follow, 530)
  }

  function windowPane(title, body) {
    settle()
    if (playing) halt()
    charts.innerHTML = `<button class="close" aria-label="关闭" data-dial="close">${icon('close', 17)}</button><div class="eyebrow"><i class="stripes"></i> TIDAL CLOCK</div><h2>${title}</h2>${body}`
    charts.showModal()
    charts.scrollTop = 0
  }
  function catalog() {
    const today = dailyCode()
    windowPane(
      '选择棋局',
      `<div class="selectSeries"><b>固定演练</b><span>${progress()} / 36 ★</span></div>
   <div id="mapGrid">${drills
     .map((spec, i) => {
       const trophy = data.records['d' + i],
         n = data.history['d' + i]?.trail.length
       return `<button data-chart="${i}" ${index === i ? 'aria-current="true"' : ''}><small>${two(i + 1)}</small>${spec[6]}${trophy ? stars(trophy.stars) : n ? '<i>' + n + ' 步</i>' : stars(0)}</button>`
     })
     .join('')}</div>
   <div class="selectSeries"><b>编号海图</b><button data-dial="today">今日 · ${today}</button></div>
   <form id="chartForm">
    <input type="text" id="chartCode" aria-label="六位海图编号" required pattern="[0-9]{6}" placeholder="输入六位数字" inputmode="numeric" maxlength="6" value="${typeof index === 'string' ? index : today}"/>
    <button type="button" data-dial="random">随机一题</button><button type="submit" class="primary">进入</button>
   </form>
   <p class="muted">同一编号会生成同一局，可与好友比步数。每日海图按设备日期选择，离线可玩。${store.temporary ? '临时进度仅保留在本页。' : '进度和最佳走法保存在本设备。'}</p>`,
    )
    $('chartForm').onsubmit = (e) => {
      e.preventDefault()
      load($('chartCode').value)
    }
  }
  function help() {
    windowPane(
      '一步一转',
      `<div class="dialGuide">
    <p><b>三人各就各位。</b>选一个头像，再点岸上亮起的位置。把 1、2、3 号队员送到各自同号的泊位，三人同时在位就过关。</p>
    <p><b>桥会转向。</b>沿岸能走一格空位。桥连通时也能过桥，若对岸有人，两人可以一步换位。每走一步，桥转 90°。选人不耗步数。</p>
    <p><b>取底片，避灯光。</b>从第二题起，经过蓝色底片即可收集。从第六题起，红光指向下一步禁停的位置。那里有队员时，必须先离开。</p>
    <p>过关得一星，取到底片得两星，带齐线索并达到最少步数得三星。可以随时撤步，提示从当前局面重新计算。</p>
    <p class="muted">1、2、3 选人　·　←、→ 沿岸　·　空格 过桥　·　Z 撤步　·　H 提示</p>
    <button class="wide primary" data-dial="close">回到棋局</button></div>`,
    )
  }
  const handlers = {
    swap: () => move(stepCode(selected, 2)),
    undo,
    suggest,
    replay: playback,
    stopReplay: halt,
    help,
    library: catalog,
    close: () => charts.close(),
    leave: () => {
      if (playing) halt()
      settle()
      save()
      charts.close()
      root.hidden = true
      leave()
    },
    music: () => {
      settle()
      prefs.sound = !prefs.sound
      store.write('prefs', prefs)
      audio.update(false, false)
      audio.start()
      paint()
    },
    next: () =>
      load(
        typeof index === 'string'
          ? String((Number(index) + 1) % 1000000).padStart(6, '0')
          : index === drills.length - 1
            ? dailyCode()
            : index + 1,
      ),
    retry: () => load(index, true),
    today: () => load(dailyCode()),
    random: () => load(String(Math.floor(Math.random() * 1000000)).padStart(6, '0')),
  }
  root.addEventListener('click', (e) => {
    const el = e.target.closest('button')
    if (!el || el.disabled) return
    const { dial, piece, spot, dir, chart } = el.dataset
    if (dial) handlers[dial]?.()
    if (chart != null) load(Number(chart))
    if (piece != null) pick(+piece)
    if (spot != null) target(+spot)
    if (dir != null) move(stepCode(selected, +dir))
  })
  function keys(e) {
    if (charts.open) return
    if (e.code === 'Escape') {
      if (playing) halt()
      else handlers.leave()
      return
    }
    if (playing) return
    if (e.code === 'KeyZ') {
      undo()
      return
    }
    if (finished(board, s)) {
      if (e.code === 'Enter' && !e.target.closest('button:focus-visible')) {
        e.preventDefault()
        handlers.next()
      }
      return
    }
    if (/^Digit[123]$/.test(e.code)) pick(Number(e.code.at(-1)) - 1)
    if (e.code === 'KeyH') suggest()
    const k = ['ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code)
    if (k >= 0) {
      e.preventDefault()
      move(stepCode(selected, k))
    }
  }
  function show() {
    root.hidden = false
    $('base').hidden = true
    $('game').inert = true
    root.scrollTop = 0
    audio.scene('tide')
    audio.update(false, false)
    load(
      (typeof data.current === 'string' && /^\d{6}$/.test(data.current)) ||
        (typeof data.current === 'number' && drills[data.current])
        ? data.current
        : 0,
    )
  }
  return {
    show,
    keys,
    get active() {
      return !root.hidden
    },
  }
}
