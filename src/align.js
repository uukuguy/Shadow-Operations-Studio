import { caseFile } from './cases.js'
import { icon } from './icons.js'
import { clamp } from './navigation.js'

// The trace is a visual puzzle, not a recording. Match the three loudest
// claps to find the gap in the transcript. The cut preserves its own start.
function trace(s, shift, lower) {
  const seed = s.edition ?? 0
  const bars = []
  const peaks = [9 + (seed % 3), 23 + ((seed * 2) % 5), 38 - (seed % 3)]
  for (let i = 0; i < 49; i++) {
    const j = i + shift
    const d = Math.min(...peaks.map((k) => Math.abs(j - k)))
    const amp =
      d === 0 ? 36 : d === 1 ? 24 : d === 2 ? 13 : 3 + Math.abs(Math.sin((j + 7 + seed) * 8.713)) * 6
    const mismatch = lower && j >= 29 && j <= 33
    let v = mismatch ? 1 : amp
    const color = mismatch ? '#ff765d' : d <= 2 ? (lower ? '#ffc456' : '#57f3db') : '#637887'
    bars.push(
      `<rect x="${i * 9 + 1}" y="${40 - v}" width="5" height="${v * 2}" rx="2" fill="${color}"/>`,
    )
  }
  return bars.join('')
}
export function syncPanel(s, dialog, verify, home, wrong = false) {
  const target = caseFile(s).offset
  const delta = () => target - s.adjustment
  const clue = s.found.camera
    ? '全景底片显示，下方声轨需要向' + (target > 0 ? '右' : '左') + '移动 ' + Math.abs(target) + ' 格。'
    : '让三组高峰上下对齐。橙色声轨中间的红色断点，就是要找的剪接痕迹。'
  const actions = {
    home,
    left: () => set(s.adjustment - 1),
    right: () => set(s.adjustment + 1),
    reset: () => set(0),
    verify,
  }
  dialog(
    'SOUND CHECK　/　录音校准',
    '拼回缺失的现场声',
    `<p>${clue}</p>
 <div id="match"><div><b>现场试录</b><span>参考轨</span></div><svg preserveAspectRatio="none" viewBox="0 0 441 80">${trace(s, 0, false)}</svg><svg id="clip" preserveAspectRatio="none" viewBox="0 0 441 80"></svg><div><b>流传片段</b><span id="matchValue"></span></div></div>
 <div class="row nudge"><button data-do="left" aria-label="向左移动一格">‹</button><input aria-label="调整录音位置" id="shiftTrack" type="range" min="-8" max="8" step="1" value="${s.adjustment}"><button data-do="right" aria-label="向右移动一格">›</button></div>
 <p class="syncFeedback" id="matchState" role="status"></p>
 <div class="row"><button data-do="home">主菜单</button><button data-do="reset">复位</button><button class="primary" data-do="verify">确认校准</button></div>`,
    actions,
    true,
  )
  const el = document.getElementById('shiftTrack')
  const svg = document.getElementById('clip')
  function set(n) {
    s.adjustment = clamp(n, -8, 8)
    el.value = s.adjustment
    svg.innerHTML = trace(s, delta(), true)
    const ok = delta() === 0
    document.getElementById('match').classList.toggle('matched', ok)
    document.getElementById('matchValue').textContent =
      (s.adjustment > 0 ? '+' : '') + s.adjustment + ' 格'
    document.getElementById('matchState').innerHTML = ok
      ? icon('check', 16) + ' 三组峰值已重合，可以确认。'
      : wrong
        ? '峰值有偏差。试试向' + (delta() > 0 ? '右' : '左') + '移动。'
        : '拖动下方滑块或用两侧按钮逐格移动。'
    document.getElementById('matchState').classList.toggle('error', wrong && !ok)
    wrong = false
  }
  set(s.adjustment)
  el.oninput = () => set(+el.value)
}
