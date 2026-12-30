import {
  unlockedEntries,
  chime,
  perk,
  playback,
  hasRelay,
  bothReceipts,
  frontHandoff,
  roofEntry,
} from './connections.js'
import { episode } from './episodes.js'
import { copyReady, hallStep } from './atrium.js'
import { hallStory } from './summit.js'
import { coastHeading } from './coast.js'
import { supplements } from './district.js'
import { operatives, stationKeys, points, objectives, routeNames, steps } from './level.js'
import { railClock, carOf, receivingDesk } from './rail.js'

export const advanced = [
  [
    ['疾行', '全队移动加快 45%，持续 6 秒。', 6, 23],
    ['临场应变', '立即消除全队 60% 的关注度，已触发的警报仍会计入成绩。', 0, 26],
    ['观察哨', '标出所有巡逻路线，并使队员在远距离的暴露速度减半，持续 12 秒。', 12, 26],
  ],
  [
    ['寒暄', '与最近的巡逻员交谈 7 秒，交谈期间对方暂停观察。须在 330 范围内。', 7, 22],
    ['随行证', '让白狐周围 260 范围内的同伴共享临时通行证，持续 7 秒。', 7, 27],
    ['快速问询', '全队的目标互动时间减半，持续 12 秒。时间窗口不变。', 12, 25],
  ],
  [
    ['便携屏风', '在墨子脚下展开临时遮挡，保护半径 135 内的队员 9 秒。', 9, 25],
    ['设备维护', '将三人的主技能冷却各缩短 12 秒。', 0, 33],
    ['夜行灯', '短时调暗墨子周围 520 范围内的照明，降低巡逻视距，持续 9 秒。', 9, 28],
  ],
]
export const kitNames = (i) => [operatives[i].skill, ...advanced[i].map((t) => t[0])]
export const evidence = {
  till: '便利店打印了一张晚班存根，背面写着车辆班次。',
  cabSlip: '车票与收银时间吻合。司机会在撤离时请路口的值班人员协助引导交通。',
  stationLog: '车站交接表显示，海港区的值班人员会提前四秒开始交接。',
  pressDesk: '接待员找到了遗失物登记。请青龙凭登记号到东侧前台领证。',
  pressPass: '采访证补领完成。队员以获准采访的身份出入公共区，受到的关注范围缩小。',
  podium: '讲台试音与录音的混响位置吻合。',
  editor: '许记者的速记稿已由她本人复读，断句清晰。',
  console: '调音台的原声与现场试录完全同步。',
  bulletin: '进站记录显示，前一晚 23:34 至 23:40 过隧道，23:40 至 23:51 走跨海大桥，之后停靠山麓站。',
  passenger: '一位同行的速记员交出了会议原始笔记，足以独立证明录音曾被剪接。',
  relayCafe: '白狐在餐车把会议签章交给青龙。',
  relayCase: '墨子在行李车转交乘务签章，并为餐车安排了值班签收。',
  meet4: '列车长在观景车核对了两端的签章，凭证完整。',
  meet5: '列车长在客车确认交接资料的来源，凭证完整。',
  reserve: '列车长会在 04 车等候 35 秒，请安排两人前往。',
  seal: '参会方签章已确认。',
  dispatch: '乘务核验已完成。陆遥把车票存根单独夹进值班簿。背面的两道红线还在。',
}
export const puzzles = {
  time: {
    title: '还原报站时间',
    face: 3,
    question: '录音里有清晰的末班车广播。根据两份证词，广播发生在几点？',
    keys: stationKeys,
    explain: '广播响起时，酒店的挂钟慢了三分钟。录音上的时间戳来自这座挂钟。',
  },
  voice: { title: '找回消失的半句话', face: 4, keys: ['logbook', 'interview', 'projector'] },
  section: {
    title: '确定交接地点',
    face: 5,
    question: '教授昨晚的手机影像截取自哪个路段？核对画面细节或根据站务记录推算。',
    keys: ['fixture', 'bulletin', 'window'],
  },
  id: {
    title: '核验自愿交接人',
    face: 4,
    question: '教授与记者约定了花名和刻痕数。哪一组能同时对上座位卡、行李签与餐券？',
    keys: ['cabin', 'casefile', 'witness', 'bar'],
    explain: '身份已确认。还需要核实教授登车后的一段影像。',
  },
}
export const missionName = (s) =>
  episode(s)?.name ||
  (s.mode === 'summit'
    ? '请君入镜'
    : s.mode === 'tide'
      ? '潮汐回廊'
      : s.mode === 'rail'
        ? '午夜特快'
        : '霓虹之下')
export const number = (s) =>
  episode(s)
    ? String(episode(s).number).padStart(2, '0')
    : s.mode === 'summit'
      ? '04'
      : s.mode === 'tide'
        ? '03'
        : s.mode === 'rail'
          ? '02'
          : '01'
export function heading(s) {
  if (s.ops) {
    const board = episode(s).board(s)
    return [board.title, board.task]
  }
  if (s.hall) {
    const h = s.hall
    const n = Number(!!s.found.proofCn) + Number(!!s.found.proofEn)
    return [
      copyReady(s) ? '青龙 · 签发正本即结案' : '核对两版声明 ' + n + '/2',
      h.alarm
        ? '替换页即将上台 · 尽快签发'
        : h.identified
          ? '接应者已确认'
          : h.proof
            ? '已取证 · 请指认接应者'
            : h.drop != null
              ? '追查译审席回执'
              : '可选 · 观察红夹的去向',
    ]
  }
  if (s.mode === 'tide') return coastHeading(s)
  if (frontHandoff(s))
    return ['01 白狐 / 08 青龙 · 任选一处', s.clue ? '额外证词已收集' : '可选 · 05 车乘客证词']
  let k = objectives(s).filter((k) => !points[k].side)
  const supply = k.map((x) => points[x].label)
  switch (s.stage) {
    case 0:
      return ['与便利店外的黄伞记者接头', s.clue ? '已取得快艇航线' : '可选 · 收集隐秘情报']
    case 4:
      return ['核实两条时间线索  ' + (3 - k.length) + '/2', '分派队员 · 三选二']
    case 1:
      return ['选择一条酒店入口', unlockedEntries(s) || '正门 / 礼宾 / 检修通道']
    case 2:
      return [
        s.window ? '前台取证 · ' + Math.ceil(s.window) + ' 秒' : '协作取回前台录音',
        playback(s)
          ? '自动回放 · 可单人取证'
          : chime(s)
            ? (chime(s).active ? '报时中 · 巡逻暂停 ' : '距报时暂停巡逻 ') + chime(s).left + ' 秒'
            : '一人留守钢琴，一人前往前台',
      ]
    case 5:
      return ['核实原始发言 · 三选一', '签收单 / 证人 / 放映机']
    case 6:
      return [
        '三个点同时留守 · ' + Math.min(3, 3 - k.length) + '/3',
        s.sync > 0 ? '同步采集 ' + Math.ceil(3 - s.sync) + ' 秒' : '三人就位后保持 3 秒',
      ]
    case 14:
      return [
        s.found.fixture
          ? '02 站务消息 / 04 观景窗'
          : s.found.window || s.found.bulletin
            ? '墨子 · 校准 06 车时钟'
            : '核实列车路段',
        '06 车时钟 + 02 或 04 车',
      ]
    case 15: {
      if (hasRelay(s))
        return [
          s.found.relayCafe ? '06 车 · 青龙与墨子接力' : '03 车 · 青龙与白狐接力',
          s.found.relayCase ? '值班签收 · 无需等开餐' : '已签收 1/2 · 可直接交接',
        ]
      const d = receivingDesk(s)
      return [
        '04 / 05 会合或 03 + 06 接力',
        d.both
          ? '04、05 均可签收 · ' + d.both + ' 秒'
          : '签收台在 0' + d.coach + ' 车　' + (d.held ? '预约 ' : '') + d.remaining + ' 秒',
      ]
    }
    case 7:
      return [
        s.found.cabSlip ? '票据已核实' : s.found.till ? '等候红灯，核对车票' : '便利店小票与出租车票',
        s.found.cabSlip ? '已解锁交通协助' : '墨子查收 · 白狐等候',
      ]
    case 8:
      return [s.found.stationLog ? '已取得换班表' : '向站务员调取换班表', '每 16 秒一趟地铁']
    case 9:
      return [
        s.found.pressPass ? '采访证已补领' : s.found.pressDesk ? '去东侧签领' : '补领采访证',
        '白狐询问 · 青龙签领',
      ]
    case 3:
      return [
        '全员撤离  ' + s.team.filter((a) => a.gone).length + '/3',
        s.clue ? '接应车或快艇' : '西侧接应车',
      ]
    default:
      return [
        supply.join(' · '),
        s.sealTime
          ? '凭证有效期 ' + Math.ceil(s.sealTime) + ' 秒'
          : s.stage === 10
            ? '白狐 02  /  墨子 06'
            : s.stage === 11
              ? '餐车 · ' + (railClock(s).dining ? '营业中' : railClock(s).mealChange + ' 秒后开放')
              : s.stage === 12
                ? '两处签章相隔不超过 25 秒'
                : s.clue
                  ? '额外证词已收集'
                  : '可选 · 05 车乘客证词',
      ]
  }
}
export function briefing(s) {
  if (s.ops) return episode(s).intro
  if (s.hall) return hallStep.intro
  if (frontHandoff(s))
    return '两枚签章在餐车收齐，白狐就在青龙身旁。她可以凭座位卡把原件交给 01 车的代表，也可以让青龙照原计划去 08 车露台交接。'
  if (s.stage === 6 && roofEntry(s))
    return roofEntry(s).text + '三人分别在讲台、记者席和调音台就位，保持三秒，录下喷泉回声。'
  if (s.stage === 19 && s.stereo)
    return '南北潮尺与船艉的白浪都对上了。青龙可以直接在桥心冲印，再从转桥把照片传给两岸。也可以沿用灯塔或船上的暗房。'
  if (s.stage === 20 && s.found.copyHub)
    return '两张照片从桥心同时出发。青龙守在发片器旁，白狐到北端，墨子到南端。请在南北通桥时稳住 2.5 秒。'
  if (s.stage === 15 && hasRelay(s))
    return s.found.relayCase
      ? '墨子已帮忙联络餐车，白狐和青龙在 03 车随时可以签收。办完后，白狐还可以带原件回 01 车。'
      : '还差乘务签章。请让青龙与墨子在 06 车交接。'
  if (s.stage === 15 && s.flex)
    return '两份签章在一秒内办妥。35 秒内，04、05 车都能会合，餐车也能随时值班签收。也可以让青龙到 03 和 06 车分别接力。'
  if (s.mode === 'city' && s.stage === 0)
    return '我是林闻川。有人剪接了中美代表闭门会谈的录音。原件在我手上，酒店还有一份备份。请你们协助核验。便利店外，许记者撑着黄伞，伞柄上缠着蓝线。'
  if (s.mode === 'city' && s.stage === 1)
    return '时间对上了。三条入口都能进酒店，广场找到的线索还能派上用场。看金标旁的字，再选一条路。'
  if (s.mode === 'city' && s.stage === 2)
    return (
      routeNames[s.entry] +
      ' · ' +
      (perk(s) ||
        {
          hotel: '钢琴开启 15 秒取证窗口。',
          concierge: '已约好接待，入场后 12 秒内巡逻员会与礼宾员交谈。',
          service: '维修模式把取证窗口延长至 25 秒。',
        }[s.entry]) +
      (playback(s) ? '' : '派一人留在钢琴旁，另一人去前台。')
    )
  return steps[s.stage].intro
}
export function allowedCar(s, id, x) {
  if (s.mode !== 'rail') return true
  const i = carOf(x)
  if (i === 0) return id === 1 && s.found.cabin
  if (i >= 6) return s.found.casefile && (id === 2 || s.stage === 13)
  return true
}
export function endText(s) {
  if (s.ops) return episode(s).story(s)
  if (s.hall) return hallStory(s)
  if (s.mode === 'tide') {
    if (s.found.copyHub)
      return (
        (s.clue
          ? '同一片海 · 两岸都收到了浮标下水的完整画幅。'
          : '南北同刻 · 两岸收到了同一时间的复拍照片。') +
        '白狐与墨子同时确认收件。海事馆撤回了返港图注，代表们一起把出航时间写进档案。'
      )
    if (s.clue && !s.errors && !s.alarms)
      return '同一片海 · 两份原图同时亮起。许晴带来的完整画面里，第一枚联合浮标刚刚入水。双方代表把试验的第一组观测值一同写进了公报。'
    if (s.clue) return '画外的浮标 · 摄影师补全原图，两边一起更正图注。联合试验如期公布。'
    return '出航 · 复拍证实船正在驶出港口。双方撤回错误图注，等待摄影师提供完整画幅。'
  }
  if (s.mode === 'city' && supplements(s) === 4)
    return '四方印证 · 车票、换班表、采访证与全景底片补全了整夜的时间线。双方代表共同署名澄清，林教授带着原件登上了午夜特快。'
  if (s.mode !== 'rail')
    return '三名队员均已安全撤离。原始录音澄清了峰会前的误会。林教授正携带另一份记录乘坐午夜特快。'
  if (bothReceipts(s))
    return (
      '流动接力 · ' +
      (s.relayFirst === 'relayCase' ? '从行李车到餐车，' : '从餐车到行李车，') +
      '青龙亲手收齐两枚签章。' +
      (s.exit === 'front'
        ? '白狐凭座位卡回到 01 车，当面把原件交给代表。'
        : '青龙把原件送到了 08 车。') +
      (s.clue
        ? '同行乘客的笔记和两份签章彼此印证，原文赶在抵站前得到确认。'
        : '还需一份独立证词，才能正式发布。')
    )
  if (s.clue && !s.errors && !s.alarms)
    return '双份见证 · 原件和速记稿由两位代表共同签收。峰会如期举行，许记者在黎明前澄清了谣言。'
  if (s.clue) return '交叉核实 · 有了同行乘客的独立证词，双方代表接受了复核结果。'
  return '赶在黎明前 · 原件已送达。缺少独立证词，代表们决定先推迟发布会，等待后续核验。'
}
