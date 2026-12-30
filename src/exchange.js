// Outside each hearing desk the only visible information is the colour of
// the folders and the embossed seals. The editor commits to an objection
// *before* the next plan can be entered, including in a speculative replay.
export const seats = [0, 1, 2]
export const offices = ['海事席', '同传席', '记者席']
export const short = ['海', '译', '报']
export const files = ['海图', '译稿', '原声']
export const links = [
  [0, 1],
  [1, 2],
  [0, 2],
]
export const lines = ['海事 ↔ 同传', '同传 ↔ 记者', '海事 ↔ 记者']
export const count = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1)
export const completed = (bits) => bits.reduce((n, m) => n + count(m), 0) - 3
export const marks = (mask) =>
  seats
    .filter((j) => (1 << j) & mask)
    .map((j) => files[j])
    .join('、')
const wrap = (n) => (n + 3) % 3
export function openRound(lead, edition) {
  // The lead and the direction of guest arrivals break equal bids.
  return {
    signed: [1, 2, 4],
    waiting: [0, 0, 0],
    lead,
    turn: 0,
    denied: 0,
    twin: false,
    last: -1,
    link: -1,
    witness: -1,
    chair: lead,
    bias: edition % 2 ? 1 : -1,
    pace: 1 + (Math.floor(edition / 2) % 3),
    style: Math.floor(edition / 6) % 2,
    why: '值班台先盯头条里的当事人。',
  }
}
function challenge(r) {
  const path = seats.map((i) => wrap(r.lead + r.bias * (i + (r.turn % 3))))
  let high = -Infinity,
    chair,
    why
  for (const j of path) {
    const pending = count(r.waiting[j]),
      exposed = links[r.link].includes(j)
    const echoes = +!!((1 << r.lead) & r.waiting[j])
    const closed = r.signed[j] === 7
    const bid =
      5 * pending +
      2 * echoes +
      (j === r.lead ? r.pace : 0) +
      (exposed ? (r.style ? 3 : 1) : 0) -
      (j === r.witness ? 3 : 0) -
      (j === r.last ? 4 : 0) -
      (closed ? 32 : 0)
    if (bid <= high) continue
    high = bid
    chair = j
    why = echoes
      ? '看到了和头条有关的副本。'
      : pending
        ? '看见一份没盖章的副本。'
        : j === r.lead
          ? '又翻出了开场选中的那份头条。'
          : exposed
            ? '跟着刚才传递文件的人。'
            : '在找一张还没盖满章的桌子。'
  }
  return { chair, why }
}
export const objections = (r, hard) =>
  hard && r.last >= 0 && r.last !== r.chair ? [r.chair, r.last] : [r.chair]
export function exchange(r, hard, link, witness) {
  const [a, b] = links[link]
  const shared = r.signed[a] | r.signed[b]
  const sent = seats.map((i) => (i === a || i === b ? shared : 0) & ~(r.signed[i] | r.waiting[i]))
  const table = r.waiting.map((m, i) => m | sent[i])
  const ink = table[witness]
  const signed = r.signed.slice()
  signed[witness] |= ink
  table[witness] = 0
  const disputed = objections(r, hard)
  const held = table.map((m, i) => (disputed.includes(i) ? m : 0))
  const lost = held.reduce((n, m) => n + count(m), 0)
  const waiting = table.map((m, i) => m & ~held[i])
  const next = {
    ...r,
    signed,
    waiting,
    link,
    witness,
    last: r.chair,
    turn: r.turn + 1,
    denied: r.denied + lost,
    twin: r.twin || count(ink) === 2,
  }
  Object.assign(next, challenge(next))
  return { sent, held, lost, ink, next }
}
