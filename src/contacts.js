// The campaign sometimes changes hands. Operative IDs are camera
// slots, independent of the performer and uniform in those slots.
import { operatives } from './cast.js'
export const pressCast = [
  { name: '顾南桥', color: '#ffcb70', face: 0, sheet: 'column' },
  { name: '段砚', color: '#9bd9ff', face: 1, sheet: 'column' },
  { name: '林乔安', color: '#71f5da', face: 2, sheet: 'column' },
]
export const civilians = [
  { name: '许晴', color: '#ffda76', face: 0, sheet: 'visitor' },
  { name: '林闻川', color: '#abd8e4', face: 1, sheet: 'visitor' },
  { name: '陆遥', color: '#9ffed6', face: 2, sheet: 'visitor' },
  { name: '沈澜', color: '#9ffed6', face: 0, sheet: 'science' },
]
export function avatar(person) {
  const i = person.face ?? operatives.indexOf(person)
  return `<span class="foAvatar ${person.sheet || ''}" style="--pos:${i * 50}%;--team:${person.color}"></span>`
}
export const castFor = (m, s) => m.people?.(s) || operatives
export function mirrorQuote(who, line) {
  const person = [...operatives, ...pressCast, ...civilians].find((x) => x.name === who)
  return `<div class="foQuote">${person ? avatar(person) : ''}<div><b>${who}</b><p>${line}</p></div></div>`
}
export const castButtons = (m, s) =>
  castFor(m, s)
    .map(
      (a, i) =>
        `<button style="--team:${a.color}" data-op="agent${i}" aria-label="跟拍${a.name}">${avatar(a)}<b>${a.name}</b></button>`,
    )
    .join('')
