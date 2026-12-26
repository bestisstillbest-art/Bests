/**
 * Lightweight Web Audio API sound synthesizer.
 * Zero external audio asset dependencies, responds instantaneously to wheel peg hits.
 */
class WheelAudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Mechanical peg click whose pitch scales subtly with wheel angular speed.
   */
  playTick(volume = 0.7, speedRatio = 0.5): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 520 + Math.min(1, Math.max(0, speedRatio)) * 460;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.032);

    const amp = Math.min(0.28, volume * 0.22);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  playCountdown(volume = 0.7, isFinalGo = false): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFinalGo ? 880 : 480, now);
    if (isFinalGo) {
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    }

    const amp = Math.min(0.25, volume * 0.2);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinalGo ? 0.28 : 0.16));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isFinalGo ? 0.3 : 0.18));
  }

  playWinFanfare(volume = 0.75): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const amp = Math.min(0.26, volume * 0.22);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  playEliminate(volume = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.2);

    const amp = Math.min(0.14, volume * 0.12);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

export const audioEngine = new WheelAudioEngine();
