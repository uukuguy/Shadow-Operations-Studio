export const operatives = [
  {
    name: '青龙',
    role: '指挥官',
    color: '#54f4dc',
    skill: '静默行军',
    icon: 'stealth',
    duration: 6,
    cd: 21,
    info: '全队压低身形 6 秒，暴露速度降至 20%，移速略降。',
  },
  {
    name: '白狐',
    role: '情报员',
    color: '#ffa9cf',
    skill: '身份伪装',
    icon: 'mask',
    duration: 9,
    cd: 25,
    info: '混入人群 9 秒。除贴近巡逻员外，白狐不会被发现。',
  },
  {
    name: '墨子',
    role: '工程师',
    color: '#ffba67',
    skill: '声波诱饵',
    icon: 'signal',
    duration: 8,
    cd: 17,
    info: '指定地面投放诱饵，附近 260 范围内的巡逻员会离岗查看 8 秒，随后折返。',
  },
]
export const facingIndex = (angle) => ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
export function spriteFrame(role, pose, face) {
  const action = pose >= 30
  const cols = action ? 24 : 16
  const frame = (pose - (action ? 30 : 0)) * 8 + facingIndex(face)
  const sw = action ? 126 : 144,
    sh = action ? 161 : 184
  return {
    index: (action ? 19 : 8) + role,
    sx: (frame % cols) * sw,
    sy: Math.floor(frame / cols) * sh,
    sw,
    sh,
  }
}
