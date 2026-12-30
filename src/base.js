import {
  personal,
  extraFiles,
  chapterNote,
  seasonTally,
  reached,
  jumps,
  continueExpert,
} from './season.js'
import { photoPage, readArchive, reports, progress } from './archive.js'
import { episodes, files } from './episodes.js'
import { icon } from './icons.js'
import { kitNames, missionName } from './campaign.js'

const $ = (id) => document.getElementById(id)
const missions = [
  [
    'city',
    '01',
    '霓虹之下',
    '海港市　/　22:40',
    '许记者在便利店外等你。对照证据，还原一段被剪接的会议录音。',
    'harbor',
  ],
  [
    'rail',
    '02',
    '午夜特快',
    '南湾线　/　00:15',
    '八节车厢，三处起点。赶在终点前核实身份，完成一份双签交接单。',
    'night',
  ],
  [
    'tide',
    '03',
    '潮汐回廊',
    '湾区海事馆　/　06:20',
    '一张照片，两种说法。搭上转桥，借灯塔与潮尺还原科考船的航向。',
    'tide',
  ],
  [
    'summit',
    '04',
    '请君入镜',
    '国际会展中心　/　09:10',
    '中美联合发布会前，有人带来一页不同的译文。让他自己走进你的镜头。',
    'atrium',
  ],
  ...episodes.map((m) => [
    m.key,
    String(m.number).padStart(2, '0'),
    m.name,
    m.area + '　/　' + m.time,
    m.desc,
    m.art,
  ]),
]
export const avatar = (id) =>
  '<div class="avatar ' +
  (id > 10
    ? 'byline'
    : id >= 8
      ? 'column'
      : id === 7
        ? 'folder'
        : id === 6
          ? 'ocean'
          : id > 2
            ? 'guest'
            : '') +
  '" style="--pos:' +
  (id > 10 ? (id - 11) * 100 : (id >= 8 ? id - 8 : id % 3) * 50) +
  '%"></div>'
const cast = [
  ['青龙', '指挥官', '每天出发前会把全队的腕表校准到同一秒。在地铁广场，他能从报站声判断录音的时刻。'],
  ['白狐', '情报员', '许记者多年的朋友。善于记住谈话中的细节，负责核对酒店口供和列车座位卡。'],
  ['墨子', '工程师', '曾是一名铁路设备工程师。他总能从不起眼的票据、行李签里找到遗漏的记录。'],
  ['许晴', '记者', '峰会驻场记者，接到林教授委托后带着黄伞前往便利店。她保留了会议的原始时间记录。'],
  [
    '林闻川',
    '声学教授',
    '主动提交可疑录音的专家。他希望带着原始文件登上午夜特快，让双方有机会了解真相。',
  ],
  ['陆遥', '列车长', '南湾线当值列车长。向乘务组提交交接单后，她将为原件签发第二份凭证。'],
  [
    '沈澜',
    '海洋学家',
    '中美联合海洋观测项目的中方首席科学家。她在科考船上守了一夜，知道露出水面的第一枚浮标有多重要。',
  ],
  ...extraFiles,
]
export function setupBase({
  store,
  start,
  resume,
  prefs,
  persist,
  help,
  audio,
  playDial,
  playEvidence,
}) {
  const root = $('base')
  let page = 'home',
    active = 0
  const intro = `<div class="baseCaption"><i class="stripes"></i> SHADOW OPERATIONS</div><h1 data-label="暗影行动">暗影行动</h1><div class="baseSub"><i></i>无形战线<i></i></div>`
  const sub = (name, en, body) =>
    `<div class="catalog"><button class="return" data-cmd="home">‹ <span>返回主菜单</span></button><div class="baseCaption"><i class="stripes"></i> ${en}</div><h2>${name}</h2>${body}</div>`
  function render() {
    const running = store.read('resume') || store.read('auto')
    const saved = running || store.read('manual')
    const completed = store.read('records') || {}
    const score = seasonTally(completed)
    root.querySelector('.baseFoot span').textContent = store.temporary ? '临时存档 · 仅本页' : 'V 9.0.0'
    root.dataset.page = page
    $('musicbtn').innerHTML = icon(prefs.sound ? 'audio' : 'muted')
    let html = ''
    if (page === 'home') {
      const next =
        !running && score.closed && score.next && score.next !== 'city'
          ? missions.find(([k]) => k === score.next)
          : null
      const expert = next && continueExpert(completed)
      const links = [
        [
          next ? next[0] : 'campaign',
          next ? (expert ? '继续专家' : '接着玩') : reached(completed, 'city') ? '重玩战役' : '开始战役',
          'play',
        ],
        ['choose', '任务选择', 'layers'],
        ['dial', '潮汐棋局', 'compass'],
        ['agents', '特工档案', 'team'],
        ['archive', '情报档案', 'info'],
        ['challenge', '挑战模式', 'focus'],
        ['prefs', '游戏设置', 'settings'],
      ]
      if (running) links.unshift(['resume', '继续行动', 'play'])
      else if (saved) links.splice(1, 0, ['resume', '手动存档', 'play'])
      html = `<div class="baseNav">${intro}<div class="seasonName">第一季　/　回声之前</div><nav aria-label="主菜单">${links.map(([k, title, g], i) => `<button data-cmd="${k}" id="home-${k}" class="${i ? '' : 'lead'}">${icon(g, 19)}<b>${title}</b>${k === next?.[0] ? '<small>' + next[1] + '　' + next[2] + '</small>' : k === 'choose' ? '<small class="newFile">' + (score.closed ? score.closed + ' / 12' : '全 12 关') + '</small>' : k === 'resume' ? '<small>' + missionName(saved.s) + '</small>' : ''}<span>›</span></button>`).join('')}</nav></div>`
    } else if (page === 'choose' || page === 'challenge') {
      const hard = page === 'challenge'
      html = sub(
        hard ? '挑战模式' : '任务选择',
        hard ? 'EXPERT MODE' : 'MISSION SELECT',
        `${jumps(completed, hard)}<div class="missionTiles">${missions.map(([key, no, title, loc, desc], i) => `${i % 3 === 0 ? chapterNote(i / 3) : ''}<button data-cmd="${key}" id="start-${key}" class="tile ${key}"><div class="art"><span>MISSION　${no}</span></div><div class="copy"><small>${loc}</small><h3>${title}</h3><p>${desc}</p><div><b>${hard ? '挑战专家' : '进入行动'}　→</b><small>${completed[key + (hard ? 'X' : '')]?.best ? '路线 ' + progress(key, completed[key + (hard ? 'X' : '')]) + '　最佳 ' + completed[key + (hard ? 'X' : '')].best : '未完成'}</small></div></div></button>`).join('')}</div><div class="legacy">${hard ? '巡逻更快，暴露更容易。列车限时 3 分 30 秒，海事馆限时 2 分 35 秒，转桥调度次数减半。第四关 66 秒，送稿人看得更远、记得更久。第五关要凭动作推断去向，第六关独立判断双色印纹。天桥的相机扫得更广，夜渡限移一站，剧院增加第五拍，橘园里只要路过相邻的目击者就会引起怀疑。海上的拖船要歇一潮，听证厅里上一轮的质疑仍然有效。' : '<button data-cmd="classic" id="start-classic">首版回顾　/　霓虹之下 · 短流程　↗</button>'}</div>`,
      )
    } else if (page === 'agents') {
      const bios = cast.slice(0, 3)
      if (completed.city || completed.cityX) bios.push(...cast.slice(3, 5))
      if (completed.rail || completed.railX) bios.push(cast[5])
      if (completed.tide || completed.tideX) bios.push(cast[6])
      for (const a of extraFiles) if (a[3].some((k) => reached(completed, k))) bios.push(a)
      const person = bios[active] || bios[0],
        index = cast.indexOf(person)
      html = sub(
        '特工档案',
        'PERSONNEL FILES',
        `<div class="file"><div class="fileNav">${bios.map((a, i) => '<button class="' + (active === i ? 'on' : '') + '" data-cmd="bio' + i + '">' + avatar(cast.indexOf(a)) + '<b>' + a[0] + '</b></button>').join('')}</div><section>${avatar(index)}<small>档案 ${String(index + 1).padStart(2, '0')}　/　${person[1]}</small><h3>${person[0]}</h3><p>${person[2]}</p>${
          index < 3
            ? '<div class="badges">' +
              kitNames(index)
                .map((n) => '<b>' + n + '</b>')
                .join('') +
              '</div>'
            : ''
        }${personal(index, completed)}</section></div><p>完成任务可解锁联络人档案　·　${bios.length} / ${cast.length}</p>`,
      )
    } else if (page === 'archive') {
      html = sub('情报档案', 'EVIDENCE ROOM', readArchive(completed, active))
    } else if (page === 'photo') {
      html = sub('现场照片', 'FIELD PHOTOGRAPHS', photoPage(active))
    } else if (page === 'prefs') {
      html = sub(
        '游戏设置',
        'PREFERENCES',
        `<div class="basePrefs"><label>配乐<input type="range" min="0" max="1" step=".01" data-pref="music" value="${prefs.music}"></label><label>环境与音效<input type="range" min="0" max="1" step=".01" data-pref="effect" value="${prefs.effect}"></label>${[
          ['autoPause', '前四关关键时刻自动暂停'],
          ['cones', '显示观察视野'],
          ['rain', '雨滴、波光与海鸥'],
        ]
          .map(
            ([k, n]) =>
              '<label>' +
              n +
              '<input type="checkbox" data-pref="' +
              k +
              '" ' +
              (prefs[k] ? 'checked' : '') +
              '></label>',
          )
          .join('')}<button data-cmd="help">查看操作指南　↗</button></div>`,
      )
    } else
      html = sub(
        '制作人员',
        'CREDITS',
        '<div class="basePrefs"><h3>Shadow Operations Studio</h3><p>创意与监制　uukuguy</p><p>设计与开发　Codex</p><p>场景与肖像　OpenAI 图像生成</p><p>配乐与环境声　Sound</p><p>本作人物、组织和事件均为虚构。</p></div>',
      )
    $('pages').innerHTML = html
    $('pages').scrollTop = 0
    const selected = root.querySelector('.fileNav .on')
    if (selected)
      selected.parentNode.scrollLeft =
        selected.offsetLeft -
        selected.parentNode.offsetLeft -
        selected.parentNode.clientWidth / 2 +
        selected.clientWidth / 2
  }
  function show() {
    root.hidden = false
    $('game').inert = true
    page = 'home'
    active = 0
    render()
  }
  function hide() {
    root.hidden = true
    $('game').inert = false
  }
  root.addEventListener('click', (e) => {
    const key = e.target.closest('[data-cmd]')?.dataset.cmd
    if (!key) return
    audio.cue()
    if (key.startsWith('moveTo')) {
      const part = $('act-' + key.slice(6))
      part.focus({ preventScroll: true })
      part.scrollIntoView({ block: 'start' })
      return
    }
    if (key === 'archiveReplay' || key === 'archiveEnding') {
      const logs = reports(store.read('records') || {})
      const clip = (logs[active] || logs[0])?.recording
      if (clip) playEvidence(clip, key === 'archiveEnding')
      return
    }
    if (key === 'dial') return playDial()
    if (key === 'resume') return resume()
    if (files[key] || ['summit', 'tide', 'rail', 'city', 'campaign', 'classic'].includes(key)) {
      start(
        key === 'campaign' ? 'city' : key,
        page === 'challenge' ||
          (page === 'home' && key !== 'campaign' && continueExpert(store.read('records') || {})),
      )
      return
    }
    if (key === 'help') {
      help()
      return
    }
    if (key === 'sound') {
      prefs.sound = !prefs.sound
      persist()
    } else if (key === 'fullscreen') {
      const task = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen?.()
      task?.catch(() => ($('fullbtn').hidden = true))
      return
    } else if (key.startsWith('photo')) {
      page = 'photo'
      active = Number(key.slice(5))
    } else if (key.startsWith('bio')) {
      active = Number(key.slice(3))
    } else {
      page = key
      active = 0
    }
    render()
  })
  if (!document.fullscreenEnabled) $('fullbtn').hidden = true
  root.addEventListener('change', (e) => {
    if (e.target.id === 'archiveList') {
      active = +e.target.value
      render()
    }
  })
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.pref
    if (!k) return
    prefs[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value
    if (e.target.type === 'range') prefs.sound = true
    persist()
    $('musicbtn').innerHTML = icon(prefs.sound ? 'audio' : 'muted')
  })
  function keys(e) {
    if (e.key === 'Escape') {
      page = page === 'photo' ? 'archive' : 'home'
      active = 0
      render()
    }
    if (e.key === 'm') $('musicbtn').click()
    if (page === 'home' && e.key === 'Enter' && !e.target.closest('button'))
      $('pages').querySelector('.lead').click()
  }
  const canvas = $('glassRain'),
    c = canvas.getContext('2d')
  let prev = 0
  function rain(now) {
    requestAnimationFrame(rain)
    if (root.hidden || now - prev < 40) return
    prev = now
    const width = innerWidth,
      h = innerHeight
    if (canvas.width !== width || canvas.height !== h) {
      canvas.width = width
      canvas.height = h
    }
    c.clearRect(0, 0, width, h)
    if (!prefs.rain || page !== 'home') return
    for (let i = 0; i < 154; i++) {
      let x = width * (0.35 + ((i * 0.7411) % 1) * 0.65),
        y = (i * 233 + now * (0.009 + (i % 6) * 0.008)) % (h * 1.04)
      if ((x > 0.54 * width && x < 0.84 * width && y > h * 0.15) || y > h * 0.78) continue
      let d = 8 + (i % 27)
      c.fillStyle = 'rgba(157,213,233,' + (0.04 + (i % 5) * 0.029) + ')'
      c.fillRect(x, y - d, 1, d)
      c.fillRect(x - 1, y, 2, 3)
    }
  }
  requestAnimationFrame(rain)
  return { show, hide, keys }
}
