class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPickup() {
    this.playTone(420, 0.055, 'triangle', 0.05);
  }

  playPlace() {
    this.playTone(190, 0.08, 'triangle', 0.09);
    this.playTone(285, 0.05, 'sine', 0.04, 0.015);
  }

  playInvalid() {
    this.playTone(140, 0.07, 'sine', 0.06);
    this.playTone(115, 0.09, 'sine', 0.05, 0.06);
  }

  playClear(groupCount: number, streak: number) {
    // Pentatonic major scale climbing with streak & combo count
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const baseIdx = Math.min(Math.max(streak - 1, 0), 4);
    const notes = Math.min(groupCount + 1, 5);
    for (let i = 0; i < notes; i++) {
      const freq = pentatonic[Math.min(baseIdx + i, pentatonic.length - 1)];
      this.playTone(freq, 0.22, 'triangle', 0.09, i * 0.045);
    }
  }

  playBlast() {
    this.playTone(95, 0.24, 'sawtooth', 0.08);
    this.playTone(587.33, 0.24, 'triangle', 0.08, 0.04);
    this.playTone(783.99, 0.28, 'sine', 0.07, 0.09);
  }

  playOverdrive() {
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((f, idx) => this.playTone(f, 0.34, 'triangle', 0.06, idx * 0.04));
  }

  playTool() {
    this.playTone(523.25, 0.09, 'sine', 0.06);
    this.playTone(659.25, 0.12, 'triangle', 0.06, 0.05);
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => this.playTone(f, 0.28, 'sine', 0.065, idx * 0.1));
  }
}

export const sound = new SoundEngine();
