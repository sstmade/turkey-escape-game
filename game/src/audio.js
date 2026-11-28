// All sound is synthesised live with WebAudio: a handful of tiny
// oscillator envelopes, no audio files, nothing fetched. The context is
// created lazily on the first real input so browsers never block it, and
// every call is guarded — a game that cannot make sound still plays.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // sound is decoration; never let it break the game
    }
  }

  click() { this.ensure(); this.tone(660, 0.07, 'square', 0.06); }
  jump() { this.ensure(); this.tone(280, 0.16, 'sine', 0.1, 560); }
  dash() { this.ensure(); this.tone(180, 0.18, 'sawtooth', 0.08, 720); }
  pickup() { this.ensure(); this.tone(880, 0.09, 'sine', 0.1); this.tone(1320, 0.12, 'sine', 0.08); }
  smash() { this.ensure(); this.tone(160, 0.14, 'triangle', 0.14, 60); }
  hurt() { this.ensure(); this.tone(220, 0.25, 'sawtooth', 0.12, 90); }
  alarm() { this.ensure(); this.tone(520, 0.12, 'square', 0.07, 780); this.tone(780, 0.12, 'square', 0.07, 520); }

  gobble() {
    if (this.muted || !this.ctx) return;
    try {
      // three quick descending clucks
      [0, 0.09, 0.18].forEach((d, i) => {
        setTimeout(() => this.tone(420 - i * 70, 0.08, 'square', 0.09, 240 - i * 40), d * 1000);
      });
    } catch { /* ignore */ }
  }

  fanfare() {
    if (this.muted || !this.ctx) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.11), i * 130);
    });
  }
}
