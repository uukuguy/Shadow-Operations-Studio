import { hub, bridgeClock } from './tide.js'

// All five phases take place on a continuous quay. Evidence, physical
// positions, active skills, the bridge and the tide carry over between them.
export const shoreKeys = ['towerLog', 'shipLog', 'exhibit']
export const coastPoints = {
  towerLog: {
    x: 202,
    y: 499,
    label: '灯塔值班簿',
    who: 1,
    time: 2.3,
    tip: '灯塔值班员可增加一次转桥调度。',
  },
  shipLog: {
    x: 1360,
    y: 424,
    label: '科考船日志',
    who: 2,
    time: 2.3,
    tip: '船员提供通行证，缩短巡逻员视距。',
  },
  exhibit: {
    x: 839,
    y: 160,
    label: '展厅底片',
    who: 0,
    time: 2.1,
    tip: '保留底片边框，在照片核验时显示偏移方向。',
  },
  westBeam: {
    x: 227,
    y: 436,
    label: '西侧发光',
    who: 2,
    time: 1.2,
    tip: '墨子留守灯塔，南北通桥时向东发出校准光。',
  },
  eastBeam: {
    x: 1341,
    y: 436,
    label: '东侧接光',
    who: 1,
    time: 1.2,
    tip: '白狐在科考船接光。西侧和东侧都要有人。',
  },
  reflector: {
    x: 1034,
    y: 792,
    label: '架设反光镜',
    who: 0,
    time: 2.4,
    side: true,
    tip: '让校准光绕开转桥，无需等待南北通桥。',
  },
  cameraDeck: {
    ...hub,
    label: '桥心取景',
    who: 0,
    time: 1.2,
    tip: '自动登桥，抵达桥心后等候岸上读数。',
  },
  gaugeNorth: {
    x: 692,
    y: 167,
    label: '读北岸潮尺',
    who: 1,
    time: 1.4,
    tip: '任一潮尺即可。两岸同时读数可在桥心冲印。',
  },
  gaugeSouth: {
    x: 823,
    y: 788,
    label: '读南岸潮尺',
    who: 2,
    time: 1.4,
    tip: '若另一岸已派人，再点这里可改为两岸同读。',
  },
  copyHub: {
    ...hub,
    label: '桥心冲印',
    time: 3.2,
    who: 0,
    tip: '两岸潮尺已对准。青龙在桥心独自冲印，再沿南北桥分送。',
  },
  transmit: {
    ...hub,
    label: '桥心发片',
    time: 1.1,
    who: 0,
    tip: '青龙留在桥心，等两岸就绪后沿桥送出照片。',
  },
  collectNorth: {
    x: 784,
    y: 162,
    label: '北馆收片',
    time: 1.2,
    who: 1,
    tip: '白狐在北端接片。三人同时留守，南北通桥须持续 2.5 秒。',
  },
  collectSouth: {
    x: 784,
    y: 758,
    label: '南埠收片',
    time: 1.2,
    who: 2,
    tip: '墨子在南端接片。桥转动时暂停传片，靠岸后自动重试。',
  },
  copyWest: {
    x: 247,
    y: 487,
    label: '灯塔冲印',
    time: 2.6,
    relay: 1,
    tip: '青龙和白狐在西岸合印。最后两份递交的间隔可放宽至 16 秒。',
  },
  copyEast: {
    x: 1338,
    y: 392,
    label: '船上冲印',
    time: 2.6,
    relay: 2,
    tip: '青龙和墨子在东岸合印。船员为最后的递交协调 12 秒通行。',
  },
  sendBoat: {
    x: 811,
    y: 870,
    label: '送至渡口',
    who: 0,
    time: 2.1,
    tip: '青龙在南埠递交副本。注意另一份的送达时间。',
  },
  signFox: {
    x: 810,
    y: 157,
    label: '交至北馆',
    who: 1,
    time: 2.1,
    tip: '白狐送达母片，与南埠递交间隔不超过 16 秒。',
  },
  signMo: {
    x: 810,
    y: 157,
    label: '交至北馆',
    who: 2,
    time: 2.1,
    tip: '墨子送达母片，与南埠递交间隔不超过 10 秒。',
  },
  wideShot: {
    x: 422,
    y: 794,
    label: '访谈摄影师',
    time: 2.5,
    side: true,
    tip: '可选 · 取回完整画幅，查明原照片为何被裁剪。',
  },
}
export const coastSteps = [
  [
    '潮声里的照片',
    '两份独立记录',
    '清晨六点，海事馆收到一张照片。图注说中美联合浮标试验已经中止，船正返港。可我在船上，记得我们才刚出航。请你们到灯塔、科考船和北馆，任选两处核实。',
    '点两个金标分头调查，打开「协同」试试自动对时。灯塔增加调度次数，船上有通行证，北馆有叠图提示。',
  ],
  [
    '海峡灯语',
    '接通东西两端的校准光',
    '船首还是船尾，只看局部很难分辨。墨子到西塔开灯，白狐到东船接光。两人站稳，等桥转到南北向，海面上就会出现拍照当天的标线。',
    '两人要同时留守 2 秒。派青龙架反光镜可以绕过挡光的转桥。也可以让他到西南角访谈摄影师。',
  ],
  [
    '一线平潮',
    '从桥心复拍',
    '原照片是在平潮时拍的。青龙带相机到桥心，岸边任选一人读潮尺。让两端都保持原位，等水面平静再拍一张。',
    '点桥心与任一潮尺，平潮时留守 2 秒。想在桥心直接冲印，就同时安排两岸读数，三人一起等平潮。',
  ],
  [
    '两份冲印',
    '选一处会合冲印',
    '放大看，船艉的白浪和照片里的航标对上了。要让双方各自复核，请带母片去灯塔暗房或船上影像室。需要两人一同在场。',
    '点一个金标会自动派两人。选灯塔，最后的递交窗口更长。选科考船，船员能帮忙安排短时通行。',
  ],
  [
    '同一刻的潮声',
    '分送南北两份照片',
    '母片交北馆归档，副本由青龙送到南边渡口，随船交给另一方代表。两边都要收到，才好一起更正图注。',
    '先派两人，再用 T 对时。若错过窗口，两处都能重新办理。可选的摄影师证词必须在送达第二份照片前取得。',
  ],
].map(([name, hint, intro, tip]) => ({ name, hint, intro, tip, area: '湾区海事馆' }))
export const delivery = ['transmit', 'collectNorth', 'collectSouth']
export const simultaneousReadings = (s) =>
  ['gaugeNorth', 'gaugeSouth'].every(
    (k) => s.found[k] || s.team[coastPoints[k].who].orders.some((o) => o.key === k),
  )
export const dispatchReady = (s) => !bridgeClock(s).turn && bridgeClock(s).q % 2 === 0
export const coastGoals = (s) => {
  const f = s.found
  const list = {
    16: shoreKeys,
    17: ['westBeam', 'eastBeam', 'reflector'],
    18: ['cameraDeck', 'gaugeNorth', 'gaugeSouth'],
    19: ['copyWest', 'copyEast', ...(s.stereo ? ['copyHub'] : [])],
    20: f.copyHub ? delivery : ['sendBoat', f.copyWest ? 'signFox' : 'signMo'],
  }[s.stage]
  return [...list, ...(s.stage === 16 ? [] : ['wideShot'])].filter((k) => !f[k])
}
export const signWindow = (s) => (s.found.copyWest ? 16 : 10)
export const beamReady = (s) => s.found.reflector || (!bridgeClock(s).turn && bridgeClock(s).q % 2 === 0)
export function coastHeading(s) {
  const f = s.found,
    c = bridgeClock(s)
  const sync = s.sync > 0 ? '正在同步 · ' + Math.max(0, 2 - s.sync).toFixed(1) + ' 秒' : ''
  switch (s.stage) {
    case 16:
      return ['核实两处记录　' + shoreKeys.filter((k) => f[k]).length + '/2', '三选二　·　转桥或沿岸']
    case 17:
      return [
        '东西接光　' + (+!!f.westBeam + +!!f.eastBeam) + '/2',
        sync || (beamReady(s) ? '光路已通 · 两端留守' : '等南北向或架反光镜'),
      ]
    case 18:
      return [
        simultaneousReadings(s)
          ? '两岸同读　' + (+!!f.cameraDeck + +!!f.gaugeNorth + +!!f.gaugeSouth) + '/3'
          : '桥心 + 任一潮尺　' + (+!!f.cameraDeck + +!!(f.gaugeNorth || f.gaugeSouth)) + '/2',
        sync || (c.flat ? '平潮剩余 ' + c.tideNext + ' 秒' : c.tideNext + ' 秒后平潮'),
      ]
    case 19:
      if (s.stereo) return ['双岸已校准 · 三选一', '西塔 / 东船 / 桥心冲印']
      return ['选一处合印 · 二选一', '西塔延时 / 东船引导通行']
    default:
      if (f.copyHub)
        return [
          '南北传片　' + delivery.filter((k) => f[k]).length + '/3',
          s.sync
            ? '传片中 · ' + Math.max(0, 2.5 - s.sync).toFixed(1) + ' 秒'
            : '三人留守 · 南北通桥 2.5 秒',
        ]
      return [
        f.sendBoat ? '母片送往北馆' : f.signMo || f.signFox ? '副本送到南埠' : '南北两端分别递交',
        s.sealTime
          ? '待递交 · 余 ' + Math.ceil(s.sealTime) + ' 秒'
          : '两端相隔不超过 ' + signWindow(s) + ' 秒',
      ]
  }
}
export function coastFact(s, k) {
  const info = {
    towerLog: '值班簿上写着「发航灯亮」。灯塔同意再调度一次转桥。',
    shipLog: '船长记下第一枚浮标下水的位置。临时通行证已发给全队，巡逻视距缩短。',
    exhibit: '展厅提供了带定位十字的底片边框，可辨认原图的偏移方向。',
    westBeam: '西塔发光设备已就位，墨子正在留守。',
    eastBeam: '东岸感光板已经装好，白狐正在留守。',
    reflector: '反光镜已架好。现在东西两岸无论转桥朝向都可以接通。',
    cameraDeck: '取景器已固定在转桥中心。',
    gaugeNorth: '北岸潮尺与取景器对时成功。',
    gaugeSouth: '南岸潮尺与取景器对时成功。',
    wideShot: '摄影师出示未裁切的全景照。图注把出航写成返航，裁掉了刚被放下的浮标。',
    copyWest: '灯塔暗房交给白狐一套母片，双方同意将递交间隔放宽到 16 秒。',
    copyHub: '两岸潮尺给出了同一条水平线。青龙在桥心完成了双份冲印。',
    transmit: '桥心收发器校准完毕。',
    collectNorth: '白狐就位，北馆接片。',
    collectSouth: '墨子就位，南埠接片。',
    copyEast: '母片交给墨子。船员请工作人员引导全队通行 12 秒。',
    sendBoat: '渡船收到副本。',
    signFox: '白狐已交存母片。',
    signMo: '墨子已交存母片。',
  }
  return info[k]
}
// The optical print is a small two-axis registration problem. Each file
// uses a different non-zero offset. Both controls must match at once.
export function registration(s) {
  const n = s.edition
  return { x: [-3, 2, 4, -2, -4, 3][n % 6], y: [2, -3, 1, -2, 3, -1, -2, 1, -3, 2, -1, 3][n % 12] }
}
export function matching(s) {
  const src = registration(s)
  return src.x === s.print.x && src.y === s.print.y
}
export function coastTask(s, k) {
  const f = s.found
  f[k] = true
  s.events.push({ type: 'evidence', key: k })
  if (k === 'towerLog') s.tide.tokens++
  if (k === 'wideShot') s.clue = true
  if (s.stage === 16 && shoreKeys.filter((n) => f[n]).length === 2) {
    s.source = shoreKeys.find((n) => !f[n])
    return true
  }
  if (k === 'copyEast' || k === 'copyWest' || k === 'copyHub') {
    if (k === 'copyEast') for (const g of s.guards) g.chat = 12
    s.exit = k
    return true
  }
  if (s.stage === 20 && !f.copyHub && k !== 'wideShot') {
    if (f.sendBoat && (f.signFox || f.signMo)) {
      s.end = 'won'
      s.events.push({ type: 'won' })
    } else s.sealTime = signWindow(s)
  }
  return false
}
export function coastExpiry(s) {
  for (const k of ['sendBoat', 'signMo', 'signFox']) delete s.found[k]
  s.events.push({ type: 'coastExpired' })
}
export function coastSync(s) {
  const transfer = s.stage === 20 && s.found.copyHub
  if (s.stage !== 17 && s.stage !== 18 && !transfer) return false
  const beams = s.stage === 17
  const keys = transfer
    ? delivery
    : beams
      ? ['westBeam', 'eastBeam']
      : ['cameraDeck', 'gaugeNorth', 'gaugeSouth']
  const f = s.found
  for (const k of keys) {
    const p = coastPoints[k],
      a = s.team[p.who]
    if (f[k] && Math.hypot(a.x - p.x, a.y - p.y) > 20) delete f[k]
  }
  // A second gauge order explicitly opts into stereo. An interrupted
  // read must never inherit seconds accrued with only one shore present.
  const stereo = s.stage === 18 && simultaneousReadings(s)
  const ready = transfer
    ? delivery.every((k) => f[k]) && dispatchReady(s)
    : beams
      ? f.westBeam && f.eastBeam && beamReady(s)
      : f.cameraDeck &&
        (stereo ? f.gaugeNorth && f.gaugeSouth : f.gaugeNorth || f.gaugeSouth) &&
        bridgeClock(s).flat
  if (s.stage === 18 && stereo !== !!s.readingBoth) {
    s.readingBoth = stereo
    s.sync = 0
  }
  s.sync = ready ? s.sync + 1 / 30 : 0
  if (s.sync < (transfer ? 2.5 : 2) - 1e-7) return false
  if (transfer) {
    s.end = 'won'
    s.events.push({ type: 'won' })
    return false
  }
  if (beams) return true
  s.stereo = stereo
  s.print = { x: 0, y: 0 }
  s.puzzle = 'lens'
  s.events.push({ type: 'puzzle' })
  return false
}
