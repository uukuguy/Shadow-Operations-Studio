import { railClock, receivingDesk } from './rail.js'
import { bridgeClock } from './tide.js'
import { chime } from './connections.js'

// Optional one-shot departure conditions. An operative may wait only for
// a scene clock or a specific, independent task, never an arbitrary chain
// of agents waiting on each other. Time-based skills still launch on Play.
export const signals = {
  choice: '送稿人选路',
  drawing: '红夹打开',
  evidence: '留下物证',
  duals: '双稿核实',
  clue: '航线到手',
  taxi: '车辆接应',
  bell: '大堂报时',
  metro: '地铁进站',
  piano: '琴声响起',
  fountain: '水幕开启',
  till: '拿到小票',
  pressDesk: '前台登记',
  tunnel: '进入隧道',
  stop: '临时停靠',
  meal: '餐车营业',
  desk: '签收台就位',
  vertical: '南北通桥',
  horizontal: '东西通桥',
  flat: '进入平潮',
}
const dependencies = { 0: 'clue', 1: 'taxi', 2: 'piano', 6: 'fountain', 7: 'till', 9: 'pressDesk' }
export function signalChoices(s, team, id) {
  const o = team[id].orders[0]
  if (!o || o.work || o.path[0]?.phase || s.mode === 'classic') return []
  if (s.hall) return ['choice', 'drawing', 'evidence', ...(id === 0 ? ['duals'] : [])]
  if (s.tide) return ['vertical', 'horizontal', 'flat']
  if (s.mode === 'rail')
    return [
      ...(['meet4', 'meet5'].includes(o.key) ? ['desk'] : []),
      ...(['bar', 'relayCafe'].includes(o.key) ? ['meal'] : []),
      'tunnel',
      'stop',
    ]
  if (s.stage === 4 || s.stage === 8) return ['metro']
  const source = dependencies[s.stage]
  const other =
    source &&
    !team[id].orders.some((x) => x.key === source) &&
    team.some((a, i) => i !== id && a.orders.some((x) => x.key === source))
  return [...(other ? [source] : []), ...(chime(s) ? ['bell'] : [])]
}
export function signalReady(s, o) {
  switch (o.signal) {
    case 'choice':
      return s.hall?.goal != null
    case 'drawing':
      return !!s.hall?.opened
    case 'evidence':
      return !!s.hall?.proof
    case 'duals':
      return !!(s.found.proofCn && s.found.proofEn)
    case 'clue':
      return !!s.clue
    case 'piano':
      return !!s.window
    case 'bell':
      return !!chime(s)?.active
    case 'metro':
      return s.stageTick % 480 <= 162
    case 'meal':
      return railClock(s).dining
    case 'desk':
      return !!s.flex || receivingDesk(s).coach === Number(o.key.at(-1))
    case 'tunnel':
      return railClock(s).tunnel
    case 'stop':
      return railClock(s).stop
    case 'vertical':
    case 'horizontal': {
      const c = bridgeClock(s)
      return !c.turn && c.q % 2 === Number(o.signal === 'horizontal')
    }
    case 'flat':
      return bridgeClock(s).flat
    case 'till':
    case 'pressDesk':
    case 'fountain':
    case 'taxi':
      return !!s.found[o.signal]
    default:
      return true
  }
}
// Mark an unfulfillable condition, never silently release a waiting agent
// when the player cancels the instruction that was meant to give the cue.
export function missingSignal(s, team, o) {
  if (!o?.signal || dependencies[s.stage] !== o.signal || signalReady(s, o)) return false
  return !team.some((a) => a.orders.some((x) => x.key === o.signal))
}
