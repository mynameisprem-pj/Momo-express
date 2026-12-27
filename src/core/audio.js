const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99];
const TUNES = [
  [0, 4, 2, 4, 3, 2, 1, -1, 0, 2, 1, 2, 4, 5, 4, -1, 5, 4, 3, 4, 2, 3, 1, -1, 2, 1, 0, 1, 2, 0, 0, -1],
  [2, 2, 4, -1, 5, 4, 2, -1, 1, 1, 2, -1, 4, 2, 1, 0, 0, 2, 4, 2, 5, -1, 4, -1, 2, 1, 2, 1, 0, -1, 0, -1],
  [5, -1, 4, 2, 4, -1, 2, 1, 2, -1, 1, 0, 1, 2, 4, -1, 4, 5, 4, 2, 1, -1, 2, 4, 2, 1, 0, -1, 0, 1, 0, -1],
];

/** All sound is synthesised here; there are no audio files. */
export class Audio {
  constructor() {
    this.settings = { sound: true, music: true };
    this.beat = this.next = 0;
    this.tune = TUNES[0];
  }

  /** Browsers only allow sound after a tap or key press, so this runs from click handlers. */
  unlock() {
    if (this.context) {
      if (this.context.state !== 'running') this.context.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    const context = (this.context = new Context());
    const gain = (value, to) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };
    this.effects = gain(0, context.destination);
    this.musicBus = gain(0, context.destination);
    const filter = context.createBiquadFilter();
    filter.frequency.value = 520;
    this.engineGain = gain(0, this.effects);
    filter.connect(this.engineGain);
    this.engine = ['sawtooth', 'square'].map((type) => {
      const osc = context.createOscillator();
      osc.type = type;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    this.airFilter = context.createBiquadFilter();
    this.airFilter.type = 'bandpass';
    this.airGain = gain(0, this.effects);
    noise.connect(this.airFilter).connect(this.airGain);
    noise.start();
    this.apply(this.settings);
  }

  apply(settings) {
    this.settings = settings;
    if (!this.context) return;
    this.effects.gain.value = settings.sound ? 0.5 : 0;
    this.musicBus.gain.value = settings.music ? 0.5 : 0;
  }

  setTune(index) {
    this.tune = TUNES[index % TUNES.length];
    this.beat = 0;
  }

  note(frequency, at, length, volume, { type = 'triangle', to, bus = this.effects } = {}) {
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + length);
  }

  play(notes, { gap = 0.09, length = 0.25, volume = 0.22, type, to } = {}) {
    if (!this.context) return;
    notes.forEach((f, i) => this.note(f, this.context.currentTime + i * gap, length, volume, { type, to }));
  }

  effect(name, value = 0) {
    const sounds = {
      click: () => this.play([660], { length: 0.08, volume: 0.12 }),
      start: () => this.play([523, 659, 784]),
      coin: () => this.play([988, 1319], { gap: 0.05, length: 0.14, volume: 0.1 }),
      tea: () => this.play([660, 880, 1175], { gap: 0.07 }),
      chilli: () =>
        this.play([440, 660, 880, 1320], { gap: 0.05, length: 0.2, volume: 0.16, type: 'square' }),
      power: () => this.play([587, 784, 1175], { gap: 0.06 }),
      near: () => this.play([700 + value * 60, 1050 + value * 60], { gap: 0.05, length: 0.16, volume: 0.13 }),
      crash: () => this.play([170, 95], { gap: 0.06, volume: 0.4, type: 'sawtooth' }),
      block: () => this.play([300, 520], { gap: 0.05, length: 0.18, volume: 0.25, type: 'square' }),
      slide: () => this.play([1200], { length: 0.16, volume: 0.08, to: 700 }),
      jump: () => this.play([300], { length: 0.35, volume: 0.2, to: 800 }),
      horn: () => this.play([415, 523], { gap: 0.01, length: 0.4, volume: 0.16, type: 'square' }),
      moo: () => this.play([150], { length: 0.8, volume: 0.35, type: 'sawtooth', to: 95 }),
      place: () => this.play([659, 784, 988], { gap: 0.1, length: 0.3 }),
      win: () => this.play([523, 659, 784, 1047, 784, 1047, 1319], { gap: 0.13, length: 0.4, volume: 0.25 }),
      lose: () => this.play([392, 330, 262, 196], { gap: 0.18, length: 0.4 }),
      star: () =>
        this.play([784 * (1 + value * 0.25), 1175 * (1 + value * 0.25)], { gap: 0.06, length: 0.35 }),
      buy: () => this.play([523, 784, 1047, 1568], { gap: 0.07, length: 0.3 }),
      deny: () => this.play([220, 185], { gap: 0.1, length: 0.18, volume: 0.18, type: 'square' }),
    };
    sounds[name]?.();
  }

  /** Called every frame: engine pitch, wind or rain, and the next few music notes. */
  update({ riding, speed = 0, yak = false, weather = null, gust = 0 }) {
    const { context } = this;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    this.engineGain.gain.setTargetAtTime(riding ? (yak ? 0.015 : 0.05 + speed * 0.0008) : 0, now, 0.08);
    this.engine[0].frequency.setTargetAtTime(48 + speed * 3.1, now, 0.05);
    this.engine[1].frequency.setTargetAtTime(24 + speed * 1.55, now, 0.05);
    const air = !riding
      ? 0
      : weather === 'rain'
        ? 0.09
        : weather
          ? 0.05 + Math.abs(gust) * 0.03
          : speed * 0.0006;
    this.airGain.gain.setTargetAtTime(air, now, 0.3);
    this.airFilter.frequency.setTargetAtTime(weather === 'rain' ? 2600 : 380 + Math.abs(gust) * 60, now, 0.3);

    if (this.next < now) this.next = now + 0.05;
    const bus = this.musicBus;
    const step = riding ? 0.19 : 0.25;
    while (this.next < now + 0.15) {
      const n = this.tune[this.beat % 32];
      if (n >= 0) this.note(SCALE[n], this.next, 0.26, 0.07, { bus });
      if (this.beat % 4 === 0) this.note(130, this.next, 0.16, 0.26, { type: 'sine', to: 55, bus });
      if (riding && (this.beat % 4 === 2 || this.beat % 8 === 7))
        this.note(330, this.next, 0.07, 0.09, { type: 'sine', to: 190, bus });
      this.beat++;
      this.next += step;
    }
  }

  suspend() {
    this.context?.suspend();
  }
}
