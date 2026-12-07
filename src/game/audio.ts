export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private lastDigSound = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(mute ? 0 : 0.025, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public updateEngineHum(active: boolean, speedRatio: number): void {
    if (!active || this.muted) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (!this.engineOsc || !this.engineGain) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 46;
      filter.type = 'lowpass';
      filter.frequency.value = 145;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    }
    const targetFreq = 44 + Math.min(1, Math.abs(speedRatio)) * 34;
    const targetGain = 0.022 + Math.min(1, Math.abs(speedRatio)) * 0.018;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
    this.engineGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
  }

  public stopLoops(): void {
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDig(intensity: number): void {
    const now = performance.now();
    if (now - this.lastDigSound < 110) return;
    this.lastDigSound = now;
    const pitchJitter = 0.92 + Math.random() * 0.16;
    this.playNoiseBurst(0.11, 340 * pitchJitter, 0.08 * intensity);
  }

  public playScoop(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(135 * jitter, 210 * jitter, 0.12, 'triangle', 0.12);
    this.playNoiseBurst(0.07, 650, 0.05);
  }

  public playDump(): void {
    this.playNoiseBurst(0.22, 420, 0.11);
    this.playTone(165, 82, 0.18, 'sine', 0.08);
  }

  public playScore(): void {
    this.playTone(440, 660, 0.14, 'triangle', 0.11, 0);
    this.playTone(660, 880, 0.18, 'triangle', 0.1, 0.08);
  }

  public playSlam(): void {
    this.playTone(160, 42, 0.24, 'sawtooth', 0.16);
    this.playNoiseBurst(0.18, 280, 0.16);
  }

  public playSmash(destroyed: boolean): void {
    this.playNoiseBurst(destroyed ? 0.3 : 0.14, destroyed ? 520 : 820, destroyed ? 0.18 : 0.11);
    this.playTone(destroyed ? 120 : 210, 38, destroyed ? 0.28 : 0.12, 'square', 0.1);
  }

  public playDamage(): void {
    this.playTone(220, 70, 0.3, 'sawtooth', 0.18);
    this.playNoiseBurst(0.24, 920, 0.12);
  }

  public playWarning(): void {
    this.playTone(540, 540, 0.12, 'square', 0.07, 0);
    this.playTone(540, 540, 0.12, 'square', 0.07, 0.18);
  }

  public playRescue(): void {
    // Truck double horn celebration
    this.playTone(310, 310, 0.14, 'sawtooth', 0.09, 0);
    this.playTone(390, 390, 0.14, 'sawtooth', 0.09, 0);
    this.playTone(310, 310, 0.22, 'sawtooth', 0.09, 0.18);
    this.playTone(390, 390, 0.22, 'sawtooth', 0.09, 0.18);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.28, 'triangle', 0.13, idx * 0.1);
    });
  }

  public playDefeat(): void {
    this.playTone(280, 210, 0.25, 'sawtooth', 0.11, 0);
    this.playTone(210, 125, 0.42, 'sawtooth', 0.11, 0.22);
  }
}
