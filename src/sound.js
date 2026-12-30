// Ambient tracks only start on user input. Short interface signals are
// synthesized locally, independently of the time scale of the simulation.
import { Foley } from './foley.js'
export class Sound {
  constructor(options) {
    this.options = options
    this.foley = new Foley()
    const loop = (src) => {
      const track = new Audio()
      track.preload = 'none'
      track.loop = true
      track.src = src
      return track
    }
    this.music = loop('assets/under-neon.mp3')
    this.rain = loop('assets/rain.mp3')
    this.street = [this.music, this.rain]
    this.rail = [loop('assets/score.mp3'), loop('assets/train.mp3')]
    this.coast = [loop('assets/first-light.mp3'), loop('assets/quay.mp3')]
    this.summit = [loop('assets/afterimage.mp3'), loop('assets/foyer.mp3')]
    this.update(false, false)
  }
  scene(mode) {
    const pair =
      mode === 'summit'
        ? this.summit
        : mode === 'tide'
          ? this.coast
          : mode === 'rail'
            ? this.rail
            : this.street
    if (pair[0] === this.music) return
    this.music.pause()
    this.rain.pause()
    this.music = pair[0]
    this.rain = pair[1]
    this.update(false, true)
    this.start()
  }
  start() {
    if (!this.options.sound || document.hidden) return
    if (!this.context && window.AudioContext) this.context = new AudioContext()
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {})
    for (const track of [this.music, this.rain]) if (track.paused) track.play().catch(() => {})
  }
  update(hotel, paused, train = null) {
    const o = this.options
    this.music.volume = o.music * (paused ? 0.46 : 1)
    // The running gear quiets as the train brakes. The short ramp keeps
    // stations audible without restarting either of the seamless loops.
    let ambience = hotel ? 0.08 : 1
    if (train) {
      const braking = Math.max(0, Math.min(1, (train.cycle - 58) / 4, (78 - train.cycle) / 4))
      ambience = train.tunnel ? 0.56 : 0.37 - braking * 0.32
    }
    this.rain.volume = o.effect * ambience
    if (!o.sound || document.hidden) {
      this.music.pause()
      this.rain.pause()
    }
  }
  action(s, view, id) {
    if (this.options.sound && !document.hidden)
      this.foley.play(this.context, s, view, id, this.options.effect)
  }
  cue(type = 'tap') {
    let ctx = this.context
    if (!ctx || !this.options.sound) return
    const [start, end, duration, vol] = {
      tap: [870, 520, 0.05, 0.09],
      move: [440, 250, 0.07, 0.08],
      skill: [340, 1300, 0.23, 0.07],
      alarm: [150, 72, 0.5, 0.21],
      stage: [690, 1200, 0.28, 0.05],
      back: [1000, 80, 0.34, 0.085],
      won: [380, 1500, 0.65, 0.065],
    }[type] || [700, 400, 0.07, 0.1]
    let osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    osc.type = 'sine'
    osc.frequency.value = start
    osc.frequency.exponentialRampToValueAtTime(end, now + duration)
    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(vol * this.options.effect, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.00001, now + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(now + duration + 0.02)
  }
}
