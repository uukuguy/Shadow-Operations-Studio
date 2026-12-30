// A clue gathered on the platform has a second, practical use in the
// hotel. These are derived from the evidence, including in older saves.
const links = {
  hotel: ['bell', '整点报时', '大堂每 16 秒报时，巡逻员会停下 5 秒。'],
  concierge: ['flower', '花店引荐', '花店提前联络了礼宾员，接待时间延长到 18 秒。'],
  service: ['ticket', '自动回放', '票机凭条背面有调试码。钢琴可自动回放 25 秒，弹奏者可以亲自取证。'],
}
export const linked = (s, door = s.entry) =>
  (s.mode === 'city' && links[door] && s.found[links[door][0]]) || false
export const playback = (s) => s.entry === 'service' && linked(s)
export const reception = (s) => (linked(s, 'concierge') ? 18 : 12)
export function chime(s) {
  if (s.stage !== 2 || s.entry !== 'hotel' || !linked(s)) return null
  const t = s.stageTick % 480,
    active = t >= 150 && t < 300
  return { active, left: Math.ceil((active ? 300 - t : t < 150 ? 150 - t : 630 - t) / 30) }
}
export function bonus(s, key) {
  if (s.stage === 5 && approaches[key]) return approaches[key].label
  return linked(s, key) ? links[key][1] : ''
}
export const perk = (s, key = s.entry) => (linked(s, key) ? links[key][2] : '')
export const unlockedEntries = (s) =>
  Object.keys(links)
    .map((k) => bonus(s, k))
    .filter(Boolean)
    .join(' / ')
export const relayKeys = ['relayCafe', 'relayCase']
export const hasRelay = (s) => !!(s.found.relayCafe || s.found.relayCase)
export const bothReceipts = (s) => !!(s.found.relayCafe && s.found.relayCase)
// 白狐最后在餐车接过原件，才能凭已核实的座位卡回会议车。
export const frontHandoff = (s) =>
  s.mode === 'rail' &&
  s.stage === 13 &&
  s.relayFirst === 'relayCase' &&
  !!s.found.cabin &&
  bothReceipts(s)
export const afterHours = (s) => s.proofSource === 'bulletin' || !!s.flex || !!s.found.relayCase
import { episode, episodes } from './episodes.js'
export const challenges = {
  ...Object.fromEntries(episodes.map((m) => [m.key, m.challenge])),
  city: '独奏取证',
  rail: '流动接力',
  tide: '两岸同潮',
  summit: '借位成局',
}
export function mastery(s) {
  if (s.ops)
    return [
      episode(s).challenge,
      !!episode(s)
        .report(s, 0)
        .achievements.find((a) => a[0] === episode(s).challenge)?.[1],
    ]
  if (!challenges[s.mode]) return null
  if (s.hall) return [challenges.summit, !!(s.found.steer && s.hall.identified && s.found.exchange)]
  const earned =
    s.mode === 'city'
      ? !!s.soloTape
      : s.mode === 'rail'
        ? bothReceipts(s)
        : !!s.found.copyHub && s.end === 'won'
  return [challenges[s.mode], earned]
}

// The first source to confirm the complete sentence admits one observer
// to a different part of the roof. The other two use the south stairs.
export const approaches = {
  logbook: {
    id: 0,
    x: 649,
    y: 251,
    face: -0.06,
    label: '青龙近讲台',
    text: '凭签收单，青龙从北侧进入，避开喷泉绕行。',
  },
  interview: {
    id: 1,
    x: 702,
    y: 662,
    face: 0,
    label: '白狐近水幕',
    text: '值班员引白狐到水幕开关旁。可以先开水幕，再请记者读稿。',
  },
  projector: {
    id: 2,
    x: 1105,
    y: 354,
    face: 0.7,
    label: '墨子近相机',
    text: '墨子从放映室直达摄影席。可以先调取全景，再去调音台。',
  },
}
export function roofEntry(s) {
  return approaches[Object.keys(approaches).find((key) => s.found[key])]
}
