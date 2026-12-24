/*
 * Every sound in the ceremony is made here with Web Audio, so there are no files to load.
 * Only one cue plays at a time: starting the next one fades the last one out, which is what
 * makes skipping ahead sound clean.
 */

type Cue = { ctx: AudioContext; out: GainNode; at: number }

const NOTE = (semitones: number) => 261.63 * 2 ** (semitones / 12)

const tone = (
  { ctx, out, at }: Cue,
  { note, start, length, type = 'triangle', gain = 0.2, cutoff = 4000 }: {
    note: number
    start: number
    length: number
    type?: OscillatorType
    gain?: number
    cutoff?: number
  }
) => {
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const level = ctx.createGain()
  osc.type = type
  osc.frequency.value = NOTE(note)
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  level.gain.setValueAtTime(0.0001, at + start)
  level.gain.exponentialRampToValueAtTime(gain, at + start + 0.015)
  level.gain.exponentialRampToValueAtTime(0.0001, at + start + length)
  osc.connect(filter).connect(level).connect(out)
  osc.start(at + start)
  osc.stop(at + start + length + 0.05)
}

const brass = (cue: Cue, notes: number[], start: number, length: number, gain = 0.09) =>
  notes.forEach((note) => {
    tone(cue, { note, start, length, type: 'sawtooth', gain, cutoff: 2600 })
    tone(cue, { note: note + 0.08, start, length, type: 'sawtooth', gain: gain * 0.7, cutoff: 1800 })
  })

export class StageSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private current: GainNode | null = null
  private noise: AudioBuffer | null = null
  private muted = false

  // Browsers only allow sound after a tap, so this is called from the Start button.
  unlock() {
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.master = ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.7
      this.master.connect(ctx.destination)
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1
    }
    void this.ctx.resume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.02)
  }

  stop() {
    if (!this.ctx || !this.current) return
    const old = this.current
    old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04)
    window.setTimeout(() => old.disconnect(), 400)
    this.current = null
  }

  close() {
    this.stop()
    void this.ctx?.close()
    this.ctx = null
  }

  private begin(): Cue | null {
    if (!this.ctx || !this.master) return null
    this.stop()
    const out = this.ctx.createGain()
    out.connect(this.master)
    this.current = out
    return { ctx: this.ctx, out, at: this.ctx.currentTime + 0.02 }
  }

  private hiss(cue: Cue, start: number, length: number, gain: number, frequency: number, type: BiquadFilterType) {
    const source = cue.ctx.createBufferSource()
    const filter = cue.ctx.createBiquadFilter()
    const level = cue.ctx.createGain()
    source.buffer = this.noise
    source.loop = true
    filter.type = type
    filter.frequency.value = frequency
    level.gain.setValueAtTime(gain, cue.at + start)
    level.gain.exponentialRampToValueAtTime(0.0001, cue.at + start + length)
    source.connect(filter).connect(level).connect(cue.out)
    source.start(cue.at + start, Math.random() * 0.5)
    source.stop(cue.at + start + length + 0.02)
  }

  // The star arrives: a glittering run upward, then a hit as the title lands.
  announce(lift: number, landsAt: number) {
    const cue = this.begin()
    if (!cue) return
    ;[0, 4, 7, 12, 16, 19, 24].forEach((note, index) =>
      tone(cue, { note: note + 12 + lift, start: index * 0.07, length: 0.45, gain: 0.09 })
    )
    this.hiss(cue, landsAt, 0.5, 0.25, 180, 'lowpass')
    brass(cue, [lift - 12, lift, lift + 7], landsAt, 0.7, 0.07)
  }

  // A drum roll that swells for exactly as long as the spotlight searches.
  drumroll(seconds: number) {
    const cue = this.begin()
    if (!cue) return
    const step = 0.045
    for (let time = 0; time < seconds; time += step) {
      const swell = 0.1 + 0.4 * (time / seconds) ** 1.6
      this.hiss(cue, time + Math.random() * 0.006, 0.07, swell, 900, 'bandpass')
    }
  }

  // "Ta-da-da-daaa", a little higher with every star.
  fanfare(lift: number, landsAt: number) {
    const cue = this.begin()
    if (!cue) return
    this.hiss(cue, 0, landsAt, 0.05, 2400, 'highpass')
    this.hiss(cue, landsAt, 1.8, 0.3, 5200, 'highpass')
    this.hiss(cue, landsAt, 0.4, 0.6, 120, 'lowpass')
    const chord = [0, 4, 7].map((note) => note + lift)
    brass(cue, chord, landsAt, 0.16)
    brass(cue, chord, landsAt + 0.17, 0.16)
    brass(cue, chord, landsAt + 0.34, 0.16)
    brass(cue, [...chord.map((note) => note + 5), lift + 17], landsAt + 0.51, 1.5)
    ;[24, 28, 31, 36].forEach((note, index) =>
      tone(cue, { note: note + lift, start: landsAt + 0.55 + index * 0.08, length: 0.7, gain: 0.05 })
    )
  }

  finale() {
    const cue = this.begin()
    if (!cue) return
    const beats: Array<[number[], number, number]> = [
      [[0, 4, 7], 0, 0.2],
      [[0, 4, 7], 0.22, 0.2],
      [[5, 9, 12], 0.44, 0.4],
      [[7, 11, 14], 0.88, 0.4],
      [[0, 7, 12, 16, 19], 1.32, 2.6],
    ]
    beats.forEach(([notes, start, length]) => brass(cue, notes, start, length))
    this.hiss(cue, 1.32, 2.6, 0.35, 5000, 'highpass')
    this.hiss(cue, 1.32, 0.5, 0.6, 110, 'lowpass')
    // Applause: hundreds of tiny claps that thin out.
    for (let index = 0; index < 260; index += 1) {
      const start = 1.4 + Math.random() ** 1.5 * 4
      this.hiss(cue, start, 0.03, 0.09 * (1 - (start - 1.4) / 4.4), 1100 + Math.random() * 1400, 'bandpass')
    }
  }
}
