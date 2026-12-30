import { bothReceipts, mastery, challenges } from './connections.js'
import { episode, episodes, files } from './episodes.js'
import { imprint } from './lineage.js'
import { fieldTape } from './field.js'
import { icon } from './icons.js'
import { points } from './level.js'
import { fact, caption } from './cases.js'
import { decisions } from './press.js'
import { endText } from './campaign.js'

const photos = [
  ['便利店外', '22:40', '许晴把房卡递给白狐。伞柄上绕着一截蓝线，一头长，一头短。'],
  ['屋顶花园', '23:18', '录音里的水声始终没停过。消失的，只有发言中的一句话。'],
  ['夜行列车', '00:15', '教授把信封放在桌上。车票翻了个面，露出两道红铅笔印。'],
  ['山麓晨光', '05:50', '两份签章合在一起。车窗外，海港市已经隐入晨雾。'],
  ['海洋学家', '06:20', '沈澜请摄影师把镜头压低一点。那条小渔船上，还有两个没同意上镜的人。'],
  ['平潮取景', '06:28', '转桥上的相机与岸边的潮尺对上了，镜头里的灯塔回到了原来的位置。'],
  ['完整画幅', '06:31', '船艉留下的白色尾迹一直延伸到黄色浮标。海岸在船尾的那一侧。'],
  ['海风来信', '06:40', '船上的照片已由双方分别存档。两份说明里，船终于向着同一方向航行。'],
  ['红色文件夹', '09:10', '送稿人走进大厅，先扫了一眼采访团，再把文件夹换到左手。'],
  ['双讲台', '09:12', '中美双方核验了同一份联合声明。上午的阳光已经照到发布台的金边上。'],
  ...episodes.map((m) => [m.name, m.time, m.epilogue]),
]
export const photo = (index, full = false) =>
  `<div class="frame frame-${index} ${full ? 'fullPhoto' : ''}" role="img" aria-label="${photos[index][0]}"><i></i><span>${photos[index][1]}　/　${photos[index][0]}</span></div>`
// Keep best results per route separately from the twelve rotating files.
// A replay may replace an old investigation without erasing a rare route.
const paths = {
  ...Object.fromEntries(episodes.map((m) => [m.key, m.routes])),
  summit: {
    rows: { 0: '谨慎', 1: '冒险', 2: '多疑', 3: '沉稳' },
    cols: { guard: '保全', watch: '守候', steer: '引导', feint: '收手', trail: '追单' },
    hint: '签发即可保全。目击交接可得守候。让他避开队员再取证能达成引导。还可以记录他临时收手，或让白狐追查译单。一次行动优先记录追单，其次是收手。',
  },
  tide: {
    // The source key denotes the one omitted log in each pair.
    rows: { exhibit: '灯塔 + 船', shipLog: '灯塔 + 馆', towerLog: '北馆 + 船' },
    cols: { copyWest: '灯塔冲印', copyEast: '船上冲印', copyHub: '桥心冲印' },
    hint: '试着让两岸同时读潮尺，解锁桥心冲印。灯塔延长递交时限，科考船提供通行协助。',
  },
  city: {
    rows: { hotel: '正门', concierge: '礼宾通道', service: '检修入口' },
    cols: { van: '接应车', boat: '快艇', split: '分头撤离' },
    hint: '广场票据能启用检修入口的自动回放。取得航线后，试试分乘接应车和快艇。',
  },
  rail: {
    rows: { bulletin: '站务记录', window: '观景窗' },
    cols: { meet4: '04 签收', meet5: '05 签收', relay: '接力 08', front: '接力 01' },
    hint: '04、05 车可会合签收。若在 03 和 06 车分站接力，青龙可去 08 车交接。先签 06 再签 03，还可以由白狐回 01 车交接。',
  },
}
export function progress(mode, data) {
  const { rows, cols } = paths[mode]
  return (
    Object.keys(data?.routes || {}).length + ' / ' + Object.keys(rows).length * Object.keys(cols).length
  )
}
function pathKey(s) {
  if (s.ops) return episode(s).path(s)
  if (s.hall) return [s.hall.mind.personality, s.exit]
  if (s.tide) return [s.source, s.exit]
  if (s.mode === 'city') return [s.entry, s.exit]
  return [
    s.proofSource ?? (s.found.bulletin ? 'bulletin' : 'window'),
    s.exit === 'front' ? 'front' : bothReceipts(s) ? 'relay' : s.found.meet4 ? 'meet4' : 'meet5',
  ]
}
function routeTable(mode, data, activeKey) {
  const { rows, cols, hint } = paths[mode]
  const badge = data.challenge
  const cells = Object.entries(rows)
    .map(([k, label]) => {
      const cells = Object.keys(cols)
        .map((name) => {
          const id = k + '-' + name
          const best = data.routes?.[id]
          return `<td class="${activeKey === id ? 'current' : ''}">${best ? '<b>' + best.rank + '</b> ' + best.score + '<small>' + best.time + '</small>' : '<span>—</span>'}</td>`
        })
        .join('')
      return `<tr><th scope="row">${label}</th>${cells}</tr>`
    })
    .join('')
  return `<details class="routeTable ${mode}"><summary>路线记录　${progress(mode, data)}<span>最高分与用时</span></summary>
  <table><thead><tr><th>${files[mode] ? files[mode].routes.label || '去向' : mode === 'summit' ? '作风' : mode === 'city' ? '入口' : '线索'}</th>${Object.values(
    cols,
  )
    .map((x) => '<th>' + x + '</th>')
    .join('')}</tr></thead><tbody>${cells}</tbody></table>
  <div class="challengeRecord"><b>${badge ? icon('check', 15) : icon('diamond', 15)} ${files[mode]?.challenge || challenges[mode]}</b><span>${badge ? '最佳　' + badge.rank + ' · ' + badge.score + ' 分　' + badge.time : '尚未达成'}</span></div>
  <p>${hint}</p></details>`
}

const improved = (result, previous) =>
  !previous ||
  previous.score < result.score ||
  (previous.score === result.score && previous.time > result.time)
export function routeResult(old, current) {
  const run = current.logs[0]
  const best = old.routes?.[run.key]
  if (!best) return '新路线'
  if (run.score > best.score) return '新高 +' + (run.score - best.score)
  if (run.score < best.score) return '最佳 ' + best.score
  if (run.time < best.time) return '用时新低'
  return run.time === best.time ? '追平最佳' : '最快 ' + best.time
}

// Archive observed pose timestamps and the minimum needed to draw them.
// This keeps a replay independent of the current game and save slot.
function recording(s) {
  if (!s.hall?.proof) return {}
  const { who, identified, proof, receipt, earlier, drop } = s.hall
  return {
    recording: {
      edition: s.edition,
      hard: s.hard,
      hall: { who, identified, proof, receipt, earlier, drop },
    },
  }
}
export function record(s, old, summary, time) {
  const story = endText(s)
  const best = Math.max(summary.total, old.best || 0)
  const evidence = Object.fromEntries(
    Object.keys(s.found)
      .map((k) => [k, fact(s, k)])
      .filter((e) => e[1]),
  )
  const clears = 1 + (old.clears || 0)
  if (s.mode === 'classic') return { best, story, clears }
  const [row, col] = pathKey(s),
    key = row + '-' + col
  const route = paths[s.mode].rows[row] + ' · ' + paths[s.mode].cols[col]
  const result = { time, rank: summary.rank, score: summary.total }
  const routes = { ...old.routes },
    last = routes[key]
  if (improved(result, last)) routes[key] = result
  const badge = mastery(s)
  // Rolling out the oldest case file must never erase a challenge record.
  const challenge = badge[1] && improved(result, old.challenge) ? result : old.challenge
  const saved = {
    imprint: imprint(s, episode(s)),
    story,
    route,
    key,
    evidence,
    file: caption(s),
    ...result,
    ...(s.ops
      ? {
          recording: fieldTape(s),
          labels: Object.fromEntries(Object.entries(s.ops.proof).map(([k, [title]]) => [k, title])),
        }
      : {}),
    ...(s.hall ? { decisions: s.hall.history, ...recording(s) } : {}),
    ...(s.tide ? { rides: s.tide.rides } : {}),
    ...(s.parallel ? { parallel: true } : {}),
    ...(badge[1] ? { medal: badge[0] } : {}),
  }
  const previous = (old.logs || []).filter((d) => d.file !== saved.file)
  return {
    best,
    story,
    clears,
    routes,
    ...(challenge ? { challenge } : {}),
    logs: [saved, ...previous].slice(0, 12),
  }
}
export function reports(completed) {
  return [
    'city',
    'cityX',
    'rail',
    'railX',
    'tide',
    'tideX',
    'summit',
    'summitX',
    ...episodes.flatMap((m) => [m.key, m.key + 'X']),
  ].flatMap((k, i) =>
    (completed[k]?.logs || []).map((x) => ({
      ...x,
      group: k,
      mission:
        i < 2
          ? '霓虹之下'
          : i < 4
            ? '午夜特快'
            : i < 6
              ? '潮汐回廊'
              : i < 8
                ? '请君入镜'
                : episodes[Math.floor(i / 2) - 4].name,
      difficulty: i % 2 ? '专家' : '标准',
    })),
  )
}
export function readArchive(completed, active = 0) {
  const archives = reports(completed)
  const shots = photos
    .map(([title], i) => {
      const open =
        i < 2
          ? completed.city || completed.cityX
          : i < 4
            ? completed.rail || completed.railX
            : i < 8
              ? completed.tide || completed.tideX
              : i < 10
                ? completed.summit || completed.summitX
                : completed[episodes[i - 10].key] || completed[episodes[i - 10].key + 'X']
      return open
        ? `<button data-cmd="photo${i}" aria-label="回顾 · ${title}">${photo(i, true)}</button>`
        : `<div class="negative">${icon('diamond', 17)}<span>完成第${i < 2 ? '一' : i < 4 ? '二' : i < 8 ? '三' : i < 10 ? '四' : episodes[i - 10].number}关解锁</span></div>`
    })
    .join('')
  let html = `<div class="reel">${shots}</div>`
  if (!archives.length)
    return (
      html +
      '<p>每次完成战役任务，现场照片、行动报告和本局取得的证据都会归档。标准与专家模式分别记录。</p>'
    )
  const selected = archives[active] || archives[0]
  html += `<label class="archivePick">行动报告 <select id="archiveList" aria-label="选择行动报告">${archives.map((d, i) => `<option value="${i}" ${i === active ? 'selected' : ''}>${d.mission}　·　${d.difficulty}　·　${d.file}</option>`).join('')}</select></label>`
  html += `<div class="report"><small>${selected.route}　/　${selected.time}　/　${selected.rank}　${selected.score} 分${selected.rides != null ? ' · 登桥 ' + selected.rides + ' 次' : selected.parallel ? ' · 同秒双签' : ''}${selected.medal ? ' · ' + selected.medal : ''}</small><p>${selected.story}</p></div>`
  if (selected.recording)
    html += `<button class="archiveReplay" data-cmd="archiveReplay">${icon('play', 16)} 回看物证</button>`
  if (selected.recording?.mode === 'hearing')
    html += `<button class="archiveReplay" data-cmd="archiveEnding">${icon('layers', 16)} 尾声 · 天亮以后</button>`
  if (selected.decisions) html += decisions(selected.decisions)
  html += routeTable(selected.group.replace('X', ''), completed[selected.group], selected.key)
  html += `<div class="entries">${Object.entries(selected.evidence)
    .map(
      ([k, text]) =>
        `<article><b>${icon('info', 15)} ${selected.labels?.[k] || points[k]?.label || { margin: '夹层纸边', exchange: '交接', identify: '指认', trail: '回执', steer: '改道', feint: '收手', film: '主摄' }[k] || '记录'}</b>${text}</article>`,
    )
    .join('')}</div>`
  return html
}
export function photoPage(index) {
  return `<div class="photoView">${photo(index, true)}<p>${photos[index][2]}</p><button data-cmd="archive">返回情报档案</button></div>`
}
