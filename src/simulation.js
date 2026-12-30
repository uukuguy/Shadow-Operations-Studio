import { files, episode } from './episodes.js'
import { initialField, advanceField } from './field.js'
import { hallStage, dutyPosts } from './atrium.js'
import { openHall, useHallSkill, hallAction, hallWait, hallStepTick, hallReport } from './summit.js'
import { passage } from './navigation.js'
import { paces, paceOf, besideWalker, noiseRadius, distant, cycleLength } from './stride.js'
import { signalReady } from './signals.js'
import { workAngle } from './gestures.js'
import {
  afterHours,
  playback,
  chime,
  reception,
  bothReceipts,
  mastery,
  roofEntry,
} from './connections.js'
import {
  advanceBridge,
  bridgeClock,
  tidePath,
  cross,
  clearOrders,
  onBoard,
  tideStarts,
  tideState,
  hub,
} from './tide.js'
import { matching, coastTask, coastExpiry, coastSync } from './coast.js'
import { districts, unlocked } from './district.js'
import { proofFor, caseFile } from './cases.js'
import { advanced, allowedCar } from './campaign.js'
import { railClock, carOf, receivingDesk } from './rail.js'
import {
  operatives,
  points,
  objectives,
  patrols,
  starts,
  stationKeys,
  sequences,
  railStarts,
  plazaStarts,
  rejoin,
  roofStarts,
  roofKeys,
} from './level.js'
import { distance, clamp, vertices, nav } from './navigation.js'

export const DT = 1 / 30
export const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
export const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export const coneAngle = 0.5
export const where = (p) => ({ x: p.x, y: p.y })
const countDown = (t) => (t <= DT + 1e-8 ? 0 : t - DT)
function turn(a, angle, radians) {
  a.face += clamp(angleDelta(a.face, angle), -radians * DT, radians * DT)
}
function walk(a, p, speed, pace = 0) {
  const d = distance(a, p),
    n = Math.min(d, speed * DT)
  if (d > 0) {
    turn(a, direction(a, p), a.guard ? 3.6 : 12)
    a.x += ((p.x - a.x) * n) / d
    a.y += ((p.y - a.y) * n) / d
    a.stride += n / (a.guard ? 6 : cycleLength(pace))
    a.moving = true
  }
  return n >= d
}
function makeGuards(stage, edition = 0) {
  return patrols(stage).map(([range, speed, coords], i) => {
    const route = vertices(coords)
    // Repeat play changes the roster, not the geometry. Each officer travels
    // the same checked segments from one of their two existing endpoints.
    const rotation = edition ? (edition * 7 + stage * 3 + i * 5) % 13 : 0
    if (rotation >= 9) route.reverse()

    return {
      ...route[0],
      guard: true,
      range,
      baseRange: range,
      chat: 0,
      search: 0,
      index: i,
      speed,
      route,
      next: 1,
      dir: 1,
      face: direction(route[0], route[1]),
      stride: 0,
      wait: i * 0.54 + (rotation % 4) * 0.85,
      investigate: 0,
      detour: [],
      returnTo: null,
      concern: 0,
    }
  })
}
function deploy(stage, mode, edition = 0) {
  const start =
    stage === hallStage
      ? dutyPosts(edition)
      : stage >= 16
        ? tideStarts
        : stage >= 10
          ? railStarts
          : stage === 6
            ? roofStarts
            : [4, 8].includes(stage)
              ? plazaStarts
              : [5, 9].includes(stage)
                ? starts[1]
                : stage === 7
                  ? starts[0]
                  : mode === 'city' && stage === 1
                    ? rejoin
                    : starts[Math.max(0, stage - 1)]
  return start.map(([x, y], i) => ({
    cover: mode === 'classic' ? null : { x, y },
    id: i,
    boosts: [0, 0, 0],
    cool: [0, 0, 0],
    x,
    y,
    face: stage === hallStage && i === 0 ? Math.atan2(666 - y, 790 - x) : stage === 3 ? 2.3 : -0.58,
    stride: 0,
    orders: [],
    cd: 0,
    active: 0,
    risk: 0,
    delay: 0,
    gone: false,
    seen: false,
  }))
}
export function initial(hard = false, mode = 'classic', edition = 0) {
  if (files[mode]) return initialField(files[mode], hard, edition)
  const stage = mode === 'summit' ? hallStage : mode === 'tide' ? 16 : mode === 'rail' ? 10 : 0
  return {
    stage,
    mode,
    edition,
    ...(mode === 'tide' ? { tide: tideState(edition, hard) } : {}),
    ...(mode === 'summit' ? { hall: openHall(edition, hard) } : {}),
    returns: {},
    returnTo: null,
    found: {},
    sync: 0,
    spray: 0,
    reservation: 0,
    receipts: [],
    errors: 0,
    puzzle: null,
    sealTime: 0,
    hard,
    tick: 0,
    stageTick: 0,
    team: deploy(stage, mode, edition),
    guards: makeGuards(stage, mode === 'classic' ? 0 : edition),
    clue: false,
    window: 0,
    alarms: 0,
    skills: 0,
    lure: null,
    end: null,
    events: [],
    exit: null,
  }
}
// Save only this district's live scene. Evidence and elapsed game time
// are shared across the mission. No nested snapshot or pending event is copied.
const sceneKeys = [
  'stage',
  'stageTick',
  'team',
  'guards',
  'shield',
  'lure',
  'spray',
  'sync',
  'operator',
  'window',
]
export function travel(s, destination, plans = {}) {
  if (s.mode !== 'city' || s.end || s.puzzle || s.team.some((a) => a.gone) || s.stage === destination)
    return null
  const main = s.returnTo?.stage ?? s.stage
  const d = districts.find((d) => d.side === destination)
  if (destination !== main && (!d || d.side == null || !unlocked(s, d))) return null
  const departing = Object.fromEntries(sceneKeys.map((key) => [key, s[key]]))
  departing.plans = structuredClone(plans)
  if (s.returnTo) s.returns[s.stage] = departing
  else s.returnTo = departing
  const arrived =
    destination === main
      ? s.returnTo
      : (s.returns[destination] ?? {
          stage: destination,
          stageTick: 0,
          team: deploy(destination, 'city'),
          guards: makeGuards(destination, s.edition),
          shield: null,
          lure: null,
          spray: 0,
          sync: 0,
          window: 0,
          operator: null,
        })
  for (const key of sceneKeys) s[key] = arrived[key]
  if (destination === main) s.returnTo = null
  else delete s.returns[destination]
  return arrived.plans ?? {}
}
export function order(s, id, p, key = null, append = false) {
  const a = s.team[id]
  if (a.gone || s.end || (key && !objectives(s).includes(key))) return false
  if (s.puzzle || (key && points[key].who != null && points[key].who !== id)) return false
  if (s.hall && a.inLift && !append) return false
  const map = s.hall ? passage(s.hall) : nav(s.stage)
  const boarded = !append && onBoard(a)
  const start = append && a.orders.length ? a.orders.at(-1).dest : boarded || a
  const dest = key ? where(points[key]) : s.tide && distance(p, hub) < 66 ? where(hub) : map.nearest(p)
  if (key && points[key].relay) {
    if (id !== 0 && id !== points[key].relay) return false
    if (s.mode === 'rail') dest.x += id === 0 ? -47 : 47
    else dest.y += id === 0 ? -26 : 26
  }
  if (key && points[key].paired) {
    if (id === 0) return false
    dest.x += id === 1 ? -52 : 52
  }
  const path =
    dest &&
    allowedCar(s, id, dest.x) &&
    (s.tide ? tidePath(s, a, map, start, dest) : map.path(start, dest))
  if (!path || (append && a.orders.length >= 10)) return false
  // There is one original. Rerouting it must retain the other agent's
  // earlier waypoints (e.g. a stop for testimony), even in append mode.
  if (key === 'frontDesk' || key === 'terrace') {
    const other = s.team[1 - id]
    const index = other.orders.findIndex((o) => o.key === 'frontDesk' || o.key === 'terrace')
    if (index === 0) clearOrders(other)
    else if (index > 0) other.orders.length = index
  }
  if (!append) a.orders = []
  if (boarded) path.unshift(boarded)
  a.orders.push({ dest, path, key, work: 0, pace: a.pace || 0 })
  return true
}
export function cast(s, id, target) {
  let a = s.team[id]
  if (s.end || s.puzzle || a.cd > 0 || a.gone) return false
  if (s.hall) return useHallSkill(s, id)
  const skill = operatives[id]
  if (id === 2) {
    const p = target && nav(s.stage).nearest(target)
    if (!p) return false
    if (s.mode === 'rail' && carOf(a.x) !== carOf(p.x)) return false
    s.lure = p
    for (let g of s.guards) {
      if (distance(g, p) > 260) continue
      const path = nav(s.stage).path(g, p)
      if (!path) continue
      g.returnTo = g.returnTo || where(g)
      g.detour = path
      g.investigate = skill.duration
      g.wait = 0
      g.concern = 0
    }
  }
  a.cd = skill.cd
  a.active = skill.duration
  s.skills++
  s.events.push({ type: 'skill', id })
  return true
}
export function boost(s, id, slot) {
  if (s.hall) return false
  const a = s.team[id]
  if (!a || s.end || s.puzzle || a.gone || a.cool[slot] > 0 || !advanced[id][slot]) return false
  const [name, , seconds, cd] = advanced[id][slot]
  if (id === 0 && slot === 1)
    for (let b of s.team) {
      b.risk *= 0.4
    }
  if (id === 1 && slot === 0) {
    let g = s.guards
      .filter((g) => distance(a, g) < 330 && nav(s.stage).clear(a, g, false))
      .sort((u, v) => distance(a, u) - distance(a, v))[0]
    if (!g) return false
    g.chat = seconds
    g.concern = 0
    g.look = where(a)
  }
  if (id === 2 && slot === 0) s.shield = where(a)
  if (id === 2 && slot === 1) for (let b of s.team) b.cd = Math.max(0, b.cd - 12)
  a.boosts[slot] = seconds
  a.cool[slot] = cd
  s.skills++
  s.events.push({ type: 'boost', name, id })
  return true
}
export function launch(s, plans) {
  const missed = []
  for (const [key, p] of Object.entries(plans)) {
    const [id, i] = key.split('.').map(Number)
    if (!(i == null ? cast(s, id, p === true ? null : p) : boost(s, id, i))) missed.push(key)
  }
  return missed
}
// A fast footfall draws nearby patrols to that position once. It never
// follows an invisible actor through walls, between cars, or over water.
function hear(s, a) {
  if (s.team[0].active || (a.id === 1 && a.active) || paceOf(a) !== 2) return
  for (let g of s.guards) {
    if (
      g.heard ||
      g.concern ||
      g.investigate ||
      g.handover ||
      g.chat ||
      !g.range ||
      distance(g, a) > noiseRadius(s) ||
      !nav(s.stage).clear(g, a, false)
    )
      continue
    g.returnTo ||= where(g)
    g.detour = [where(a)]
    g.wait = 0
    g.search = 0
    g.investigate = 2.2
    g.heard = 4
    a.heardAt = s.tick
  }
}
function guardStep(s, g) {
  g.moving = false
  if (s.mode !== 'classic') {
    const clock = s.mode === 'rail' && railClock(s)
    const dim = s.team[2].boosts[2] && distance(s.team[2], g) < 520
    g.range =
      g.baseRange *
      (s.found.pressPass || s.found.shipLog ? 0.84 : 1) *
      (dim ? 0.45 : clock?.tunnel ? 0.5 : clock?.stop ? 0.72 : 1)
    if (g.heard) g.heard = countDown(g.heard)
    g.chat = countDown(g.chat)
    g.handover = !clock && (s.stageTick / 30 + g.index * 9) % 48 > (s.found.stationLog ? 39 : 43)
    if (s.stage === 2) g.chime = !!chime(s)?.active
    if (g.chat || g.handover || g.chime) {
      if (g.chime) turn(g, direction(g, points.elevator), 3)
      if (g.look && g.chat) turn(g, direction(g, g.look), 3)
      g.range = 0
      return
    }
    if (g.search > 0 && !g.concern && !g.investigate) {
      g.search = countDown(g.search)
      g.face += DT * 2.4
      return
    }
  }
  g.wait = countDown(g.wait)
  g.concern = countDown(g.concern)
  if (g.concern > 0) {
    turn(g, direction(g, g.lastSeen), 4)
    return
  }
  if (g.investigate > 0) {
    g.investigate = countDown(g.investigate)
    if (!g.investigate) {
      g.detour = nav(s.stage).path(g, g.returnTo) || []
      g.returnTo = null
    } else if (!g.detour.length) {
      g.face += DT * 1.5
      return
    }
  }
  if (g.detour.length) {
    if (walk(g, g.detour[0], g.speed * 1.3)) g.detour.shift()
    return
  }
  const p = g.route[g.next]
  if (g.wait > 0) {
    if (g.wait < 0.95) turn(g, direction(g, p), 3.8)
    return
  }
  if (walk(g, p, g.speed * (s.hard ? 1.15 : 1))) {
    if (g.next === 0 || g.next === g.route.length - 1) {
      g.dir *= -1
      g.wait = 1.75
    }
    g.next += g.dir
  }
}
export function sees(s, g, a) {
  if (s.tide && (onBoard(a) || distance(a, hub) < 5)) return false
  if (s.mode !== 'classic') {
    if (!g.range || (s.shield && distance(a, s.shield) < 135)) return false
    if (s.team[1].boosts[1] && distance(a, s.team[1]) < 260) return false
    // Labelled stops give a stationary operative legitimate cover after an interaction.
    if (!a.moving && a.cover && distance(a, a.cover) < 18) return false
  }
  let d = distance(g, a)
  if (d > g.range || a.gone || (a.id === 1 && a.active > 0 && d > 23)) return false
  if (d > 18 && Math.abs(angleDelta(g.face, direction(g, a))) > coneAngle) return false
  return nav(s.stage).clear(g, a, false)
}
function observe(s, a) {
  if (s.hall) {
    a.risk = 0
    a.seen = false
    if (a.inLift && a.orders[0]?.key !== 'liftDoor') {
      a.inLift = false
      delete s.hall.liftStart
    }
    return
  }
  let level = 0,
    watcher = null
  for (let g of s.guards) {
    if (!sees(s, g, a)) continue
    const d = distance(a, g)
    const gait = a.moving ? paceOf(a) : 0
    const exposure =
      d > distant(s) && besideWalker(s, a)
        ? 0
        : gait === 1 && d > distant(s)
          ? 0.4
          : gait === 2 && !s.team[0].active
            ? 1.2
            : 1
    const amount = (1.3 - (0.64 * d) / g.range) * exposure
    if (amount > level) {
      level = amount
      watcher = g
    }
  }
  a.seen = !!level
  if (level) {
    const rate = (s.hard ? 0.68 : 0.46) * (s.team[0].active > 0 ? 0.2 : 1)
    const cover = s.team[0].boosts[2] && distance(a, watcher) > 110 ? 0.5 : 1
    a.risk += rate * level * DT * cover * (s.mode === 'rail' ? 0.72 : 1)
    if (a.risk > 0.38 && watcher.investigate <= 0) {
      watcher.lastSeen = where(a)
      watcher.concern = 1.55
      watcher.search = 2
    }
    if (a.risk >= 1 && !a.alert) {
      a.alert = true
      s.alarms++
      s.events.push({ type: 'alarm', id: a.id })
    }
    if (a.risk >= 1.55) {
      s.end = 'lost'
      s.events.push({ type: 'lost', id: a.id })
    }
  } else {
    a.risk = Math.max(0, a.risk - DT * 0.48)
    if (!a.risk) a.alert = false
  }
}
function advance(s) {
  const list = sequences[s.mode]
  s.stage = list[list.indexOf(s.stage) + 1]
  s.stageTick = 0
  s.spray = 0
  s.sync = 0
  if (s.mode === 'rail' || s.tide) {
    for (const a of s.team) {
      if (!['passenger', 'wideShot'].includes(a.orders[0]?.key)) clearOrders(a)
      a.cover = where(a)
      a.risk = 0
      a.alert = false
      a.seen = false
      a.moving = false
    }
    s.sealTime = 0
  } else if (s.stage >= 2 || s.mode === 'city') {
    s.guards = makeGuards(s.stage, s.mode === 'classic' ? 0 : s.edition)
    s.team = deploy(s.stage, s.mode)
    if (s.stage === 6 && roofEntry(s)) {
      const { id, x, y, face } = roofEntry(s)
      Object.assign(s.team[id], { x, y, face, cover: { x, y } })
    }
    if (s.stage === 3 && s.found.cabSlip) for (const g of s.guards.slice(2, 6)) g.chat = 10
    if (s.stage === 2 && s.entry === 'concierge') for (let g of s.guards) g.chat = reception(s)
    s.shield = null
    s.lure = null
    s.window = 0
  }
  s.events.push({ type: 'stage', stage: s.stage })
}
export function answer(s, choice) {
  if (!s.puzzle || !Number.isInteger(choice) || choice < 0 || choice > 2) return false
  const key = s.puzzle
  if (
    s.puzzle === 'lens'
      ? !matching(s) || choice !== 2
      : s.puzzle === 'align'
        ? caseFile(s).offset !== s.adjustment
        : proofFor(s)?.answer !== choice
  ) {
    s.errors++
    return false
  }
  s.receipts.push(key)
  s.puzzle = null
  advance(s)
  return true
}
function solveTask(s, a, k) {
  if (s.hall) return hallAction(s, a, k)
  if (s.tide) {
    if (coastTask(s, k)) advance(s)
    return
  }
  if (points[k].prop) {
    s.found[k] = true
    if (k === 'coffee') for (let b of s.team) b.cd = 0
    else if (k === 'fountain') {
      s.spray = 10
      for (const g of s.guards) g.chat = Math.max(g.chat, 10)
    } else
      for (let g of s.guards)
        if (distance(a, g) < (k === 'taxi' ? 420 : 335)) {
          g.chat = 9
          g.look = where(a)
        }
    s.events.push({ type: 'prop', key: k })
    return
  }
  if (s.mode === 'rail') {
    a.cover = where(a)
    if (k === 'terrace' || k === 'frontDesk') {
      s.exit = k === 'frontDesk' ? 'front' : 'rail'
      s.end = 'won'
      s.events.push({ type: 'won' })
      return
    }
    s.found[k] = true
    if (k === 'passenger') s.clue = true
    if (k === 'bulletin' || k === 'window') s.proofSource ??= k
    if (k === 'reserve') s.reservation = 35
    if (points[k].relay) {
      s.events.push({ type: 'evidence', key: k })
      if (!bothReceipts(s)) {
        s.relayFirst = k
        // The window witness can escort the runner through both central
        // cars. Starting from luggage instead calls ahead to the café.
        if (k === 'relayCafe' && s.proofSource === 'window')
          for (const g of s.guards) if ([3, 4].includes(carOf(g.x))) g.chat = Math.max(g.chat, 15)
        return
      }
      s.flex = 0
      s.reservation = 0
      advance(s)
      return
    }
    if (points[k].paired) {
      s.flex = 0
      s.reservation = 0
      advance(s)
      return
    }
    s.events.push({ type: 'evidence', key: k })
    if (s.stage === 10 && s.found.cabin && s.found.casefile) advance(s)
    if (s.stage === 11 && s.found.witness && s.found.bar) s.puzzle = 'id'
    if (s.stage === 14 && s.found.fixture && (s.found.bulletin || s.found.window)) s.puzzle = 'section'
    if (s.stage === 12) {
      if (s.found.seal && s.found.dispatch) {
        if (s.sealTime >= 24 - 1e-7) {
          s.parallel = true
          s.flex = 35
        }
        advance(s)
      } else if (k !== 'passenger') s.sealTime = 25
    }
  } else if ([6, 7, 8, 9].includes(s.stage)) {
    s.found[k] = true
    s.events.push({ type: 'evidence', key: k })
  } else if (s.stage === 4 || s.stage === 5) {
    s.found[k] = true
    s.events.push({ type: 'evidence', key: k })
    if (s.stage === 5) s.puzzle = 'voice'
    else if (stationKeys.filter((x) => s.found[x]).length >= 2) s.puzzle = 'time'
  } else {
    if (s.stage === 1) s.entry = k
    if (k === 'tape' && playback(s) && a.id === s.operator) s.soloTape = true
    advance(s)
  }
  if (s.puzzle) s.events.push({ type: 'puzzle' })
}
function interact(s, a, o, onTask) {
  const k = o.key
  if (!k || !objectives(s).includes(k)) {
    if (!k) onTask?.(a.id, o)
    a.orders.shift()
    return
  }
  turn(a, workAngle(s, a, k), 10)
  if (s.hall && hallWait(s, a, o)) return
  if (k === 'tape' && (!s.window || (s.operator === a.id && !playback(s)))) {
    o.work = 0
    return
  }
  if (points[k].relay) {
    a.cover = where(a)
    const partner = s.team[points[k].relay - a.id]
    if (
      partner.orders[0]?.key !== k ||
      partner.orders[0].path.length ||
      partner.orders[0].signal ||
      partner.delay > 0
    ) {
      o.work = 0
      return
    }
  }
  if (points[k].paired) {
    a.cover = where(a)
    const partner = s.team[3 - a.id].orders[0]
    if (
      partner?.key !== k ||
      partner.path.length ||
      partner.signal ||
      s.team[3 - a.id].delay > 0 ||
      (!s.flex && receivingDesk(s).coach !== points[k].desk)
    ) {
      o.work = 0
      return
    }
  }
  if (
    k === 'cabSlip' &&
    (!s.found.till || (s.stageTick / 30 + 2) % 20 < 6 || (s.stageTick / 30 + 2) % 20 >= 10)
  ) {
    a.cover = where(a)
    return
  }
  if (k === 'stationLog' && (s.stageTick / 30) % 16 > 5.4) {
    a.cover = where(a)
    return
  }
  if (k === 'pressPass' && !s.found.pressDesk) {
    a.cover = where(a)
    return
  }
  if ((k === 'bar' || (k === 'relayCafe' && !afterHours(s))) && !railClock(s).dining) {
    a.cover = where(a)
    return
  }
  if (k === 'bell' && (s.stageTick / 30) % 16 < 7) {
    a.cover = where(a)
    return
  }
  o.work += DT * (s.team[1].boosts[2] ? 2 : 1)
  if (o.work + 1e-7 < points[k].time) return
  onTask?.(a.id, o)
  if (points[k].relay) {
    const partner = s.team[points[k].relay - a.id]
    partner.orders.shift()
    partner.lastJob = { key: k, tick: s.tick }
  }
  a.lastJob = { key: k, tick: s.tick }
  a.orders.shift()
  if (s.mode !== 'classic' && k !== 'piano' && k !== 'tape') a.cover = where(a)
  if (k === 'piano') {
    s.window = s.entry === 'service' ? 25 : 15
    s.operator = a.id
    s.events.push({ type: 'piano' })
  } else if (k === 'clue') {
    s.clue = true
    s.events.push({ type: 'clue' })
  } else if (k === 'boat' || k === 'van') {
    a.gone = true
    a.orders = []
    s.events.push({ type: 'evac', id: a.id })
    a.risk = 0
    a.seen = false
    a.alert = false
    s.exit = s.exit && s.exit !== k ? 'split' : k
    if (s.team.every((t) => t.gone)) {
      s.end = 'won'
      s.events.push({ type: 'won' })
    }
  } else solveTask(s, a, k)
}
export function step(s, onTask) {
  if (s.ops) return advanceField(s, episode(s))
  if (s.end || s.puzzle) return
  s.tick++
  if (s.tide) {
    advanceBridge(s)
    if (bridgeClock(s).left <= 0) {
      s.end = 'late'
      s.events.push({ type: 'late' })
      return
    }
  }
  if (s.mode === 'rail') {
    if (s.flex > 0) {
      s.flex = countDown(s.flex)
      if (!s.flex && s.stage === 15) s.events.push({ type: 'flexExpired' })
    }
    if (railClock(s).left <= 0) {
      s.end = 'late'
      s.events.push({ type: 'late' })
      return
    }
    if (s.reservation > 0) {
      s.reservation = countDown(s.reservation)
      if (!s.reservation && s.stage === 15) {
        delete s.found.reserve
        s.events.push({ type: 'deskExpired' })
      }
    }
  }
  // An interaction on the final tick of a delivery window still counts.
  // Allow every operative to finish before clearing an expired first receipt.
  const delivering = s.sealTime > 0
  if (delivering) s.sealTime = countDown(s.sealTime)
  s.stageTick++
  s.spray = countDown(s.spray)
  if (s.window > 0) {
    s.window = !playback(s) && distance(s.team[s.operator], points.piano) > 26 ? 0 : countDown(s.window)
    if (!s.window) s.events.push({ type: 'expire' })
  }
  for (let g of s.guards) guardStep(s, g)
  for (let a of s.team) {
    a.boosts = a.boosts.map(countDown)
    a.cool = a.cool.map(countDown)
    if (a.id === 2 && !a.boosts[0]) s.shield = null
    a.cd = countDown(a.cd)
    a.active = countDown(a.active)
    if (a.id === 2 && !a.active) s.lure = null
    a.moving = false
    if (a.gone) continue
    if (s.tide && onBoard(a)) cross(s, a, a.orders[0])
    else if (a.delay > 0) a.delay = countDown(a.delay)
    else if (a.orders.length) {
      const o = a.orders[0]
      if (o.signal && signalReady(s, o)) delete o.signal
      if (o.signal) {
        // Keep observing this operative while waiting, even if out in the open.
        observe(s, a)
        if (s.end) return
        continue
      }
      if (o.path[0]?.from != null) cross(s, a, o)
      else if (o.path.length) {
        const pace = paceOf(a),
          before = a.stride
        if (
          walk(
            a,
            o.path[0],
            (!s.hall && s.team[0].active > 0 ? 85 : 105) *
              (a.id === 1 ? 1.06 : 1) *
              (s.mode === 'rail' ? 2.15 : 1) *
              (s.team[0].boosts[0] ? 1.45 : 1) *
              paces[pace].speed,
            pace,
          )
        )
          o.path.shift()
        const step = Math.PI * (s.mode === 'rail' ? 2.2 : 1)
        if (Math.floor(before / step) !== Math.floor(a.stride / step)) {
          a.stepAt = s.tick
          if (pace === 2) hear(s, a)
        }
      } else {
        const before = s.stage
        interact(s, a, o, onTask)
        if (s.stage !== before || s.end || s.puzzle) return
      }
    }
    // Keep the instant of leaving the bench in the simulation snapshot.
    // A rewind or paused forecast must show the same stage of standing up.
    if (
      s.stage === 2 &&
      a.lastJob?.key === 'piano' &&
      (!s.window || s.operator !== a.id || playback(s) || a.moving)
    )
      a.lastJob.riseAt ??= s.tick
    if (!a.gone) {
      observe(s, a)
      if (s.end) return
    }
  }
  if (s.hall) {
    hallStepTick(s)
    return
  }
  if (delivering && !s.sealTime) {
    if (s.tide) coastExpiry(s)
    else {
      delete s.found.seal
      delete s.found.dispatch
      s.events.push({ type: 'sealExpired' })
    }
  }
  if (s.tide && coastSync(s)) advance(s)
  if (s.stage === 6) {
    for (const key of roofKeys) {
      const a = s.team[points[key].who]
      if (s.found[key] && distance(a, points[key]) > 24) delete s.found[key]
    }
    s.sync = roofKeys.every((k) => s.found[k]) ? s.sync + DT : 0
    if (s.sync >= 3 - 1e-6) {
      s.puzzle = 'align'
      s.adjustment = 0
      s.events.push({ type: 'puzzle' })
    }
  }
}
// Store snapshots every 8 ticks. Events are drained by the host and must not replay.
export class Timeline {
  constructor(s) {
    this.reset(s)
  }
  reset(s) {
    this.frames = []
    this.save(s)
  }
  save(s) {
    this.frames.push(structuredClone({ ...s, events: [] }))
    if (this.frames.length > 116) this.frames.shift()
  }
  back(s, seconds) {
    const t = s.tick - Math.round(seconds / DT)
    while (this.frames.length > 1 && this.frames.at(-1).tick > t) this.frames.pop()
    return structuredClone(this.frames.at(-1))
  }
}
export function report(s, rewinds) {
  if (s.ops) return episode(s).report(s, rewinds || 0)
  if (s.hall) return hallReport(s, rewinds || 0)
  const par = s.tide ? 155 : s.mode === 'rail' ? 210 : s.mode === 'city' ? 300 : 120
  const achievements = [
    ['无声行动', !s.alarms],
    [s.tide ? '完整画幅' : s.mode === 'rail' ? '独立证人' : '隐秘航线', s.clue],
    ['一气呵成', !rewinds],
    ['争分夺秒', (s.tick - (s.began || 0)) * DT <= par],
  ]
  if (s.mode === 'rail') achievements.push(['同秒双签', !!s.parallel])
  const special = mastery(s)
  if (special) achievements.push(special)
  const total = clamp(
    750 +
      (s.clue ? 150 : 0) +
      (!s.alarms ? 100 : 0) -
      s.alarms * 65 -
      s.errors * 35 -
      Math.min(150, rewinds * 20) -
      Math.floor(Math.max(0, (s.tick - (s.began || 0)) * DT - par)),
    0,
    1000,
  )
  return {
    achievements,
    total,
    rank: total >= 970 ? 'S' : total >= 830 ? 'A' : total >= 680 ? 'B' : 'C',
  }
}

// A forecast is a disposable branch of the exact fixed-step simulation.
// Stop at the first scene change. Never write the branch into the real history.
export function simulatePlan(source, plans, seconds = 12) {
  const state = structuredClone({ ...source, events: [] })
  if (state.mode === 'rail' || state.tide || state.hall) state.began ??= state.tick
  const missed = launch(state, plans)
  let frames = [],
    alarmAt = null,
    end = null
  for (let i = 0; i <= Math.round(seconds / DT); i++) {
    if (i > 0) step(state)
    if (state.alarms > source.alarms && alarmAt == null) alarmAt = i * DT
    if (state.stage !== source.stage || state.puzzle) {
      end = 'stage'
      break
    }
    state.events = []
    if (i % 3 === 0 || state.end) frames.push(structuredClone(state))
    if (state.end) {
      end = state.end
      break
    }
  }
  return { frames, alarmAt, end, missed, until: (state.tick - source.tick) * DT }
}
