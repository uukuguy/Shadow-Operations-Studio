import { points } from './level.js'
import { playback } from './connections.js'
// Facing octants in the painted scene. Paired transfers instead use the
// other operative's actual location, so the two hands always meet inside.
const facing = {
  proofCn: 2,
  proofEn: 1,
  pressCam: 2,
  liftDoor: 6,
  approve: 6,
  trace0: 6,
  trace1: 6,
  contact: 0,
  clue: 1,
  piano: 5,
  tape: 1,
  flower: 3,
  ticket: 5,
  bell: 6,
  stationLog: 6,
  hotel: 7,
  concierge: 7,
  service: 5,
  logbook: 3,
  pressDesk: 4,
  pressPass: 7,
  interview: 0,
  projector: 1,
  podium: 2,
  editor: 4,
  console: 7,
  camera: 5,
  fountain: 6,
  cabin: 7,
  casefile: 0,
  fixture: 3,
  window: 7,
  bulletin: 4,
  bar: 5,
  passenger: 7,
  seal: 4,
  dispatch: 0,
  witness: 4,
  terrace: 0,
  frontDesk: 4,
  towerLog: 3,
  shipLog: 0,
  exhibit: 4,
  wideShot: 4,
  westBeam: 0,
  eastBeam: 4,
  cameraDeck: 0,
  gaugeNorth: 2,
  gaugeSouth: 7,
  copyHub: 1,
  transmit: 1,
  collectNorth: 2,
  collectSouth: 6,
  sendBoat: 1,
  signFox: 4,
  signMo: 4,
}
export function workAngle(s, a, k) {
  const p = points[k]
  if (p.paired || p.relay) {
    const b = s.team[(p.relay || 3) - a.id]
    return b.orders[0]?.key === k && !b.orders[0].path.length
      ? Math.atan2(b.y - a.y, b.x - a.x)
      : Math.atan2(p.y - a.y, p.x - a.x)
  }
  return facing[k] != null ? (facing[k] * Math.PI) / 4 : a.face
}
export const holding = (s, a) => {
  if (s.stage === 2 && s.window && s.operator === a.id && !playback(s)) return 'piano'
  const k =
    s.stage === 6
      ? ['podium', 'editor', 'console'][a.id]
      : s.stage === 17
        ? [null, 'eastBeam', 'westBeam'][a.id]
        : s.stage === 18
          ? ['cameraDeck', 'gaugeNorth', 'gaugeSouth'][a.id]
          : s.stage === 20 && s.found.copyHub
            ? ['transmit', 'collectNorth', 'collectSouth'][a.id]
            : null
  return k && s.found[k] ? k : null
}
const props = {
  file: [
    'contact',
    'terrace',
    'frontDesk',
    'trace0',
    'trace1',
    'concierge',
    'sendBoat',
    'signFox',
    'signMo',
    'pressPass',
    'cabSlip',
    'till',
    'witness',
    'collectNorth',
    'collectSouth',
  ],
  case: ['clue', 'tape', 'projector', 'casefile', 'copyHub', 'service', 'reflector'],
  lens: ['pressCam', 'cameraDeck', 'camera', 'window', 'exhibit'],
  piano: ['piano'],
  sign: [
    'proofCn',
    'proofEn',
    'approve',
    'seal',
    'dispatch',
    'bar',
    'stationLog',
    'ticket',
    'logbook',
    'bulletin',
    'cabin',
    'reserve',
    'pressDesk',
    'towerLog',
    'shipLog',
  ],
  radio: ['phone', 'bell', 'taxi', 'editor', 'podium', 'transmit'],
  scan: [
    'eastBeam',
    'westBeam',
    'console',
    'gaugeNorth',
    'gaugeSouth',
    'fixture',
    'fountain',
    'elevator',
    'vendor',
  ],
}
const styles = Object.fromEntries(
  Object.entries(props).flatMap(([kind, keys]) => keys.map((k) => [k, kind])),
)
export function gesture(k, id) {
  if (points[k]?.relay) return id === 0 ? 'sign' : 'file'
  if (points[k]?.paired) return id === 1 ? 'file' : 'sign'
  return styles[k] || 'talk'
}
