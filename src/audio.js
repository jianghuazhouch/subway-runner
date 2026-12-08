export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.coinStreak = 0;
    this.lastCoinTime = 0;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  playPurchase() {
    if (this.muted || !this.ctx) return;
    this.playTone({ freq: 880, endFreq: 1175, duration: 0.09, type: 'triangle', gain: 0.12 });
    this.playTone({ freq: 1175, endFreq: 1568, duration: 0.14, type: 'triangle', gain: 0.13, delay: 0.08 });
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.14, delay = 0 }) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  handleEvents(events) {
    if (this.muted || !this.ctx) return;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'whistle') {
        this.playTone({ freq: 2150, endFreq: 2450, duration: 0.12, type: 'triangle', gain: 0.12 });
        this.playTone({ freq: 2350, endFreq: 2050, duration: 0.2, type: 'triangle', gain: 0.12, delay: 0.13 });
      } else if (ev.type === 'coin') {
        const now = performance.now();
        if (now - this.lastCoinTime < 450) {
          this.coinStreak = Math.min(8, this.coinStreak + 1);
        } else {
          this.coinStreak = 0;
        }
        this.lastCoinTime = now;
        const base = 780 + this.coinStreak * 55;
        this.playTone({ freq: base, endFreq: base * 1.35, duration: 0.09, type: 'sine', gain: 0.1 });
      } else if (ev.type === 'jump') {
        this.playTone({
          freq: ev.superJump ? 340 : 260,
          endFreq: ev.superJump ? 760 : 540,
          duration: 0.16,
          type: 'triangle',
          gain: 0.12,
        });
      } else if (ev.type === 'roll') {
        this.playTone({ freq: 280, endFreq: 130, duration: 0.13, type: 'sine', gain: 0.11 });
      } else if (ev.type === 'lane') {
        this.playTone({ freq: 320, endFreq: 420, duration: 0.06, type: 'sine', gain: 0.06 });
      } else if (ev.type === 'powerup') {
        this.playTone({ freq: 523, duration: 0.1, type: 'triangle', gain: 0.14 });
        this.playTone({ freq: 659, duration: 0.1, type: 'triangle', gain: 0.14, delay: 0.08 });
        this.playTone({ freq: 784, duration: 0.16, type: 'triangle', gain: 0.15, delay: 0.16 });
      } else if (ev.type === 'headstart') {
        this.playTone({ freq: 392, endFreq: 988, duration: 0.28, type: 'sawtooth', gain: 0.12 });
        this.playTone({ freq: 587, endFreq: 1175, duration: 0.25, type: 'triangle', gain: 0.14, delay: 0.08 });
      } else if (ev.type === 'booster') {
        this.playTone({ freq: 659, duration: 0.1, type: 'triangle', gain: 0.14 });
        this.playTone({ freq: 988, duration: 0.18, type: 'triangle', gain: 0.15, delay: 0.08 });
      } else if (ev.type === 'hoverboard_on') {
        this.playTone({ freq: 240, endFreq: 680, duration: 0.22, type: 'sawtooth', gain: 0.09 });
      } else if (ev.type === 'hoverboard_break') {
        this.playTone({ freq: 420, endFreq: 95, duration: 0.32, type: 'sawtooth', gain: 0.16 });
      } else if (ev.type === 'stumble') {
        this.playTone({ freq: 160, endFreq: 85, duration: 0.18, type: 'square', gain: 0.12 });
      } else if (ev.type === 'crash') {
        this.playTone({ freq: 190, endFreq: 55, duration: 0.35, type: 'sawtooth', gain: 0.18 });
        this.playTone({ freq: 130, endFreq: 45, duration: 0.4, type: 'triangle', gain: 0.18, delay: 0.05 });
      } else if (ev.type === 'revive') {
        this.playTone({ freq: 523, duration: 0.1, type: 'triangle', gain: 0.14 });
        this.playTone({ freq: 659, duration: 0.1, type: 'triangle', gain: 0.14, delay: 0.07 });
        this.playTone({ freq: 784, duration: 0.12, type: 'triangle', gain: 0.15, delay: 0.14 });
        this.playTone({ freq: 1047, duration: 0.2, type: 'triangle', gain: 0.16, delay: 0.21 });
      }
    }
  }
}
