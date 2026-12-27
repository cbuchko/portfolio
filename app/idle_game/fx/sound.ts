/**
 * Every sound is made here, out of nothing. One tune runs through the whole game, and each version of
 * the site plays it on whatever it would have had.
 */

/** The ways it knows how to play the tune, from plainest to worst. */
export type Tune = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

type Shape = OscillatorType

const KEY = 'portfolio-clicker-sound'
const semitones = (from: number, steps: number) => from * 2 ** (steps / 12)
const C4 = 261.63

// Steps up from C. Sixty-four eighths, eight bars of eight.
const TUNE = [
  [4, null, 7, null, 9, null, 7, null],
  [4, null, 2, null, 0, null, null, null],
  [2, null, 4, null, 7, null, 4, null],
  [2, null, null, null, null, null, -5, null],
  [4, null, 7, null, 9, null, 12, null],
  [11, null, 9, null, 7, null, 4, null],
  [2, null, 4, null, 2, null, -1, null],
  [0, null, null, null, null, null, null, null],
].flat()
const CHORDS = [
  [0, 4, 7],
  [-3, 0, 4],
  [-7, -3, 0],
  [-5, -1, 2],
  [0, 4, 7],
  [-3, 0, 4],
  [-5, -1, 2],
  [0, 4, 7],
]
/** The same note in a worse mood. */
const dark = (step: number) => step - ([4, 9, 11].includes(((step % 12) + 12) % 12) ? 1 : 0)
const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]

class Sound {
  private audio: AudioContext | null = null
  private effects: GainNode | null = null
  private music: GainNode | null = null
  private hiss: AudioBuffer | null = null
  private timer = 0
  private step = 0
  private next = 0
  private era: Tune = 1
  /** While time's going the other way, so does the tune, and it's in more of a hurry. */
  private back = false
  private climb = 0
  private lastClick = 0
  playing = false
  effectsOn = true
  musicOn = true

  constructor() {
    if (typeof localStorage === 'undefined') return
    try {
      const kept = localStorage.getItem(KEY) ?? ''
      this.effectsOn = !kept.includes('no-effects')
      this.musicOn = !kept.includes('no-music')
    } catch {
      // Both stay on.
    }
  }

  private keep() {
    try {
      localStorage.setItem(
        KEY,
        `${this.effectsOn ? '' : 'no-effects'} ${this.musicOn ? '' : 'no-music'}`
      )
    } catch {
      // It asks again next time.
    }
  }

  setEffects(on: boolean) {
    this.effectsOn = on
    this.keep()
  }

  setMusic(on: boolean) {
    this.musicOn = on
    this.keep()
    this.level()
  }

  /** Browsers only let sound start from a press, so every press tries. */
  wake() {
    if (!this.audio) {
      const Audio = window.AudioContext
      if (!Audio) return
      this.audio = new Audio()
      const squash = this.audio.createDynamicsCompressor()
      squash.connect(this.audio.destination)
      this.effects = this.audio.createGain()
      this.effects.gain.value = 0.5
      this.effects.connect(squash)
      this.music = this.audio.createGain()
      this.music.gain.value = 0
      this.music.connect(squash)
      const { sampleRate } = this.audio
      this.hiss = this.audio.createBuffer(1, sampleRate, sampleRate)
      const data = this.hiss.getChannelData(0)
      for (let at = 0; at < data.length; at++) data[at] = Math.random() * 2 - 1
      this.level()
    }
    if (this.audio.state === 'suspended' && !document.hidden) void this.audio.resume()
  }

  sleep() {
    void this.audio?.suspend()
  }

  /** They've muted him, so for a bit there really isn't anything. */
  hush(seconds: number) {
    if (!this.audio || !this.effects || !this.music) return
    const { currentTime: now } = this.audio
    const { gain } = this.effects
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(0, now, 0.012)
    gain.setTargetAtTime(0.5, now + seconds, 0.05)
    this.music.gain.setTargetAtTime(0, now, 0.012)
    this.music.gain.setTargetAtTime(this.playing && this.musicOn ? 0.16 : 0, now + seconds, 0.12)
  }

  /** The tune, played the way this version of the site would. */
  play(era: Tune, playing: boolean, back = false) {
    this.era = era
    this.back = back
    this.playing = playing
    this.level()
  }

  private level() {
    if (!this.audio || !this.music) return
    const on = this.playing && this.musicOn
    this.music.gain.setTargetAtTime(on ? 0.16 : 0, this.audio.currentTime, 0.4)
    if (on && !this.timer) {
      this.next = this.audio.currentTime + 0.1
      this.timer = window.setInterval(this.schedule, 90)
    } else if (!on && this.timer) {
      clearInterval(this.timer)
      this.timer = 0
    }
  }

  stop() {
    clearInterval(this.timer)
    this.timer = 0
    void this.audio?.close()
    this.audio = null
  }

  private schedule = () => {
    if (!this.audio || this.audio.state !== 'running') return
    const { currentTime } = this.audio
    // The clock carries on while a tab sleeps. The tune doesn't try to catch up.
    if (this.next < currentTime) this.next = currentTime + 0.05
    const pace: Record<Tune, number> = {
      1: 0.24,
      2: 0.17,
      3: 0.23,
      4: 0.18,
      5: 0.24,
      6: 0.21,
      7: 0.42,
      8: 0.25,
    }
    while (this.next < currentTime + 0.3) {
      this.arrange(this.step, this.next)
      this.step = (this.step + (this.back ? TUNE.length - 1 : 1)) % TUNE.length
      this.next += this.back ? Math.min(0.26, pace[this.era] * 0.75) : pace[this.era]
    }
  }

  private arrange(step: number, at: number) {
    const note = TUNE[step]
    const chord = CHORDS[Math.floor(step / 8)]
    const beat = step % 8
    const to = this.music!
    const play = (steps: number, long: number, shape: Shape, loud: number, soft = 0.005) =>
      this.note(semitones(C4, steps), long, shape, loud, { at, to, soft })
    switch (this.era) {
      case 1:
        if (note !== null) play(note + 12, 1.4, 'sine', 0.5)
        if (beat === 0) play(chord[0] - 12, 2.4, 'sine', 0.32)
        if (beat === 4) play(chord[2] - 12, 1.8, 'sine', 0.2)
        break
      case 2:
        // Two hands, but only just.
        if (note !== null) play(note + 12, 0.3, 'triangle', 0.5)
        if (beat % 2 === 1) play(chord[step % 3], 0.14, 'triangle', 0.16)
        if (beat % 4 === 0) play(chord[0] - 12, 0.22, 'triangle', 0.6)
        if (beat % 4 === 2) this.noise(0.05, 5000, 0.16, { at, to })
        break
      case 3:
        if (note !== null) play(note, 0.7, 'triangle', 0.45, 0.02)
        if (beat === 0) for (const tone of chord) play(tone, 1.9, 'sine', 0.13, 0.15)
        if (beat % 2 === 1) play(chord[(step >> 1) % 3] + 12, 0.25, 'sine', 0.1)
        break
      case 4:
        // Hold music, with handclaps.
        if (beat % 2 === 0 || beat === 3 || beat === 7)
          for (const tone of chord) play(tone + 12, 0.14, 'triangle', 0.14)
        if (note !== null) play(note + 24, 0.22, 'sine', 0.3)
        if (beat === 2 || beat === 6) this.noise(0.09, 1800, 0.3, { at, to })
        if (beat % 4 === 0) play(chord[0] - 12, 0.2, 'triangle', 0.5)
        break
      case 5:
        if (beat % 2 === 0) this.note(110, 0.16, 'sine', 0.9, { at, to, slide: 45 })
        if (beat % 2 === 1) this.noise(0.035, 8000, 0.12, { at, to })
        if (note !== null) play(note + 12, 0.35, 'sine', 0.32)
        if (beat === 0) for (const tone of chord) play(tone, 1.7, 'triangle', 0.09, 0.3)
        break
      case 6:
        play(chord[[0, 1, 2, 1][step % 4]] - 12, 0.18, 'sawtooth', 0.13)
        if (note !== null) play(note - 12, 0.5, 'square', 0.09)
        if (beat % 4 === 0) this.note(90, 0.2, 'sine', 0.8, { at, to, slide: 38 })
        if (beat === 4) this.noise(0.12, 1400, 0.14, { at, to })
        break
      case 7:
        if (beat === 0) for (const tone of chord) play(tone - 12, 4.2, 'sine', 0.22, 1.2)
        if (note !== null) play(note + 12, 2.2, 'sine', 0.2, 0.05)
        break
      case 8:
        // The same tune again, only he's got hold of it. It marches, and all the happy notes are flat.
        play(dark(chord[0]) - 24 + (beat % 4 === 3 ? 12 : 0), 0.17, 'triangle', 0.42)
        if (beat === 0 || beat === 3 || beat === 6)
          this.note(98, 0.34, 'sine', 0.85, { at, to, slide: 41 })
        if (beat === 4) this.noise(0.16, 1100, 0.3, { at, to })
        if (note !== null) {
          play(dark(note), 0.62, 'sawtooth', 0.075, 0.03)
          play(dark(note) - 12, 0.62, 'triangle', 0.24, 0.03)
        }
        if (beat === 0 && step % 16 === 0)
          for (const tone of chord) play(dark(tone), 1.5, 'sine', 0.1, 0.2)
        break
    }
  }

  private note(
    pitch: number,
    long: number,
    shape: Shape,
    loud: number,
    {
      at = 0,
      to = this.effects,
      slide = 0,
      soft = 0.004,
    }: { at?: number; to?: GainNode | null; slide?: number; soft?: number } = {}
  ) {
    if (!this.audio || !to) return
    const start = at || this.audio.currentTime
    const tone = this.audio.createOscillator()
    const gain = this.audio.createGain()
    tone.type = shape
    tone.frequency.setValueAtTime(pitch, start)
    if (slide) tone.frequency.exponentialRampToValueAtTime(slide, start + long)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(loud, start + Math.min(soft, long / 2))
    gain.gain.exponentialRampToValueAtTime(0.0008, start + long)
    tone.connect(gain).connect(to)
    tone.start(start)
    tone.stop(start + long + 0.02)
  }

  private noise(
    long: number,
    pitch: number,
    loud: number,
    {
      at = 0,
      to = this.effects,
      slide = 0,
    }: { at?: number; to?: GainNode | null; slide?: number } = {}
  ) {
    if (!this.audio || !to || !this.hiss) return
    const start = at || this.audio.currentTime
    const source = this.audio.createBufferSource()
    const filter = this.audio.createBiquadFilter()
    const gain = this.audio.createGain()
    source.buffer = this.hiss
    source.loop = true
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    filter.frequency.setValueAtTime(pitch, start)
    if (slide) filter.frequency.exponentialRampToValueAtTime(slide, start + long)
    gain.gain.setValueAtTime(loud, start)
    gain.gain.exponentialRampToValueAtTime(0.0008, start + long)
    source.connect(filter).connect(gain).connect(to)
    source.start(start, Math.random() * 0.5)
    source.stop(start + long + 0.02)
  }

  private ready() {
    return this.effectsOn && this.audio?.state === 'running'
  }

  private run(steps: number[], gap: number, long: number, shape: Shape, loud: number) {
    const now = this.audio!.currentTime
    for (const [index, step] of steps.entries())
      this.note(semitones(C4, step), long, shape, loud, { at: now + index * gap + 0.001 })
  }

  /** Quick presses climb a scale. A pause brings it back down. */
  click(era: Tune, crit: boolean) {
    if (!this.ready()) return
    const now = performance.now()
    this.climb = now - this.lastClick < 420 ? Math.min(this.climb + 0.34, CLIMB.length - 1) : 0
    this.lastClick = now
    const pitch = semitones(C4, CLIMB[Math.floor(this.climb)])
    if (era === 8) this.note(70, 0.5, 'sine', 0.4, { slide: 40 })
    else if (era <= 1) {
      this.noise(0.025, 2600, 0.5)
      this.note(pitch, 0.05, 'triangle', 0.18)
    } else if (era === 2) this.note(pitch * 1.5, 0.09, 'triangle', 0.32)
    else if (era === 3) this.note(pitch * 1.5, 0.12, 'sine', 0.3, { slide: pitch * 2.4 })
    else if (era === 4) {
      this.noise(0.03, 3200, 0.35)
      this.note(pitch * 2, 0.08, 'triangle', 0.2)
    } else if (era === 5) this.note(pitch, 0.1, 'sine', 0.4, { slide: pitch * 0.7 })
    else if (era === 6) this.note(pitch, 0.13, 'sawtooth', 0.09, { slide: pitch / 2 })
    else this.note(pitch / 2, 0.5, 'sine', 0.32, { slide: pitch / 3 })
    if (crit) this.run([12, 19, 24], 0.04, 0.22, 'triangle', 0.25)
  }

  buy() {
    if (!this.ready()) return
    this.noise(0.03, 1500, 0.4)
    this.run([0, 7, 12], 0.055, 0.2, 'triangle', 0.3)
  }

  again() {
    if (this.ready()) this.run([7, 12], 0.04, 0.1, 'triangle', 0.22)
  }

  milestone() {
    if (this.ready()) this.run([0, 4, 7, 12, 16, 19, 24], 0.045, 0.3, 'triangle', 0.24)
  }

  wrong() {
    if (this.ready()) this.run([-9, -14], 0.09, 0.16, 'square', 0.09)
  }

  key() {
    if (this.ready()) this.noise(0.02, 1700 + Math.random() * 2200, 0.32)
  }

  good() {
    if (this.ready()) this.run([12, 16], 0.05, 0.14, 'sine', 0.26)
  }

  coin() {
    if (this.ready()) this.run([23, 28], 0.06, 0.22, 'square', 0.06)
  }

  popup() {
    if (this.ready()) this.note(520, 0.09, 'square', 0.05, { slide: 780 })
  }

  /** Something came loose. */
  broke() {
    if (this.ready()) this.note(330, 0.16, 'square', 0.05, { slide: 120 })
  }

  fixed() {
    if (!this.ready()) return
    this.noise(0.05, 1200, 0.6)
    this.run([4, 11], 0.045, 0.12, 'triangle', 0.3)
  }

  feature() {
    if (this.ready()) this.run([12, 16, 19, 24, 28, 31, 36], 0.05, 0.4, 'square', 0.09)
  }

  /** The first few bars of whatever's just been put on, with the dust it comes with. */
  record(riff: number[]) {
    if (!this.ready()) return
    const now = this.audio!.currentTime
    this.noise(1.9, 5200, 0.05)
    for (const [index, step] of riff.entries()) {
      const at = now + 0.12 + index * 0.21
      this.note(semitones(C4, step), 0.36, 'triangle', 0.2, { at })
      if (index % 2 === 0)
        this.note(semitones(C4, riff[0] - 12 - (index % 4 ? 5 : 0)), 0.3, 'sine', 0.3, { at })
    }
  }

  /** Somebody's got their hand on the record. */
  scratch(by: number) {
    if (!this.ready()) return
    const pitch = Math.min(2600, 500 + Math.abs(by) * 90)
    this.noise(0.09, pitch, 0.4, { slide: by > 0 ? pitch * 2.4 : pitch * 0.4 })
  }

  /** Off it goes. */
  walk() {
    if (this.ready()) this.run([7, 9, 12, 14], 0.09, 0.12, 'sine', 0.26)
  }

  /** A phone, somewhere. */
  ring() {
    if (!this.ready()) return
    const now = this.audio!.currentTime
    for (const ring of [0, 0.42])
      for (let at = 0; at < 5; at++)
        this.note(at % 2 ? 1180 : 940, 0.05, 'triangle', 0.16, {
          at: now + ring + at * 0.055 + 0.001,
        })
  }

  raise() {
    if (this.ready()) this.run([12, 17, 21], 0.06, 0.2, 'triangle', 0.28)
  }

  hangUp() {
    if (this.ready()) this.run([-5, -5, -5], 0.22, 0.16, 'square', 0.06)
  }

  /** There's something new on the list. */
  idea() {
    if (this.ready()) this.run([19, 24], 0.09, 0.3, 'sine', 0.2)
  }

  asked() {
    if (this.ready()) this.run([16, 12], 0.08, 0.16, 'sine', 0.22)
  }

  /** Every one in a row is a step higher. */
  streak(count: number) {
    if (this.ready()) this.run([10 + count * 2, 14 + count * 2], 0.05, 0.16, 'triangle', 0.26)
  }

  snap() {
    if (this.ready()) this.note(900, 0.18, 'sawtooth', 0.12, { slide: 90 })
  }

  impact(weight: number) {
    if (!this.ready()) return
    this.note(130 / Math.sqrt(weight), 0.5, 'sine', 0.8, { slide: 32 })
    this.noise(0.25, 420, 0.5, { slide: 120 })
  }

  planet() {
    if (!this.ready()) return
    this.noise(1.1, 300, 0.5, { slide: 5000 })
    this.run([0, 7, 12, 16, 19, 24], 0.11, 0.9, 'triangle', 0.2)
  }

  /** Him, when he's as big as this. */
  roar() {
    if (!this.ready()) return
    this.note(150, 1.1, 'sawtooth', 0.3, { slide: 62 })
    this.note(97, 1.2, 'square', 0.16, { slide: 48 })
    this.noise(0.9, 700, 0.5, { slide: 160 })
  }

  /** An arm that size, coming this way. */
  reach() {
    if (!this.ready()) return
    this.note(60, 2.6, 'sawtooth', 0.12, { slide: 210 })
    this.noise(2.6, 200, 0.22, { slide: 1500 })
  }

  /** Something going back to how it was. */
  undone(step: number) {
    if (!this.ready()) return
    this.run(
      [24, 19, 16, 12, 7, 4, 0].map((one) => one - 5 + step),
      0.07,
      0.7,
      'triangle',
      0.22
    )
    this.note(70, 1.4, 'sine', 0.6, { slide: 34 })
  }

  /** That's the last of it. */
  gone() {
    if (this.ready()) this.run([0, 4, 7], 0.16, 1.6, 'sine', 0.3)
  }

  /** Winding it up. It gets higher the longer it's held. */
  wind(step: number) {
    if (this.ready()) this.note(semitones(C4, step * 2 - 17), 0.4, 'triangle', 0.3 + step * 0.03)
  }

  /** Counting down the last few. They get lower, and there's more round each of them. */
  tick(left: number) {
    if (!this.ready()) return
    const near = 1 - left / 10
    this.noise(0.03, 2600 - near * 1500, 0.5)
    this.note(semitones(C4, left * 1.5 - 14), 0.35 + near * 1.3, 'sine', 0.3 + near * 0.25)
  }

  nobody() {
    if (!this.ready()) return
    this.note(66, 4.5, 'sine', 0.9, { slide: 33 })
    this.note(semitones(C4, -24), 4, 'triangle', 0.22, { soft: 0.02 })
    this.noise(1.6, 240, 0.6, { slide: 60 })
  }

  /** The word comes back, over `long` seconds, a note at a time, and then all of it at once. */
  theEnd(long: number) {
    if (!this.ready()) return
    const now = this.audio!.currentTime
    for (const [index, step] of [-24, -12, -5, 0, 4, 7, 11].entries())
      this.note(semitones(C4, step), long * 1.5 - index * 0.3, 'sine', 0.17, {
        at: now + (index / 7) * long,
        soft: 1.1,
      })
    for (const step of [-24, -12, 0, 4, 7, 12, 16])
      this.note(semitones(C4, step), 6, 'sine', 0.16, { at: now + long, soft: 0.05 })
  }

  /** Time stops, and then it goes the other way. */
  rewind() {
    if (!this.ready()) return
    this.note(210, 1.1, 'sine', 0.2, { slide: 48 })
    this.noise(1.5, 500, 0.2, { slide: 5200 })
  }
}

export const sound = new Sound()
