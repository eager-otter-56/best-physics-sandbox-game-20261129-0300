// audio.js — synthesized sound effects with WebAudio. No audio files:
// thuds are filtered noise bursts, clicks are square blips, the win jingle
// is a little arpeggio. Everything starts on the first user gesture.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.lastThud = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, gain, cutoff) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  click() { this.tone(660, 0.06, "square", 0.08); }
  place() { this.tone(220, 0.09, "triangle", 0.16); this.noise(0.05, 0.06, 900); }
  thud(strength) {
    const now = performance.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    this.noise(0.12, 0.12 + strength * 0.2, 300 + strength * 500);
    this.tone(70 + strength * 40, 0.1, "sine", 0.12 * strength + 0.03);
  }
  boom() {
    this.noise(0.55, 0.5, 900);
    this.tone(120, 0.5, "sine", 0.4, 0, 34);
  }
  spring() { this.tone(300, 0.18, "sine", 0.1, 0, 620); }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.22, "triangle", 0.16, i * 0.11));
  }
  lose() { this.tone(220, 0.3, "sawtooth", 0.08, 0, 110); }
}
