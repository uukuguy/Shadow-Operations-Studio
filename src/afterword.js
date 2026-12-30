// Read only the testimony frozen at the beginning of this particular
// ending. No later change to the archive can rewrite an old ending.
import { orders } from './hearing.js'
import { caseFile } from './cases.js'
import { hasExtra } from './season.js'
export function pagesFor(s) {
  const o = s.ops,
    c = o.context,
    lead = o.ruling.lead
  const solo = c.foundry?.keeper === 'solo'
  const awake = c.rehearsal?.full
  const where = c.ferry?.live === true
  const exit = s.exit ?? o.choices.at(-1)?.plan.verdict ?? o.plan.verdict
  const result = exit === 'voice' ? 0 : exit === 'name' ? 1 : 2
  const text = [
    [
      result,
      '听证散场以后',
      ['只代表我自己', '等他出来', '今天没有头条'][result],
      [
        where
          ? '船长把驻场证寄了回来。许晴在证件照上打了个红叉。旧证背面，父亲替她写的紧急联系人，还是青龙。'
          : '许晴挑了支跟陈弦一模一样的红铅笔，亲手划掉了驻场证上的照片。她把第一份更正寄给了父亲。',
        awake
          ? '墨子已经接过指挥耳机。清晨，青龙推门出来，看见许晴在打瞌睡。她醒来只问了一句，「明早，我爸那盘棋还下吗？」'
          : '许晴在门外等到天亮。青龙终于出来，第一句还是「我替你……」。她把笔递给他。「别替我说。写下你自己想说的。」',
        '留白比写满更贵。报社取消了晚刊。海事馆的访客簿上，一位船长留下了名字。「谢谢你们。那天，我的船就在画面外。」',
      ][result],
      [
        '「下一条消息，算我个人供稿。」',
        awake
          ? '「下。他还欠我一个车。」'
          : '他写了三个字。「对不起。」她把本子合上。「今天我爸摆了棋。你来吗？」',
        '次年，海事馆把这张报纸借给了学校。',
      ][result],
    ],
    [
      7,
      '04:30　/　先声编辑部',
      '第二道红线',
      '「' +
        orders[lead][0] +
        '」。陈弦把原稿推给来问话的两位记录员。「第一道线是我想让你们信的。第二道，是我自己也信了。」',
      '她把三份订单的底联也交了出去。付款栏，只有一个名字。',
    ],
    [
      5,
      '05:10　/　晚报厂',
      '一张合影',
      (c.letters?.joint
        ? '顾南桥把办公桌腾空了。段砚的字典和他的旧帽子装在同一只纸箱里。'
        : '顾南桥带着证词回报馆。校对席已经空了。段砚把自己的字典留给了下一任。') +
        (c.aperture?.author
          ? '采访证交了，合影留下。里面还有一位扎马尾的实习生。'
          : '合影背面，白狐的字。「顾老师，这回我不替您把脸遮上了。」'),
      c.oriole?.split
        ? '他把存根塞进相框。两张纸抵在一起，严丝合缝。'
        : '他取下相框。墙上留下一块方方正正的白。',
    ],
    [
      4,
      '05:24　/　旧楼下',
      '认得你',
      '段砚站在楼下。口袋里是三张退回的委任书。他扶了扶眼镜，朝四楼那扇黑着的窗举起双手。',
      '听见第一声，母亲已经站到了窗前。她等他拍完了第二下。',
    ],
    [
      6,
      '06:20　/　望潮湾',
      '趁热',
      (c.beacon?.speaker === 'photo'
        ? '沃德的全部作品被调回图片社复查。天亮前，他传来最后一帧。'
        : '沈澜没能赶上下一季海试。第一天开航，她还是照常来码头报到。') +
        '林乔安递过一只包子。「今早我们不用翻译。」',
      c.tide?.full
        ? '两份观测记录里，船终于朝着同一个方向开。'
        : '三个浮标都亮着。第一份水温记录，双方同时收到。',
    ],
    [
      3,
      solo ? '第七天　/　窗台' : '第三天　/　窗台',
      '两天浇一次',
      (solo ? '复核结束。白狐推开门，工作证还挂在外套里。' : '白狐去找墨子拿回钥匙。') +
        '窗台上摆着三只空杯子，花盆底下还在往外渗水。她看了墨子一眼，忽然笑得直不起腰。',
      '「你给它浇了三回？」　「青龙跟许晴，各托我浇了一次。」',
    ],
    [
      8,
      '22:40　/　又一个雨夜',
      '伞不止一把',
      '许晴拿着黄伞回到便利店。店员又递给她一把。两根蓝线，一长一短。昨晚送来第二把伞的人，落款是陈弦。',
      '许晴说，「林教授是第二个听出剪接的人。第一个，给我打了电话。」',
    ],
  ]
  if (hasExtra(s)) {
    const original = caseFile(c.city).proof.voice
    const quote = original.options[original.answer]
    text.push([
      9,
      '00:15　/　存根 · 全季归档',
      '第一页的另一面',
      '陆遥寄回了车票存根。青龙从' +
        ({ service: '检修通道', hotel: '酒店正门', concierge: '礼宾通道' }[c.city.entry] || '酒店') +
        '进酒店的那晚，陈弦替教授买了票。票背上，两道红线，一行原话。「' +
        quote +
        '。」' +
        (c.summit?.margin ? '和红夹子里那行字，同一笔迹。' : '下方另有一行小字。「让他听完。」'),
      '她签发了第一条假消息。也是她，给真相买了张车票。',
    ])
  }
  return text
}

export function afterword(s, index = 0, taps = 0, archive = false) {
  const chapters = pagesFor(s)
  const [image, time, title, body, end] = chapters[index]
  const clap = image === 4
  const last = index + 1 === chapters.length
  const dark = clap && taps < 2
  const picture = dark ? 'dim' : ''
  const status =
    clap && taps === 0 ? '楼上没有动静。' : clap && taps === 1 ? '啪。　楼梯上响了一声。' : end
  const button = (key, label, primary = false) =>
    `<button class="${primary ? 'primary' : ''}" data-op="${key}">${label}</button>`
  const subtitle = String(index + 1).padStart(2, '0') + ' / ' + String(chapters.length).padStart(2, '0')
  const nav = `<div class="foActions">${button(archive ? 'archive' : 'report', archive ? '回到档案' : '回到结案')}${index ? button('leaf-' + (index - 1), '上一页') : ''}${dark ? button('clap', taps ? '再拍一下' : '拍一下手', true) : ''}${last ? (archive ? '' : button('home', '第一季完　·　主菜单', true)) : button('leaf-' + (index + 1), dark ? '跳过' : '下一页　→', !dark)}</div>`
  const content = `<div class="afterLeaf"><div class="leafArt image${image} ${picture}" role="img" aria-label="${title}"></div><div class="leafCopy"><b>${time}</b><p>${body}</p><div role="status" class="lastLine">${status}</div></div></div>`
  const closing = last
    ? ' <div class="curtain">第一季　回声之前　/　完<small>创意与监制　uukuguy　　设计与开发　Codex<br>原画　OpenAI　　配乐与环境声　Sound</small></div>'
    : ''
  return { title, content: content + closing + nav, tag: '天 亮 以 后　/　' + subtitle, clap }
}
