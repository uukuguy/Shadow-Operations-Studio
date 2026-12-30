// The atrium is one continuous space. The navigation footprints are at shoe
// level. Glass rails, planter rims and low furniture do not stop a sightline.
export const hallStage = 21
export const halls = [
  { key: 'salon', name: '休息厅', short: '西厅', x: 281, y: 473, listen: { x: 244, y: 614 }, side: -1 },
  { key: 'circle', name: '圆展厅', short: '圆厅', x: 793, y: 524, listen: { x: 965, y: 572 }, side: 1 },
  { key: 'sky', name: '玻璃廊桥', short: '廊桥', x: 1333, y: 427, listen: { x: 1368, y: 589 }, side: 1 },
]
export const copies = [
  { x: 480, y: 239, name: '西侧译审席' },
  { x: 1114, y: 226, name: '东侧译审席' },
]
export const personas = [
  {
    name: '唐榆',
    job: '随团记者',
    prop: '白瓷杯',
    signal: '接过纸页时，另一只手端着白瓷杯。',
    color: '#66ddbd',
  },
  {
    name: '闻哲',
    job: '同声传译',
    prop: '银色耳机',
    signal: '接过纸页前，他扶了一下银色耳机。',
    color: '#81c7ff',
  },
  {
    name: '周柏',
    job: '摄影记者',
    prop: '黑色相机',
    signal: '纸页从黑色相机的背带旁掠过。',
    color: '#ffa977',
  },
]
export const profiles = [
  {
    name: '谨慎',
    memo: '见过核验人员，宁可绕远。',
    span: 18,
    limit: 0.55,
    patience: 3,
    inertia: 8,
    bias: 1.14,
    scan: 1,
  },
  {
    name: '冒险',
    memo: '在意路程，接近开场时尤其大胆。',
    span: 11,
    limit: 0.87,
    patience: 1,
    inertia: 16,
    bias: 0.81,
    scan: 0.83,
  },
  {
    name: '多疑',
    memo: '反复确认来路，记得久，也容易改道。',
    span: 24,
    limit: 0.62,
    patience: 2,
    inertia: 5,
    bias: 1.13,
    scan: 1.3,
  },
  {
    name: '沉稳',
    memo: '宁可多等几秒，也要等人群散开。',
    span: 16,
    limit: 0.68,
    patience: 7,
    inertia: 12,
    bias: 0.96,
    scan: 1.14,
  },
]
export const hallSkills = [
  {
    skill: '公开亮证',
    icon: 'eye',
    duration: 8,
    cd: 13,
    info: '8 秒内展示核验证。送稿人亲眼看到才会避让。可赶在递纸时亮证，让他露出破绽。',
  },
  {
    skill: '随团翻译',
    icon: 'mask',
    duration: 19,
    cd: 25,
    info: '19 秒内混入采访团。近身不易引起注意，目击范围扩大到 290，可在交接后随行核实来源。',
  },
  {
    skill: '转动展屏',
    icon: 'layers',
    duration: 2,
    cd: 9,
    info: '让两面展屏转过 90°，改变视线并打开或关闭中央通道。有人经过时会等他走开。',
  },
]
export const hallStarts = [
  [485, 725],
  [1060, 722],
  [613, 754],
]
// Qinglong has a different accreditation post in each case file. The
// first demonstration's badge from the west won't always guide him east.
const checkpoints = [
  hallStarts[0],
  [1336, 545],
  [766, 479],
  [1028, 604],
  [506, 515],
  [541, 553],
  [642, 503],
  [994, 535],
  [283, 586],
  [1316, 530],
  [482, 604],
  [624, 521],
]
export const dutyPosts = (edition) => [checkpoints[edition % 12], hallStarts[1], hallStarts[2]]
const job = (x, y, who, label, time, side = false, extra = {}) => ({
  x,
  y,
  who,
  label,
  time,
  side,
  ...extra,
})
export const hallPoints = {
  proofCn: job(347, 695, 2, '核对中文稿', 3.6),
  proofEn: job(1235, 707, 1, '核对英文稿', 3.2),
  approve: job(796, 228, 0, '签发正本', 3.4),
  liftDoor: job(241, 219, 0, '穿过电梯', 1.9, true),
  pressCam: job(1352, 695, 2, '架设机位', 2.4, true),
  ...Object.fromEntries(
    halls.map((p, i) => [
      'listen' + i,
      job(p.listen.x, p.listen.y, 1, p.short + '旁听', 0.3, true, { remote: true }),
    ]),
  ),
  ...Object.fromEntries(
    copies.map((p, i) => ['trace' + i, job(p.x, p.y, 1, p.name.slice(0, 2) + '查验', 1.7, true)]),
  ),
}
export const hallStep = {
  name: '玻璃穹顶',
  area: '国际会展中心',
  hint: '核对两版声明，查明接应者',
  intro:
    '距中美联合发布会开场还有片刻。核对中文底稿和英文译稿，再由青龙签发。红夹送稿人混进了采访团。签发前可追查他手里的替换页。',
}
export const copyReady = (s) => !!(s.found.proofCn && s.found.proofEn)
export const ongoing = (h) => !['depart', 'box', 'delivery', 'gone', 'abandon'].includes(h.phase)
export const hallLeft = (s) => Math.max(0, (s.hall.deadline - s.tick) / 30)
export function hallGoals(s) {
  const h = s.hall
  const items = []
  if (!s.found.proofCn) items.push('proofCn')
  if (!s.found.proofEn) items.push('proofEn')
  if (copyReady(s)) items.push('approve')
  if (ongoing(h)) {
    if (!s.found.pressCam) items.push('pressCam')
    if (!s.found.liftDoor) items.push('liftDoor')
    items.push('listen0', 'listen1', 'listen2')
  }
  if (h.drop != null && !h.traced && (h.phase === 'depart' || h.phase === 'box'))
    items.push('trace' + h.drop)
  return items
}
export const hallFacts = {
  margin:'红夹纸边上有晚报的排字章。七路电车，17:40，铃响后付印。',
  proofCn: '中方代表确认，中文底稿写的是「共同发布」。',
  proofEn: '美方联络员确认，双方只同意联合发布这一版译文。',
  pressCam: '主摄已架设，转到研判面板可以切换取景区域。',
  liftDoor: '青龙从电梯侧门离开。只有看见进厢的人才会判断他已上楼。',
  exchange: '一张带红色页眉的译稿从文件夹里抽出。',
  film: '主摄在交接时拍到了替换页。',
  trail: '两版译稿的校印编号已对上。替换页没有双方签章。',
  feint: '纸页刚刚伸出，又被蓝色会议手册替换。',
  steer: '送稿人看过核验队员后，放弃了原本更中意的地点。',
}
export const gate = [770, 378, 816, 378, 816, 402, 770, 402]
export const panels = [
  { x: 681, y: 390 },
  { x: 905, y: 390 },
]
const island = ({ x, y }) =>
  Array.from({ length: 16 }, (_, i) => [
    Math.round(x + 102 * Math.cos((i * Math.PI) / 8)),
    Math.round(y + 60 * Math.sin((i * Math.PI) / 8)),
  ]).flat()
export const hallFootprints = [
  [
    0, 0, 1586, 0, 1586, 157, 1464, 159, 1464, 210, 1252, 210, 1242, 171, 1203, 173, 1203, 199, 1087,
    199, 1087, 167, 1069, 167, 1069, 210, 518, 210, 503, 178, 499, 200, 406, 200, 406, 174, 370, 174,
    370, 158, 0, 158,
  ],
  [0, 158, 93, 158, 88, 245, 53, 319, 54, 372, 0, 374],
  [151, 155, 325, 155, 320, 201, 154, 201],
  [
    0, 330, 68, 330, 87, 402, 93, 500, 219, 514, 215, 441, 177, 419, 197, 366, 281, 344, 277, 303, 219,
    295, 157, 329, 92, 361, 146, 253, 441, 253, 449, 230, 126, 230, 60, 314, 0, 321,
  ],
  [80, 386, 181, 311, 246, 291, 297, 318, 264, 351, 219, 354, 162, 385, 164, 421, 86, 426],
  [86, 451, 198, 465, 223, 493, 205, 518, 87, 510],
  [201, 394, 222, 375, 293, 377, 314, 405, 305, 434, 218, 435, 201, 420],
  [307, 309, 379, 293, 409, 308, 396, 357, 304, 359],
  [445, 233, 463, 234, 403, 564, 378, 563, 397, 480],
  [0, 476, 86, 479, 82, 517, 169, 520, 166, 574, 0, 574],
  [319, 525, 391, 511, 390, 569, 318, 569],
  [1110, 240, 1130, 238, 1220, 563, 1200, 572],
  [1146, 287, 1198, 287, 1198, 320, 1160, 320],
  [1330, 275, 1382, 275, 1380, 328, 1335, 328],
  [1206, 496, 1268, 491, 1279, 557, 1253, 576, 1212, 566],
  [1474, 474, 1586, 465, 1586, 583, 1471, 572],
  [1451, 183, 1586, 172, 1586, 477, 1504, 482],
  [0, 606, 134, 608, 155, 707, 145, 778, 189, 823, 185, 909, 119, 961, 0, 974],
  [179, 748, 392, 742, 405, 800, 177, 813],
  [1455, 611, 1586, 588, 1586, 967, 1405, 941, 1380, 841, 1440, 788],
  [1186, 739, 1284, 739, 1284, 766, 1186, 766],
  [1339, 725, 1365, 725, 1365, 747, 1339, 747],
  [1258, 777, 1415, 764, 1425, 822, 1253, 822],
  [0, 943, 1586, 943, 1586, 992, 0, 992],
  ...panels.map(island),
]
export const hallPhases = {
  enter: '入场',
  survey: '观察入口',
  go: '前往会面',
  hold: '等待机会',
  check: '回头确认',
  offer: '正在递页',
  release: '已经交接',
  recoil: '抽回文件',
  map: '改问路线',
  rethink: '重新选路',
  depart: '转交途中',
  box: '核对页码',
  delivery: '前往发布台',
  abandon: '已放弃接头',
  gone: '已离场',
}
export function sessionAt(tick) {
  const t = (tick / 30) % 64
  return t < 13 ? '记者签到' : t < 25 ? '代表抵达' : t < 43 ? '茶歇' : t < 55 ? '会场开放' : '准备直播'
}
