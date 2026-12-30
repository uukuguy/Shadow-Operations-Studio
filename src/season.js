import { historyFor } from './lineage.js'
export const volumes = [
  ['01—03', '潮声', '拼回一句话、一段旅程和一张照片。'],
  ['04—06', '两面', '看他们交换了什么，猜他们漏掉了什么。'],
  ['07—09', '换席', '换一双眼睛，重走你以为看懂的现场。'],
  ['10—12', '回声', '三封来信，三点灯光，一份没有句号的记录。'],
]
export const reached = (records, key) => !!(records[key]?.clears || records[key + 'X']?.clears)
export const folders = [
  'city',
  'rail',
  'tide',
  'summit',
  'oriole',
  'foundry',
  'aperture',
  'ferry',
  'rehearsal',
  'letters',
  'beacon',
  'hearing',
]
// Only the most recently closed chapter sets the next campaign difficulty.
// A replay in the archive, a drill or an abandoned operation cannot change it.
export function continueExpert(records) {
  const facts = historyFor(records, 13)
  return !!Object.values(facts).reduce(
    (last, mark) => ((mark.serial || 0) > (last?.serial || 0) ? mark : last),
    null,
  )?.expert
}
export function seasonTally(records) {
  const closed = folders.filter((k) => reached(records, k))
  const next = folders.find((k) => !reached(records, k))
  const medal = folders.filter((k) => records[k]?.challenge || records[k + 'X']?.challenge).length
  const heads = new Set()
  for (const k of ['hearing', 'hearingX'])
    for (const pair of Object.keys(records[k]?.routes || {})) {
      const decision = pair.split('-')[1]
      if (['voice', 'name', 'blank'].includes(decision)) heads.add(decision)
    }
  return { closed: closed.length, next, medal, heads: heads.size }
}
export const hasExtra = (recording) => folders.slice(0, -1).every((k) => recording?.ops?.context?.[k])
export function jumps(records, hard) {
  const tally = seasonTally(records)
  const n = tally.closed === 12 ? '十二关已完成' : '已完成 ' + tally.closed + ' / 12'
  const hidden =
    records.hearing?.logs?.some((e) => hasExtra(e.recording)) ||
    records.hearingX?.logs?.some((e) => hasExtra(e.recording))
  const album = hidden
    ? '已归档 · 尾声第八页'
    : reached(records, 'hearing')
      ? tally.closed === 12
        ? '重返听证厅，读完尾声，打开最后一页。'
        : '集齐前十一份案卷，再进听证厅，尾声会多一页。'
      : ''
  return `<section class="seasonStrip">
  <div><b>第一季　回声之前</b><span>${n}　·　挑战 ${tally.medal} / 12　·　结局 ${tally.heads} / 3</span></div>
  <nav aria-label="选择篇章">${volumes
    .map(([part, title, desc], i) => {
      const slots = folders.slice(i * 3, i * 3 + 3).map((k) => records[k + (hard ? 'X' : '')]?.best)
      return `<button type="button" data-cmd="moveTo${i}" title="${desc}"><strong>${part}</strong>${title}<span aria-hidden="true">${slots.map((done) => `<i class="${done ? 'lit' : ''}"></i>`).join('')}</span></button>`
    })
    .join('')}</nav>${album ? '<small class="albumNote">' + album + '</small>' : ''}</section>`
}
export function chapterNote(i) {
  const [part, title, desc] = volumes[i]
  return `<div id="act-${i}" class="actLine" tabindex="-1"><span>${part}</span><b>${title}</b><small>${desc}</small></div>`
}
export const extraFiles = [
  [
    '送稿人',
    '会展中心 · 红夹子',
    '他很少站在会展中心的正门。手里的夹子只装得下一张纸，换手时总要用指尖摸一下书脊。',
    ['summit'],
  ],
  [
    '顾南桥',
    '晚报编辑 · 黄雀',
    '有人十年不换一顶帽子。顾南桥三十年没换过一支笔。他说，干这行，总得有一样东西认得出你。',
    ['aperture', 'foundry', 'letters'],
  ],
  [
    '段砚',
    '晚报校对员',
    '眼镜腿上缠着两段胶布。校样看过三遍，他还会拿开眼镜，用手指从最后一个字倒着读回去。',
    ['aperture', 'letters'],
  ],
  [
    '林乔安',
    '美方海洋项目联络员',
    '熟悉两种语言。每逢谈判涉及人名，她习惯把同传耳机扶正，问当事人想被怎样称呼。',
    ['aperture', 'ferry', 'rehearsal', 'letters', 'hearing'],
  ],
  [
    '沃德',
    '图片社摄影师',
    '海风里长大的美国摄影师。他从不用一张照片交差，快门一按就是三张。中间那张，才是他准备发表的。',
    ['ferry', 'beacon'],
  ],
  [
    '陈弦',
    '先声值班主编',
    '做了十五年天气预报。她最早签发的一条更正，是把「有雨」改成「局部有雨」。那年气象台外只停着一辆自行车，车座是湿的。',
    ['hearing'],
  ],
]
// Only chapters in a player's own archive can add testimony. A direct
// start at the finale reveals no interview from a skipped earlier day.
export function personal(id, records) {
  const c = historyFor(records, 13)
  const entries = [
    [
      ['city', '先校表。晚三分钟，听起来就像是另一个晚上。'],
      [
        'foundry',
        c.foundry?.keeper === 'solo'
          ? '那一栏，我写了自己的名字。'
          : '把半枚章交给别人，等于让别人随时都能回来问我话。',
      ],
      [
        'rehearsal',
        c.rehearsal?.quiet
          ? '我答应她爸，会让她保住那份工作。后来才想起来，我没问过她。'
          : '我让别人替她念一张纸。把同意书交回去的时候，我才发现少了谁的签名。',
      ],
      [
        'hearing',
        c.hearing?.exit === 'name'
          ? '她等到门开才站起来。她的笔记本，还是空的。'
          : '她说谢谢。我还欠她一句对不起。',
      ],
    ],
    [
      ['oriole', '存根是我的字，时间也对。麻烦你把纸翻过来。'],
      [
        'foundry',
        c.foundry?.keeper === 'solo'
          ? '我把钥匙留给了墨子。窗台上有一盆栀子，两天浇一次。'
          : '章留在纸上。我申请撤下去的人名，留在我这里。',
      ],
      ['aperture', '报纸举到什么高度，能刚好遮住一张脸？老顾教我量过。'],
    ],
    [
      ['rail', '旅客有时会把座位卡丢在桌上，列车长不会。所以我总去找她。'],
      [
        'rehearsal',
        c.rehearsal?.full
          ? '他的耳机大了一格。我当着他的面，调到了自己合适的位置。'
          : '我把那两道空白也一起录了进去。',
      ],
      ['beacon', '玻璃另一边，三只浮标还在一明一灭。'],
    ],
    [
      ['aperture', '我写得下自己的名字。'],
      [
        'ferry',
        c.ferry?.live ? '我出席。我爸会在电视上认出我的声音，没关系。' : '不在场，也能亲手交出声明。',
      ],
      [
        'hearing',
        {
          voice: '他们让我挑一位代笔人。我挑了自己。',
          name: '他在里面答了整夜的问题。我在外面，终于想好要问他什么。',
          blank: '我交过最大的稿子，是一张没有人的海。',
        }[c.hearing?.exit],
      ],
    ],
    [
      ['city', '水声没断，说话声却突然少了一截。'],
      ['rail', '我在车上睡了一会儿。醒来时，原件还在，两枚章也都在。'],
    ],
    [
      [
        'rail',
        c.rail?.relay
          ? '有人穿过好几节车厢，只为让我再签一遍。'
          : '上一个班次有人替朋友领行李。我不肯，他后来专程来谢我。',
      ],
    ],
    [
      [
        'tide',
        c.tide?.full ? '有水手来信，说他一眼认得自己的船尾。' : '有些潮水退下去，就只留一小圈盐。',
      ],
      [
        'beacon',
        c.beacon?.speaker === 'sea'
          ? '停掉公开画面的确是我的决定。下一季能不能出海，我等通知。'
          : '沃德在原片上签了名。他问我怎么能一眼认出海湾。海湾里有我的学生。',
      ],
    ],
    [
      [
        'summit',
        c.summit?.receipt
          ? '从前，我以为把纸送出去就算完了。他们却记着问我要那张回执。'
          : c.summit?.margin
            ? '排字章透过红夹纸边印到了我的手指上。'
            : '有人带着证件站在那里。我只记得他最后一次出现的位置。',
      ],
    ],
    [
      ['foundry', '我教过她，拍照前先问一句。谁知道有一天，竟轮到她问我。'],
      [
        'aperture',
        c.aperture?.author
          ? '这回把报纸放低点。让我也留在里面。'
          : '我把脸藏在纸后面。她只要同意我看见那一页，就够了。',
      ],
      ['letters', c.letters?.joint ? '签发人那一行不能校掉。' : '你这孩子，怎么把我的名字也校掉了。'],
    ],
    [
      [
        'letters',
        c.letters?.joint
          ? '顾老师写完，我才发现他早把更正留了一份给我。'
          : '这是我第一次只在一张纸上签字。',
      ],
    ],
    [
      ['aperture', '可以拍我的手。别把镜头再往上抬。'],
      ['rehearsal', '同传耳机里有四秒钟没人说话。我等着，直到他回答。'],
    ],
    [
      ['ferry', '我不该把船票当成乘客。'],
      [
        'beacon',
        c.beacon?.speaker === 'photo'
          ? '底片上是我的签名。我知道这意味着他们会把我拍过的照片全翻一遍。'
          : '我做证人。交日志的那个人，今后也许不能再来海上。',
      ],
    ],
    [['hearing', '我从前以为，最难的是让他们相信。后来我才明白，让自己不信更难。']],
  ]
  return entries[id]
    .filter(([key, text]) => reached(records, key) && text)
    .reverse()
    .map(
      ([key, line]) =>
        `<div class="voiceNote"><b>${String(folders.indexOf(key) + 1).padStart(2, '0')} / 手记</b><p>${line}</p></div>`,
    )
    .join('')
}
