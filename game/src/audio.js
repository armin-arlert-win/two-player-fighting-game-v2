// Synthesised sound effects with the Web Audio API — no audio files, no
// network. The context is created on the first key press or click (browsers
// block audio before a user gesture) and every call is guarded, so the game
// plays silently instead of crashing where audio is unavailable.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuffer = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  _noise() {
    if (!this._noiseBuffer) {
      const len = this.ctx.sampleRate * 0.5;
      this._noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return this._noiseBuffer;
  }

  _tone(freq, endFreq, duration, type, gain) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
      amp.gain.setValueAtTime(gain, t);
      amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    } catch {
      // Silence is better than a crash.
    }
  }

  _burst(duration, filterFreq, gain) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 0.8;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(gain, t);
      amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
      src.connect(filter).connect(amp).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + duration);
    } catch {
      // Silence is better than a crash.
    }
  }

  punch() {
    this._burst(0.09, 900, 0.5);
    this._tone(160, 60, 0.1, 'sine', 0.5);
  }

  kick() {
    this._burst(0.14, 500, 0.6);
    this._tone(120, 45, 0.16, 'sine', 0.6);
  }

  block() {
    this._tone(1400, 900, 0.06, 'square', 0.12);
    this._burst(0.05, 3200, 0.2);
  }

  special() {
    this._burst(0.35, 1800, 0.35);
    this._tone(300, 900, 0.3, 'sawtooth', 0.08);
  }

  ko() {
    this._burst(0.5, 300, 0.8);
    this._tone(90, 30, 0.5, 'sine', 0.8);
    this._tone(1200, 200, 0.4, 'sawtooth', 0.1);
  }

  bell() {
    this._tone(1180, 1180, 0.5, 'sine', 0.25);
    this._tone(1760, 1760, 0.4, 'sine', 0.12);
  }

  click() {
    this._tone(700, 700, 0.05, 'square', 0.08);
  }
}
