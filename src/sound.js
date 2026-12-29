// Ambient tracks only start on user input. Short interface signals are
// synthesized locally, independently of the time scale of the simulation.
export class Sound {
  constructor(options) {
    this.options = options
    this.music = new Audio('assets/under-neon.mp3')
    this.rain = new Audio('assets/rain.mp3')
    this.music.loop = this.rain.loop = true
    this.update(false, false)
  }
  start() {
    if (!this.options.sound) return
    if (!this.context && window.AudioContext) this.context = new AudioContext()
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {})
    for (const track of [this.music, this.rain]) if (track.paused) track.play().catch(() => {})
  }
  update(hotel, paused) {
    const o = this.options
    this.music.volume = o.music * (paused ? 0.46 : 1)
    this.rain.volume = o.effect * (hotel ? 0.08 : 1)
    if (!o.sound || document.hidden) {
      this.music.pause()
      this.rain.pause()
    }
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
