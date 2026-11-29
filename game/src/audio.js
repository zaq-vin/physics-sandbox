// Tumbleworks sound: tiny WebAudio-synthesised effects, no audio files.
// A soft thud on a hard landing, a pop when something spawns, a low boom
// for explosions and a bright pluck for the balloon.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastThud = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  noise(dur, vol, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  thud(strength) {
    const now = performance.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    this.tone(90 + strength * 40, 0.12, 'sine', Math.min(0.25, 0.06 + strength * 0.12), 55);
  }

  pop() {
    this.tone(520, 0.09, 'triangle', 0.12, 880);
  }

  pluck() {
    this.tone(660, 0.16, 'sine', 0.12, 990);
  }

  boom() {
    this.noise(0.5, 0.4, 900);
    this.tone(70, 0.5, 'sine', 0.35, 32);
  }

  shatter() {
    this.noise(0.18, 0.2, 4200);
    this.tone(1400, 0.12, 'triangle', 0.08, 900);
  }
}
