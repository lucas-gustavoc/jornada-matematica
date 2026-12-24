/**
 * Sintetizador leve de efeitos sonoros usando exclusivamente Web Audio API.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration, { type = 'sine', volume = 0.12, delay = 0, endFreq = null } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTap() {
    this.playTone(540, 0.055, { type: 'triangle', volume: 0.08, endFreq: 660 });
  }

  playRoll() {
    const freqs = [240, 320, 280, 390, 440];
    freqs.forEach((f, idx) => {
      this.playTone(f, 0.045, {
        type: 'triangle',
        volume: 0.075,
        delay: idx * 0.045,
        endFreq: f * 1.12
      });
    });
  }

  playSuccess() {
    this.playTone(523.25, 0.11, { type: 'sine', volume: 0.13, delay: 0 });
    this.playTone(659.25, 0.12, { type: 'sine', volume: 0.13, delay: 0.08 });
    this.playTone(783.99, 0.18, { type: 'triangle', volume: 0.11, delay: 0.16 });
  }

  playMerge() {
    this.playTone(440, 0.09, { type: 'sine', volume: 0.1, delay: 0, endFreq: 587.33 });
    this.playTone(587.33, 0.12, { type: 'triangle', volume: 0.09, delay: 0.07 });
  }

  playError() {
    this.playTone(230, 0.13, { type: 'sine', volume: 0.11, delay: 0, endFreq: 175 });
    this.playTone(175, 0.14, { type: 'triangle', volume: 0.08, delay: 0.09, endFreq: 150 });
  }

  playMagicLock() {
    this.playTone(698.46, 0.09, { type: 'sine', volume: 0.1, delay: 0 });
    this.playTone(880.0, 0.14, { type: 'triangle', volume: 0.11, delay: 0.06 });
  }

  playHint() {
    this.playTone(587.33, 0.09, { type: 'sine', volume: 0.08, delay: 0 });
    this.playTone(739.99, 0.12, { type: 'sine', volume: 0.08, delay: 0.07 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.38 : 0.13, {
        type: 'triangle',
        volume: 0.14,
        delay: idx * 0.1
      });
    });
  }
}

export const soundEngine = new SoundEngine();
