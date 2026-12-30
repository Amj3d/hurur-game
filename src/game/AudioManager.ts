import { GameSettings } from '../types/game';

/**
 * Fully procedural Web Audio API sound engine.
 * Requires zero external audio assets and unlocks only after user interaction.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private moveOsc: OscillatorNode | null = null;
  private moveNoise: AudioBufferSourceNode | null = null;
  private moveGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private unlocked = false;
  private heartbeatTimer = 0;

  private masterVol = 0.78;
  private ambienceVol = 0.65;
  private sfxVol = 0.85;
  private muted = false;

  public applySettings(settings: GameSettings): void {
    this.masterVol = settings.masterVolume;
    this.ambienceVol = settings.ambienceVolume;
    this.sfxVol = settings.sfxVolume;
    this.muted = settings.muted;
    this.updateGains();
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(3.0);
      this.startAmbienceBed();
      this.updateGains();
      this.unlocked = true;
    } catch {
      // Audio unavailable; fail silently.
    }
  }

  private updateGains(): void {
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, now, 0.06);
    this.ambienceGain.gain.setTargetAtTime(this.ambienceVol, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.05);
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  private startAmbienceBed(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;

    // Deep suspenseful room tone / dark hotel shaft drone
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 115;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.14;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 41.2; // Low E1

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 61.74; // Slight fifth tension

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 0.8;
    lfo.connect(lfoGain);
    lfoGain.connect(this.droneOsc2.frequency);
    lfo.start();

    this.droneOsc1.connect(this.droneFilter);
    this.droneOsc2.connect(this.droneFilter);
    this.droneFilter.connect(droneGain);
    droneGain.connect(this.ambienceGain);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // Faint fluorescent ceiling ballast hum
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = 'sine';
    this.humOsc.frequency.value = 120;
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.018;
    this.humOsc.connect(this.humGain);
    this.humGain.connect(this.ambienceGain);
    this.humOsc.start();

    // Elevator motor/cable movement loop (gain ramped up while moving)
    this.moveGain = this.ctx.createGain();
    this.moveGain.gain.value = 0;

    const moveFilter = this.ctx.createBiquadFilter();
    moveFilter.type = 'bandpass';
    moveFilter.frequency.value = 90;
    moveFilter.Q.value = 1.6;

    this.moveOsc = this.ctx.createOscillator();
    this.moveOsc.type = 'sawtooth';
    this.moveOsc.frequency.value = 54;

    this.moveNoise = this.ctx.createBufferSource();
    this.moveNoise.buffer = this.noiseBuffer;
    this.moveNoise.loop = true;

    this.moveOsc.connect(moveFilter);
    this.moveNoise.connect(moveFilter);
    moveFilter.connect(this.moveGain);
    this.moveGain.connect(this.ambienceGain);

    this.moveOsc.start();
    this.moveNoise.start();
  }

  public setMoving(isMoving: boolean): void {
    if (!this.ctx || !this.moveGain || !this.moveOsc) return;
    const now = this.ctx.currentTime;
    this.moveGain.gain.setTargetAtTime(isMoving ? 0.22 : 0.0, now, 0.25);
    this.moveOsc.frequency.setTargetAtTime(isMoving ? 62 : 46, now, 0.35);
  }

  public setTension(dangerNormalized: number, isFlickering: boolean): void {
    if (!this.ctx || !this.droneFilter || !this.humGain) return;
    const now = this.ctx.currentTime;
    const cutoff = 95 + dangerNormalized * 220;
    this.droneFilter.frequency.setTargetAtTime(cutoff, now, 0.25);
    this.humGain.gain.setTargetAtTime(isFlickering ? 0.048 : 0.015 + dangerNormalized * 0.014, now, 0.04);
  }

  public tickHeartbeat(dt: number, dangerNormalized: number, lives: number): void {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const intensity = Math.max(dangerNormalized - 0.35, lives === 1 ? 0.55 : 0);
    if (intensity <= 0.08) return;

    this.heartbeatTimer -= dt;
    if (this.heartbeatTimer <= 0) {
      const interval = Math.max(0.55, 1.35 - intensity * 0.85);
      this.heartbeatTimer = interval;
      this.playHeartbeat(0.18 + intensity * 0.28);
    }
  }

  private playHeartbeat(volume: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const thump = (offset: number, freq: number, gainPeak: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(gainPeak * volume, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    };
    thump(0, 62, 1.0);
    thump(0.22, 54, 0.65);
  }

  public playBell(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Vintage brass hotel elevator chime
    const partials = [
      { freq: 1046.5, amp: 0.24, decay: 1.9 },
      { freq: 2093.0, amp: 0.11, decay: 1.2 },
      { freq: 2637.0, amp: 0.06, decay: 0.85 },
      { freq: 3136.0, amp: 0.03, decay: 0.55 },
    ];
    partials.forEach(({ freq, amp, decay }) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    });
  }

  public playDoorSlide(opening: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(opening ? 220 : 340, now);
    filter.frequency.linearRampToValueAtTime(opening ? 380 : 180, now + 0.85);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.1);
    gain.gain.setValueAtTime(0.2, now + 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.1);

    // Metallic latch clunk at end of close or start of open
    const clunkTime = opening ? now + 0.02 : now + 0.92;
    const clunk = this.ctx.createOscillator();
    const clunkGain = this.ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(140, clunkTime);
    clunk.frequency.exponentialRampToValueAtTime(42, clunkTime + 0.12);
    clunkGain.gain.setValueAtTime(0.001, clunkTime);
    clunkGain.gain.linearRampToValueAtTime(0.24, clunkTime + 0.008);
    clunkGain.gain.exponentialRampToValueAtTime(0.0001, clunkTime + 0.14);
    clunk.connect(clunkGain);
    clunkGain.connect(this.sfxGain);
    clunk.start(clunkTime);
    clunk.stop(clunkTime + 0.16);
  }

  public playButtonClick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.04);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playCorrectChime(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t = now + idx * 0.09;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playFootsteps(count = 3): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.42 + (Math.random() * 0.04);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340 + Math.random() * 80;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12 + i * 0.03, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.16);
    }
  }

  public playWhisper(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.linearRampToValueAtTime(750, now + 0.7);
    filter.frequency.linearRampToValueAtTime(1950, now + 1.4);
    filter.Q.value = 4.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.35);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.7);
  }

  public playAnomalyReveal(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Dissonant tritone brass swell
    [110, 155.56, 233.08].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 0.9);
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }

  public playDoorBang(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const hit = (offset: number, vol: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, now + offset);
      osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.18);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.28);
    };
    hit(0, 0.36);
    hit(0.24, 0.46);
  }

  public playJumpScare(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp metallic shriek + sub bass impact
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.7);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.55, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.85);

    [415.3, 440, 587.3, 830.6].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.88, now + 0.65);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.75);
    });

    const burst = this.ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.28, now);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    burst.connect(filter);
    filter.connect(bGain);
    bGain.connect(this.sfxGain);
    burst.start(now);
    burst.stop(now + 0.48);
  }

  public playWrongHumanBuzz(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(98, now + 0.4);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playFlickerTick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 180 + Math.random() * 140;
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public dispose(): void {
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.humOsc?.stop();
      this.moveOsc?.stop();
      this.moveNoise?.stop();
      void this.ctx?.close();
    } catch {
      // Already closed.
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
