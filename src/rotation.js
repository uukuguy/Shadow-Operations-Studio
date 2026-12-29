// Clockwork training board. Station 0 is north, 2 east. Each click advances
// the whole clock once. Three pieces, no captures. A bridge can exchange two
// passengers at once. Along the rim, occupied stations are impassable.
export const bearings = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
export const compass = (n) => (n + 8) % 8
export const rim = [-1, 1, 4]
export const initialDial = (b) => ({ pos: b.start.slice(), n: 0, film: false })
export const axis = (b, s) => ((b.bridge + s.n) % 2) * 2
export const beam = (b, s, offset = 0) =>
  b.light < 0 ? -1 : compass(b.light + b.turn * ((s.n + offset) % 8))
export const finished = (b, s) => b.goal.every((p, i) => s.pos[i] === p)
export const stepCode = (i, j) => i * 3 + j
export const sailor = (m) => Math.floor(m / 3)
export const destination = (s, m) => compass(s.pos[sailor(m)] + rim[m % 3])
export function incident(b, s, m) {
  if (!Number.isInteger(m) || m < 0 || m > 8) return '无效指令'
  if (finished(b, s)) return '队员已经全部就位'
  const from = s.pos[sailor(m)]
  const to = destination(s, m)
  if (m % 3 === 2) {
    if (from % 4 !== axis(b, s)) return '转桥还没对准这里'
  } else if (s.pos.includes(to)) return '岸上不能重叠，可以试试过桥换位'
  const next = beam(b, s, 1)
  if (next === to) return '下一束灯光会照到这里'
  if (s.pos.includes(next) && from !== next) return '先让红色预警位上的队员离开'
  if (s.pos.includes(to) && from === next) return '换位会让同伴留在红色预警位'
  return ''
}
export function change(b, s, m) {
  if (incident(b, s, m)) return null
  const pos = s.pos.slice()
  const i = sailor(m),
    to = destination(s, m),
    swap = pos.indexOf(to)
  if (swap >= 0) pos[swap] = pos[i]
  pos[i] = to
  return { pos, n: s.n + 1, film: s.film || to === b.film }
}
export function options(b, s) {
  const choices = []
  for (let i = 0; i < 3; i++)
    for (const j of [2, 0, 1]) {
      const m = stepCode(i, j)
      if (!incident(b, s, m)) choices.push(m)
    }
  return choices
}
function stateId(b, s) {
  // The clock repeats after eight ticks, or two if there's no searchlight.
  const n = s.n % (b.light < 0 ? 2 : 8)
  return (((n * 8 + s.pos[0]) * 8 + s.pos[1]) * 8 + s.pos[2]) * 2 + Number(s.film)
}
// Breadth-first search over at most 8*8*8*8*2 states. Hints are recomputed
// from the actual position, never loaded from a prewritten solution.
export function solve(b, start = initialDial(b), needFilm = true) {
  const seen = new Uint8Array(8192)
  const line = [{ s: start, prev: -1 }]
  seen[stateId(b, start)] = 1
  for (let j = 0; j < line.length; j++) {
    const { s } = line[j]
    if (finished(b, s)) {
      if (needFilm && b.film >= 0 && !s.film) continue
      const path = []
      for (let k = j; k > 0; k = line[k].prev) path.push(line[k].m)
      return path.reverse()
    }
    for (const m of options(b, s)) {
      const next = change(b, s, m),
        id = stateId(b, next)
      if (seen[id]) continue
      seen[id] = 1
      line.push({ s: next, prev: j, m })
    }
  }
  return null
}
export function replay(b, moves) {
  const frames = [initialDial(b)]
  for (const m of moves) {
    const s = frames.at(-1)
    if (finished(b, s)) return null
    const next = change(b, s, m)
    if (!next) return null
    frames.push(next)
  }
  return frames
}
export function rating(b, s) {
  if (!finished(b, s)) return 0
  if (b.film >= 0 && !s.film) return 1
  return s.n === b.par ? 3 : 2
}
export function fromSpec(spec) {
  const [start, goal, bridge, light, turn, film, name] = spec
  const b = {
    start: Array.from(start, Number),
    goal: Array.from(goal, Number),
    bridge,
    light,
    turn,
    film,
    name,
  }
  const path = solve(b)
  return path ? { ...b, par: path.length } : null
}
export function candidate(key) {
  // Integer recurrence for repeatable practice layouts on all devices.
  let state = key >>> 0
  function draw(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  function sample(bag, n) {
    return Array.from({ length: n }, () => bag.splice(draw(bag.length), 1)[0])
  }
  const ring = () => [0, 1, 2, 3, 4, 5, 6, 7]
  const start = sample(ring(), 3),
    goal = sample(ring(), 3)
  const light = sample(
    ring().filter((p) => !start.includes(p)),
    1,
  )[0]
  const film = sample(
    ring().filter((p) => !start.includes(p) && !goal.includes(p)),
    1,
  )[0]
  return [start.join(''), goal.join(''), draw(2), light, draw(2) ? 1 : -1, film]
}
export function codedBoard(code) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return null
  const key = Number(code)
  for (let i = 0; i < 48; i++) {
    const spec = candidate(Math.imul(key + 231, 8191) + i * 1673)
    if (Array.from(spec[0]).some((p, j) => p === spec[1][j])) continue
    const b = fromSpec(spec)
    if (!b || b.par < 6 || b.par > 18) continue
    return { ...b, name: '海图 ' + code, code }
  }
  return { ...fromSpec(drills[drills.length - 1]), name: '海图 ' + code, code }
}
export function dailyCode(date = new Date()) {
  const m = date.getMonth() + 1
  return String((date.getFullYear() % 100) * 10000 + m * 100 + date.getDate()).padStart(6, '0')
}
export const drills = [
  ['036', '427', 0, -1, 1, -1, '第一次靠岸'],
  ['726', '062', 1, -1, -1, 3, '隔岸换位'],
  ['047', '402', 0, -1, -1, 3, '多走两步'],
  ['021', '163', 1, -1, -1, 4, '穿针引线'],
  ['307', '041', 1, -1, 1, 5, '再借东风'],
  ['403', '342', 0, 2, 1, 5, '第一束灯光'],
  ['072', '561', 1, 6, 1, 3, '紧随灯尾'],
  ['462', '736', 1, 0, -1, 1, '逆流而行'],
  ['253', '605', 1, 1, 1, 7, '四渡回廊'],
  ['540', '214', 1, 7, -1, 7, '晨雾留影'],
  ['261', '016', 1, 0, -1, 5, '潮落之前'],
  ['354', '406', 0, 2, 1, 7, '归航'],
]
