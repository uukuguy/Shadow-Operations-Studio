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
    this.beacon = [loop('assets/swell.mp3'), this.coast[1]]
    this.oriole = [loop('assets/other-side.mp3'), loop('assets/dusk.mp3')]
    this.aperture = [loop('assets/hat.mp3'), this.oriole[1]]
    this.tram = new Audio()
    this.tram.preload = 'none'
    this.tram.src = 'assets/tram.mp3'
    this.summit = [loop('assets/afterimage.mp3'), loop('assets/foyer.mp3')]
    this.rehearsal = [loop('assets/velvet.mp3'), this.summit[1]]
    this.hearing = [loop('assets/echo.mp3'), this.summit[1]]
    this.update(false, false)
  }
  scene(mode) {
    const pair =
      mode === 'hearing'
        ? this.hearing
        : mode === 'beacon'
          ? this.beacon
          : mode === 'rehearsal'
            ? this.rehearsal
            : mode === 'aperture'
              ? this.aperture
              : mode === 'oriole' || mode === 'letters'
                ? this.oriole
                : mode === 'summit' || mode === 'foundry'
                  ? this.summit
                  : mode === 'tide' || mode === 'ferry'
                    ? this.coast
                    : mode === 'rail'
                      ? this.rail
                      : this.street
    if (pair[0] === this.music) return
    this.tram.pause()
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
    if (paused || !o.sound || document.hidden) this.tram.pause()
    if (!o.sound || document.hidden) {
      this.music.pause()
      this.rain.pause()
    }
  }
  field(s, speed) {
    const ctx = this.context,
      gain = this.options.effect
    if (!this.options.sound || document.hidden || !ctx || !gain) return
    if (s.mode === 'oriole') {
      const a = this.tram,
        t = s.tick / 30
      if (t < 8.97) {
        a.volume = gain * 0.68
        a.playbackRate = speed
        if (a.paused || Math.abs(a.currentTime - t) > 0.36) {
          a.currentTime = t
          if (a.paused) a.play().catch(() => {})
        }
      } else a.pause()
    }
    const sounds = this.foley
    const o = s.ops
    if (s.mode === 'hearing') {
      if (!o.phase && [13, 21].includes(s.tick - o.from))
        sounds.emit(ctx, 'paper', gain * 0.21, (o.plan.lead - 1) * 0.58, 1.13)
      if (o.trip?.hand === s.tick) sounds.emit(ctx, 'lever', gain * 0.15, 0, 0.87)
      if (o.trip?.ready != null && s.tick - o.trip.ready === 57 && o.trip.ink)
        sounds.emit(ctx, 'stamp', gain * 0.23, (o.plan.seal - 1) * 0.6, 0.92)
      if (o.stampAt === s.tick) sounds.emit(ctx, 'catch', gain * 0.12, -0.17, 0.77)
    }
    for (const a of [
      ...s.team,
      ...(o.guests || []),
      ...[o.g, o.w, o.ward, o.duan, o.xu].filter(Boolean),
    ]) {
      const pan = a.x / 793 - 1
      if (a.stepAt === s.tick)
        sounds.emit(
          ctx,
          s.mode === 'rehearsal' ||
            (s.mode === 'ferry' && ((a.y < 800 && a.y > 643) || (a.y > 202 && a.y < 334)))
            ? 'wood'
            : 'stone',
          0.089 * gain,
          pan,
          0.89 + a.id * 0.066,
        )
      if (a.since === s.tick && ['fold', 'give', 'file', 'answer', 'badge'].includes(a.behavior))
        sounds.emit(ctx, 'paper', gain * 0.18, pan, 0.96 + a.id * 0.047)
    }
    if (s.mode === 'foundry' && o.live && o.trial && [1, 2].includes(o.phase)) {
      const k = s.tick - o.from
      const side = o.trial.type ? 0.62 : -0.62
      if ([4, 24, 67, 86].includes(k)) sounds.emit(ctx, 'lever', gain * 0.17, side, k < 40 ? 0.86 : 1.04)
      if (k === 47 || k === 51) sounds.emit(ctx, 'stamp', gain * 0.31, side, k === 47 ? 0.73 : 0.86)
      if (k === 78) sounds.emit(ctx, 'paper', gain * 0.19, side)
    }
    if (o.current?.ready != null && s.mode === 'rehearsal' && s.tick - o.current.ready === 2)
      sounds.emit(ctx, 'catch', 0.14 * gain, 0, 0.95)
    if (s.mode === 'beacon' && o.phase < 3 && o.trip) {
      const t = s.tick - o.from
      const { dir, tow, bits } = o.trip
      if (t === 17 && tow !== -1) sounds.emit(ctx, 'lever', gain * 0.14, tow === 0 ? -0.51 : 0.51, 0.77)
      if (t === 7 || t === 13 || t === 68)
        for (const i of [0, 1])
          if (!dir[i] || t === 68)
            sounds.emit(ctx, 'catch', gain * 0.073, i === 0 ? -0.51 : 0.51, 0.61 + t * 0.003)
      if (t === 89 && bits)
        for (const sign of [-1, 1])
          sounds.emit(ctx, 'shutter', gain * 0.18, sign * 0.59, 1.01 + sign * 0.056)
    }
    if (s.mode === 'ferry' && o.run) {
      if (o.run.at === s.tick) sounds.emit(ctx, 'lever', 0.13 * gain, 0, 0.81)
      if (o.run.land === s.tick) sounds.emit(ctx, 'wood', 0.17 * gain, 0, 0.84)
      if (o.run.proof && s.tick - o.run.land === 10) sounds.emit(ctx, 'shutter', 0.16 * gain, 0)
    }
    if (
      s.mode === 'aperture' &&
      ((o.phase < 3 && o.current?.check?.safe && s.tick - o.ready === 48) ||
        (o.phase === 3 && s.tick - o.ready === 32)) &&
      o.ready != null
    )
      sounds.emit(ctx, 'shutter', gain * 0.17, 0.48)
    const ev = o.history.at(-1)
    if (ev?.t === s.tick && ev.text === '新物证') sounds.emit(ctx, 'shutter', gain * 0.19, 0.2)
  }
  action(s, view, id) {
    if (this.options.sound && !document.hidden)
      this.foley.play(this.context, s, view, id, this.options.effect)
  }
  clap(taps) {
    if (!this.options.sound || document.hidden) return
    this.start()
    if (this.context)
      this.foley.emit(this.context, 'clap', 0.41 * this.options.effect, -0.19, taps ? 1.09 : 0.96)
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
