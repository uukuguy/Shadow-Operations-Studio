// A case is immutable for the duration of a run. The same clues survive a
// rewind or reload. Finishing the case advances that mission's rotation.
import { hallFacts } from './atrium.js'
import { coastFact } from './coast.js'
import { evidence, puzzles } from './campaign.js'
const cuts = [
  ['暂缓公布', '等待核验', '取消会谈'],
  ['按期会谈', '推迟发布', '取消会谈'],
  ['保留草案', '双方复核', '草案作废'],
  ['开放采访', '另行约时', '拒绝采访'],
]
const names = ['木棉', '山茶', '白兰', '紫荆', '海棠', '桂花']
const digits = ['一', '二', '三', '四', '五', '六']
const minutes = [16, 24, 38, 19, 32, 27]
const labels = ['隧道内', '跨海大桥上', '山麓站站台']
const reasons = [
  '车窗映出隧道壁上连续的橙色灯带。驶出山洞才看见桥灯。',
  '窗外只有倒映在水面上的桥灯。列车过桥后才停站。',
  '从玻璃上的倒影看，车门已经打开，山麓站的站牌就在门边。',
]
const pair = (t) => String(t).padStart(2, '0')
const rotate = (list, n) => [...list.slice(n % list.length), ...list.slice(0, n % list.length)]
const cases = []
function makeCase(n) {
  const min = minutes[n % 6]
  const flower = names[(n * 5) % 6]
  const marks = digits[(n + 2) % 6]
  const [line, next, cut] = cuts[n % 4]
  const strip = [1, 2, 0][n % 3]
  const time = [37, 44, 54][strip],
    ahead = 4 - (n % 3)
  const sign = flower + ' · ' + marks + '道'
  const facts = {
    ...evidence,
    flower: `花店小票盖着 22:${pair(min - 2)} 的印章。店主记得，广播在打印小票后两分钟响起。`,
    ticket: `票机在 22:${pair(min - 3)} 自动校时。三分钟后，站台响起了末班车广播。`,
    bell: `报站前一分钟，站台大钟刚好跳到 22:${pair(min - 1)}。`,
    logbook: `签收单记载，双方同意「${line}」，修改栏写着「${next}」。`,
    interview: `值班员记得那句话是「${line}，${next}」。双方随后握手离场。`,
    projector: `放映机的会议字幕显示「${line}」，随后是「${next}」。`,
    camera: `摄影师提供了全景底片，能看见记者举着写有“${next}”的提词卡。`,
    cabin: `座位卡属于 02 车 ${17 + n} 号铺。卡片背面写着「${flower}」。`,
    casefile: `行李签上只有姓氏「林」和${marks}道刻痕，花名一栏被雨水浸湿。`,
    witness: `教授递来一张便笺，上面压着${marks}道平行的印痕。`,
    bar: `餐券存根上的图案是${flower}花。服务员说那位客人没用晚餐。`.replace('花花', '花'),
    fixture: `手机时钟快了 ${ahead} 分钟。昨晚的画面右上角显示 23:${time + ahead}。请用校准后的时间查找区间。`,
    window: reasons[strip],
  }
  const options = {
    time: rotate(
      [min - 2, min, min + 3].map((k) => '22:' + pair(k)),
      n,
    ),
    voice: rotate([line + '，' + next, cut + '，不再公布', '立即公布，终止核验'], n),
    id: rotate(
      [flower + ' · ' + digits[(n + 1) % 6] + '道', names[(n * 5 + 1) % 6] + ' · ' + marks + '道', sign],
      n * 2,
    ),
    section: rotate(labels, n * 2),
  }
  const correct = {
    time: '22:' + pair(min),
    voice: line + '，' + next,
    id: sign,
    section: labels[strip],
  }
  const proof = Object.fromEntries(
    Object.entries(puzzles).map(([k, p]) => [
      k,
      { ...p, options: options[k], answer: options[k].indexOf(correct[k]) },
    ]),
  )
  proof.voice.question = `流传的片段听起来像“${cut}”。结合你拿到的原始记录，当时的讨论如何收尾？`
  proof.voice.explain = `确认原话为“${line}，${next}”。还差最后一环，找出那段被剪掉的现场背景声。`
  proof.section.explain = `实际拍摄于前一晚 23:${time}，地点在${labels[strip]}。这正是交接单中缺失的记录。`
  return { facts, proof, offset: [4, -6, 7, -3, 5, -7][n % 6] }
}
export function caseFile(s) {
  const n = (s.edition ?? 0) % 12
  return (cases[n] ??= makeCase(n))
}
export const proofFor = (s) => caseFile(s).proof[s.puzzle]
export function fact(s, k) {
  if (s.ops) return s.ops.proof[k]?.[1]
  if (s.hall) {
    if (k === 'exchange' && s.hall.proof?.method === 'trace') return '译审席查到了来件人的随身物品记录。'
    if (k === 'identify') return '来宾身份与手中的物品相符，已确认接应者。'
    return hallFacts[k]
  }
  return s.mode === 'tide' ? coastFact(s, k) : caseFile(s).facts[k]
}
export const caption = (s) => '档案 ' + pair((s.edition ?? 0) + 1)
