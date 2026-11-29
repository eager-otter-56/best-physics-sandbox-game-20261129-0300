// SoundKit: synthesized WebAudio effects only — no audio files. Every call
// is guarded so the game still runs where AudioContext is unavailable
// (headless screenshots included).
export class SoundKit {
  constructor() {
    this.ctx = null;
    this.lastThud = 0;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* silent */ }
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      let node = src;
      if (lowpass) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = lowpass;
        src.connect(filter);
        node = filter;
      }
      node.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    } catch { /* silent */ }
  }

  click() { this.tone(660, 0.06, 'square', 0.06); }
  place() { this.tone(220, 0.09, 'triangle', 0.12); this.noise(0.05, 0.08, 1200); }
  erase() { this.tone(440, 0.12, 'sawtooth', 0.07, 110); }
  spring() { this.tone(300, 0.16, 'sine', 0.1, 720); }
  thud(strength) {
    const now = Date.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    this.noise(0.09, Math.min(0.25, 0.05 + (strength || 0) * 0.02), 500);
    this.tone(90, 0.1, 'sine', 0.12, 45);
  }
  boom() {
    this.noise(0.5, 0.4, 900);
    this.tone(70, 0.5, 'sine', 0.3, 30);
  }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.14), i * 110);
    });
  }
  lose() { this.tone(300, 0.5, 'sawtooth', 0.08, 90); }
}
