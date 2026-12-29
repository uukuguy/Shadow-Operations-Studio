import { operatives } from './level.js'
import { icon } from './icons.js'
import { beam, bearings, axis, destination, options, sailor } from './rotation.js'

const $ = (id) => document.getElementById(id)
const polar = (station, r = 0.401) => {
  const a = (station * Math.PI) / 4
  return [50 + Math.sin(a) * r * 100, 49.5 - Math.cos(a) * r * 100]
}
const locate = (i, r) => {
  const [x, y] = polar(i, r)
  return 'left:' + x + '%;top:' + y + '%'
}
const color = (i) => operatives[i].color
const cardinal = (i) => bearings[i] + '岸'
const parts = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
function hand() {
  const braces = parts(
    2,
    (j) => `<g transform="rotate(${j * 180} 500 500)">
  <path d="M460 500L469 117 483 98H517L531 117 540 500" fill="#0a202e" stroke="#684226" stroke-width="5"/>
  <path d="M474 490L478 109H522L526 490Z" fill="url(#oak)" stroke="#b18146" stroke-width="3"/>
  ${parts(21, (i) => `<path d="M474 ${133 + i * 16}h52" stroke="#5b3725" stroke-width="3"/><path d="M475 ${134 + i * 16}h50" stroke="#eec48a" stroke-width="1"/>`)}
  ${[463, 529].map((x) => `<rect x="${x}" y="137" width="8" height="305" fill="url(#gild)"/><path d="M${x + 4} 148v276" stroke="#fff0bb" stroke-width="3" stroke-dasharray="9,14"/>`).join('')}
  <path d="M483 245l17-15 17 15M483 267l17-15 17 15M483 289l17-15 17 15" fill="none" stroke="#422819" stroke-width="11"/>
  <path d="M483 245l17-15 17 15M483 267l17-15 17 15M483 289l17-15 17 15" fill="none" stroke="#ffedb4" stroke-width="6"/>
 </g>`,
  )
  return `<svg class="mechanism" viewBox="0 0 1000 1000" aria-hidden="true">
  <defs>
   <linearGradient id="gild"><stop stop-color="#966033"/><stop offset=".28" stop-color="#ffe2a0"/><stop offset=".54" stop-color="#e5b26d"/><stop offset="1" stop-color="#94541e"/></linearGradient>
   <linearGradient id="oak"><stop stop-color="#8a5029"/><stop offset=".3" stop-color="#c99057"/><stop offset=".86" stop-color="#ae7542"/><stop offset="1" stop-color="#7e4a25"/></linearGradient>
   <linearGradient id="lightRay" x2="0" y2="1"><stop stop-color="#f94e3f" stop-opacity=".62"/><stop offset="1" stop-color="#ffa18f" stop-opacity="0"/></linearGradient>
  </defs>
  <g transform="translate(0,-5)">
   <circle cx="500" cy="500" r="401" stroke="#dbac71" stroke-width="2" fill="none" stroke-dasharray="6,6"/>
   <circle cx="500" cy="500" r="251" stroke="#a5caad" opacity=".52" fill="none" stroke-width="2" stroke-dasharray="7,12"/>
   ${parts(8, (i) => `<path d="M500 241V137M493 230L500 243L507 230" transform="rotate(${i * 45} 500 500)" fill="none" opacity=".6" stroke="#f3c685" stroke-width="3"/>`)}
   <g id="dialHand">${braces}
    <circle cx="500" cy="500" r="111" fill="#091e29" stroke="url(#gild)" stroke-width="9"/>
    <circle cx="500" cy="500" r="94" stroke="#b8a67e" stroke-width="9" stroke-dasharray="4,8.3" fill="none"/>
    <circle cx="500" cy="500" r="79" stroke="url(#gild)" stroke-width="4" fill="#12303d"/>
    ${parts(8, (i) => `<g transform="rotate(${i * 45} 500 500)"><path d="M500 ${i % 2 ? 452 : 427}L484 486L500 500Z" fill="#f9db9b"/><path d="M500 ${i % 2 ? 452 : 427}L516 486L500 500Z" fill="#956037"/></g>`)}
    <circle cx="500" cy="500" r="16" fill="#093742" stroke="url(#gild)" stroke-width="4"/>
   </g>
   <g id="dialRay"><path d="M500 495L389 95Q500 63 611 95Z" fill="url(#lightRay)"/><path d="M500 398V122" stroke-width="2" stroke="#ffc0a0" opacity=".6" stroke-dasharray="9 9"/><path d="M456 180L500 144L544 180" fill="none" stroke="#ff7056" stroke-width="8"/></g>
  </g>
 </svg>`
}
export function instrument() {
  return `<div id="dial" aria-label="潮汐沙盘">
 ${hand()}
 ${parts(8, (i) => `<button class="moor" id="moor${i}" data-spot="${i}" style="${locate(i)}" aria-label="${cardinal(i)}"></button>`)}
 ${parts(3, (i) => `<span class="landing" id="dock${i}"></span>`)}
 ${parts(3, (i) => `<button class="token" id="token${i}" aria-label="选择${operatives[i].name}" style="--p:${color(i)};--pos:${i * 50}%" data-piece="${i}"><i></i><b>${i + 1}</b></button>`)}
 <button id="dialSwap" hidden data-dial="swap" aria-label="与对岸队员过桥换位">⇄</button><span id="reserved">!</span>
 <span id="dialHint">${icon('focus', 22)}</span>
 </div>`
}
function place(node, x, y) {
  node.style.left = x + '%'
  node.style.top = y + '%'
}
function showPositions(s) {
  s.pos.forEach((p, i) => place($('token' + i), ...polar(p)))
}
const arrows = ['↶', '↷', '⇄']
export function showBoard(b, s, active, suggested) {
  const choices = options(b, s).filter((m) => sailor(m) === active)
  const next = beam(b, s, 1)
  const inPlace = []
  const isSelected = (i) => i === active
  showPositions(s)
  $('dialHand').style.transform = 'rotate(' + (b.bridge + s.n) * 90 + 'deg)'
  $('dialRay').style.display = b.light < 0 ? 'none' : 'block'
  $('dialRay').style.transform = 'rotate(' + (b.light + b.turn * (s.n + 1)) * 45 + 'deg)'
  $('reserved').hidden = b.light < 0
  if (b.light >= 0) place($('reserved'), ...polar(next, 0.477))
  for (let i = 0; i < 8; i++) {
    const node = $('moor' + i),
      m = choices.find((m) => destination(s, m) === i)
    const film = i === b.film && !s.film,
      valid = m != null
    node.className =
      'moor' +
      (i === next ? ' warn' : '') +
      (valid ? ' legal' : '') +
      (film ? ' filmSpot' : '') +
      (i % 4 === axis(b, s) ? ' linked' : '')
    node.setAttribute(
      'aria-label',
      cardinal(i) +
        (film ? ' · 底片' : '') +
        (i === next ? ' · 红灯预警' : '') +
        (valid ? ' · 可到达' : ''),
    )
    node.style.setProperty('--p', color(active))
    node.innerHTML = film ? icon('photo', 27) : valid ? arrows[m % 3] : i === next ? '×' : ''
  }
  for (const [i, p] of s.pos.entries()) {
    const target = b.goal[i],
      at = target === p
    if (at) inPlace.push(i)
    const token = $('token' + i),
      goal = $('dock' + i)
    goal.style.cssText = locate(target, 0.296) + ';--p:' + color(i)
    goal.innerHTML = at ? '✓' : String(i + 1)
    goal.classList.toggle('ready', at)
    token.classList.toggle('dangerRing', p === next)
    token.setAttribute('aria-pressed', String(isSelected(i)))
    token.setAttribute(
      'aria-label',
      operatives[i].name + ' · ' + cardinal(p) + ' · 目标' + cardinal(target),
    )
  }
  const swap = choices.find((m) => m % 3 === 2 && s.pos.includes(destination(s, m)))
  $('dialSwap').hidden = swap == null
  $('dialSwap').style.setProperty('--p', color(active))
  $('dialSwap').classList.toggle('guided', swap != null && suggested === swap)
  const guide = $('dialHint')
  guide.hidden = suggested == null || suggested === swap
  if (!guide.hidden) place(guide, ...polar(destination(s, suggested), 0.401))
  return inPlace
}
export function animateTurn(b, prev, next, duration, finish) {
  const began = performance.now()
  const affected = prev.pos.map((p, i) => [p, i]).filter(([p, i]) => next.pos[i] !== p)
  const dir = next.n - prev.n
  let id
  function frame(now) {
    const f = Math.max(0, Math.min(1, (now - began) / duration))
    const ease = (u) => u * u * (3 - 2 * u)
    const step = ease(Math.min(1, f / 0.58))
    const rotate = ease(Math.min(1, Math.max(0, (f - 0.48) / 0.52)))
    const n = prev.n + rotate * dir
    $('dialHand').style.transform = 'rotate(' + (b.bridge + n) * 90 + 'deg)'
    $('dialRay').style.transform = 'rotate(' + (b.light + b.turn * (n + 1)) * 45 + 'deg)'
    for (const [p, i] of affected) {
      const z = next.pos[i],
        node = $('token' + i)
      const diff = (z - p + 8) % 8
      if (diff === 4) {
        const [x, y] = polar(p),
          [u, v] = polar(z)
        const offset = affected.length > 1 ? Math.sin(step * Math.PI) * 0.076 : 0
        place(node, x + step * (u - x) + (y - v) * offset, y + step * (v - y) + (u - x) * offset)
      } else place(node, ...polar(p + (diff === 1 ? step : -step)))
    }
    if (f < 1) id = requestAnimationFrame(frame)
    else finish()
  }
  id = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(id)
}
