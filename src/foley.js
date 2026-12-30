import { gesture } from './gestures.js'
import { points, atHotel } from './level.js'
import { chime } from './connections.js'
import { paceOf } from './stride.js'

// Short, mono contact sounds. Synthesize once per sample rate, then reuse
// a buffer for each heel and toe, catch, sheet of paper or camera shutter.
// Each layer is [delay, decay, strength, low-pass, resonance, attack].
const samples = {
  wet: [
    [0, 0.039, 0.9, 0.07, 103],
    [0.017, 0.05, 0.6, 0.43, 0, 0.011],
    [0.062, 0.026, 0.25, 0.54],
  ],
  carpet: [
    [0, 0.041, 1, 0.048, 75],
    [0.033, 0.028, 0.45, 0.09],
  ],
  wood: [
    [0, 0.036, 0.8, 0.12, 163],
    [0.003, 0.042, 0.57, 0.07, 314],
    [0.049, 0.022, 0.48, 0.16, 240],
  ],
  stone: [
    [0, 0.043, 0.83, 0.11, 120],
    [0.014, 0.025, 0.5, 0.34, 432],
    [0.067, 0.021, 0.24, 0.19],
  ],
  paper: [
    [0, 0.078, 0.53, 0.65, 0, 0.044],
    [0.058, 0.05, 0.85, 0.35, 0, 0.03],
    [0.139, 0.037, 0.46, 0.67, 0, 0.02],
  ],
  clap: [
    [0, 0.012, 1, 0.83, 0, 0.0004],
    [0.001, 0.019, 0.74, 0.37, 710, 0.0006],
    [0.006, 0.021, 0.51, 0.18, 317, 0.0019],
    [0.074, 0.043, 0.146, 0.22, 0, 0.0035],
    [0.183, 0.054, 0.072, 0.21],
  ],
  stamp: [
    [0, 0.024, 1, 0.15, 115],
    [0.001, 0.016, 0.82, 0.46, 245],
    [0.043, 0.016, 0.27, 0.23, 381],
  ],
  catch: [
    [0, 0.018, 0.83, 0.61, 1242],
    [0.022, 0.008, 0.67, 0.84],
    [0.132, 0.026, 0.95, 0.23, 281],
  ],
  shutter: [
    [0, 0.007, 0.53, 0.73, 1530],
    [0.018, 0.017, 0.95, 0.39, 843],
    [0.051, 0.017, 0.21, 0.24],
    [0.09, 0.019, 0.88, 0.51, 465],
    [0.105, 0.009, 0.29, 0.75],
  ],
  intercom: [
    [0, 0.06, 1, 0.14, 0, 0.008],
    [0.01, 0.023, 0.55, 0.44, 819],
    [0.08, 0.012, 0.54, 0.42],
  ],
  chime: [
    [0, 0.19, 0.48, 0.21, 1524],
    [0, 0.29, 0.76, 0.26, 728],
    [0.003, 0.137, 0.29, 0.17, 2276],
    [0, 0.031, 0.56, 0.27],
  ],
  lever: [
    [0, 0.087, 0.66, 0.07, 82],
    [0.022, 0.115, 0.55, 0.06, 174],
    [0.183, 0.033, 0.57, 0.28, 368],
  ],
}
export const soundNames = Object.keys(samples)
export function makeFoley(name, hz) {
  const layers = samples[name]
  const duration = Math.max(...layers.map(([start, decay]) => start + decay * 6))
  const data = new Float32Array(Math.ceil(duration * hz))
  let seed = 1137
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  for (const [start, decay, amp, filter, resonance = 0, attack = 0.0016] of layers) {
    const n = Math.floor(start * hz)
    let lo = 0,
      high = 0
    for (let i = 0; i < 6 * decay * hz; i++) {
      const sec = i / hz
      lo += filter * (random() - lo)
      high += 0.012 * (lo - high)
      const env = Math.exp(-sec / decay) * Math.min(1, sec / attack)
      const mode = resonance ? Math.sin(sec * 2 * Math.PI * resonance) * 0.35 : 0
      data[n + i] += env * amp * (lo - high + mode)
    }
  }
  const norm = 0.88 / data.reduce((m, v) => Math.max(m, Math.abs(v)), 0.001)
  for (let j = 0; j < data.length; j++) data[j] *= norm
  return data
}
const cueFor = {
  file: ['paper', 0.35],
  case: ['catch', 0.58],
  lens: ['shutter', 0.9],
  sign: ['stamp', 0.85],
  radio: ['intercom', 0.35],
  scan: ['catch', 0.42],
  piano: ['lever', 0.31],
}
// Derive sound only from a live step. Storing no audio callbacks in the
// simulation keeps checkpoints, forecasts and scrubbing completely silent.
export class Foley {
  constructor() {
    this.bank = new Map()
    this.limits = new Map()
    this.sounded = new WeakSet()
  }
  emit(ctx, name, volume, pan, pitch = 1) {
    const now = ctx.currentTime
    if (name !== 'clap' && now < (this.limits.get(name) || 0)) return
    this.limits.set(name, now + 0.083)
    if (!this.bank.has(name)) {
      const data = makeFoley(name, ctx.sampleRate)
      const b = ctx.createBuffer(1, data.length, ctx.sampleRate)
      b.copyToChannel(data, 0)
      this.bank.set(name, b)
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = this.bank.get(name)
    source.playbackRate.value = pitch
    gain.gain.value = volume
    source.connect(gain)
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = Math.min(0.8, Math.max(-0.8, pan))
      gain.connect(stereo).connect(ctx.destination)
    } else gain.connect(ctx.destination)
    source.start(now)
  }
  play(ctx, s, view, focus, gain) {
    if (!ctx || ctx.state !== 'running' || s.mode === 'classic' || !gain) return
    if (chime(s)?.active && s.stageTick % 480 === 150) this.emit(ctx, 'chime', gain * 0.16, 0.33)
    if (s.tide && s.tide.hand % 360 === 241 && !s.tide.locked) this.emit(ctx, 'lever', gain * 0.14, 0)
    if (s.stage === 18 && Math.round(s.sync * 30) === 55) this.emit(ctx, 'shutter', gain * 0.25, 0)
    if (s.hall) {
      const h = s.hall
      const p = view.screen(h.courier)
      const pan = (2 * p.x) / view.width - 1
      const age = s.tick - h.from
      if (h.rotate && s.tick === h.rotate.start + 2) this.emit(ctx, 'lever', gain * 0.19, 0, 0.83)
      if (h.photo?.tick === s.tick && h.proof?.method !== 'trace')
        this.emit(ctx, 'shutter', gain * 0.28, pan)
      if (
        (h.phase === 'offer' && age === 15) ||
        (h.phase === 'recoil' && age === 3) ||
        (h.phase === 'map' && age === 12) ||
        (h.phase === 'release' && age === 8)
      )
        this.emit(ctx, 'paper', gain * 0.25, pan, h.phase === 'recoil' ? 1.22 : 0.92)
      if (h.courier.moving && Math.abs(pan) < 1.12 && p.y >= 0 && p.y < view.height + 52) {
        const step = Math.floor(h.courier.stride / Math.PI)
        if (step !== this.strike) this.emit(ctx, 'stone', gain * 0.083, pan, 0.93 + (step % 2) * 0.055)
        this.strike = step
      }
    }
    for (const a of s.team) {
      if (a.gone) continue
      const screen = view.screen(a)
      const pan = (screen.x / view.width) * 2 - 1
      if (Math.abs(pan) > 1.14 || screen.y < 0 || screen.y > view.height + 60) continue
      const job = a.orders[0]
      if (job?.key && job.work && !this.sounded.has(job) && job.key !== 'cameraDeck') {
        const cue = cueFor[gesture(job.key, a.id)]
        if (cue && job.work >= points[job.key].time * cue[1]) {
          this.emit(ctx, cue[0], gain * (cue[0] === 'shutter' ? 0.23 : 0.15), pan)
          this.sounded.add(job)
        }
      }
      if (a.stepAt !== s.tick || (a.id !== focus && s.team[focus].moving)) continue
      const bridge = a.deckStep === s.tick
      const gait = bridge ? 0 : paceOf(a)
      const type = bridge
        ? 'wood'
        : s.hall || s.tide || s.mode === 'rail'
          ? 'stone'
          : atHotel(s.stage)
            ? 'carpet'
            : 'wet'
      const volume =
        [0.08, 0.035, 0.14][gait] *
        (a.id === focus ? 1 : 0.65) *
        (!s.hall && s.team[0].active ? 0.48 : 1)
      const pitch = [1, 1.08, 0.94][a.id] + 0.028 * Math.sin(s.tick)
      this.emit(ctx, type, volume * gain, pan, pitch)
    }
  }
}
