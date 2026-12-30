// Orders remember their own pace. Changing the last waypoint never edits
// an earlier leg. V during execution changes the leg under the agent's feet.
export const paces = [
  { label: '常步', speed: 1, tip: '按平时的速度行进。' },
  { label: '轻步', speed: 0.7, tip: '慢 30%，与巡逻员保持距离时关注增长减少 60%。可在广场随伞同行。' },
  { label: '快跑', speed: 1.5, tip: '快 50%，脚步会引来附近的巡逻员。静默行军期间脚步无声。' },
]
export const paceOf = (a) => a.orders?.[0]?.pace ?? a.pace ?? 0
export const draftPace = (a) => a.orders.at(-1)?.pace ?? a.pace ?? 0
export function changePace(a, pace, paused) {
  const order = paused ? a.orders.at(-1) : a.orders[0]
  if (order) order.pace = pace
  a.pace = pace
}
export const noiseRadius = (s) => (s.hall ? (s.hard ? 229 : 189) : s.mode === 'rail' ? 268 : 136)
export const distant = (s) => (s.mode === 'rail' ? 112 : 52)
export const cycleLength = (pace) => [8.1, 6.8, 11.6][pace] || 6
// The same pedestrian tracks drive cover, artwork and the forecast. Drop
// cover before a pedestrian fades out, never grant it for an invisible NPC.
export function walker(t, j) {
  const east = j % 2
  const bottom = j % 4 < 2
  const min = bottom ? 515 : 366,
    max = bottom ? 1146 : 1136
  const span = max - min
  const n = (t * 36 + (Math.floor(j / 4) * span) / 2 + (east ? 70 : 170)) % span
  return {
    x: east ? min + n : max - n,
    y: bottom ? 736 + east * 42 : 359 + east * 36,
    face: east ? 0 : Math.PI,
    stride: t * 6 + j,
    moving: true,
    style: j % 4,
    fade: Math.min(1, n / 48, (span - n) / 48),
    umbrella: ['#285472', '#889cac', '#ad392c'][j % 3],
  }
}
export const canopy = 55
export function besideWalker(s, a) {
  if ((s.stage !== 4 && s.stage !== 8) || paceOf(a) !== 1) return false
  for (let i = 0; i < 8; i++) {
    const p = walker(s.tick / 30, i)
    if (p.fade >= 0.65 && (a.x - p.x) ** 2 + (a.y - p.y) ** 2 <= canopy ** 2) return true
  }
  return false
}
