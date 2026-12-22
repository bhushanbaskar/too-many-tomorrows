/**
 * Lightweight Web Audio synthesizer for handcrafted UI & room cues.
 * Starts cleanly only after user interaction. Respects mute & volume.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.45;
  private rainGain: GainNode | null = null;
  private rainRunning = false;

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

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && !this.rainRunning && !this.muted) {
      this.startAmbientRain();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(muted ? 0 : this.volume * 0.045, this.ctx.currentTime, 0.25);
    }
    if (!muted && this.ctx && !this.rainRunning) {
      this.startAmbientRain();
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.rainGain && this.ctx && !this.muted) {
      this.rainGain.gain.setTargetAtTime(this.volume * 0.045, this.ctx.currentTime, 0.2);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.14,
    endFreq?: number,
    delay = 0
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playClick() {
    this.playTone(520, 0.07, 'triangle', 0.12, 340);
  }

  public playTick() {
    this.playTone(880, 0.03, 'sine', 0.04, 620);
  }

  public playAction(kind: 'work' | 'rest' | 'phone' | 'plan') {
    if (kind === 'work') {
      this.playTone(392, 0.14, 'triangle', 0.11, 440);
      this.playTone(523.25, 0.22, 'sine', 0.09, undefined, 0.08);
    } else if (kind === 'rest') {
      this.playTone(330, 0.35, 'sine', 0.09, 293.66);
      this.playTone(440, 0.4, 'sine', 0.06, 392, 0.1);
    } else if (kind === 'phone') {
      this.playTone(698.46, 0.09, 'sine', 0.08);
      this.playTone(587.33, 0.14, 'triangle', 0.07, undefined, 0.07);
    } else {
      this.playTone(440, 0.12, 'triangle', 0.08, 493.88);
    }
  }

  public playNotification() {
    this.playTone(659.25, 0.16, 'sine', 0.11);
    this.playTone(880, 0.28, 'sine', 0.1, undefined, 0.11);
  }

  public playMilestone() {
    this.playTone(523.25, 0.2, 'triangle', 0.11, undefined, 0);
    this.playTone(659.25, 0.22, 'triangle', 0.11, undefined, 0.09);
    this.playTone(783.99, 0.38, 'sine', 0.12, undefined, 0.18);
  }

  public playEnding() {
    this.playTone(261.63, 0.85, 'sine', 0.09, undefined, 0);
    this.playTone(329.63, 0.85, 'sine', 0.08, undefined, 0.12);
    this.playTone(392.0, 0.95, 'sine', 0.08, undefined, 0.26);
    this.playTone(493.88, 1.1, 'sine', 0.06, undefined, 0.42);
  }

  private startAmbientRain() {
    const ctx = this.ensureContext();
    if (!ctx || this.rainRunning) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered noise for gentle rain against glass
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i] ?? 0;
      data[i] = (data[i] ?? 0) * 1.9;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 680;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : this.volume * 0.045;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.rainGain = gain;
    this.rainRunning = true;
  }
}

export const soundEngine = new SoundEngine();
